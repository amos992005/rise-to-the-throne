# Future design: LLM-lords layer

**Status:** design only. There is no model integration, network request, API key, or hidden external dependency in the game.

## Intent

Give selected rival houses optional, richer diplomatic language while keeping every consequential choice reproducible and governed by the existing deterministic game engine. The game must remain fully playable with the layer disabled, offline, or unavailable.

## Proposed architecture

1. The engine emits a compact, validated `LordContext` (house identity, public traits, relations, current wars, recent public memories, power rank, and a small turn summary). Never include localStorage contents, player-entered free text, or private UI state by default.
2. A future adapter may return one structured intent from a closed schema: `stance`, `targetHouse`, `publicRationale`, and `confidence`. It cannot modify game state, invent resources, or directly call engine actions.
3. The engine validates that intent against legal actions, current diplomacy rules, cooldowns, safety filters, and seeded simulation constraints. Invalid, late, or missing output falls back to current scripted rival behavior.
4. Present the rationale as in-world flavor, clearly attributable to that lord. Keep an inspectable event log so players can understand why a choice was made.
5. Add a player-visible opt-in, per-session disable, timeout, strict token budget, and data minimization before any service is selected. Do not transmit private saves or personal information. Network calls must be isolated from the browser-only engine and documented before implementation.

## Evaluation before implementation

- Compare scripted and optional policies on the 450-game seed suite plus adversarial and malformed outputs.
- Require no unlawful actions, no invalid state changes, bounded response time/cost, and no regression in game accessibility or offline play.
- Include player testing for legibility, fairness, consent, and whether authored lore remains coherent.

## Explicit non-goals

No API provider, credentials, prompt strings, endpoint, client-side secret, or executable LLM code is part of this design document.
