import './diwali.css';
import Defs from './Defs';
import { Header, Hero, Offers, Divider, Footer, FooterSide, Gallery, Sticky, Listing, Side, CampaignCorners, CategoryDiya } from './slots';

// The Diwali theme pack. `slots` are the decoration points pages ask for via
// <FestivalDecor slot="..."/>; `offersTitle` swaps the bundle-offers heading;
// `badgeFor` returns a ribbon label for products that belong to this festival.
export default {
  id: 'diwali',
  name: 'Diwali',
  Defs,
  slots: {
    header: Header, hero: Hero, offers: Offers, divider: Divider, footer: Footer, footerSide: FooterSide,
    gallery: Gallery, sticky: Sticky, listing: Listing, side: Side, campaignCorners: CampaignCorners, categoryDiya: CategoryDiya,
  },
  offersTitle: 'Diwali Special Offers',
  logo: '/logos/witty-prints-diwali-logo-300x117.webp',
  // While live, the homepage hero freezes on this banner instead of
  // rotating, and clicking it goes straight to the Diwali collection.
  heroImage: '/hero pics/Diwali-1536x683.jpg',
  heroLink: '/categories/diwali',
  // Replaces the "Celebrate Every Month" banner in the homepage's monthly
  // campaign section - Default keeps its own image untouched.
  celebrateImage: '/festivals/diwali/celebrate-this-diwali.webp',
  badgeFor: (product, festival) => (product && product.festival === festival ? 'DIWALI SPECIAL' : null),
};
