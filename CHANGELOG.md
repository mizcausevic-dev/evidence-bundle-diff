# Changelog

## v0.1.0 — 2026-05-27

- Initial release: diff two evidence-bundle v0.1 manifest.json files and classify the changes.
- 22 change reasons across bundle meta (id, version, subject, purpose, creator, expires_at), items (added/removed/hash-changed/size-changed/media-type/source-uri), relationships, provenance, signature.
- Breaking-change flag covers integrity-and-scope transitions: item-hash-changed, item-removed, signature-removed, signature-signer-changed, signature-algorithm-changed, bundle-version-changed, bundle-id-changed, bundle-purpose-changed, bundle-expires-shortened.
- Library API: `diffManifests(previous, next, opts)`, plus `toMarkdown(diff)` and `toSummary(diff)` formatters.
- CLI: `evidence-bundle-diff <prev.json> <next.json>` with `--format json|markdown|summary`, `--strict`, `--out FILE`. Exit 1 on breaking change.
- Lane #5 / Suite ecosystem — the evidence-bundle counterpart to `agent-card-diff` and `mcp-tool-card-diff`. Pairs with `evidence-bundle-spec` (schema) and `evidence-bundle-builder` (manifest producer).
- Node 20/22 CI (lint, typecheck, coverage, build, demo, `npm audit`), AGPL-3.0-or-later, Dependabot.
