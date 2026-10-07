import './diwali.css';
import cursorNormal from './cursor-diya@2x.png';
import cursorLink from './cursor-diya-link@2x.png';
import Defs from './Defs';
import { Offers, Divider, Footer, FooterSide, Gallery, Sticky, Side, CampaignCorners, CategorySide } from './slots';

// The Diwali theme pack. `slots` are the decoration points pages ask for via
// <FestivalDecor slot="..."/>; `offersTitle` swaps the bundle-offers heading;
// `badgeFor` returns a ribbon label for products that belong to this festival.
export default {
  id: 'diwali',
  name: 'Diwali',
  Defs,
  slots: {
    offers: Offers, divider: Divider, footer: Footer, footerSide: FooterSide,
    gallery: Gallery, sticky: Sticky, side: Side, campaignCorners: CampaignCorners, categorySide: CategorySide,
  },
  // Artwork for the smooth cursor (SmoothCursor.jsx): the 2x PNGs, shown at 32px,
  // click point at `hot` (CSS px) - the same files and hotspot the CSS cursor uses.
  cursor: { normal: cursorNormal, link: cursorLink, hot: [5, 5], glow: 'rgba(255, 190, 70, 0.55)' },
  offersTitle: 'Diwali Special Offers',
  // No `logo`: the brand's own W mark stays as-is in every festival (see Logo.jsx).
  // While live, the homepage hero freezes on this banner instead of
  // rotating, and clicking it goes straight to the Diwali collection.
  heroImage: '/hero pics/Diwali-1536x683.jpg',
  heroLink: '/categories/diwali',
  // Replaces the "Celebrate Every Month" banner in the homepage's monthly
  // campaign section - Default keeps its own image untouched.
  celebrateImage: '/festivals/diwali/celebrate-this-diwali.webp',
  celebrateAlt: 'Celebrate This Diwali - Customize Now',
  // Colours for that section's right-hand promo panel (see MonthlyCampaign).
  campaign: {
    panel: '#FFF3D6',
    ring: '#e8c46b',
    eyebrow: '#b3791a',
    heading: 'linear-gradient(90deg, oklch(0.76 0.17 58), oklch(0.7 0.19 355))',
  },
  badgeFor: (product, festival) => (product && product.festival === festival ? 'DIWALI SPECIAL' : null),
};
