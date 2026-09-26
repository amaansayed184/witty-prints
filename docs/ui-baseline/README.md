# UI baseline — before festival theming

Reference screenshots of the live storefront exactly as deployed on **2026-09-26**
(commit `98efd81`, git tag **`pre-festival-theming`**), taken before the festival
theming work began. Mobile (390 px) and desktop (1280 px), full page.

| Page | Mobile | Desktop |
|---|---|---|
| Home | `home-mobile.webp` | `home-desktop.webp` |
| Category (Diwali) | `category-diwali-mobile.webp` | `category-diwali-desktop.webp` |
| Product | `product-mobile.webp` | `product-desktop.webp` |
| Cart | `cart-mobile.webp` | `cart-desktop.webp` |

## Getting back to exactly this UI

- **Code:** `git checkout pre-festival-theming` (or `git diff pre-festival-theming` to see everything festival theming changed).
- **Redeploy it:** from that checkout, `frontend/deploy.sh`.
- **Without touching code:** festival theming keeps a **"Default"** theme pack that reproduces this look; switching the active festival to Default (admin Themes page) restores it on the live site immediately.

Screenshots are for eyeballing regressions: after any theming change, the Default pack should look like these.
