#!/usr/bin/env bash
# Build and deploy the frontend to the production site bucket + CloudFront.
#
#   ./deploy.sh            build, upload, invalidate, verify
#   ./deploy.sh --no-build upload the existing dist/ as-is
#
# Two cache tiers (see CLAUDE.md):
#   - everything except the entry points is uploaded immutable for a year
#     (hashed /assets/* never change; static images are versioned by filename)
#   - index.html, sw.js and manifest.webmanifest are "no-cache" so browsers
#     always revalidate them - that is how a new release (and a new service
#     worker) reaches users. They also get a CloudFront invalidation.
#
# Override any of these from the environment if the infra ever moves.
set -euo pipefail

export AWS_PROFILE="${AWS_PROFILE:-wittyhub-main}"
# Git Bash on Windows would rewrite "/index.html" into a filesystem path.
export MSYS_NO_PATHCONV=1

BUCKET="${SITE_BUCKET:-wittyprintsstack-sitebucket397a1860-bjb73iyht8na}"
DISTRIBUTION="${CF_DISTRIBUTION_ID:-E14OZVCSZE526Z}"
SITE_URL="${LIVE_SITE_URL:-https://festival.wittyprints.in}"
EXPECTED_API="${EXPECTED_API_BASE_URL:-https://1uzpvcdq17.execute-api.ap-south-1.amazonaws.com/v1/}"

cd "$(dirname "$0")"

# ---- guard: the build bakes .env in, so a wrong .env ships to production ----
env_value() { grep -E "^$1=" .env 2>/dev/null | head -1 | cut -d= -f2- | tr -d '\r' || true; }
api="$(env_value VITE_API_BASE_URL)"
site="$(env_value VITE_SITE_URL)"
if [ "$api" != "$EXPECTED_API" ]; then
  echo "ABORT: VITE_API_BASE_URL in .env is '$api', expected '$EXPECTED_API'." >&2
  exit 1
fi
if [ "$site" != "$SITE_URL" ]; then
  echo "ABORT: VITE_SITE_URL in .env is '$site', expected '$SITE_URL'." >&2
  exit 1
fi
if [ "$(env_value VITE_RAZORPAY_MOCK_ENABLED)" = "true" ]; then
  echo "ABORT: VITE_RAZORPAY_MOCK_ENABLED=true - the mock payment flow must not ship." >&2
  exit 1
fi

# ---- build ----
if [ "${1:-}" != "--no-build" ]; then
  npm run build
fi
for f in index.html sw.js manifest.webmanifest; do
  [ -f "dist/$f" ] || { echo "ABORT: dist/$f is missing - build did not produce it." >&2; exit 1; }
done

# ---- upload ----
echo "Uploading to s3://$BUCKET ..."
aws s3 sync dist "s3://$BUCKET" --delete \
  --cache-control "public,max-age=31536000,immutable" \
  --exclude index.html --exclude sw.js --exclude manifest.webmanifest

# Explicit content types: without them S3 may serve sw.js as octet-stream, and
# browsers refuse to register a service worker with a non-JavaScript type.
aws s3 cp dist/index.html "s3://$BUCKET/index.html" \
  --cache-control "no-cache" --content-type "text/html; charset=utf-8"
aws s3 cp dist/sw.js "s3://$BUCKET/sw.js" \
  --cache-control "no-cache" --content-type "application/javascript"
aws s3 cp dist/manifest.webmanifest "s3://$BUCKET/manifest.webmanifest" \
  --cache-control "no-cache" --content-type "application/manifest+json"

# ---- invalidate ----
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION" \
  --paths /index.html /sw.js /manifest.webmanifest --query Invalidation.Status --output text

# ---- verify (CloudFront serves index.html with a 200 for ANY missing file, so
# check the content type, not just the status) ----
echo "Verifying $SITE_URL ..."
fail=0
check() { # path, expected content-type fragment
  local type
  for _ in 1 2 3 4 5 6; do
    type="$(curl -sI "$SITE_URL/$1" | tr -d '\r' | awk -F': ' 'tolower($1)=="content-type"{print $2}')"
    case "$type" in *"$2"*) echo "  ok   /$1  ($type)"; return 0;; esac
    sleep 10   # invalidation takes a few seconds to propagate
  done
  echo "  FAIL /$1  got '$type', expected '$2'" >&2
  fail=1
}
check sw.js javascript
check manifest.webmanifest manifest+json
check "" text/html

[ "$fail" = 0 ] || { echo "Deployed, but verification failed - check the site." >&2; exit 1; }
echo "Deployed."
