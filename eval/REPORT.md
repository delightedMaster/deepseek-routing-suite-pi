# Evaluation Report

Date: 2026-08-17. Target: Pi 0.84.2 and
`deepseek/deepseek-v4-flash`, thinking level `max`.

## Status

The extension mechanics are verified, but a complete repeated Control versus
Plugin result is not available. No model-quality improvement claim is made.

Completed checks:

- DeepSeek provider authentication readiness was confirmed without printing a
  credential.
- Pi's model catalog contained `deepseek-v4-flash` and `deepseek-v4-pro`.
- A real no-tool V4 Flash request completed and returned the requested output.
- A real Pi process loaded `src/index.ts`; the JSON event stream included a
  non-context `dsh-routing-state` entry and a normal model response.
- Fourteen deterministic unit/integration tests passed.
- TypeScript strict checking passed.
- npm dependency audit reported zero known vulnerabilities at test time.

A coding-case attempt exceeded the runner time limit before producing a usable
paired sample in this harness. That sample was discarded. It is not counted as
a Control loss or Plugin loss. Raw provider event files and local work paths are
not committed.

## Repeatable protocol

`eval/run-ab.ts` copies each fixture to an isolated work directory, then runs:

- Control: Pi with `--no-extensions`.
- Plugin: Pi with `--no-extensions --extension src/index.ts`.

Both arms fix model, thinking level, prompt, tools, disabled skills/context
resources, and verification command. The default is two repetitions per arm.
Each process has a configurable hard timeout.

```bash
npm run eval -- --repeat 2 --timeout-ms 600000
```

Run from a normal terminal with Pi authentication already configured. Results
are written under ignored `eval/results/`. Review prompts and fixtures before
sending them to any provider.

## Task set

| Case | Category | External verification |
|---|---|---|
| `bug-hunting` | Multiple concrete bugs | Node tests for three functions |
| `feature` | Multi-behavior persistence feature | absent-file, round-trip, next-ID tests |
| `refactor` | Behavior-preserving duplication removal | existing invoice outputs |
| `ambiguous` | Underspecified production hardening | URL-safe Unicode slug tests |
| `long-loop` | Parse/normalize/aggregate/write pipeline | quoted CSV and deterministic JSON tests |

The refactor fixture starts green; success requires preserving it. The other
fixtures start red by design.

## Metrics

The runner records task success, verification status, tool calls, final
assistant input/output/cache-read tokens, request count, wall time, exit code,
and timeout status. False positives and human score remain `null` until a human
reviewer supplies them.

| Metric | Control | Plugin |
|---|---:|---:|
| Task success | N/A | N/A |
| Tests passed | N/A | N/A |
| Tool calls | N/A | N/A |
| Input tokens | N/A | N/A |
| Output tokens | N/A | N/A |
| Total requests | N/A | N/A |
| Time | N/A | N/A |
| Cache-read tokens | N/A | N/A |
| False positives | N/A | N/A |
| Human score | N/A | N/A |

N/A is intentional until at least two valid paired runs per case complete.
Reasoning pronouns, confidence, answer length, and self-reported mode are not
success criteria.

## Acceptance before efficacy claims

1. Complete at least two paired runs for all five cases.
2. Inspect every diff and independently verify tests.
3. Record false positives for bug hunting and a blinded human score.
4. Compare medians and per-case paired outcomes, not one aggregate anecdote.
5. Report timeouts and provider errors separately from task failures.
6. Re-run on a clean real repository not used to author the extension.
