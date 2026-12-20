---
trigger: always_on
description: Consult the graphify knowledge graph at graphify-out/ for codebase and architecture questions.
---

# Graphify

This project maintains a local knowledge graph in `graphify-out/`.

Rules:
- When `graphify-out/graph.json` exists, query architecture questions with `graphify query "<question>"`, trace links with `graphify path "<A>" "<B>"`, or inspect symbols with `graphify explain "<concept>"` instead of reading whole files.
- When an answer lives under a Markdown heading, run `graphify section "<heading>"`.
- If `graphify-out/wiki/index.md` exists, navigate it before opening raw source files.
- Open `graphify-out/GRAPH_REPORT.md` only for a broad overview when targeted queries lack enough context.
- After changing JavaScript or manifest files in a session, run `graphify update .` to rebuild the local AST graph at zero API cost.
