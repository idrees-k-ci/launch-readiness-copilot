'use client';
import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  ArrowRight,
  Check,
  FileText,
  Layers,
  ShieldCheck,
  Sparkles,
  CircleAlert,
  RotateCcw,
  Clock3,
  ChevronRight,
  Quote,
  Plus,
  Copy,
  CheckCircle2,
  CircleDashed,
  FlaskConical,
  Loader2,
  Download,
  Info,
  Braces,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  scenarios,
  fields,
  type Source,
  type Analysis,
  type Evidence,
} from '@/lib/demo-data';
import snapshotData from '@/lib/snapshots.json';
import referenceData from '@/lib/reference-examples.json';
import evaluation from '@/lib/evaluation.json';
const snapshots = { ...referenceData, ...snapshotData } as Record<
  string,
  { sources: Source[]; analysis: Analysis }
>;
const label = {
  confirmed: 'Confirmed',
  conflict: 'Conflict',
  missing: 'Not documented',
  pending: 'Pending',
};
const statusIcon = {
  confirmed: CheckCircle2,
  conflict: CircleAlert,
  missing: CircleDashed,
  pending: Clock3,
};
type EvalCase = {
  id: string;
  name: string;
  kind: string;
  passed: boolean;
  blocked?: boolean;
  latencyMs?: number;
  error?: string;
  assertions?: {
    check: string;
    expected: string | string[];
    actual: string;
    passed: boolean;
  }[];
};
function Money({ value }: { value: number }) {
  return <>{value < 0.01 ? '< $0.01' : `$${value.toFixed(3)}`}</>;
}
export default function Home() {
  const [selected, setSelected] = useState('table');
  const scenario = scenarios.find((s) => s.id === selected)!;
  const [sources, setSources] = useState<Source[]>(scenarios[0].sources);
  const [result, setResult] = useState<Analysis | null>(
    snapshots.table?.analysis ?? null,
  );
  const [runType, setRunType] = useState<'saved' | 'live'>('saved');
  const [sourceId, setSourceId] = useState('call');
  const [tab, setTab] = useState('handoff');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [clarification, setClarification] = useState('');
  const [evidence, setEvidence] = useState<{
    label: string;
    items: Evidence[];
  } | null>(null);
  const [draftOpen, setDraftOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState<string | null>('hours');
  const [showRaw, setShowRaw] = useState(false);
  const checks = fields.map((f) => ({ ...f, finding: result?.checks[f.id] }));
  const confirmed = checks.filter(
    (f) => f.finding?.status === 'confirmed',
  ).length;
  const outstanding = checks.filter(
    (f) => f.finding && f.finding.status !== 'confirmed',
  );
  const hasResolution = sources.some((s) => s.id === 'clarification');
  const currentSource = sources.find((s) => s.id === sourceId) || sources[0];
  const cases = evaluation.cases as EvalCase[];
  const passed = cases.filter((c) => c.passed).length;
  const blocked = cases.filter((c) => c.blocked).length;
  function choose(id: string) {
    const s = scenarios.find((x) => x.id === id)!;
    setSelected(id);
    setSources(s.sources);
    setSourceId('call');
    setResult(snapshots[id]?.analysis ?? null);
    setRunType('saved');
    setClarification('');
    setError('');
    setExpanded(
      id === 'table' ? 'hours' : id === 'juniper' ? 'menu' : 'payments',
    );
    setEvidence(null);
    setTab('handoff');
  }
  async function run(nextSources: Source[] = sources) {
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources: nextSources }),
        signal: AbortSignal.timeout(70000),
      });
      const data = (await response.json()) as Analysis & { error?: string };
      if (!response.ok)
        throw new Error(data.error || 'Analysis could not complete.');
      setResult(data);
      setRunType('live');
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Analysis could not complete. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }
  function changeSource(text: string) {
    setSources(
      sources.map((s) => (s.id === currentSource.id ? { ...s, text } : s)),
    );
    setResult(null);
    setError('');
  }
  function addClarification() {
    if (!clarification.trim()) return;
    const next = [
      ...sources.filter((s) => s.id !== 'clarification'),
      {
        id: 'clarification',
        title: 'Owner clarification',
        kind: 'Added clarification · sample',
        text: clarification.trim(),
      },
    ];
    setSources(next);
    setSourceId('clarification');
    setResult(null);
    setClarification('');
    void run(next);
  }
  function savedResolution() {
    const saved = snapshots[selected + '-resolved'];
    if (!saved) return;
    setSources(saved.sources);
    setResult(saved.analysis);
    setRunType('saved');
    setSourceId('clarification');
    setClarification('');
    setError('');
    setExpanded(null);
  }
  const draft = result
    ? `Subject: ${scenario.name} — launch details to confirm\n\nHi team,\n\n${outstanding.length ? `Before the ${scenario.target} target launch, please help confirm the following:` : 'All six demo checks have supporting evidence. Please review the handoff and confirm launch readiness.'}\n\n${outstanding.map((f, i) => `${i + 1}. ${f.finding!.question}\n   Suggested owner: ${f.owner}`).join('\n\n')}\n\n${outstanding.length ? 'Once these details are resolved, we can review the updated launch plan.' : 'This is a readiness review, not authorization to launch.'}\n\nThank you.\n\n[Sample draft — not sent]`
    : '';
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }
  function exportPlan() {
    if (!result) return;
    const text =
      `${scenario.name} — Launch readiness\nApplied AI launch-readiness prototype. Fictional sample data.\n\n${confirmed}/6 checks supported. ${result.meta.model === 'reference' ? 'Reference example (not an AI result)' : runType === 'saved' ? 'Saved AI analysis' : 'Live AI analysis'}: ${result.meta.analyzedAt}\n\n` +
      checks
        .map(
          (c) =>
            `${c.label}: ${label[c.finding!.status]}\n${c.finding!.value}\n${c.finding!.evidence.map((e) => `  [${e.sourceId}] "${e.quote}"`).join('\n')}\n${c.finding!.question ? `Next step: ${c.finding!.question}\nSuggested owner: ${c.owner}` : ''}`,
        )
        .join('\n\n') +
      '\n\nAll confirmations are based only on supplied sample documents. Human launch review required.';
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = selected + '-launch-plan.txt';
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main>
      <header className="topbar">
        <Link className="brand" href="/">
          <span className="brand-icon">
            <Layers size={22} />
          </span>
          Launch<span className="brand-divider">/</span>
          <span className="brand-light">readiness</span>
        </Link>
        <span className="prototype">
          Applied AI Prototype · Launch Readiness
        </span>
        <span className="sample-tag">SAMPLE DATA</span>
      </header>
      <div className="workspace">
        <div className="eyebrow">SALES → ONBOARDING</div>
        <div className="heading">
          <div>
            <h1>
              A clean handoff.
              <br />
              <span>No loose ends.</span>
            </h1>
            <p>Turn sales notes into a launch plan your team can trust.</p>
          </div>
          <div className="workflow-mark">
            <span>
              01 <b>Read</b>
            </span>
            <ArrowRight />
            <span>
              02 <b>Resolve</b>
            </span>
            <ArrowRight />
            <span>
              03 <b>Review</b>
            </span>
          </div>
        </div>
        <RadioGroup
          aria-label="Choose a sample restaurant"
          value={selected}
          onValueChange={(v) => choose(String(v))}
          disabled={busy}
          className="scenario-picker"
        >
          {scenarios.map((s) => (
            <label
              key={s.id}
              className={
                selected === s.id
                  ? 'scenario-option selected'
                  : 'scenario-option'
              }
            >
              <RadioGroupItem value={s.id} />
              <span>{s.name}</span>
              <small>
                {s.id === 'table'
                  ? 'Conflicting hours'
                  : s.id === 'juniper'
                    ? 'Missing approvals'
                    : 'Wrong-location evidence'}
              </small>
            </label>
          ))}
        </RadioGroup>
        <div className="scenario-strip">
          <div className="restaurant-monogram">{scenario.initial}</div>
          <div>
            <h2>{scenario.name}</h2>
            <p>
              {scenario.description} · Target launch {scenario.target}
            </p>
          </div>
          <span
            className={
              'status-pill ' + (result && confirmed === 6 ? 'complete' : '')
            }
          >
            {result && confirmed === 6 ? (
              <Check size={15} />
            ) : (
              <CircleAlert size={15} />
            )}{' '}
            {busy
              ? 'Analyzing…'
              : !result
                ? 'Ready to analyze'
                : confirmed === 6
                  ? 'Ready for human review'
                  : `${6 - confirmed} checks need attention`}
          </span>
        </div>
        <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
          <TabsList variant="line" className="nav-tabs">
            <TabsTrigger value="handoff">Handoff workspace</TabsTrigger>
            <TabsTrigger value="quality">
              Quality checks{' '}
              <span className="tab-count">
                {cases.length
                  ? blocked
                    ? `${passed} passed`
                    : `${passed}/${cases.length}`
                  : '—'}
              </span>
            </TabsTrigger>
            <TabsTrigger value="method">Build & business case</TabsTrigger>
          </TabsList>
          <TabsContent value="handoff">
            <div className="work-grid">
              <div className="left-stack">
                <section className="panel">
                  <div className="panel-head">
                    <span>
                      <FileText size={18} /> Source material
                    </span>
                    <small>{sources.length} documents</small>
                  </div>
                  <Tabs
                    value={sourceId}
                    onValueChange={(v) => setSourceId(String(v))}
                  >
                    <TabsList className="source-tabs">
                      {sources.map((s, i) => (
                        <TabsTrigger value={s.id} key={s.id} title={s.title}>
                          {s.id === 'clarification'
                            ? 'Clarification'
                            : i === 0
                              ? 'Sales notes'
                              : s.id === 'menu'
                                ? 'Menu'
                                : 'Checklist'}
                        </TabsTrigger>
                      ))}
                    </TabsList>
                    {sources.map((s) => (
                      <TabsContent
                        value={s.id}
                        key={s.id}
                        className="source-content"
                      >
                        <div className="source-title">
                          <span className="eyebrow">{s.kind}</span>
                          <span>EDITABLE</span>
                        </div>
                        <label className="sr-only" htmlFor={'source-' + s.id}>
                          {s.title}
                        </label>
                        <Textarea
                          id={'source-' + s.id}
                          value={s.text}
                          onChange={(e) => changeSource(e.target.value)}
                          disabled={busy}
                          className="source-editor"
                        />
                        <p className="source-foot">
                          Fictional records. Editing clears the previous
                          analysis.
                        </p>
                      </TabsContent>
                    ))}
                  </Tabs>
                  <Button
                    className="analyze"
                    onClick={() => void run()}
                    disabled={busy || sources.some((s) => !s.text.trim())}
                  >
                    {busy ? (
                      <Loader2 className="spin" size={17} />
                    ) : (
                      <Sparkles size={17} />
                    )}{' '}
                    {busy ? 'Checking sources…' : 'Analyze with AI'}{' '}
                    {!busy && <ArrowUpRight size={17} />}
                  </Button>
                  <p className="privacy-note">
                    Sends these texts to OpenAI. Use sample data only.
                  </p>
                </section>
                <section className="panel clarification">
                  <div className="panel-head">
                    <span>
                      <Plus size={18} /> Resolve the handoff
                    </span>
                    {hasResolution && <small>Clarification added</small>}
                  </div>
                  <div className="clarify-body">
                    <p>
                      Add the missing answer. The next analysis checks it
                      against the original sources.
                    </p>
                    <label className="sr-only" htmlFor="clarification">
                      New owner clarification
                    </label>
                    <Textarea
                      id="clarification"
                      value={clarification}
                      onChange={(e) => setClarification(e.target.value)}
                      placeholder="e.g. The owner confirmed 9 p.m. closing; the menu's 10 p.m. time is outdated…"
                      disabled={busy}
                      className="clarify-input"
                    />
                    <div className="clarify-actions">
                      <Button
                        variant="outline"
                        onClick={() => setClarification(scenario.resolution)}
                        disabled={busy}
                      >
                        Fill sample answer
                      </Button>
                      <Button
                        onClick={addClarification}
                        disabled={busy || !clarification.trim()}
                      >
                        Add & recheck <ArrowRight size={16} />
                      </Button>
                    </div>
                    {snapshots[selected + '-resolved'] && (
                      <button
                        className="saved-link"
                        onClick={savedResolution}
                        disabled={busy}
                      >
                        <Clock3 size={13} /> View saved resolution{' '}
                        <ArrowUpRight size={13} />
                      </button>
                    )}
                  </div>
                </section>
              </div>
              <section className="panel results-panel">
                <div className="panel-head">
                  <span>
                    <ShieldCheck size={18} /> Launch readiness
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Reset sample scenario"
                    onClick={() => choose(selected)}
                    disabled={busy}
                  >
                    <RotateCcw size={15} />
                  </Button>
                </div>
                {error && (
                  <div className="error" role="alert">
                    <CircleAlert size={17} />
                    <div>
                      {error}
                      <small>You can reset to a saved sample or retry.</small>
                    </div>
                  </div>
                )}
                {busy && (
                  <output className="loading-banner">
                    <Loader2 className="spin" size={16} /> Reading sources and
                    verifying citations. This may take a minute.
                  </output>
                )}
                {result ? (
                  <>
                    <div className="score-row">
                      <div>
                        <span className="score">
                          {confirmed}
                          <span>/6</span>
                        </span>
                        <p>checks supported by evidence</p>
                      </div>
                      <div
                        className={
                          'score-note ' + (confirmed === 6 ? 'green' : '')
                        }
                      >
                        {confirmed === 6 ? (
                          <>
                            <CheckCircle2 />
                            All sample checks clear
                          </>
                        ) : (
                          <>
                            <CircleAlert />
                            {outstanding.filter(
                              (x) => x.finding!.status === 'conflict',
                            ).length
                              ? 'Resolve conflicting information'
                              : 'Follow up on missing evidence'}
                          </>
                        )}
                      </div>
                    </div>
                    <Progress
                      value={(confirmed / 6) * 100}
                      aria-label={`${confirmed} of 6 checks confirmed`}
                      className="readiness-progress"
                    />
                    <div className="run-meta">
                      <span className="run-dot" />
                      {result.meta.model === 'reference' ? (
                        'Reference example · not an AI result'
                      ) : (
                        <>
                          {runType === 'saved' ? 'Saved AI run' : 'Live AI run'}
                          <span>·</span>
                          {(result.meta.durationMs / 1000).toFixed(1)}s
                          <span>·</span>
                          <span title="Estimate at $0.25 per million input tokens and $2 per million output tokens; excludes cached-input discounts.">
                            <Money value={result.meta.estimatedCostUsd} />{' '}
                            estimated
                          </span>
                        </>
                      )}
                    </div>
                    <div className="checks">
                      {checks.map((f) => {
                        const finding = f.finding!;
                        const Icon = statusIcon[finding.status];
                        return (
                          <div
                            className={'check-row ' + finding.status}
                            key={f.id}
                          >
                            <button
                              className="check-toggle"
                              onClick={() =>
                                setExpanded(expanded === f.id ? null : f.id)
                              }
                              aria-expanded={expanded === f.id}
                            >
                              <Icon size={19} />
                              <span>{f.label}</span>
                              <span
                                className={'check-status ' + finding.status}
                              >
                                {label[finding.status]}
                              </span>
                              <ChevronRight
                                size={16}
                                className={expanded === f.id ? 'expanded' : ''}
                              />
                            </button>
                            {expanded === f.id && (
                              <div className="check-detail">
                                <p>{finding.value}</p>
                                {finding.question && (
                                  <div className="next-step">
                                    <span>NEXT STEP</span>
                                    <p>{finding.question}</p>
                                    <small>Suggested owner · {f.owner}</small>
                                  </div>
                                )}
                                {finding.evidence.length > 0 ? (
                                  <button
                                    className="evidence-button"
                                    onClick={() =>
                                      setEvidence({
                                        label: f.label,
                                        items: finding.evidence,
                                      })
                                    }
                                  >
                                    <Quote size={14} />
                                    {finding.evidence.length} verified source
                                    excerpt
                                    {finding.evidence.length !== 1 ? 's' : ''}
                                    <ArrowUpRight size={14} />
                                  </button>
                                ) : (
                                  <p className="no-evidence">
                                    No supporting source. The system has left
                                    this unconfirmed.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="result-actions">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setCopied(false);
                          setDraftOpen(true);
                        }}
                      >
                        <FileText size={16} />
                        {outstanding.length
                          ? 'Review follow-up draft'
                          : 'Review handoff draft'}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={exportPlan}
                        aria-label="Download launch plan"
                      >
                        <Download size={16} />
                      </Button>
                    </div>
                    <div className="human-note">
                      <ShieldCheck size={14} />
                      <span>
                        Confirms document evidence only. A person still owns the
                        launch decision.
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="readiness-intro">
                    <span className="large-status">
                      Let’s check the details.
                    </span>
                    <p>
                      Analyze the sources to identify blockers and build the
                      next team’s plan.
                    </p>
                    <div className="check-preview">
                      <Check /> Every finding links to its source
                    </div>
                    <div className="check-preview">
                      <Check /> Missing facts stay unconfirmed
                    </div>
                    <div className="check-preview">
                      <Check /> Contradictions stay visible
                    </div>
                  </div>
                )}
              </section>
            </div>
          </TabsContent>
          <TabsContent value="quality">
            <section className="quality-top">
              <div>
                <div className="eyebrow">MEASURED, NOT ASSUMED</div>
                <h2>
                  {cases.length
                    ? blocked
                      ? `${passed} safeguards passed · AI checks pending`
                      : `${passed} of ${cases.length} checks passed`
                    : 'Evaluation in progress'}
                </h2>
                <p>
                  Twelve hand-labelled model cases. Six code guardrails. Results
                  and any blocked checks are shown below.
                </p>
              </div>
              <FlaskConical size={40} />
            </section>
            <div className="quality-grid">
              {['Live model', 'Code guardrail'].map((kind) => (
                <section className="panel" key={kind}>
                  <div className="panel-head">
                    <span>
                      {kind === 'Live model' ? (
                        <Sparkles size={17} />
                      ) : (
                        <Braces size={17} />
                      )}{' '}
                      {kind === 'Live model'
                        ? 'Model behavior'
                        : 'Deterministic safeguards'}
                    </span>
                    <small>
                      {cases.filter((c) => c.kind === kind && c.passed).length}/
                      {cases.filter((c) => c.kind === kind).length} passed
                    </small>
                  </div>
                  {cases
                    .filter((c) => c.kind === kind)
                    .map((c) => (
                      <details className="eval-case" key={c.id}>
                        <summary>
                          {c.passed ? (
                            <CheckCircle2 size={17} />
                          ) : (
                            <CircleAlert size={17} />
                          )}
                          <span>{c.name}</span>
                          <small>
                            {c.blocked ? 'BLOCKED' : c.passed ? 'PASS' : 'FAIL'}
                          </small>
                        </summary>
                        <div className="eval-details">
                          {c.assertions?.map((a) => (
                            <p key={a.check}>
                              <b>{a.check}</b> · expected{' '}
                              {Array.isArray(a.expected)
                                ? a.expected.join(' / ')
                                : a.expected}
                              ; returned <strong>{a.actual}</strong>
                            </p>
                          ))}
                          {c.error && <p>{c.error}</p>}
                          {c.latencyMs && (
                            <p>
                              Response time: {(c.latencyMs / 1000).toFixed(1)}{' '}
                              seconds.
                            </p>
                          )}
                          {!c.assertions && !c.error && (
                            <p>
                              The validator rejected the invalid input or
                              downgraded an unsupported finding.
                            </p>
                          )}
                        </div>
                      </details>
                    ))}
                </section>
              ))}
            </div>
            <p className="quality-limit">
              <Info size={16} /> One run per synthetic case; this is a
              regression check, not a production accuracy claim. Citation
              validation checks that a quote exists, not whether its
              interpretation is correct.
            </p>
            <p className="quality-date">
              Model: {evaluation.model} · Run:{' '}
              {evaluation.completedAt
                ? new Date(evaluation.completedAt)
                    .toISOString()
                    .slice(0, 16)
                    .replace('T', ' ') + ' UTC'
                : 'pending'}
            </p>
          </TabsContent>
          <TabsContent value="method">
            <div className="method-grid">
              <section className="panel method">
                <div className="eyebrow">THE BUSINESS HYPOTHESIS</div>
                <h2>
                  Fewer back-and-forths.
                  <br />A faster path to first value.
                </h2>
                <p>
                  Sales notes and implementation checklists do not always agree.
                  This prototype explores whether resolving those gaps earlier
                  could reduce onboarding rework.
                </p>
                <p>
                  Self-service onboarding and AI-assisted launches still rely on
                  accurate handoff data. An internal exception workflow could
                  catch missing approvals and conflicting hours before launch.
                  This is a hypothesis to validate in a shadow pilot.
                </p>
                <div className="pilot">
                  <h3>How I’d test the value</h3>
                  <ol>
                    <li>
                      Observe real handoffs; measure handling time and
                      clarification rounds.
                    </li>
                    <li>
                      Run in shadow mode on a reviewed sample. Compare missed
                      blockers with the team’s own assessments.
                    </li>
                    <li>
                      Pilot with a small cohort. Track time to launch, staff
                      effort, overrides, and rework.
                    </li>
                  </ol>
                  <p>
                    No claimed savings or production impact. Continue only if
                    quality and time saved justify the cost.
                  </p>
                </div>
              </section>
              <section className="panel method">
                <div className="eyebrow">THE IMPLEMENTATION</div>
                <h2>
                  AI interprets.
                  <br />
                  Code checks. People decide.
                </h2>
                <div className="architecture">
                  <div>
                    <span>01</span>
                    <section>
                      <h3>Structured extraction</h3>
                      <p>
                        GPT-5 mini reads the supplied texts and returns six
                        checks with exact evidence quotes.
                      </p>
                    </section>
                  </div>
                  <div>
                    <span>02</span>
                    <section>
                      <h3>Evidence validation</h3>
                      <p>
                        Code verifies source IDs and quote matches. Unsupported
                        confirmations are downgraded. Readiness is calculated
                        from the checks.
                      </p>
                    </section>
                  </div>
                  <div>
                    <span>03</span>
                    <section>
                      <h3>Resolution loop</h3>
                      <p>
                        Add a clarification and run the same checks again.
                        Explicitly resolved conflicts clear; missing evidence
                        stays open.
                      </p>
                    </section>
                  </div>
                </div>
                <button
                  className="text-link"
                  onClick={() => setShowRaw(!showRaw)}
                >
                  <Braces size={15} />
                  {showRaw ? 'Hide' : 'Inspect'} current structured output
                </button>
                {showRaw && (
                  <pre className="json-output">
                    {result
                      ? JSON.stringify(result, null, 2)
                      : 'Run an analysis first.'}
                  </pre>
                )}
                <div className="limits">
                  <h3>Deliberately bounded</h3>
                  <p>
                    No CRM connection, real payments, emails, or launches.
                    Drafts are never sent. Source edits are held in this browser
                    tab, not saved to a database. Live analysis sends sample
                    text to OpenAI with response storage disabled. Saved
                    examples keep the walkthrough usable without a new model
                    call. Hand-authored reference examples are labelled
                    separately from actual AI runs.
                  </p>
                </div>
              </section>
            </div>
          </TabsContent>
        </Tabs>
        <footer>
          <span>Launch Readiness Copilot · Applied AI prototype</span>
          <span>Fictional sample data · MIT License</span>
        </footer>
      </div>
      <Dialog
        open={!!evidence}
        onOpenChange={(open) => {
          if (!open) setEvidence(null);
        }}
      >
        <DialogContent className="evidence-modal">
          <DialogTitle>{evidence?.label} — source evidence</DialogTitle>
          <DialogDescription>
            Exact excerpts from the supplied documents. Quote matching is
            verified in code.
          </DialogDescription>
          {evidence?.items.map((e, i) => {
            const source = sources.find((s) => s.id === e.sourceId);
            return (
              <div key={i} className="evidence-excerpt">
                <span className="eyebrow">{source?.title || e.sourceId}</span>
                <blockquote>“{e.quote}”</blockquote>
                <details>
                  <summary>Read full source</summary>
                  <p>{source?.text}</p>
                </details>
              </div>
            );
          })}
        </DialogContent>
      </Dialog>
      <Dialog open={draftOpen} onOpenChange={setDraftOpen}>
        <DialogContent className="draft-modal">
          <DialogTitle>Review the follow-up</DialogTitle>
          <DialogDescription>
            Built from the open checks. Suggested roles are illustrative.
            Nothing is sent.
          </DialogDescription>
          <pre className="draft-text">{draft}</pre>
          <Button onClick={() => void copyDraft()}>
            {copied ? <Check size={16} /> : <Copy size={16} />}{' '}
            {copied ? 'Copied' : 'Copy draft'}
          </Button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
