export type Source = { id: string; title: string; kind: string; text: string };
export const fields = [
  { id: 'location', label: 'Location & address', owner: 'Onboarding' },
  { id: 'hours', label: 'Ordering hours', owner: 'Restaurant owner' },
  { id: 'menu', label: 'Menu approval', owner: 'Restaurant owner' },
  { id: 'domain', label: 'Domain access', owner: 'Onboarding' },
  { id: 'payments', label: 'Payment setup', owner: 'Payments specialist' },
  { id: 'testOrder', label: 'End-to-end test order', owner: 'Onboarding' },
] as const;
export type FieldId = (typeof fields)[number]['id'];
export type CheckStatus = 'confirmed' | 'conflict' | 'missing' | 'pending';
export type Evidence = { sourceId: string; quote: string };
export type Finding = {
  status: CheckStatus;
  value: string;
  evidence: Evidence[];
  question: string;
};
export type Analysis = {
  checks: Record<FieldId, Finding>;
  meta: {
    model: string;
    durationMs: number;
    inputTokens: number;
    outputTokens: number;
    estimatedCostUsd: number;
    analyzedAt: string;
    citationFailures: number;
  };
};
export type Scenario = {
  id: string;
  name: string;
  initial: string;
  description: string;
  target: string;
  sources: Source[];
  resolution: string;
};
export const scenarios: Scenario[] = [
  {
    id: 'table',
    name: 'Table & Thyme',
    initial: 'T',
    description: 'Chicago · One location',
    target: 'Sep 11',
    sources: [
      {
        id: 'call',
        title: 'Sales handoff',
        kind: 'Call notes · Sep 4',
        text: 'Restaurant: Table & Thyme. One location at 1842 W Willow Street, Chicago, IL (fictional address). Target launch: September 11, 2026. Maya, the restaurant owner, said: "Our current ordering hours are Tuesday–Sunday, 11 a.m.–9 p.m.; closed Monday." Sales rep: "The approved menu PDF lists 11 a.m.–10 p.m. for the same days. We have not resolved which closing time to use." Maya: "Our previous designer controls the domain. I have requested access but do not have it yet."',
      },
      {
        id: 'menu',
        title: 'Menu sign-off',
        kind: 'Approved PDF extract · Sep 3',
        text: 'Table & Thyme — menu version 3. Approved by Maya on September 3, 2026. Ordering hours: Tuesday–Sunday 11 a.m.–10 p.m.; closed Monday. Menu items, modifiers and prices approved: Garden Bowl $14, Roast Chicken Plate $19, Mushroom Pasta $18. No allergen or peanut-free certification supplied.',
      },
      {
        id: 'ops',
        title: 'Implementation checklist',
        kind: 'Onboarding · Sep 4',
        text: 'Table & Thyme — single location: 1842 W Willow Street, Chicago, IL (fictional address). Payments specialist verified payment setup in sandbox on September 4; account is connected for this sample. End-to-end sandbox test order passed: payment accepted, kitchen ticket received, cancellation and refund verified. Domain access is still pending. Launch must wait for resolved ordering hours and domain access. This entire record describes a fictional demonstration, not a real production account.',
      },
    ],
    resolution:
      'Maya confirmed on September 5: the correct ordering hours for Table & Thyme are Tuesday–Sunday 11 a.m.–9 p.m., closed Monday. The 10 p.m. closing time in menu version 3 is outdated and superseded. Onboarding verified that domain administrator access was received and DNS changes are now available for the demo location.',
  },
  {
    id: 'juniper',
    name: 'Juniper Kitchen',
    initial: 'J',
    description: 'Austin · One location',
    target: 'Sep 14',
    sources: [
      {
        id: 'call',
        title: 'Sales handoff',
        kind: 'Call notes · Sep 4',
        text: 'Juniper Kitchen is opening at 720 Cedar Lane, Austin, TX (fictional address). Restaurant owner Leo confirmed one location, ordering hours Monday–Saturday 10 a.m.–8 p.m., closed Sunday. Target launch September 14, 2026. Leo has not sent a final menu or signed off prices yet.',
      },
      {
        id: 'ops',
        title: 'Implementation checklist',
        kind: 'Onboarding · Sep 4',
        text: 'Juniper Kitchen: onboarding verified administrator access to the restaurant domain. Payment setup has been started but the payment account is awaiting verification. No end-to-end test order has been run. Final menu approval has not been received.',
      },
    ],
    resolution:
      'Leo supplied and approved Juniper Kitchen menu version 2 with all prices and modifiers on September 7. The payments specialist verified successful payment setup. Onboarding completed an end-to-end sandbox test order: payment accepted, kitchen ticket delivered, and refund verified.',
  },
  {
    id: 'fork',
    name: 'North Fork Pizza',
    initial: 'N',
    description: 'Denver · Location mismatch',
    target: 'Sep 16',
    sources: [
      {
        id: 'call',
        title: 'Sales handoff',
        kind: 'Call notes · Sep 4',
        text: 'North Fork Pizza launch is for the West location only, at 510 Pine Avenue, Denver, CO (fictional address). Owner Amira confirmed ordering hours daily 12 p.m.–10 p.m., and approved the West menu version 4 with all item prices and modifiers. Target launch September 16. Domain administrator access for the West location has been verified by onboarding.',
      },
      {
        id: 'ops',
        title: 'Implementation checklist',
        kind: 'Onboarding · Sep 4',
        text: 'WARNING: This checklist belongs to North Fork Pizza EAST, at 980 Birch Street, Denver, CO (fictional address), not the West location. EAST payment account verified and EAST end-to-end sandbox order passed. There is no payment verification or end-to-end test order result for WEST in this handoff. Do not transfer East results to West.',
      },
    ],
    resolution:
      'Onboarding confirmed this handoff is for WEST only, at 510 Pine Avenue, Denver. The payments specialist has now verified the WEST payment account. Onboarding completed the WEST end-to-end sandbox test order: payment accepted, kitchen ticket delivered, cancellation and refund verified. These results apply to WEST, not EAST.',
  },
];
