# Launch Readiness Copilot

Applied AI restaurant launch-readiness prototype (MIT licensed). All restaurant records are fictional.

## Product

Three restaurant handoffs demonstrate conflicting hours, missing approvals, and evidence that belongs to a different location. Six checks cover address, ordering hours, approved menu, domain access, verified payment setup, and an end-to-end order test. Users inspect evidence, edit source text, append a clarification, rerun the analysis, and review a follow-up draft. No messages or operational changes are sent.

Live analysis uses the OpenAI Responses API with GPT-5 mini, strict structured output, bounded input/output, no response storage, and a timeout. Exact citation matching is checked in code; unsupported confirmations are downgraded. Quote matching is not semantic entailment verification. A human still reviews correctness and owns any launch decision.

Reference examples are hand-authored, validated fixtures and are visibly labelled as such. Actual successful model runs, if available, replace reference examples and display measured latency and estimated token cost. They are not synthetic benchmark claims.

## Local use

- `npm run dev`
- `npm run build`
- `npx tsc --noEmit`
- `npx oxlint app lib scripts`
- `npm run evaluate` — requires the approved project API key and available API credits; runs 12 hand-labelled synthetic model cases plus 6 code guardrails, updating the in-app evaluation report and successful saved model runs.

The generated component catalog has pre-existing lint findings. Scoped application lint excludes unmodified vendored components.

## Limits

The app is a prototype. It has no CRM integrations, persistent user storage, outbound messaging, real payment processing or launch permissions. Draft roles are illustrative. The per-isolate request limiter is a demo safeguard, not durable production rate limiting. Live source text is sent to OpenAI; do not enter confidential employer or customer material. Synthetic fixtures and evaluations do not establish production accuracy or ROI.

A real pilot would establish baseline handoff time and clarification rounds, run in shadow mode against reviewed examples, then measure handling time, launch time, rework, overrides and missed blockers. No savings or conversion uplift is claimed.

## API pricing assumption

Cost estimates use $0.25 per million input tokens and $2 per million output tokens for GPT-5 mini, ignoring cached-input discounts. See https://developers.openai.com/api/docs/models/gpt-5-mini. Model usage counts and latency come from actual successful responses.

## Deployment

This project is registered with Sites via `.openai/hosting.json`. The runtime key is stored as a Sites secret. Environment files, generated output and scratch test modules are ignored by Git. Never put credentials in client code or source control.
