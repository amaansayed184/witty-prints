import './dussehra.css';
import cursorNormal from './cursor-arrow@2x.png';
import cursorLink from './cursor-arrow-link@2x.png';
import Defs from './Defs';
import { Offers, Divider, Footer, FooterSide, Gallery, Sticky, Side, CampaignCorners, CategorySide } from './slots';

// The Dussehra theme pack: Ram's bow and arrow, Ravan's ten heads (in the
// preloader), temple skylines, marigold torans and saffron pennants, in a
// saffron / marigold decor; the site's own colours are left as they are. `slots` are the decoration points pages ask for via
// <FestivalDecor slot="..."/>; the homepage hero needs no slot because the
// supplied banner already carries its own garlands and diyas.
export default {
  id: 'dussehra',
  name: 'Dussehra',
  Defs,
  slots: {
    offers: Offers, divider: Divider, footer: Footer, footerSide: FooterSide,
    gallery: Gallery, sticky: Sticky, side: Side,
    campaignCorners: CampaignCorners, categorySide: CategorySide,
  },
  // Artwork for the smooth cursor (SmoothCursor.jsx): the 2x PNGs, shown at 32px,
  // click point at `hot` (CSS px) - the same files and hotspot the CSS cursor uses.
  cursor: { normal: cursorNormal, link: cursorLink, hot: [2, 2], glow: 'rgba(245, 160, 60, 0.5)' },
  offersTitle: 'Dussehra Special Offers',
  // No `logo`: the brand's own W mark stays as-is in every festival (see Logo.jsx).
  // While live, the homepage hero freezes on this banner instead of rotating,
  // and clicking it goes straight to the Dussehra collection.
  heroImage: '/hero pics/Dussehra-1881x836-v2.webp',
  heroLink: '/categories/dussehra',
  // Replaces the "Celebrate Every Month" banner in the homepage's monthly
  // campaign section - Default keeps its own image untouched. (Rename the file
  // when replacing it: browsers cache images by URL for up to 30 days.)
  celebrateImage: '/festivals/dussehra/celebrate-this-dussehra-v2.webp',
  celebrateAlt: 'Celebrate This Dussehra - Customize Now',
  // Colours for that section's right-hand promo panel: the site's normal ones.
  campaign: {
    panel: '#FAF6F0',
    ring: '#E4DCF0',
    eyebrow: '#5E4DA1',
    heading: 'linear-gradient(90deg, #18181B, #18181B)',
  },
  // No themeColor: the mobile browser bar keeps the site's own colour.
  badgeFor: (product, festival) => (product && product.festival === festival ? 'DUSSEHRA SPECIAL' : null),
};
