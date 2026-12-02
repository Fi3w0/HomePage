# Repo polish

Status: done locally, not pushed (Fiw: not yet)
Updated: 2026-12-02

Goal: a repo that explains itself: code-drawn artwork in the board's look (like TideWM's README), screenshots of the board in two fronts and the settings app (demo data only), docs for setup, configuration, widgets, themes and development, a license, and a better GitHub description and topics.
Where: `README.md`, `docs/*.md`, `docs/media/`, `scripts/readme-art.ts`, `LICENSE`.
Check: README renders on GitHub (light and dark), every doc fact matches the code, no personal data in screenshots.
Out: rebuilding, pushing, deploying (Fiw, 2026-12-02: not yet).

## Decisions (Fiw, 2026-12-02)

- Showcase: Abyssal and Ambient glass fronts, plus the settings app.
- License: CC BY-NC-SA 4.0.
- Artwork made in code, like TideWM's `share/media/readme/*.svg` (dark and light variants via prefers-color-scheme).

## Progress

- Artwork: `scripts/readme-art.ts` draws `docs/media/readme/{header,widgets,editor,fronts}.svg` (header has light and dark versions). Checked rendered in Chrome, both schemes.
- Screenshots (DEMO=1, throwaway local password): `docs/media/board-abyssal.webp`, `board-ambient.webp`, `settings-themes.webp`, `settings-widget.webp`, `not-found.webp`.
- README rewritten in TideWM's layout; checked through GitHub's markdown API.
- LICENSE: CC BY-NC-SA 4.0 legal code from creativecommons.org with a short summary on top; `license` in package.json.
- GitHub description and 16 topics set (2026-12-02, Fiw asked).
- Docs pages: written by a helper agent, reviewed before commit.
