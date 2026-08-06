// Feature flags — read once at build time via Vite env vars.

/**
 * Gates the entire wallet/loyalty-points module: earning, redemption, and
 * every UI display of a balance. Kept off for the MVP launch — the existing
 * redemption code has an unresolved double-spend race (see SECURITY.md),
 * and disabling the whole module is cheaper and safer under time pressure
 * than surgically disabling just the risky part. Flip back on post-launch
 * once ROADMAP_POST_LAUNCH.md's wallet fix lands — this one flag is the
 * only thing that should need to change on the frontend side.
 */
export const WALLET_ENABLED = import.meta.env.VITE_WALLET_ENABLED === 'true';

/**
 * Shows the "Demo payment mode" notice at checkout. Must match the
 * backend's RAZORPAY_MOCK_ENABLED (see razorpay.js) — this flag only
 * controls the UI notice, the backend flag is what actually decides whether
 * a real Razorpay order gets created. Added 2026-07-29 so the checkout
 * flow can be exercised end-to-end before real Razorpay credentials exist
 * (deferred to the main-account migration). Turn off once real keys land.
 */
export const RAZORPAY_MOCK_ENABLED = import.meta.env.VITE_RAZORPAY_MOCK_ENABLED === 'true';
