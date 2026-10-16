# Festival theme system

How the storefront re-skins itself for a festival (Diwali, Dussehra, ...), how the
preloader works, and how to add the next festival. Written at handover, October 2026.

## What it does

An admin picks the **active festival** on `/admin/themes`. The whole storefront (home,
listings, product, cart, header, footer) then shows that festival's pack:

- hero banner on the homepage (frozen on one banner, links to the collection)
- decorations: garlands, lanterns, diyas, pennants, corner art, dividers (inline SVG and WebP)
- "Celebrate ..." photo in the homepage monthly-campaign section, and that panel's colours
- a festival badge on that festival's products ("DUSSEHRA SPECIAL")
- a festival cursor (diya / archer's arrow) that glides smoothly
- optionally a full-screen **preloader** (Dussehra: a theme video)
- optionally a site-wide **colour remap** (Dussehra had one; it was removed in October at
  the client's request - the site keeps its normal purple, only decor is festive)

With no festival active (or an unknown slug), the site shows the **Default** look, and
visitors download no festival code at all (each pack is its own lazy chunk).

Safety net: git tag `pre-festival-theming` is the UI before any theming, with screenshots
in `docs/ui-baseline/`.

## How the live festival is chosen

1. `?festival=<slug>` in the URL - a **preview** for that browser only (a "Previewing" pill
   appears bottom-left with an Exit button). `?festival=off` previews the Default look.
2. Otherwise the live setting from the API: `GET /v1/site/festival` ->
   `{"festival":"dussehra"}` (public, read by every visitor). Admins write it from
   `/admin/themes`.
3. Otherwise the last value this browser saw (so the first paint is already right).

The slug must match an existing theme slug in the database (the admin Themes list).
**Never change the live festival without being asked** - it is the client's switch.

## Where the code lives

| What | Where |
|---|---|
| Pack registry (which festivals have a pack) | `frontend/src/festival/registry.js` |
| Provider (reads the setting, loads the pack, sets `html[data-festival]`, browser-bar colour) | `frontend/src/festival/FestivalProvider.jsx` |
| Decoration slots pages ask for (`<FestivalDecor slot="footer"/>` ...) | `frontend/src/festival/FestivalDecor.jsx` |
| Gliding cursor | `frontend/src/festival/SmoothCursor.jsx` |
| A pack | `frontend/src/festival/packs/<slug>/` - `index.js` (the pack object), `<slug>.css`, `slots.jsx`, `Defs.jsx` (shared SVG defs), cursor PNG/SVGs |
| Festival images | `frontend/public/festivals/<slug>/` |
| Hero banners | `frontend/public/hero pics/` |
| Admin switch | `frontend/src/modules/admin/` Themes page; backend route `site/festival` in `backend/src/lambda/api.js` |

### The pack object (`packs/<slug>/index.js`)

```js
export default {
  id: 'dussehra', name: 'Dussehra',
  Defs,                       // shared SVG <defs>
  slots: { offers, divider, footer, footerSide, gallery, sticky, side, campaignCorners, categorySide },
  cursor: { normal, link, hot: [2, 2], glow: 'rgba(...)' },
  offersTitle: 'Dussehra Special Offers',
  heroImage: '/hero pics/Dussehra-1881x836-v2.webp',  // homepage hero while live
  heroLink: '/categories/dussehra',
  celebrateImage: '/festivals/dussehra/celebrate-this-dussehra-v2.webp',
  campaign: { panel, ring, eyebrow, heading },        // monthly-campaign panel colours
  // themeColor: '#...'       // optional: mobile browser-bar colour
  badgeFor: (product, festival) => (product?.festival === festival ? 'DUSSEHRA SPECIAL' : null),
};
```

### Pack CSS

Everything is scoped to `html[data-festival='<slug>']`, so it can never leak into the
Default look. The stylesheet is unlayered, so it beats Tailwind utilities without
`!important`.

To recolour the whole site for a festival, remap the Tailwind brand ramp
(`--color-brand-50 ... -950`) under that selector, keeping each step's lightness the same
as the purple it replaces. Also override the purples written as literal hex in class names
(`#5b3d8e`, `#5e4da1`, `#4a3075`, `#4d3a91`, `#3d2d8c`, `#7c6bc7`, `#f3eefc` ...). Git
history of `packs/dussehra/dussehra.css` before commit `b78f01d` has a complete worked
example. Decorations reuse the collision-tuned boxes (`CategorySide`, `CampaignCorners`,
`FooterSide`) so new art doesn't overlap content.

## Adding a new festival (checklist)

1. Create the theme in `/admin/themes` if it doesn't exist; note its slug.
2. Copy `packs/dussehra/` to `packs/<slug>/`, change the art, text and images.
3. Register it in `registry.js` (`PACKS`).
4. Put images in `public/festivals/<slug>/` and the hero in `public/hero pics/`.
   **Give every new or replaced image a new file name** (e.g. `-v2`). The CDN caches
   images as immutable for a long time; overwriting a file under the same name means
   visitors keep seeing the old one.
5. Preview with `?festival=<slug>` on phone and laptop, then deploy (`frontend/deploy.sh`).
6. Tag that festival's products in the catalog (`festival: '<slug>'`), otherwise the hero
   link and badges have nothing to show.
7. The admin switches it on in `/admin/themes` when the client wants.

## Preloader (Dussehra theme video)

The only preloader in use is the Dussehra **theme video** (8 s, supplied by the client).
It plays once per browser session.

| Piece | Role |
|---|---|
| `frontend/index.html` (inline script, `PRELOADERS`) | builds the `<video>` inside `#wp-preboot` at first paint, downloads it first at high priority, picks HQ or the light fallback by measured speed |
| `frontend/src/main.jsx` | holds the React app back up to 7 s so page images don't starve the video on phones |
| `frontend/src/preloader/Preloader.jsx` (`VIDEO_PRELOADERS`) | which festival has which video |
| `frontend/src/preloader/VideoPreloader.jsx` + `.css`, `handoff.css` | adopts the video, Skip button after 1.2 s, dissolves into the site at ~6.55 s while the frame is still bright (the video itself fades to black at the end - the client disliked that) |
| `frontend/src/preloader/shouldShow.js` (`PRELOADER_FESTIVALS`) | which festivals have a preloader; once-per-session rule |
| `frontend/public/festivals/dussehra/preloader/` | `theme-desktop-hq-v2.mp4`, `theme-mobile-hq-v2.mp4` (~3.9 MB, default), `theme-*-v1.mp4` (~1 MB, slow-connection fallback), `theme-mobile-alpha-v3.webm` (transparent, for Android phones), `poster-*-v1.webp` |

- On Android phones the transparent WebM plays and fades itself out to reveal the site (no overlay fade).
- iPhones and slow connections use the MP4 with the dissolve.
- Reduced-motion, Save-Data and 2G get the poster only.
- Replay it with `?preloader=replay`.

Adding a preloader for another festival needs an entry in all three places: `PRELOADERS`
(index.html), `VIDEO_PRELOADERS` (Preloader.jsx) and `PRELOADER_FESTIVALS` (shouldShow.js).
If the video file is replaced, re-check the dissolve timing.

Earlier preloader designs are kept as git tags: `preloader-picture-bar-v1`,
`preloader-picture-logo-v1`, `preloader-video-mobile-mp4-v1`. Diwali's canvas preloader is
still in the code but switched off.

## Scroll animations

Every storefront page uses one effect, modelled on karmikh.com: headings, the paragraph
under them, grid cards and whole carousels slide up 2rem and fade in once (0.6 s, 75 ms
stagger).

- **Code:** `frontend/src/modules/shared/hooks/useScrollTriggers.js` plus `scrollTrigger.css`, mounted in `MainLayout`.
- **Opting out:** add `data-no-scroll-anim` to an element.
- **Where it's off:** checkout, order-success and auth pages, and for reduced motion.
- **Preloader:** animations wait for the preloader to finish (the `wp:preloader-release` event).
- **History:** the client rejected varied per-section effects as too slow, so don't add them back unless asked.

## Known gaps

- The topbar text ("Pre book by 15th Oct for Diwali Delivery...") is hardcoded in
  `frontend/src/shared/navigation/TopBar.jsx`; change it there.
- As of 16 Oct 2026 **no products are tagged `dussehra` or `diwali`**, so the Dussehra hero
  link (`/categories/dussehra`) and the "DUSSEHRA SPECIAL" badge have nothing to show until
  products are tagged.
