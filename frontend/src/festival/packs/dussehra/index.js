import './dussehra.css';
import Defs from './Defs';
import { Header, Offers, Divider, Footer, FooterSide, Gallery, Sticky, Listing, Side, CampaignCorners, CategorySide } from './slots';

// The Dussehra theme pack: Ram's bow and arrow, Ravan's ten heads (in the
// preloader), temple skylines, marigold torans and saffron pennants, in a
// kumkum-maroon / brick / saffron palette applied site-wide (see
// dussehra.css). `slots` are the decoration points pages ask for via
// <FestivalDecor slot="..."/>; the homepage hero needs no slot because the
// supplied banner already carries its own garlands and diyas.
export default {
  id: 'dussehra',
  name: 'Dussehra',
  Defs,
  slots: {
    header: Header, offers: Offers, divider: Divider, footer: Footer, footerSide: FooterSide,
    gallery: Gallery, sticky: Sticky, listing: Listing, side: Side,
    campaignCorners: CampaignCorners, categorySide: CategorySide,
  },
  offersTitle: 'Dussehra Special Offers',
  logo: '/logos/witty-prints-dussehra-logo-600x234.webp',
  // While live, the homepage hero freezes on this banner instead of rotating,
  // and clicking it goes straight to the Dussehra collection.
  heroImage: '/hero pics/Dussehra-1882x836.webp',
  heroLink: '/categories/dussehra',
  // Replaces the "Celebrate Every Month" banner in the homepage's monthly
  // campaign section - Default keeps its own image untouched. (Rename the file
  // when replacing it: browsers cache images by URL for up to 30 days.)
  celebrateImage: '/festivals/dussehra/celebrate-this-dussehra-v2.webp',
  celebrateAlt: 'Celebrate This Dussehra - Customize Now',
  // Colours for that section's right-hand promo panel (see MonthlyCampaign).
  campaign: {
    panel: '#FFF0DA',
    ring: '#E0A04A',
    eyebrow: '#9E3521',
    heading: 'linear-gradient(90deg, #8F2713, #D9611A)',
  },
  // Mobile browser chrome (address bar) colour while the festival is live.
  themeColor: '#811406',
  badgeFor: (product, festival) => (product && product.festival === festival ? 'DUSSEHRA SPECIAL' : null),
};
