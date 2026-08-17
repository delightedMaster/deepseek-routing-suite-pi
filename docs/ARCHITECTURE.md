# Architecture

## Runtime flow

```text
session_start
  -> load trusted project config or safe defaults
  -> restore latest dsh-routing-state on active branch

before_agent_start
  -> match current model on every turn
  -> fail open when off/unmatched/error
  -> defer a conversational first turn
  -> classify first real task once: spec/react/weak
  -> append stable route persona to chained Pi system prompt
  -> weak only: add hidden guide after current user message
  -> append non-context state snapshot

tool_call (experimental only)
  -> restore exact active tool set saved before narrowing

session_tree/resume/fork
  -> restore latest snapshot from active branch only

session_shutdown/new
  -> restore temporary tools; new starts with clean state
```

## Modules

- `src/config.ts`: strict JSON parsing and trusted-project loading.
- `src/model-detect.ts`: provider-independent model identity matching.
- `src/router.ts`: source-aligned local classifier, chat, and complexity rules.
- `src/prompts.ts`: MIT upstream personas and bounded guide variants.
- `src/state.ts`: serializable session state and active-branch reconstruction.
- `src/tool-exposure.ts`: isolated experimental tool narrowing/promotion.
- `src/index.ts`: Pi hooks, commands, fail-open boundary, and observability.

There are no runtime dependencies beyond the Pi host and Node standard library.

## State ownership

Global process state consists only of parsed configuration and the live current
session snapshot. Session state is append-only `dsh-routing-state` custom data,
which does not enter LLM context. Turn state (`lastRecords`) is replaced before
each prompt. Temporary tool names are deliberately removed on restore because
they belong to one live registry and are unsafe to carry across reloads.

Configuration mode initializes a new session. A command override updates that
session snapshot. This prevents `/new` from inheriting prior classification or
command state while allowing resume and fork to behave as Pi branches.

## Prompt ordering

Pi builds the user message, invokes `before_agent_start`, then appends returned
custom messages. The guide therefore follows the real user message, matching
the upstream near-field intent. Returned system prompts are chained by Pi.

Default persona application is:

```text
existing Pi system prompt and prior extension changes

## DSH Flash routing persona

static route persona
```

No dynamic value is added to the system prompt. Debug output is UI-only.

## Failure model

Every prompt operation is inside a fail-open boundary. An unrecognized model,
mode `off`, invalid project configuration, missing route, or runtime exception
leaves ordinary Pi behavior. If experimental tools were narrowed, exceptions,
session changes, and shutdown attempt to restore them.

## Strategy boundary

Version 0.1.0 contains one explicit `flash-routing` strategy. Pro is not treated
as Flash and is not auto-enabled. A future Pro strategy should have a separate
model gate and lifecycle because Anchored Minimal modifies a different surface.
