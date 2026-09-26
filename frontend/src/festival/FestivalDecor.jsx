import { useFestival } from './festivalContext';

/**
 * Renders the active festival's decoration for a named slot, or nothing.
 * On the Default look (or before a pack has loaded) it renders null, so the
 * page's DOM is exactly what it was before festival theming existed.
 */
export default function FestivalDecor({ slot, ...props }) {
  const { pack } = useFestival();
  const Slot = pack?.slots?.[slot];
  return Slot ? <Slot {...props} /> : null;
}
