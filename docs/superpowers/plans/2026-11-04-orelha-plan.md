# Orelha Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an automatically associated, project-local Orelha workflow that uses the supplied Grilling and Superpowers skills and generates an actual Graphify review at each finished stage.

**Architecture:** The root `AGENTS.md` routes work in this repository through Orelha, whose skill and the preserved user-provided skills live under `tools/orelha/`. Graphify runs in an isolated, pinned Python environment. A small Orelha review tool compares Git changes and Graphify snapshots, then saves navigable reports under `docs/orelha/reviews/`.

**Tech Stack:** Codex `AGENTS.md` and `SKILL.md`, Superpowers 7.0.2 skill source, user-provided Grilling skill, Graphify 0.9.102, Python 3.12+, Node/Adonis left unchanged.

**Spec:** `docs/superpowers/specs/2026-11-04-orelha-design.md`

## Global Constraints

- Orelha activates automatically when Codex works within this repository; the user does not need to type an Orelha prefix.
- Preserve the user's supplied Superpowers and Grilling sources, references, licenses, and provenance in the project.
- Graphify must use `GRAPHIFY_BACKEND=none`, `GRAPHIFY_NO_AUTO_REFRESH=1`, `GRAPHIFY_QUERY_LOG_DISABLE=1`, and `PYTHONHASHSEED=0`.
- Do not read or include `.env`, credentials, `.obsidian/`, dependencies, uploads, generated Graphify output, or other private state in review artifacts.
- Run Graphify against the project root with explicit exclusions, including vendored skills/tool source and prior reports; preserve relative project paths.
- Show Git code diffs alongside Graphify graph changes, since graph topology misses body-only edits.
- Keep Python tooling in an ignored, repository-local environment. Do not add packages to `apps/backend/package.json` or change the API.
- Keep each stage report in `docs/orelha/reviews/<stage>/` for later access from the PC and Codespaces.
- Use Graphify v0.9.102 from the supplied `graphify-8.zip`; record the source hash and resolved environment.
- Do not start the next application feature as part of harness setup.
- Do not stage or commit changes unless separately requested.

## Review Focus

1. **Automatic association:** A request made while Codex is in the project directory must load Orelha context without a prefix. Confirm this via the root `AGENTS.md` and the exact local skill path it directs Codex to read.
2. **Private state:** `.env*` files, credentials, `.obsidian/`, local uploads, and local virtual environments must not enter Graphify inputs or saved reports. Inspect effective ignore patterns and each report's file list.
3. **Body-only code edits:** A changed function body with unchanged symbol and edges must still appear in the report through the Git diff. Review the report against Git's change list.
4. **Clean versus uncommitted changes:** A committed base and a working tree with untracked source files must produce correct added/modified/removed classifications without sweeping in unrelated existing state.
5. **Graphify and aliases:** A real extraction must represent backend relationships and Adonis aliases such as `#services/*`; keep generated registry and dynamic-framework limitations explicit in the report.

---

### Task 1: Add automatic Orelha routing and preserve the skills

**Files:**
- Create: `AGENTS.md`
- Create: `tools/orelha/skills/orelha/SKILL.md`
- Create: `tools/orelha/skills/grilling/SKILL.md`
- Create: `tools/orelha/vendor/superpowers/LICENSE`
- Create: `tools/orelha/vendor/superpowers/skills/**` (preserve required skill sources and their relative references)
- Create: `tools/orelha/vendor/SOURCES.md`
- Create: `docs/orelha/README.md`

**Interfaces:**
- `AGENTS.md` is loaded for each repository task and routes project work to `tools/orelha/skills/orelha/SKILL.md`.
- The Orelha skill routes decision work to the supplied Grilling file, implementation work to the preserved Superpowers skill files, and closing work to the review command from Task 3.
- `tools/orelha/vendor/SOURCES.md` records archive names, versions, and SHA256 values.

- [x] Step 1: Copy the user's Grilling `SKILL.md` unchanged to its project reference path.
- [x] Step 2: Copy the Superpowers skills directory and license from the supplied ZIP while preserving their relative paths. Record source version and ZIP hash.
- [x] Step 3: Write Orelha's narrow project skill: automatically read the current project state, separate factual questions from user decisions, preserve authorized scope, explain changes in Portuguese, and run a Graphify review when closing a requested implementation stage.
- [x] Step 4: Add the root `AGENTS.md` router with exact references to Orelha, Grilling, and applicable Superpowers workflows. State Node/backend commands and current project stage; do not describe planned modules as implemented.
- [x] Step 5: Add the short onboarding guide. Clearly say project-stage discussions are optional; routine authorized edits do not require a separate approval each file.
- [x] Step 6: Inspect that every relative link from the Orelha skill points to a file preserved from the ZIP.

### Task 2: Prepare the pinned Graphify environment

**Files:**
- Create: `tools/orelha/vendor/graphify/pyproject.toml`
- Create: `tools/orelha/vendor/graphify/README.md`
- Create: `tools/orelha/vendor/graphify/LICENSE`, `LICENSE-MIT`, and `NOTICE`
- Create: `tools/orelha/vendor/graphify/uv.lock`
- Create: `tools/orelha/vendor/graphify/graphify/**`
- Create: `tools/orelha/requirements-graphify.txt` or equivalent exact lock input
- Create: `tools/orelha/setup.ps1` and `tools/orelha/setup.sh`
- Create: `.graphifyignore`
- Modify: `.gitignore`

**Interfaces:**
- Both setup scripts create `.orelha/graphify-venv` at the repository root and install only the vendored Graphify package plus its locked dependencies.
- The setup command never runs Graphify's global `install`/uninstall commands or modifies the Adonis npm package set.
- The repository `.graphifyignore` excludes secrets, `.obsidian/`, vendored sources, generated outputs, builds, dependencies, and storage while including the backend and Orelha's source.

- [x] Step 1: Extract only the Graphify runtime, README, packaging metadata, lock, and license files from the ZIP into `tools/orelha/vendor/graphify/`. Preserve original file contents and the ZIP hash.
- [x] Step 2: Pin the local Graphify Python environment from the supplied lock and version. Keep the environment under `.orelha/graphify-venv`.
- [x] Step 3: Implement equivalent PowerShell and Bash setup scripts. Their interface is `setup`; they must print activation/use commands and clearly report a failing install command.
- [x] Step 4: Add root Graphify exclusions; explicitly exclude `.env*`, `.obsidian/`, `.orelha/`, `tools/orelha/vendor/`, `docs/orelha/reviews/`, Node modules, `build`, and `storage`. Preserve `apps/backend/.adonisjs/server/controllers.ts` as needed for route relationships.
- [x] Step 5: Add `.orelha/` to root `.gitignore`; leave `.obsidian/` untouched.
- [x] Step 6: Run setup on the current PC and confirm the installed version is exactly `0.9.102`. Record Python, Graphify, and resolved dependency versions.

### Task 3: Generate code and Graphify change reviews

**Files:**
- Create: `tools/orelha/review_graphs.py`
- Create: `tools/orelha/graphify.json` or another documented source-root/exclusion configuration, only if needed
- Create: `docs/orelha/reviews/autores/README.md`
- Create: `docs/orelha/reviews/autores/review.html`
- Create: `docs/orelha/reviews/autores/graph.json`
- Create: `docs/orelha/reviews/autores/graph.html`
- Create: `docs/orelha/reviews/autores/callflow.html`
- Create: `docs/orelha/reviews/autores/delta.json`
- Create: `docs/orelha/reviews/autores/changes.diff`
- Create: `docs/orelha/reviews/autores/environment.txt`
- Create: `docs/orelha/reviews/autores/sections.json`

**Interfaces:**
- Entry point: `python tools/orelha/review_graphs.py <stage> --base <commit>` from repository root.
- The report reader loads two actual Graphify node-link graphs, invokes `graphify.analyze.graph_diff`, groups detected communities for a navigable call-flow, and records package versions; the code diff comes from Git.
- Snapshot output is excluded from Graphify input, preventing the prior report from polluting the next graph.

- [x] Step 1: Implement deterministic extraction for a clean Git base and the current working tree. Make each snapshot in its own temporary root with the same project-relative paths.
- [x] Step 2: Call Graphify `extract --code-only` and `cluster-only` for each snapshot, and export `graph.html` and `callflow.html` for the current graph. Set the four required Graphify environment variables on every subprocess.
- [x] Step 3: Load the old and new graphs with `load_node_link_graph`, compute the Graphify diff, and write `delta.json`.
- [x] Step 4: Get changed tracked paths from Git and add new, non-ignored files from the selected code scope. Generate the actual `changes.diff` using tracked Git changes and added-file contents; omit secrets and paths excluded from the graph.
- [x] Step 5: Write `review.html` and `README.md` that link to Graphify visualizations, summarize file and graph changes, show the source diff, identify base/current commits, record environment versions, and label limitations.
- [x] Step 6: Generate a first retroactive review of the Authors stage using `8cec066` as base and the current committed module state as target. Include the complete code diff and real Graphify outputs; state any unsaved local changes separately.
- [x] Step 7: Point Graphify at the repository root and confirm generated artifacts, documentation, Graphify source, `.obsidian/`, secrets, and storage do not enter its inputs.

### Task 4: Document closing steps for future project stages

**Files:**
- Modify: `AGENTS.md`
- Modify: `tools/orelha/skills/orelha/SKILL.md`
- Modify: `docs/orelha/README.md`
- Create: `docs/orelha/reviews/harness/README.md`

- [x] Step 1: Document one command for Graphify setup on Windows PowerShell and one for Bash/Codespaces, with working directory and the first report path.
- [x] Step 2: Explain how Orelha records a stage base, runs a focused Graphify and Git review at completion, and leaves the next project feature untouched until requested.
- [x] Step 3: Describe which checks were actually run on this harness, which outputs were visually opened, and all unverified Graphify relations or CDN dependencies. The Codex preview blocked local `file://` URLs; generated HTML and relative links were inspected on disk, and the README tells how to open the visualizations locally or through a Codespaces forwarded port.
- [x] Step 4: Link Orelha's guidance from the root project README and link the report outputs.

### Task 5: Review the harness before handoff

**Files:**
- Review: every staged and unstaged path in `git status`, excluding pre-existing `.obsidian/`
- Review: generated report and vendor provenance

- [x] Step 1: Compare the changed-file list with the root Orelha instructions and the Graphify report.
- [x] Step 2: Inspect report exclusion and source-link behavior; confirm added code-body changes appear in `changes.diff`.
- [x] Step 3: Re-run only the Graphify generation affected by changes made in review. Do not rerun unrelated Adonis migrations, tests, or package installation.
- [x] Step 4: Summarize files changed, first Graphify review path, setup commands for Codespaces, and any limitations. Leave the work available locally without an automatic commit or push.
