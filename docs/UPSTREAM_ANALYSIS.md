# Upstream Analysis

Research date: 2026-08-17. This report separates executable behavior from
upstream interpretation. It does not treat reasoning-text markers or claims of
a hidden mode as evidence of model internals.

## Revisions studied

| Repository | Revision | Role |
|---|---|---|
| `yjh051108/dsh-routing-suite` | `a09eb0ade28e6ec3b8e5eb22985a14f6bfa1fbe5` | Aggregator |
| `yjh051108/dsh-router-standard` | `f9667f72d45e743f1683f36420ce34c2027fe7b2` | Preset, router, probes, reports |
| suite-pinned router submodule | `eff787e95132d6c7104214542104a84d656b497e` | Version selected by aggregator |
| `yjh051108/dsh-mode-boost` | `a9a666a6ec83ae72c6f683300384554e41131880` (`v0.1.0`) | Flash-oriented runtime behavior |
| `yjh051108/dsh-super-injector` | `f4ef59fb31439225abefe45d6e793235a2a9d5e0` | DSH installation/runtime tooling |

The GitHub archive of each `main` branch and GitHub API commit metadata were
read. Direct `git clone` was unavailable due a local network timeout. The
mode-boost package reports version `0.1.0`; its README says behavior version
`v0.1.1`, so documentation and package metadata are inconsistent. This port
keys claims to source revision, not that prose version.

## Source locations

Paths below are relative to their named upstream repository.

- Router primitives and prompt text:
  `dsh-router-standard/preset/router-standard/router-core.mjs`
- Preset lifecycle and injection:
  `dsh-router-standard/preset/router-standard/router-bootstrap-v1.mjs`
- DSH composition and tool catalog:
  `dsh-router-standard/preset/router-standard/agent.cordis.yml`
- Stable mode-boost primitives and exact texts: `dsh-mode-boost/lib/core.js`
- Stable mode-boost lifecycle: `dsh-mode-boost/lib/index.js`
- Tests: `dsh-router-standard/router.test.mjs`
- Experiment details: `dsh-router-standard/docs/experiments.md` and `probe/`
- Theory correction: `dsh-router-standard/docs/statement.md`

## Executable Flash architecture

The suite contains two related but distinct runtime routes.

1. The default `router-standard` preset uses an interface-restoration first
   turn: one neutral system sentence plus shell and `str_replace_editor`. It
   exposes the full catalog after the first durable tool call. Its near-field
   guidance is active only when classification yields `weak`.
2. The independently installable `mode-boost` attaches to ordinary Standard
   sessions. It replaces only a persona section, narrows first-turn tools,
   promotes after a durable tool call, and injects revised near-field guidance.
   It stands down for chat, another router, and some specialized personas.

The Pi port takes the second route as its stable Flash strategy because it is
the upstream component containing deep-persona, fresh-task boost, and
depth-adaptive dispatch. Destructive system replacement and tool narrowing are
separate experimental controls.

## What Flash is actually modified by mode-boost

| Surface | Source fact |
|---|---|
| System/persona | Persona section is replaced during prompt assembly. Other sections are retained. |
| User-adjacent context | A plugin-authored `user` inbox item follows each real user message in a `weak` session. |
| Classification | Deterministic source-code keyword counts; no classifier model request. |
| Routing state | First real user message determines session mode unless an in-memory override exists. |
| Tool availability | In full mode only, first-turn catalog is filtered by band and restored after a durable tool call. |
| Tool schema/descriptions | Not rewritten. Filtering changes which schemas are sent. |
| Provider payload | Not directly rewritten. |
| Reasoning effort | Experiments use `max`, but plugin source does not set it. |
| Post-tool guidance | No special message is injected as a consequence of a tool result. Promotion is based on existence of a durable tool-call event. |
| Review/anti-drift | Static Flash weak persona asks for brief session review, continuation, no repeated work, no environment checks, and no exhaustive scans. |
| Convergence | Static deep-first/produce anchor plus simple-task commit guidance. |
| Decision closure | Added by mode-boost only for non-Flash complex guidance. |
| Cache behavior | Static persona and a small set of fixed guide strings; activity logging is outside model context. |

There is no timestamp, random value, activity log, or classification result in
the prompt text itself. DSH uses random IDs only as message identifiers.

## Persona mechanism

The code has four bands:

- `spec`: neutral software-engineer sentence.
- `transition` (displayed as `mixed`): neutral plus direct editing/verification.
- `react`: hands-on produce/verify/fix persona with ceremony suppression.
- `weak`: model-specific internal routing. Flash uses a neutral assistant,
  build/fix classification instruction, session recall/anti-repeat guidance,
  anti-environment-scan guidance, and deep-first/produce convergence.

The mode-boost source does not define a symbol named `w7`; `w7` is the label
used by comments and experiment prose for the Flash weak persona family. The
shipped source text is authoritative. MIT permits reuse with attribution; this
port keeps the behavioral clauses but independently organizes the code.

## Classifier and routing states

Classification is local and synchronous:

1. Count Chinese and English build/create/implement keyword matches.
2. Count fix/debug/refactor/review keyword matches.
3. More build hits gives numeric mode `1` (`react`).
4. More fix hits gives numeric mode `0` (`spec`).
5. A tie or no evidence gives `weak`.

Numeric overrides quantize as `spec` below `0.2`, `transition` from `0.2` to
below `0.5`, and `react` from `0.5`. `weak` is a distinct string state. The
mixed band is available only by explicit override, never returned by the
classifier.

```text
first real user message
        |
        +-- conversational short text --> stand down
        |
        +-- build hits > fix hits ------> react
        +-- fix hits > build hits ------> spec
        +-- tie/no hits ----------------> weak
                                           |
                every real user message ---+--> near-field guide
                                                 rounds 1-2: base
                                                 rounds 3+: fresh-task boost
                                                 simple: commit tail
                                                 complex: directed deep tail
                                                 Flash: no closure tail

full-mode first request -- first durable tool call --> full tool catalog
explicit override ------ next prompt assembly ------> selected band
```

The upstream mode remains tied to the first session message. Later messages do
not rerun the code classifier. In `weak`, guide text asks the model to classify
each task; from round three it explicitly rejects carry-over from prior tasks.

## Injection timing and reinforcement

- Persona transformation occurs whenever DSH assembles a prompt, but the text
  remains stable for a fixed mode.
- Near-field guidance is appended immediately after each real user event, only
  for `weak`; plugin-generated messages are excluded.
- Rounds 1-2 use base classification wording.
- Rounds 3+ use fresh-task/anti-dilution wording.
- Simple tasks receive deep-then-commit wording.
- Complex tasks receive directed architecture/edge/integration exploration and
  an information-complete stop condition.
- Flash omits the separate decision-closure sentence; upstream measured it as
  neutral for Flash.

There is no periodic timer, no token-count reinjection, and no post-tool
reinforcement. Calling all guidance "reinforcement" is convenient, but the
source trigger is specifically a real user message.

## State and persistence

Router classification is reconstructed from durable session events, so it can
survive DSH resume/reload. Explicit overrides, agent handles, chat/guide-only
sets, and guidance deduplication maps are process memory. Thus the README's
broad persistence language is stronger than the implementation for overrides.
New DSH sessions have new IDs and cannot inherit classification through these
maps.

Pi will persist an explicit state snapshot as a non-context custom entry and
reconstruct only from the active branch. New sessions start clean; forks inherit
only state present at the fork point. Model selection is reevaluated per turn.

## Tools and provider behavior

Upstream first-turn tool filtering is real. In mode-boost, `spec` is read-first,
`transition` is the union, and both `weak` and `react` are write-first. The
router-standard preset differs: its `weak` interface-restoration route is shell
plus `str_replace_editor`. Mode-boost promotes to all tools after a tool call.

Pi's tools and schemas differ from DSH's. Removing arbitrary extension/MCP
tools can break a Pi session and invalidate cache prefixes. Therefore dynamic
tool exposure is implemented only behind an experimental flag, saves the exact
active set, and restores it after the first tool call. The default never removes
Pi tools.

No upstream stable code changes temperature, endpoint, authentication,
reasoning effort, request body, or headers. Pi's `before_provider_request` is
used for safe observation only when debug is enabled; payload rewrite remains
an explicit no-op experimental placeholder rather than invented behavior.

## Cache implications

Appending a fixed persona to Pi's existing system prompt preserves Pi project
rules and keeps the prefix stable across turns. Dynamic near-field text occurs
after the real user message. The guide has only a bounded set of variants. No
debug content enters context. Experimental tool filtering changes schemas and
can reduce cache hits; it is disabled by default.

## Source facts versus claims

Source facts are the classifier, band thresholds, exact event conditions,
persona transformation, tool filtering/promotion, guide dispatch, and state
containers described above.

Author experiment conclusions include reported routing/convergence percentages,
depth economics, and claims that specific wording improves Flash. Most runs use
`n=2`; the upstream report itself records regressions on related-task read
continuity and earlier contradictory related-chain results. These are useful
hypotheses, not a substitute for Pi A/B results.

Community/theory claims about dual attractors, official training intent,
"God mode", hidden experts, or reasoning pronouns are not implementation facts.
Upstream's `docs/statement.md` explicitly retracts its strong causal theory
while retaining measurements and code. This port makes no such model-internal
claim.

## Pi 0.84.2 API mapping

The installed Pi version and type definitions were checked at development time.

| DSH behavior | Upstream location | Pi hook/API | Fidelity | Notes |
|---|---|---|---|---|
| Flash model gate | `core.js:isFlashModel` | `ctx.model.provider/id/name` | High | Supports configured patterns and force mode; not endpoint-specific. |
| Code classifier | `core.js:classifyTask` | `before_agent_start.event.prompt` | Exact | No extra model call. |
| Session route | `core.js:sessionMode` | custom session entry + active-branch restore | High | Explicit state is more durable than upstream in-memory override. |
| Persona injection | `index.js` prompt assembly | `before_agent_start.systemPrompt` | Approximate | Pi exposes a monolithic prompt, not named persona sections; append preserves all Pi rules. |
| Near-field guide | `index.js session/event` | `before_agent_start.message` | High | Persistent custom context message follows the submitted prompt. |
| Fresh-task boost | `core.js:guideFor` | guide builder | Exact | Same round threshold and semantics. |
| Complexity dispatch | `core.js:isComplexTask` | guide builder | Exact | Same length/keyword heuristic. |
| Flash closure omission | `core.js:guideFor` | guide builder | Exact | No closure suffix for Flash. |
| First-turn tool filter | `index.js` assembly | `setActiveTools`, `tool_call` | Approximate | DSH/Pi catalogs differ; experimental and off by default. |
| Promotion after tool call | `index.js` durable event test | `tool_call` + `setActiveTools` | High | Pi activation applies before the following provider request. |
| Status/mode tools | `index.js registerTools` | slash command | High | User-facing command avoids adding schemas/tokens by default. |
| Debug activity log | `index.js:log` | UI notice + non-context inspect state | High | No sensitive prompt or payload is logged. |
| Provider rewrite | absent | `before_provider_request` | Unsupported | No stable upstream behavior to port; default does nothing. |
| Reasoning effort | probe-only | `thinking_level_select` observation | Unsupported | Plugin must not silently change the user's setting. |
| Isolated mode subagent | `dev_mode_subagent` | none in MVP | Unsupported | Would require an extra provider call and credentials; not core automatic routing. |

## Existing Pi ecosystem

- `pi-deepseek-anchor` targets the Pro minimal-anchor route, not Flash
  mode-boost.
- `pi-reasonix` is a reasoning/provider-oriented project, not a source-faithful
  port of this classifier/state machine.
- `pi-deepseek-cache` addresses cache accounting/behavior, not routing.
- `@bacnh85/pi-deepseek-tools` provides tools, not this routing mechanism.

No complete active Pi port of `dsh-mode-boost` was found in the searches run on
2026-08-17. These projects are compatibility considerations, not implementation
bases.

## License conclusion

`dsh-router-standard` and `dsh-mode-boost` are MIT licensed. The former's
NOTICE also attributes portions to DeepSeek Harness Standard,
`xiaobright/dsh-anchored-standard`, and `xiaobright/modeltest`, all reported as
MIT. This project includes MIT attribution in `NOTICE` and does not distribute
the downloaded research snapshots.
