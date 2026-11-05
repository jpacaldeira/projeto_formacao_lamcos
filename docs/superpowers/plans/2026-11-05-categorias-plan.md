# Categories CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` or `superpowers:executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the authenticated, audited categories CRUD API with the hierarchy and uniqueness rules approved in the design.

**Architecture:** Follow the existing authors module: migration and Lucid model, Vine validators, controller, service, transformer, and API resource routes. The service owns transactions, audit records, slug creation, parent-depth rules, and conflict outcomes. Extend the Orelha review command so its Graphify comparison uses a captured pre-change graph and its Git diff includes only the backend files in this stage.

**Tech Stack:** AdonisJS 7, TypeScript, Lucid, VineJS, PostgreSQL 16, Graphify 0.9.102, Python 3.12.

**Spec:** `docs/superpowers/specs/2026-11-05-categorias-design.md`

## Global Constraints

- Orelha activates automatically through the root `AGENTS.md`; explain changes in Portuguese.
- Category fields are `id`, `name`, `slug`, nullable `description`, nullable `parentId`, and `displayOrder`; do not add timestamps.
- Names are unique without case sensitivity; slugs are unique. Slugs are generated on create when absent and are preserved on rename unless explicitly changed.
- Categories have at most two levels. Reads and writes use the existing `auth()` and `catalog()` route middleware.
- Category mutations and audit entries use the same database transaction.
- Do not add dependencies, edit `.obsidian/`, change books or the future `book_category` pivot, execute the database migration, or commit/push.
- Generate a Graphify baseline before backend edits, with `GRAPHIFY_BACKEND=none`, `GRAPHIFY_NO_AUTO_REFRESH=1`, `GRAPHIFY_QUERY_LOG_DISABLE=1`, and `PYTHONHASHSEED=0`.
- Exclude `tools/orelha/review_graphs.py` from Graphify input so review-tool edits do not change the category graph delta.

## Review Focus

1. **Case-variant names and slug collisions:** database uniqueness must hold even for concurrent requests; owned by Tasks 2 and 4. Inspect the functional name index, slug unique constraint, slug suffix behavior, and conflict mapping.
2. **Parent edge cases:** missing/self parent, parent already a child, and moving a root that has children must not create an invalid tree; owned by Task 4. Inspect the transaction and row locks against the two-level invariant.
3. **Delete with children or future book links:** reject child-bearing categories and preserve FK protection for the later `book_category`; owned by Tasks 2 and 4. Confirm 409 outcomes and explicit `ON DELETE RESTRICT`.
4. **Access boundaries:** unauthenticated, inactive, reader, and support accounts must not reach category routes; owned by Task 5. Confirm all resource routes use the same auth and catalog middleware as authors.
5. **Audit atomicity:** failed persistence or audit insert must not leave a partial category mutation; owned by Task 4. Confirm audit uses the mutation transaction and records old/new values.

These are focused code-review targets. This plan does not add or run application tests.

---

### Task 1: Scope the Orelha review to the category stage

**Files:**
- Modify: `.graphifyignore`
- Modify: `tools/orelha/review_graphs.py`
- Modify: `docs/orelha/README.md`

**Interfaces:**
- `review_graphs.py <stage> --base <commit> --base-graph <path> --scope <path>` compares the supplied base graph with the current Graphify graph, limits Git paths/diff to the supplied scope, and copies the base graph into the report as `base-graph.json`.
- `--scope` is repeatable. Without `--scope` and `--base-graph`, the existing behavior remains unchanged.

- [x] **Step 1: Exclude the Graphify review script from architecture graphs.** Add `tools/orelha/review_graphs.py` to `.graphifyignore`; keep other project sources and backend configuration available to Graphify.
- [x] **Step 2: Add the base-graph option.** When `--base-graph` is set, load it with Graphify's `load_node_link_graph`, skip base extraction, compute `graph_diff` against the current graph, and copy the input to the report as `base-graph.json`. Include the source snapshot path in the Markdown and HTML report metadata.
- [x] **Step 3: Add scoped Git paths.** Filter tracked changes and untracked files by each `--scope` path before building the file list, call-flow focus, and `changes.diff`; keep the repository's existing secret and private-path exclusions.
- [x] **Step 4: Document the category-stage commands.** Update the Orelha guide with the baseline capture and final review commands, both run from the repository root with the local Graphify Python environment.
- [x] **Step 5: Check the tool interface and syntax.** Run the local Python compiler check for `review_graphs.py` and inspect `--help`; do not run a backend test suite.

### Task 2: Capture the category stage's initial graph

**Files:**
- Create locally (ignored): `.orelha/stages/categorias/base/graphify-out/graph.json`

**Interfaces:**
- Base commit for the category Git diff: `56839d3`.
- Base Graphify graph: `.orelha/stages/categorias/base/graphify-out/graph.json`, captured from the current worktree after Task 1 and before backend edits.

- [x] **Step 1: Run Graphify extraction from the repository root.** Set all four environment variables from Global Constraints and run `graphify extract . --code-only --no-cluster --out .orelha/stages/categorias/base` with `.orelha/graphify-venv`.
- [x] **Step 2: Cluster without labels or LLM.** Run `graphify cluster-only --graph .orelha/stages/categorias/base/graphify-out/graph.json --no-label --no-viz` with the same environment.
- [x] **Step 3: Inspect the captured graph paths.** Confirm `.obsidian/`, `.env*`, `.orelha/`, generated review output, and `tools/orelha/review_graphs.py` do not appear as source files. Do not read `.obsidian/` contents.

### Task 3: Add category persistence

**Files:**
- Create: `apps/backend/database/migrations/<Ace timestamp>_create_categories_table.ts`
- Create: `apps/backend/app/models/category.ts`

**Interfaces:**
- `categories`: integer serial `id`; `name` and `slug` as varchar(255); nullable text `description`; nullable integer `parent_id`; non-negative integer `display_order` defaulting to `0`.
- `parent_id` references `categories.id` with explicit `ON DELETE RESTRICT`.
- A unique expression index on `LOWER(name)` enforces case-insensitive name uniqueness; a unique constraint enforces slug uniqueness; one B-tree index on `parent_id` supports parent/child queries.
- `Category` extends generated `CategorySchema`, following `Author`.

- [x] **Step 1: Create the categories migration.** Use `node ace make:migration create_categories_table` from `apps/backend`; define the columns and constraints in the interface above. Use a PostgreSQL expression index for case-insensitive name uniqueness and the project convention for migration timestamps.
- [x] **Step 2: Add the Lucid model.** Create `Category` in `app/models/category.ts`, extending `CategorySchema` from `#database/schema`; do not hand-edit generated `database/schema.ts`.
- [x] **Step 3: Review migration reversibility and schema naming.** Confirm `down()` drops only `categories` and that dropping the table removes its indexes and self-FK.

### Task 4: Add validation, slug handling, and response shaping

**Files:**
- Create: `apps/backend/app/validators/category.ts`
- Create: `apps/backend/app/transformers/category_transformer.ts`
- Create: `apps/backend/app/services/category_slug.ts`

**Interfaces:**
- Validators: `createCategoryValidator`, `updateCategoryValidator`, `listCategoriesValidator`, and `categoryIdValidator`.
- Slug helper: `slugifyCategoryName(name: string): string`.
- Transformer output: `id`, `name`, `slug`, `description`, `parentId`, and `displayOrder` in camelCase; no internal fields.

- [x] **Step 1: Define request validation.** Trim `name` and require 1–255 characters. Accept optional nullable `description`, optional nullable positive integer `parentId`, optional `displayOrder` integer >= 0, and optional manual `slug` matching lowercase ASCII words separated by single hyphens. List pagination uses `page >= 1`, `1 <= perPage <= 100`, and optional trimmed search up to 255 characters.
- [x] **Step 2: Define partial-update validation.** Permit any subset of mutable fields, keep `name` non-null when present, and reject an empty update in the controller using the authors response convention.
- [x] **Step 3: Implement `slugifyCategoryName`.** Normalize Unicode to remove diacritics, lowercase, replace runs of non-alphanumeric characters with one hyphen, and trim edge hyphens; add no package dependency.
- [x] **Step 4: Add the transformer.** Map model attributes to the approved public JSON fields and omit timestamps and database internals.

### Task 5: Implement category rules and audit transactions

**Files:**
- Create: `apps/backend/app/services/category_service.ts`

**Interfaces:**
- `CategoryService.create(data, userId): Promise<Category>`
- `CategoryService.update(id, data, userId): Promise<Category | null>`
- `CategoryService.destroy(id, userId): Promise<boolean>`
- Service conflict codes: `CATEGORY_NAME_CONFLICT`, `CATEGORY_SLUG_CONFLICT`, `CATEGORY_PARENT_INVALID`, `CATEGORY_HAS_CHILDREN`, and `CATEGORY_HAS_BOOKS`.

- [x] **Step 1: Implement slug selection for create.** Use a manual validated slug when supplied; otherwise generate one from the name and append `-2`, `-3`, etc. until the candidate is available. Keep PostgreSQL unique indexes as the final race-safe guard.
- [x] **Step 2: Implement `create` in a transaction.** Validate the selected parent exists and is a root, lock the parent row, insert the category, and record the `categories/create` audit entry in the same transaction.
- [x] **Step 3: Implement `update` in a transaction.** Lock the category and relevant parent rows; preserve slug when omitted; reject moving a root with children under another parent; validate the resulting tree remains at most two levels; record old/new values through `recordAudit` before commit.
- [x] **Step 4: Implement `destroy` in a transaction.** Lock the category, return false when missing, return the `CATEGORY_HAS_CHILDREN` conflict when children exist, delete and audit atomically, and map FK violations to `CATEGORY_HAS_BOOKS` for the future `book_category` relation.
- [x] **Step 5: Map PostgreSQL unique violations by constraint.** Translate the `LOWER(name)` index violation and slug unique violation to their corresponding conflict codes; rethrow unrelated database errors.

### Task 6: Expose the categories API

**Files:**
- Create: `apps/backend/app/controllers/categories_controller.ts`
- Modify: `apps/backend/start/routes.ts`
- Regenerate if needed: `apps/backend/.adonisjs/server/controllers.ts` and Adonis client route registry.

**Interfaces:**
- Resource routes: `GET /api/v1/categories`, `GET /api/v1/categories/:id`, `POST /api/v1/categories`, `PATCH /api/v1/categories/:id`, `DELETE /api/v1/categories/:id`.
- All routes use the existing `auth()` and `catalog()` middleware.
- `index` returns flat pagination, includes `parentId`, searches name/slug, and orders by `displayOrder`, name, then id.
- Mutations return serialized resources; delete returns 204; missing IDs return 404; invalid input returns 422; hierarchy or unique conflicts return 409.

- [x] **Step 1: Implement `index` and `show`.** Validate query/route input, paginate the flat collection, apply escaped search on name and slug, preserve stable ordering, and serialize with `CategoryTransformer`.
- [x] **Step 2: Implement `store`, `update`, and `destroy`.** Delegate mutations to `CategoryService`, pass the authenticated user ID, serialize results, and map domain conflict codes to stable Portuguese HTTP bodies.
- [x] **Step 3: Register the API resource routes.** Place the resource within the same authenticated catalog group as authors; do not expose photo or file routes.
- [x] **Step 4: Keep generated registries generated.** The route uses a direct lazy controller import, so no generated registry file needed editing.

### Task 7: Integrate, review, and hand off

**Files:**
- Review: `apps/backend/**` within the category scope
- Create: `docs/orelha/reviews/categorias/**`

**Interfaces:**
- Graphify review command: `.orelha/graphify-venv/Scripts/python.exe tools/orelha/review_graphs.py categorias --base 56839d3 --base-graph .orelha/stages/categorias/base/graphify-out/graph.json --scope apps/backend` from the repository root.
- Migration remains unapplied until the user runs it in their selected database environment.

- [x] **Step 1: Review the complete Git diff.** Confirm only category code, the scoped Orelha review support, and generated schema/registry files are present; confirm `.obsidian/` was not accessed or included.
- [x] **Step 2: Confirm the migration prerequisite with the user.** Provide `node ace migration:run` from `apps/backend` to create `categories` and regenerate `database/schema.ts`; do not run it against the user's configured database.
- [x] **Step 3: Run `npm run typecheck` only after the generated schema is available.** Report the command result or leave it clearly pending if the user's database environment must run the migration first. Do not run the application test suite.
- [x] **Step 4: Generate the final Graphify review.** Use the captured base graph and backend scope, inspect report links and exclusions, and note that Graphify is static and does not prove dynamic Adonis behavior.
- [x] **Step 5: Explain the request flow and changed files.** Link the category review and guide the user through migration, generated schema, typecheck, and basic API request sequence. Leave changes uncommitted.

## Execution Handoff

The migration must be applied in the user's database environment to regenerate the Lucid schema before typecheck. No other external service is needed. After the plan is approved, execute each task in order and stop before applying that migration unless the user explicitly asks for it.




