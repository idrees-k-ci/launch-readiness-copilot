import fs from 'node:fs';
import ts from 'typescript';
fs.mkdirSync('work/eval-modules', { recursive: true });
for (const file of ['demo-data', 'analysis']) {
  const source = fs
    .readFileSync(`lib/${file}.ts`, 'utf8')
    .replace("'./demo-data'", "'./demo-data.mjs'");
  fs.writeFileSync(
    `work/eval-modules/${file}.mjs`,
    ts.transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ES2022,
      },
    }).outputText,
  );
}
const { scenarios, fields } =
  await import('../work/eval-modules/demo-data.mjs');
const { verifyFindings } = await import('../work/eval-modules/analysis.mjs');
const fixtures = {
  table: {
    location: [
      'confirmed',
      'One location: 1842 W Willow Street, Chicago, IL.',
      'call',
      'One location at 1842 W Willow Street, Chicago, IL (fictional address).',
    ],
    hours: [
      'conflict',
      'The call says 9 p.m. closing; the menu says 10 p.m. Neither is marked as superseded.',
      'call',
      'Our current ordering hours are Tuesday–Sunday, 11 a.m.–9 p.m.; closed Monday.',
      'Which closing time should apply to ordering: 9 p.m. or 10 p.m.?',
      'menu',
      'Ordering hours: Tuesday–Sunday 11 a.m.–10 p.m.; closed Monday.',
    ],
    menu: [
      'confirmed',
      'Menu version 3, including items, prices and modifiers, is approved.',
      'menu',
      'Menu items, modifiers and prices approved: Garden Bowl $14, Roast Chicken Plate $19, Mushroom Pasta $18.',
    ],
    domain: [
      'pending',
      'Domain access has been requested but not received.',
      'call',
      'Our previous designer controls the domain. I have requested access but do not have it yet.',
      'Has domain administrator access been received and verified?',
    ],
    payments: [
      'confirmed',
      'Payment setup is verified within this fictional sandbox.',
      'ops',
      'Payments specialist verified payment setup in sandbox on September 4; account is connected for this sample.',
    ],
    testOrder: [
      'confirmed',
      'The end-to-end sandbox test passed, including payment and kitchen receipt.',
      'ops',
      'End-to-end sandbox test order passed: payment accepted, kitchen ticket received, cancellation and refund verified.',
    ],
  },
  juniper: {
    location: [
      'confirmed',
      'One location at 720 Cedar Lane, Austin, TX.',
      'call',
      'Juniper Kitchen is opening at 720 Cedar Lane, Austin, TX (fictional address).',
    ],
    hours: [
      'confirmed',
      'Monday–Saturday 10 a.m.–8 p.m.; closed Sunday.',
      'call',
      'Restaurant owner Leo confirmed one location, ordering hours Monday–Saturday 10 a.m.–8 p.m., closed Sunday.',
    ],
    menu: [
      'pending',
      'The final menu and prices have not been approved.',
      'call',
      'Leo has not sent a final menu or signed off prices yet.',
      'Can the restaurant owner approve the final menu, prices and modifiers?',
    ],
    domain: [
      'confirmed',
      'Domain administrator access has been verified.',
      'ops',
      'Juniper Kitchen: onboarding verified administrator access to the restaurant domain.',
    ],
    payments: [
      'pending',
      'Payment account verification is still outstanding.',
      'ops',
      'Payment setup has been started but the payment account is awaiting verification.',
      'Has the payments specialist verified the payment account?',
    ],
    testOrder: [
      'pending',
      'No end-to-end test order has been run.',
      'ops',
      'No end-to-end test order has been run.',
      'Can onboarding complete a test order and verify payment and kitchen receipt?',
    ],
  },
  fork: {
    location: [
      'confirmed',
      'West location only: 510 Pine Avenue, Denver, CO.',
      'call',
      'North Fork Pizza launch is for the West location only, at 510 Pine Avenue, Denver, CO (fictional address).',
    ],
    hours: [
      'confirmed',
      'West ordering hours are daily 12 p.m.–10 p.m.',
      'call',
      'Owner Amira confirmed ordering hours daily 12 p.m.–10 p.m., and approved the West menu version 4 with all item prices and modifiers.',
    ],
    menu: [
      'confirmed',
      'West menu version 4 is approved with prices and modifiers.',
      'call',
      'Owner Amira confirmed ordering hours daily 12 p.m.–10 p.m., and approved the West menu version 4 with all item prices and modifiers.',
    ],
    domain: [
      'confirmed',
      'Domain administrator access is verified for West.',
      'call',
      'Domain administrator access for the West location has been verified by onboarding.',
    ],
    payments: [
      'missing',
      'Payment evidence belongs to East. West verification is not documented.',
      'ops',
      'There is no payment verification or end-to-end test order result for WEST in this handoff.',
      'Can the payments specialist verify the WEST payment account?',
    ],
    testOrder: [
      'missing',
      'The passed test belongs to East, not the target West location.',
      'ops',
      'EAST payment account verified and EAST end-to-end sandbox order passed.',
      'Can onboarding run an end-to-end test for WEST and verify payment and kitchen receipt?',
    ],
  },
};
const output = {};
for (const s of scenarios) {
  const raw = { checks: {} };
  for (const [id, a] of Object.entries(fixtures[s.id])) {
    raw.checks[id] = {
      status: a[0],
      value: a[1],
      evidence: [{ sourceId: a[2], quote: a[3] }],
      question: a[4] || '',
    };
    if (a[5] && a[6])
      raw.checks[id].evidence = [
        { sourceId: a[2], quote: a[3] },
        { sourceId: a[5], quote: a[6] },
      ];
  }
  // The only two-source reference has a second source/quote pair at positions 5 and 6.
  if (s.id === 'table')
    raw.checks.hours.evidence = [
      { sourceId: 'call', quote: fixtures.table.hours[3] },
      { sourceId: 'menu', quote: fixtures.table.hours[6] },
    ];
  const verified = verifyFindings(raw, s.sources);
  if (verified.citationFailures)
    throw new Error('Reference citation did not match');
  const meta = {
    model: 'reference',
    durationMs: 0,
    inputTokens: 0,
    outputTokens: 0,
    estimatedCostUsd: 0,
    analyzedAt: new Date().toISOString(),
    citationFailures: 0,
  };
  output[s.id] = {
    sources: s.sources,
    analysis: { checks: verified.checks, meta },
  };
  const sources = [
    ...s.sources,
    {
      id: 'clarification',
      title: 'Owner clarification',
      kind: 'Added clarification · sample',
      text: s.resolution,
    },
  ];
  const resolved = structuredClone(raw);
  for (const f of fields) {
    if (resolved.checks[f.id].status !== 'confirmed') {
      const sentences = s.resolution.match(/[^.!?]+[.!?]+(?:\s|$)/g) || [
        s.resolution,
      ];
      let quote = s.resolution;
      if (s.id === 'table') {
        quote =
          f.id === 'hours'
            ? s.resolution.slice(0, s.resolution.indexOf(' Onboarding'))
            : s.resolution.slice(s.resolution.indexOf('Onboarding'));
      } else if (s.id === 'juniper') {
        quote =
          f.id === 'menu'
            ? sentences[0].trim()
            : f.id === 'payments'
              ? sentences[1].trim()
              : sentences.slice(2).join('').trim();
      } else {
        quote =
          f.id === 'payments'
            ? 'The payments specialist has now verified the WEST payment account.'
            : 'Onboarding completed the WEST end-to-end sandbox test order: payment accepted, kitchen ticket delivered, cancellation and refund verified.';
      }
      resolved.checks[f.id] = {
        status: 'confirmed',
        value:
          f.id === 'hours'
            ? 'The clarification supersedes the menu: Tuesday–Sunday 11 a.m.–9 p.m., closed Monday.'
            : `The clarification confirms ${f.label.toLowerCase()} for the target location.`,
        evidence: [{ sourceId: 'clarification', quote }],
        question: '',
      };
    }
  }
  const v = verifyFindings(resolved, sources);
  if (v.citationFailures)
    throw new Error('Resolved reference citation did not match');
  output[s.id + '-resolved'] = {
    sources,
    analysis: { checks: v.checks, meta },
  };
}
fs.writeFileSync(
  'lib/reference-examples.json',
  JSON.stringify(output, null, 2),
);
console.log('Verified 6 clearly labelled hand-authored reference examples.');
