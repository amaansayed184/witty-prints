# Database Architecture Review — DynamoDB

**Originally audited 2026-07-25. Updated 2026-08-05** to reflect fixes shipped since (PITR/removal-policy) and schema additions from later feature work (user record fields). Covers the live schema (`infrastructure/lib/witty-prints-stack.ts`) as actually deployed. `DYNAMODB_ARCHITECTURE.md`, the pre-pivot design doc this was originally checked against, has since been deleted rather than reconciled — see the Informational note below.

## What's actually deployed

Three tables, not the single `WittyPrints` table `DYNAMODB_ARCHITECTURE.md` documents:

| Table | Key schema | Purpose | Notes |
|---|---|---|---|
| `wittyprints-main` | `PK`/`SK` + GSI1, GSI2, GSI3 | Products, categories, festivals, users, orders, addresses, wishlist, wallet transactions, coupons | Single-table design, entity-prefixed keys (`PRODUCT#`, `USER#`, `ORDER#`, `WALLET#`, `COUPON#`, `CATEGORY#`, `FESTIVAL#`, `ADDRESS#`, `WISHLIST#`). **Added since the original audit**: `recentlyViewedProducts`, `phoneVerified` (honestly always `false` — no real SMS/OTP flow exists yet, not faked to look like the real Cognito-backed email-verified check next to it), and `couponsUsed` fields on the `PROFILE`/user record, all surfaced on the admin customer-360 view. |
| `wittyprints-carts` | own key + TTL | Shopping carts | Separate table so cart TTL doesn't require a GSI on the main table |
| `wittyprints-sessions` | PK only, no SK, TTL | Intended for rate-limiting/session tracking | **Provisioned and IAM-granted, but never read or written anywhere in the live code** — pure dead weight currently, and a missed opportunity (see [SECURITY.md](SECURITY.md) — no rate limiting exists despite this table existing for exactly that purpose) |

Splitting cart/session data into their own tables (rather than the single table the docs describe) is a reasonable, pragmatic choice — own TTL config, no GSI pollution on the main table. It's undocumented drift, not a design flaw. Recommend updating `DYNAMODB_ARCHITECTURE.md` to match reality (or archiving it as "original design, superseded" and writing a short addendum) rather than leaving two contradictory docs in the repo.

### GSI usage (as implemented, not as originally documented)

- **GSI1** (`GSI1PK`/`GSI1SK`) — "list by type/category/festival" queries, e.g. `TYPE#PRODUCT`, `CATEGORY#{slug}`, `FESTIVAL#{slug}`.
- **GSI2** (`GSI2PK`/`GSI2SK`) — slug lookups (`SLUG#{slug}` → product detail).
- **GSI3** (`GSI3PK`/`GSI3SK`) — per-user access patterns (cart, orders, addresses, wishlist, wallet transactions via `USER#{userId}`).

GSI3's purpose isn't documented at all in `DYNAMODB_ARCHITECTURE.md`'s GSI section — minor doc gap, but the code comment in the CDK stack is clear enough to reconstruct intent.

## Findings

### High: no pagination on any list query
`backend/src/lambda/query.js`'s `queryByPK`/`queryGSI1/2/3` helpers never set `Limit` or handle `LastEvaluatedKey`. Every "list" operation — product listing, search, admin products/orders/users lists, sitemap generation — pulls the **entire GSI partition** into Lambda memory, then paginates/filters/sorts in JavaScript. This works today only because the catalog is small (504 products). It will degrade in latency, cost, and eventually hit Lambda memory limits as orders and users accumulate. This is the single highest-priority DB-layer fix before any real growth.

### ~~High: no Point-in-Time Recovery, and `mainTable` has `RemovalPolicy.DESTROY`~~ — FIXED (A.10)
`mainTable` now has `pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true }` and `removalPolicy: cdk.RemovalPolicy.RETAIN`. Confirmed via `cdk diff` this was a pure in-place update (not a table replacement) and verified live via `aws dynamodb describe-continuous-backups` against the real deployed table — `PointInTimeRecoveryStatus: ENABLED`. `cartTable` and `sessionsTable` remain `RemovalPolicy.DESTROY` with no PITR — an intentional, lower-priority gap, since neither holds financial or hard-to-reconstruct data (carts/sessions are ephemeral by design, TTL-expired anyway).

### Medium: GSI1 hot-partition risk under festival traffic
GSI1's partition key for the browse pattern is `FESTIVAL#<slug>` / `CATEGORY#<slug>` — a small, low-cardinality set of values. The business's own peak-traffic scenario (a Diwali or Raksha Bandhan launch) will concentrate reads onto a handful of partition keys exactly when traffic is highest. DynamoDB's adaptive capacity mitigates this but doesn't eliminate it at high burst RPS. Worth adding a write-sharding suffix (e.g. `FESTIVAL#diwali#0`–`#9`, randomized/hashed on read) before a real festival launch, not before — no need to over-engineer this at current traffic levels.

### Medium: no dead-letter queue on either SQS queue
Not strictly a DynamoDB issue, but directly affects data integrity: the bulk-upload and order-processing queues have no DLQ. A malformed message (e.g. a bad order payload) retries silently until it expires from the queue with no record — for order processing, that's a silently lost customer order. See [SECURITY.md](SECURITY.md).

### Low: `orders.js` (SQS consumer) is provisioned but never triggered
The order-processing Lambda and its queue are correctly wired in CDK, but nothing in the live checkout flow (`api.js`'s `handleCheckout`) ever calls `SendMessageCommand` — orders are written directly to DynamoDB, bypassing the queue entirely. The queue/consumer are dead infrastructure today. Either wire checkout to actually use the queue (if async order processing is wanted) or remove the queue and consumer to reduce surface area.

### Low: non-atomic profile counters
`orders.js`'s `handleOrderCreated` does read-then-write on `totalOrders`/`totalSpent` with no conditional/atomic increment — a latent race condition if the SQS path above is ever activated. Use DynamoDB's `UpdateExpression` with `ADD` for atomic counters instead.

### Informational: table-naming and GSI documentation drift
**Update (2026-07-26):** `DYNAMODB_ARCHITECTURE.md` has been deleted rather than reconciled — it documented the pre-pivot single-table design intent, this document is the as-built schema, and keeping two contradictory docs around was exactly the kind of drift that causes future confusion, per the same pattern seen in the backend/infra code duplication in [ARCHITECTURE.md](ARCHITECTURE.md).

## What's solid

Billing mode is `PAY_PER_REQUEST` (on-demand) across all three tables — the right call for unpredictable e-commerce traffic, no capacity-planning risk. The single-table design's entity-prefix convention is clean and the three GSIs map sensibly onto the access patterns actually used by the live handlers (no evidence of over- or under-indexing for current needs). IAM grants to the Lambda are resource-scoped, not wildcarded.

## Recommendations before scaling past current catalog size

1. Add `Limit` + cursor-based pagination (`ExclusiveStartKey`) to every list/search query. (High priority, moderate effort — touches every list handler. **Still open** — fine at the current 448-product catalog scale, becomes a real risk as order/user volume grows past current scale.)
2. ~~Turn on PITR and switch `mainTable`'s removal policy to `RETAIN`~~ — **done (A.10)**, see above.
3. Add DLQs to both SQS queues. (Medium priority, trivial effort. **Still open.**)
4. Decide whether the order-processing queue is actually wanted; either wire it into checkout or remove it. (Medium priority, small effort either way. **Still open** — `orders.js` remains provisioned, correctly wired to the queue, and never invoked, since `handleCheckout` still writes orders directly to DynamoDB. See [ARCHITECTURE.md](ARCHITECTURE.md) §2.)
5. Defer GSI1 write-sharding until a real festival-scale load test shows it's needed — don't pre-optimize for traffic the site hasn't seen yet. (**Still open, correctly deferred.**)

Full task breakdown and sequencing is in [ROADMAP.md](ROADMAP.md) and [ROADMAP_POST_LAUNCH.md](ROADMAP_POST_LAUNCH.md) Milestone P5.
