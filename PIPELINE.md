# Product Data Pipeline Review

**Originally audited 2026-07-25**, when the repo held three separate, unfinished, non-DynamoDB-shape-aware import pipelines and no path from a raw WooCommerce CSV to a correct live catalog record. **Rewritten 2026-08-05**: a fourth, purpose-built pipeline (`backend/scripts/pipeline/`) replaced all three, ran successfully against all 4 real festivals, and is now the sole live ingestion path. PROJECT_STATUS.md flagged this document specifically as stale — this rewrite resolves that.

## What's live now: `backend/scripts/pipeline/`

An 8-stage pipeline, orchestrated by `run-pipeline.js` (stages 1–7; stage 8 is a separate, deliberately-manual step):

| Stage | Module | What it does |
|---|---|---|
| 1 | `contentScanner.js` | Recursively walks `content/<festival>/<category>/`, parses each CSV, and — since none of the 16 real CSVs actually have the `DesignCode` column the original Python pipeline assumed — pairs CSV parent rows to `Organized Designs/DN-xx` folders **positionally**: sorted by numeric ID, zipped 1:1 in natural-sort folder order. Confirmed across every festival/category combination (28 parent rows ↔ 28 folders, IDs ascending 2000–2027, every time). A future content update that breaks this assumption surfaces as a count-mismatch warning rather than silently mis-pairing rows. |
| 2 | `assetDiscovery.js` | Classifies every file in one design folder into a per-colour image list, size chart, and anomalies (stray non-image files, unrecognized names, ambiguous "main" image collisions), using the real confirmed filename pattern `"{Color}[ {TypeWord}][ - S{1,2,3}]__{DesignLabel}.jpg"` — the type word is stripped opportunistically (it's sometimes fully absent, e.g. Romper angle shots) using a per-category known-word list rather than a hardcoded global colour list, since colours vary by category. |
| — | `skuGenerator.js` | Canonical SKU/slug/festival/category identity, generated uniformly from (festival, category, numeric parent ID, colour) rather than trusting any CSV's own SKU column (only 12 of 16 CSVs have one at all; Ramadan's 4 don't). Confirmed to exactly reproduce the real existing SKUs (`RELATIONSHIP-ONESIE-2000-SKY-BLUE`, `BAKRAEID-TSHIRT-2000`) while also fixing one inconsistency found in the source data (a literal space in one CSV's SKU: `"BAKRAEID-SLEEP SUIT-2000"`). One code path for all four festivals, no Ramadan special-casing. |
| 4–5 | `s3UploadManager.js` | Upload + retry/resume merged into one module (resume is just "skip what the cache already confirms succeeded"). Adapted from the proven `upload-images-to-s3.js` concurrency-controlled worker queue + JSON resume cache, keyed by local file path. The real change from that script: the S3 key is built from the already-resolved SKU (available up front from CSV metadata), not the raw DN-xx folder code, so nothing needs renaming after upload. |
| 6 | `manifestBuilder.js` | Turns scanner output into the S3 upload job list keyed by resolved SKU, then re-assembles upload results into the manifest — `{festival, category, sku, color, imageType, localPath, s3Url}` per asset — the single source of truth for image URLs, replacing any hand-maintained CSV. |
| 7 | `masterCatalogBuilder.js` | Joins scan results with the manifest into final product records. Applies every business rule in one place: regular/sale price straight from the CSV (never swapped), default colour = White (thumbnail + default variant), per-category colour allowlist (enforced upstream in `manifestBuilder` — disallowed colours never got uploaded, so they can't appear here), duplicate/non-global ID resolution. |
| 8 | `import-catalog.js` (separate, manual step — not run by `run-pipeline.js`) | Writes the reviewed master-catalog JSON into DynamoDB. Adapted from `reseed-relationship-category.js`'s proven delete-then-rewrite idempotency pattern (delete a SKU's old rows before rewriting), but driven by the pipeline's JSON output instead of a `DesignCode`-joined CSV. Scoped per input file — a single festival can be re-imported without touching the other three. Also seeds the 4 `CATEGORY` meta records. |

`csvUtils.js` — shared CSV parsing, deliberately lifted as-is from `download-csv-images.js` (already proven against the real WooCommerce quoted-field export shape) rather than reimplemented, including the `extractParentId()` fix for the `"Parent: id:2000"` format.

`run-pipeline.js` defaults to **dry-run** (no S3 writes, placeholder URLs) so the master catalog's shape can be inspected before spending upload time/cost — `--upload` triggers a real run.

## Result of the real run (2026-07-26)

Full detail in [SPRINT_STATUS.md](SPRINT_STATUS.md)'s "P.1/P.3 — RESOLVED" section and [PROJECT_STATUS.md](PROJECT_STATUS.md) §5. Old catalog backed up first (`backend/scripts/backups/catalog-backup-2026-07-26T*.json`), wiped (`wipe-catalog.js`, scoped to `PRODUCT#`/`VARIANT#`/`CATEGORY#`/`FESTIVAL#` only — confirmed no `USER#`/`ORDER#`/`WALLET#` contamination risk), reimported via the pipeline above. **Live result: 448 products across all 4 festivals (112 per festival), 9,968 images uploaded with 0 failures after one transient-DNS retry, 0 products missing images.** Validation report (`backend/scripts/reports/validation-report-2026-07-26T18-27-16-433Z.json`): 0 issues across SKU/slug/festival/category/pricing/thumbnail/gallery/variation-images-by-color/size-chart/colour-allowlist/canonical-sizes checks, plus a 40-URL live spot-check. The validator itself was confirmed correct via a 10-case negative test against deliberately broken mock data, not just "it passed."

## What replaced what

| Old path (original audit) | Disposition |
|---|---|
| **Path A** — Python `pipeline/` (correct WooCommerce parsing, wrong destination — wrote to an abandoned Aurora/JSON target) | **Deleted.** Its correct parent/variation-resolution insight (positional pairing, not a fictional `DesignCode` column) was carried forward into `contentScanner.js` above, reimplemented in Node against the real live target. |
| **Path B** — `seed-data.js` (silently fabricated data for missing columns) | Superseded, kept only as historical reference in `backend/scripts/`. Not a live consumer of anything. |
| **Path B** — `upload-images-to-s3.js` / `scan-and-upload-images.js` | Superseded by `s3UploadManager.js`, which adapted their proven resume-cache pattern rather than discarding it. |
| **Path B** — `download-csv-images.js` (closest fit, had the parent-SKU bug) | Its CSV parser (`csvUtils.js`'s `parseCSV`/`parseCSVLine`) and `extractParentId()` fix were carried forward directly; the script itself is superseded. |
| **Path B** — `migrate.js` / `migrate-images.js` (Aurora/MySQL) | Dead, unrelated to the live DynamoDB stack, no action taken — low-priority cleanup item, see [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P4. |
| **Path C** — `bulkUpload.js` (admin runtime import, fictional flat schema) | Unchanged — this is a different, still-live feature (ad hoc admin CSV upload of already-correctly-shaped data), not part of the from-scratch content-ingestion pipeline. Still expects pre-reshaped input; no regression, no change in scope. |
| `fix-bakraeid-pricing.js` (one-off manual patch) | Superseded — the pricing correction it applied is now a permanent rule inside `masterCatalogBuilder.js`, not a one-off patch, so a future re-run stays correct automatically. |

## What's still open

- **Ramadan's missing SKU column and messy asset naming** — handled, not just worked around: `skuGenerator.js`'s uniform-regeneration approach and `assetDiscovery.js`'s opportunistic type-word stripping were both specifically dry-run tested against Ramadan (the deliberately messy case, including a stray `.rar` file) before any live write, per [PRODUCTION_CHECKLIST.md](PRODUCTION_CHECKLIST.md) M3–M5.
- **`video` field** is present in the schema but left `null` for every product — explicitly deferred to after the main-account migration, not a pipeline defect.
- **Full generalized validation** (the Python pipeline's fail-closed required-field/duplicate-SKU/orphaned-variation checks) hasn't been fully ported to the new Node pipeline as a standalone reusable module — the checks that exist are folded into the stage logic and the separate `validate-catalog.js`/reports flow rather than a single portable validator class. Tracked as a nice-to-have generalization in [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P4, not launch-blocking since the real run already validated clean.
- **`bulkUpload.js`'s fictional flat schema** (the admin-panel runtime CSV importer, Path C above) is unchanged from the original audit — still expects pre-reshaped input that nothing in the repo produces from a raw CSV. Low priority: the from-scratch pipeline above is now the actual way new festival catalogs get imported; `bulkUpload.js` remains available for smaller, already-correctly-shaped ad hoc admin uploads.

Recommendation from the original audit — "don't try to finish three pipelines, build one canonical WooCommerce-aware parser feeding the live datastore" — is exactly what happened. No further consolidation work is required before launch.
