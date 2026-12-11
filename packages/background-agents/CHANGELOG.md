# Changelog

## 1.0.0 (not published)

First version.

- Background agents on `@earendil-works/pi-durable`: start several, message them while they work, get notes and questions back, and send later work on the history they have.
- Six tools for the spawner (`background_agent_spawn`, `_send`, `_wait`, `_status`, `_read`, `_stop`) and two for an agent (`background_agent_note`, `_ask`).
- Agent types, with a tool allowlist, a model, a thinking level, and a fresh or forked start.
- An extension for the Pi terminal agent: the six tools, message cards, a widget, the `/background-agents` command, agent types from Markdown files, settings under `backgroundAgents`, events on `pi.events`, and spend counted in Pi's session.
