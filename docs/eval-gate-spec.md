# Offline CI Evaluation Gate — Requirements & Constraints

## Objective
Replace the broken starter CI workflow and incomplete offline evaluation script with a deterministic, least-privilege GitHub Actions evaluation gate for `launch-readiness-copilot` before enforcing required status checks on `main`.

## Hard Constraints
1. **Zero live LLM calls or API secrets on `pull_request`:**
   - PR checks must run completely offline with zero network calls to OpenAI and zero repository secrets (fork-safe, deterministic, zero token spend).
   - Optional live-model evaluation must be isolated to manual `workflow_dispatch` behind a protected GitHub Actions environment (never triggered automatically on PRs).
2. **Never mutate git-tracked files during CI:**
   - CI runs must not overwrite tracked `lib/evaluation.json` or `lib/snapshots.json`.
   - Write the machine-readable report to `outputs/offline-eval-report.json` (uploaded as a GitHub Actions artifact with 14-day retention) and render a concise pass/fail Markdown summary to `$GITHUB_STEP_SUMMARY`.
   - Fail the gate if `git status --porcelain` reports any modified tracked files after evaluation.
3. **Brownfield lint isolation:**
   - Do not modify vendored UI components under `components/`.
   - Scope linting to owned application code (`npx oxlint app lib scripts`) and run strict TypeScript checking (`npx tsc --noEmit`).
4. **PR pipeline budget, security, and topology:**
   - Pin Node to `22.x` to satisfy `package.json` `engines` (`>=22.13.0`) and cache npm dependencies.
   - Use least-privilege workflow token permissions (`permissions: contents: read`) and `concurrency` cancellation for superseded PR pushes.
   - Split into a fast-fail job DAG: `static-checks` (typecheck + scoped lint) gating parallel `offline-eval-gate` and `build-check` jobs, keeping total PR wall-clock time under 3 minutes.

## Evaluation Gate Acceptance Criteria
The `offline-eval-gate` job must execute and hard-fail (`exitCode = 1`) on any failure across all three layers:
1. **Deterministic Guardrail Hardening (`verifyFindings` / `validateSources`):**
   - All 6 existing guardrail assertions pass.
   - Close the `conflict` verification loophole in `lib/analysis.ts`: a `conflict` status must require at least 2 **distinct** valid quotes (not the same quote duplicated from a single source), and trivially short quotes (`< 3` trimmed characters) must be rejected as non-verifiable evidence.
2. **Mocked-Transport `analyze()` Contract Replay:**
   - Intercept `globalThis.fetch` to replay deterministic OpenAI Responses API payloads through the real `analyze()` function (valid confirmed/conflict/pending/missing extraction, prompt-injection resistance, cross-location isolation, `insufficient_quota`, HTTP `429`, and non-completed response handling).
3. **Reference Fixture Integrity (`lib/reference-examples.json`):**
   - Verify all 6 saved reference examples (`table`, `juniper`, `fork`, and `-resolved` variants) match the current `lib/demo-data.ts` scenarios and pass `verifyFindings()` with `citationFailures === 0`.

## Proof & Enforcement Before Closing
- Demonstrate on a pull request that a deliberate citation/fixture regression causes `offline-eval-gate` to **fail** with clear diagnostics in Actions logs, `$GITHUB_STEP_SUMMARY`, and the uploaded report artifact, then revert/fix and confirm a clean green run.
- After merging to `main`, create a GitHub **Ruleset** on `main` requiring `static-checks`, `offline-eval-gate`, and `build-check` with strict up-to-date branch enforcement, and export the Ruleset JSON.
