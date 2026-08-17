# Porting Notes

## Fidelity decisions

| Mechanism | Pi implementation | Fidelity |
|---|---|---|
| Local keyword classifier | Same source keyword sets and tie behavior | Exact |
| Route lifetime | First non-chat task, persisted in session custom entry | High |
| Flash personas | Upstream MIT text, appended to existing prompt | Approximate |
| Weak near-field guide | Hidden custom context message after user prompt | High |
| Round 3 fresh-task boost | Same threshold and text semantics | Exact |
| Complexity dispatch | Same length/keyword rule | Exact |
| Flash closure omission | No closure suffix | Exact |
| First-turn tool narrowing | Pi active-tool subset, opt-in only | Approximate |
| Promotion | Restore saved live tool set on first `tool_call` hook | Approximate |
| Provider payload | No rewrite | Exact absence |
| Reasoning effort | User's Pi setting is untouched | Exact absence |

Pi's `before_agent_start` receives one assembled system string. DSH mode-boost
can remove and replace a named persona section. Appending is the least invasive
mapping and preserves project rules, but an earlier persona can remain visible.
This is the largest stable-path fidelity difference.

## Intentional Pi differences

Upstream permanently stands down a session whose first user message is a short
greeting. The Pi port stands down only until the first non-conversational task.
This avoids a common interactive sequence (`hello`, then task) silently losing
the extension. It is documented and covered by a smoke test.

Upstream explicit overrides are process memory. Pi command mode is persisted in
the current session so reload behavior is predictable. Only the active branch is
scanned, preventing sibling branch state leakage.

Upstream DSH full-mode tool groups name `glob`, `grep`, shell, and DSH editor
tools. Pi catalogs vary and can include MCP tools. Dynamic exposure is therefore
experimental and off. The implementation saves the exact active set, rebuilds
Pi's prompt through `setActiveTools`, uses the rebuilt prompt for that turn, and
restores when Pi emits the first pre-execution `tool_call` hook or on lifecycle
teardown. Upstream checks a durable tool-call event, so a Pi call rejected after
the hook can promote slightly earlier.

## Unsupported or deliberately absent

- DSH's mode-isolated subagent tool, because it creates an additional request.
- Pro persona and decision closure, because automatic scope is Flash only.
- Anchored Minimal/Standard, which is a distinct Pro strategy.
- Direct provider payload or header modification.
- Automatic thinking-level changes.
- Activity files and telemetry.
- Claims about hidden experts, attractors, or training internals.

The configuration keys `providerPayloadRewrite` and
`aggressiveReinforcement` reserve explicit future compatibility. They are
observable no-ops in 0.1.0 rather than speculative implementations.

## Privacy and publication

Generated A/B JSONL is ignored because Pi events may contain user prompts,
absolute working paths, response IDs, and session identifiers. Upstream source
archives are also ignored and are not redistributed. The tracked source contains
no credentials, personal local paths, provider outputs, or telemetry endpoints.

Repository commits use a repository-local generic development identity. Users
publishing a fork should set the author identity they want represented publicly.
