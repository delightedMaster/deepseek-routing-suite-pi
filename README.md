# Pi DeepSeek Routing Suite

[English](README.md) | [简体中文](README.zh-CN.md)

A Pi-native TypeScript extension that ports the executable DeepSeek V4 Flash
routing and mode-boost behavior studied in `yjh051108/dsh-routing-suite` and
`yjh051108/dsh-mode-boost`.

This is behavioral steering and harness optimization. It is not an official
DeepSeek project and does not claim that a hidden or officially confirmed
"God Mode" exists. See [Upstream Analysis](docs/UPSTREAM_ANALYSIS.md) for the
source audit and theory correction.

## Behavior

In `auto` mode the extension activates only for configured Flash model IDs or
names. It then:

- classifies the first non-conversational task locally as `spec`, `react`, or
  `weak`, with no extra model request;
- appends the corresponding stable persona without replacing Pi's system
  prompt, project rules, skills, or context files;
- in `weak`, adds one hidden near-field routing message after each user prompt;
- switches to fresh-task wording from round three;
- dispatches simple tasks to commit guidance and complex tasks to directed deep
  guidance;
- persists route state in Pi session custom entries and restores only the active
  branch;
- exposes status, inspection, mode, and debug commands.

By default it does not remove tools, alter tool schemas, set thinking effort,
rewrite provider payloads, change endpoints, or make additional network calls.

## Requirements

- Node.js 22.19 or later, matching Pi 0.84.2's current requirement
- Pi Coding Agent 0.84.2 or a compatible release
- A configured model/provider selected by the user

## Install

No installation is performed by this repository itself.

Load a clone directly while developing:

```bash
pi -e ./src/index.ts
```

Install directly from this GitHub repository:

```bash
pi install git:github.com/delightedMaster/deepseek-routing-suite-pi
```

After an npm release:

```bash
pi install npm:pi-deepseek-routing-suite
```

The package name was unclaimed when checked during development, but this project
has not been published. Public publishing remains a separate explicit action.

## Commands

```text
/dsh-flash on
/dsh-flash off
/dsh-flash auto
/dsh-flash status
/dsh-flash inspect
/dsh-flash debug on
/dsh-flash debug off
```

`auto` is the default. `on` enables the behavior for renamed relay models.
`off` returns the session to ordinary Pi. `inspect` shows short summaries of
only the latest additions made by this extension; it never displays provider
credentials or the full user context.

Changing mode affects later turns in the current session and is stored in that
session. `/new` starts clean. Resume and fork restore state from the active Pi
branch. A model switch is reevaluated on every prompt.

## Configuration

Copy `dsh-routing.example.json` to `.pi/dsh-routing.json` in a trusted project
and edit it:

```json
{
  "mode": "auto",
  "strategy": "flash-routing",
  "modelPatterns": [
    "deepseek-v4-flash",
    "deepseek-flash",
    "my-relay/deepseek-v4-*"
  ],
  "debug": false,
  "experimental": {
    "providerPayloadRewrite": false,
    "dynamicToolExposure": false,
    "aggressiveReinforcement": false
  }
}
```

Pi must trust the project before the extension reads this project-local file.
Invalid configuration fails open to safe defaults and emits a warning.

For a renamed OpenAI-compatible relay model, either use `/dsh-flash on` or set:

```json
{
  "forceModelFamily": "deepseek-v4-flash"
}
```

The extension never changes the provider, base URL, API key, headers, or auth.
Model matching considers provider/model identity, model ID, and display name.
Patterns support `*` wildcards.

## Experimental options

`dynamicToolExposure` reproduces the upstream first-turn filtering idea using
Pi's active-tool API, then restores the exact saved tool set after the first
tool call. It is off because DSH and Pi tool catalogs differ, third-party/MCP
tools may be essential, and changing schemas can reduce cache hits.

`providerPayloadRewrite` and `aggressiveReinforcement` are reserved compatibility
switches. Version 0.1.0 deliberately performs no payload rewrite or extra
reinforcement because the stable upstream Flash code does not support either.
Enabling them does not silently invent behavior; debug reports the no-op.

## Cache behavior

The persona text is static for a route and appended to Pi's stable system
prompt. Near-field guidance has a bounded set of fixed variants and is placed
after the real user message. No timestamp, UUID, debug log, classification
score, or activity data enters model context. Experimental tool filtering can
change the tool-schema prefix and is therefore disabled by default.

## Compatibility and permissions

Pi extensions execute with the user's local process permissions. This extension:

- reads only the trusted project's optional `.pi/dsh-routing.json`;
- stores sanitized routing snapshots in the current Pi session without the
  transient active-tool list;
- does not upload files, add telemetry, collect credentials, or write activity
  logs;
- does not make independent network requests;
- chains the supplied system prompt instead of replacing `SYSTEM.md`,
  `AGENTS.md`, skills, or another extension's earlier transformation;
- leaves all tools active by default.

Extensions that also append system text should chain correctly. Another routing
extension may still create conflicting behavioral instructions; disable one of
them. The port cannot detect DSH-specific router tool names reliably in Pi.

## Development and tests

```bash
npm install
npm run check
npm test
npm run pack:check
```

The test suite covers classification, prompts, model matching, configuration,
active-branch state restore, experimental tool restoration, non-Flash no-op,
chat deferral, commands, and a simulated Pi lifecycle.

The repeatable Flash A/B harness is:

```bash
npm run eval -- --repeat 2
npm run eval -- --case bug-hunting --arm control,plugin --repeat 2
```

It runs isolated fixture copies with the same `deepseek/deepseek-v4-flash`
model and `max` thinking level. Raw results are private/local under
`eval/results/` and are gitignored because provider events can contain prompts,
local paths, and session identifiers. Read [Eval Report](eval/REPORT.md) before
interpreting results.

## Limitations

- Pi exposes a monolithic system prompt, not DSH named persona sections. This
  port appends a persona to preserve Pi rules rather than replacing a section.
- The upstream route is fixed by the first session task. This port preserves
  that behavior but defers classification across an initial greeting so the
  next real task can activate routing.
- Flash decision-closure guidance is intentionally absent; upstream applies it
  only to non-Flash complex tasks.
- Pro/Anchored Standard is not implemented.
- The mode-isolated DSH subagent tool is not implemented because it adds a
  separate provider call and is not core automatic routing.
- Complete repeated A/B evidence is not yet available. Version 0.1.0 should be
  treated as a source-informed port with verified mechanics, not proven model
  improvement.

## Attribution

Thanks to [yjh051108/dsh-routing-suite](https://github.com/yjh051108/dsh-routing-suite)
and its related projects for the original design and implementation basis,
especially
[yjh051108/dsh-router-standard](https://github.com/yjh051108/dsh-router-standard)
and [yjh051108/dsh-mode-boost](https://github.com/yjh051108/dsh-mode-boost).

The upstream projects are MIT licensed. Prompt text and observed behavior are
used under that license, with attribution in `NOTICE`. This implementation is
structured independently around Pi's Extension API. See `LICENSE`, `NOTICE`,
and [Porting Notes](docs/PORTING_NOTES.md).
