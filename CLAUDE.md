# Instructions for AI assistants working in this repo

1. **Read `ROADMAP.md` first, every session.** Files and folders listed under "In progress" belong to someone else right now. Do not edit, reformat, move or delete them, even to fix something small. If you think a change is needed there, add a line under "Requests" in `ROADMAP.md` instead and work on something unclaimed.
2. **Claim before you start:** add a row for your files to `ROADMAP.md`, commit and push it first, then do the work. When done, move it to "Done" and push.
3. `git pull` before you begin and push small commits often. Never force-push, and never rewrite history on `redesign-v2` or `main`.
4. Do not push to `main` unless the user explicitly asks.
5. Do not commit secrets. The Supabase publishable (anon) key may be in `assets/config.js`; a `service_role` key, database password or any API secret must never be in the repo.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
