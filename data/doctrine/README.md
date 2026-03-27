# Doctrine Atlas

This directory holds the versioned, human-readable source of truth for the doctrinal reference system.

Design rules:

- Structured metadata lives in `.toml`
- Synthesized narrative lives in `.md`
- The compiler validates references and emits `static/doctrine-reference.json`
- The app should consume the compiled JSON, not parse raw source files in the browser

## Directory Layout

- `manifest.toml`
- `authority-profiles/`
- `sources/`
- `topics/`
- `viewpoint-families/`
- `positions/<topic-id>/`
- `near-agreements/`
- `regional-movements/`
- `tradition-contexts/`
- `briefs/topics/`
- `briefs/positions/<topic-id>/`
- `briefs/near-agreements/`
- `briefs/regional-movements/`
- `WAVES.md`

## Editing Rules

- Put a tradition's own authority basis in `basis_source_ids`
- Put useful comparative or cross-over citations in `cross_source_ids`
- Do not collapse `official` and `common-consensus`
- Use `state = "draft"` on topic records when the topic taxonomy and briefs are ready but full tradition coverage is not
- Use `priority_band` to reflect wave/staging, not doctrinal importance in the abstract
- Keep `short_summary` terse and canonical
- Keep `medium_summary` readable in app UI
- Put deeper nuance in the Markdown body
