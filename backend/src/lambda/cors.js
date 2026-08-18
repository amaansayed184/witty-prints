// Resolves the Access-Control-Allow-Origin value for a single request.
//
// Why this exists: the platform now needs to serve correctly from more than
// one hostname at once — the raw CloudFront domain used during setup/testing,
// a test subdomain (testfestival.wittyprints.in), and eventually the real
// apex domain — but a browser only accepts a single exact-match value in
// this header, never a list and never a wildcard for credentialed requests.
// ALLOWED_ORIGINS (comma-separated, set in the CDK stack) is the source of
// truth for what's actually allowed; a request's own Origin header is only
// ever echoed back if it exactly matches an entry in that list — this is
// the same "never trust the caller" rule the A.9 CORS fix already relies on,
// just extended to a list instead of a single value. A non-matching Origin
// (forged or simply not on the list) falls back to the first configured
// origin, which the browser will then correctly reject as a mismatch —
// exactly the same rejection behavior as before this change.
function resolveOrigin(event) {
  const requestOrigin = event?.headers?.origin || event?.headers?.Origin || '';
  const allowed = (process.env.ALLOWED_ORIGINS || process.env.SITE_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (allowed.includes(requestOrigin)) return requestOrigin;
  return allowed[0] || process.env.SITE_URL;
}

module.exports = { resolveOrigin };
