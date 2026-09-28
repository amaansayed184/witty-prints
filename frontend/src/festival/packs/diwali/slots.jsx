// Diwali decoration slots. Every slot is absolutely positioned, aria-hidden and
// pointer-events-none: it never takes space, never blocks a tap, and is
// invisible to screen readers. Sizes step down on phones so it stays light.

const HANGING = [
  { x: 30, len: 0, kind: 'bauble', size: 22 },
  { x: 74, len: 22, kind: 'lantern', size: 40 },
  { x: 118, len: 0, kind: 'bauble', size: 18 },
  { x: 156, len: 26, kind: 'lantern', size: 30 },
];

function Strip({ pattern, height, className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`} style={{ height }}>
      <svg width="100%" height={height}>
        <rect width="100%" height={height} fill={`url(#${pattern})`} />
      </svg>
    </div>
  );
}

function HangingCluster({ className = '' }) {
  return (
    <svg viewBox="0 0 180 190" className={className} focusable="false">
      {HANGING.map(({ x, len, kind, size }) => (
        <g key={x}>
          <line x1={x} y1="0" x2={x} y2={len} stroke="#D9A21B" strokeWidth="1.4" />
          {kind === 'lantern'
            ? <use href="#dw-lantern" x={x - size / 2} y={len} width={size} height={size * 1.875} />
            : <use href="#dw-bauble" x={x - size / 2} y={len} width={size} height={size * 1.42} />}
        </g>
      ))}
    </svg>
  );
}

// Under the sticky header. Fades out once the page is scrolled: the header is
// sticky, so the lights would otherwise ride over the text scrolling beneath.
export function Header({ scrolled = false }) {
  return (
    <Strip
      pattern="dw-lights"
      height={24}
      className={`absolute left-0 right-0 top-full transition-opacity duration-300 ${scrolled ? 'opacity-0' : 'opacity-100'}`}
    />
  );
}

// Homepage hero: lanterns hang from both top corners.
export function Hero() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-between px-1 sm:px-6 lg:px-24">
      <HangingCluster className="h-[104px] w-auto sm:h-[140px] lg:h-[230px]" />
      <HangingCluster className="h-[104px] w-auto sm:h-[140px] lg:h-[230px] -scale-x-100" />
    </div>
  );
}

// Offers band: marigold garland along the top, rosettes cropped in the corners.
export function Offers() {
  return (
    <>
      <Strip pattern="dw-garland" height={34} className="absolute inset-x-0 top-0" />
      <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-6 -left-10 w-[120px] opacity-50 md:-left-16 md:w-[220px]"><use href="#dw-rosette" width="100" height="100" /></svg>
      <svg aria-hidden="true" viewBox="0 0 100 100" className="pointer-events-none absolute -bottom-6 -right-10 w-[120px] opacity-50 md:-right-16 md:w-[220px]"><use href="#dw-rosette" width="100" height="100" /></svg>
    </>
  );
}

// Diya with sparks and rules either side - sits under section headings.
export function Divider({ className = '' }) {
  return (
    <svg aria-hidden="true" width="220" height="40" viewBox="0 0 220 40" className={`pointer-events-none mx-auto block ${className}`} focusable="false">
      <line x1="0" y1="20" x2="76" y2="20" stroke="#D9A21B" strokeWidth="1.2" opacity=".7" />
      <line x1="144" y1="20" x2="220" y2="20" stroke="#D9A21B" strokeWidth="1.2" opacity=".7" />
      <use href="#dw-diya" x="94" y="6" width="32" height="28" />
      <use className="dw-twinkle" href="#dw-spark" x="62" y="12" width="12" height="12" />
      <use className="dw-twinkle dw-twinkle-b" href="#dw-spark" x="146" y="12" width="12" height="12" />
    </svg>
  );
}

// Footer: diya divider on its top edge, string lights along the bottom.
export function Footer() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-5 z-10 flex justify-center">
        <Divider />
      </div>
      <Strip pattern="dw-lights" height={24} className="absolute inset-x-0 bottom-0" />
    </>
  );
}

// Footer body: the two hand-illustrated lanterns, hanging from the top of
// each side. Footer.jsx reserves real horizontal room for these (see its
// `hasSideArt`/`sidePad`) sized a little wider than the images below at every
// breakpoint, so they sit in genuinely empty space next to the text columns -
// never over a word of it - at any viewport width, not just on wide screens.
// Both source images are cropped tight to their own artwork (no transparent
// margin), so placed flush left-0/right-0 the art itself touches the true
// edge, not just the invisible edge of the <img> box.
export function FooterSide() {
  const common = 'pointer-events-none absolute top-0 aspect-[922/1536] w-[72px] sm:w-[88px] md:w-[86px] lg:w-[108px] xl:w-[132px] 2xl:w-[160px] select-none';
  return (
    <>
      <img aria-hidden="true" alt="" src="/festivals/diwali/footer-lantern-left-v2.webp" className={`${common} left-0`} loading="lazy" />
      <img aria-hidden="true" alt="" src="/festivals/diwali/footer-lantern-right-v2.webp" className={`${common} right-0`} loading="lazy" />
    </>
  );
}

// Product photo: a diya glows in each bottom corner.
export function Gallery() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 64 56" className="pointer-events-none absolute bottom-2 left-2 z-10 w-11 sm:w-14"><use href="#dw-diya" width="64" height="56" /></svg>
      <svg aria-hidden="true" viewBox="0 0 64 56" className="pointer-events-none absolute bottom-2 right-2 z-10 w-11 sm:w-14"><use href="#dw-diya" width="64" height="56" /></svg>
    </>
  );
}

// Sticky add-to-cart bar: lights along its top edge.
export function Sticky() {
  return <Strip pattern="dw-lights" height={24} className="absolute inset-x-0 bottom-full" />;
}

// Category banner: a swag of lights across the top of the banner image.
export function Listing() {
  return <Strip pattern="dw-lights" height={24} className="absolute inset-x-0 top-0 z-10" />;
}

// MonthlyCampaign's promo panel: the two hand-illustrated diya pairs, hanging
// from its top corners. Sized short/small enough on mobile to stay clear of
// the heading text below (measured, not guessed - see MonthlyCampaign.jsx);
// each image is oriented so its LARGER diya sits at the true outer corner and
// its smaller one reaches toward the centre, minimising how far into the
// heading's own space either one extends.
export function CampaignCorners() {
  return (
    <>
      <img
        aria-hidden="true" alt="" loading="lazy"
        src="/festivals/diwali/campaign-diya-left.webp"
        className="pointer-events-none select-none absolute top-0 left-2 sm:left-3 z-0 aspect-[340/564] w-[46px] sm:w-[64px] lg:w-[80px]"
      />
      <img
        aria-hidden="true" alt="" loading="lazy"
        src="/festivals/diwali/campaign-diya-right.webp"
        className="pointer-events-none select-none absolute top-0 right-2 sm:right-3 z-0 aspect-[340/533] w-[46px] sm:w-[64px] lg:w-[80px]"
      />
    </>
  );
}

// Shop By Category: the same two hand-illustrated diya-pair images used on
// MonthlyCampaign's panel, hung just inside the section's top corners with a
// small negative top offset so the chain's top link is pulled up into the
// hero banner above rather than merely touching its bottom edge - reads as
// one continuous hang instead of two separate pieces. Nudged in from the
// true edge rather than flush against it. (Aspect ratios match each file's
// actual crop - 533 tall for the left image, 564 for the right - unlike
// CampaignCorners above, which mistakenly has them swapped.)
export function CategorySide() {
  return (
    <>
      <img
        aria-hidden="true" alt="" loading="lazy"
        src="/festivals/diwali/campaign-diya-left.webp"
        className="pointer-events-none select-none absolute -top-[45px] sm:-top-12 lg:-top-[59px] left-3 sm:left-4 lg:left-10 z-0 aspect-[340/533] w-14 sm:w-20 lg:w-[90px]"
      />
      <img
        aria-hidden="true" alt="" loading="lazy"
        src="/festivals/diwali/campaign-diya-right.webp"
        className="pointer-events-none select-none absolute -top-[45px] sm:-top-12 lg:-top-[59px] right-3 sm:right-4 lg:right-10 z-0 aspect-[340/564] w-14 sm:w-20 lg:w-[84px]"
      />
    </>
  );
}

// Homepage margins on wide screens only (>= 1536px, where there is real
// empty margin). Multiply-blended so it shows on white and sinks into dark bands.
export function Side() {
  const strip = (side) => (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-y-0 ${side === 'left' ? 'left-0' : 'right-0'} hidden w-[56px] overflow-hidden 2xl:block`}
      style={{ mixBlendMode: 'multiply' }}
    >
      <svg width="100" height="100%" style={{ marginLeft: side === 'left' ? -44 : 0 }} opacity=".18">
        <rect width="100" height="100%" fill="url(#dw-rosettes)" />
      </svg>
    </div>
  );
  return <>{strip('left')}{strip('right')}</>;
}
