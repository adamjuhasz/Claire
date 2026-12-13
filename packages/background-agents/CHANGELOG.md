# Changelog

## Unreleased

- A deny list of tools. `denyTools` in the options or in Pi's `backgroundAgents` settings names tools no background agent gets. `denyTools` on an agent type, or in a type file's frontmatter, names tools agents of that type never get. A deny list wins over every allow list, and a spawn that names a denied tool is told so.

## 1.1.1 - 2026-12-12

- Add pi-durable to the keywords of pi-background-agents

## 1.1.0 - 2026-12-12

- The agents of a Pi session are deleted once the session is: a session's start deletes the folders of sessions whose file is gone. A folder made by 1.0.0 stays until its session is opened once more.
- The description names Pi Durable.

## 1.0.0 - 2026-12-11

First version.

- Background agents on `@earendil-works/pi-durable`: start several, message them while they work, get notes and questions back, and send later work on the history they have.
- Six tools for the spawner (`background_agent_spawn`, `_send`, `_wait`, `_status`, `_read`, `_stop`) and two for an agent (`background_agent_note`, `_ask`).
- Agent types, with a tool allowlist, a model, a thinking level, and a fresh or forked start.
- An extension for the Pi terminal agent: the six tools, message cards, a widget, the `/background-agents` command, agent types from Markdown files, settings under `backgroundAgents`, events on `pi.events`, and spend counted in Pi's session.
