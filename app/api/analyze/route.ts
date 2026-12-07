import { env } from 'cloudflare:workers';
import { analyze, validateSources } from '@/lib/analysis';
const requests = new Map<string, { count: number; reset: number }>();
export async function POST(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  const json = (body: unknown, status = 200) =>
    Response.json(body, { status, headers });
  try {
    const origin = request.headers.get('origin');
    if (origin && origin !== new URL(request.url).origin)
      return json({ error: 'Please run the analysis from this site.' }, 403);
    if (!request.headers.get('content-type')?.startsWith('application/json'))
      return json({ error: 'Send source documents as JSON.' }, 415);
    const size = Number(request.headers.get('content-length') || 0);
    if (size > 24000)
      return json({ error: 'Source material is too long.' }, 413);
    const body = await request.text();
    if (body.length > 24000)
      return json({ error: 'Source material is too long.' }, 413);
    let parsed;
    try {
      parsed = JSON.parse(body);
    } catch {
      return json({ error: 'Could not read the request.' }, 400);
    }
    let sources;
    try {
      sources = validateSources(parsed.sources);
    } catch (e) {
      return json({ error: (e as Error).message }, 400);
    }
    const key = (env as unknown as Record<string, string>).OPENAI_API_KEY;
    if (!key)
      return json(
        {
          error:
            'Live AI is not configured. Saved sample analyses are still available.',
        },
        503,
      );
    const ip = request.headers.get('cf-connecting-ip') || 'local';
    const now = Date.now();
    for (const [k, v] of requests) if (v.reset < now) requests.delete(k);
    const limit = requests.get(ip) || { count: 0, reset: now + 600000 };
    if (limit.count >= 20)
      return json(
        { error: 'Demo limit reached. Please try again in 10 minutes.' },
        429,
      );
    limit.count++;
    requests.set(ip, limit);
    const result = await analyze(sources, key);
    return json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    return json(
      {
        error:
          msg.includes('quota') ||
          msg.includes('requests') ||
          msg.includes('analysis') ||
          msg.includes('documents')
            ? msg
            : 'Analysis timed out or could not complete. Your sources are unchanged; please try again.',
      },
      502,
    );
  }
}
