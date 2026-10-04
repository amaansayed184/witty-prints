// Dussehra decoration slots. Every slot is absolutely positioned, aria-hidden
// and pointer-events-none: it never takes space, never blocks a tap, and is
// invisible to screen readers. Sizes step down on phones so it stays light.
//
// Where a slot sits in a box that was already tuned for another pack (the
// campaign corners, category sides, footer sides), it reuses that box exactly,
// so nothing new can collide with the content it was measured against.

function Strip({ pattern, height, className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none overflow-hidden ${className}`} style={{ height }}>
      <svg width="100%" height={height}>
        <rect width="100%" height={height} fill={`url(#${pattern})`} />
      </svg>
    </div>
  );
}

// Two hanging strands, drawn in a w x h design box and mirrored for the right-
// hand corner: a long marigold garland ending in a brass temple bell and
// tassel, and a shorter one ending in a saffron pennant. `intro` is the
// fraction of the height that is bare rope - used where the top of the piece
// overlaps the banner above it, so the flowers and bell hang clear of the
// banner's edge instead of sitting on its artwork.
function Strands({ w, h, intro = 0, mirror = false }) {
  const x1 = w * 0.3;
  const x2 = w * 0.74;
  const y0 = intro * h;

  // Sizes in design units (the box is w wide), picked so the pieces still read
  // at the smallest on-screen size (~46px wide).
  const FLOWER = 17, BELL_W = 24, BELL_H = 32.6, TASSEL = 12, SMALL = 14, PEN_W = 16, PEN_H = 30;
  const fit = (cap, step, reserve) => Math.max(1, Math.min(cap, Math.floor((h - 4 - y0 - reserve) / step)));
  const n1 = fit(5, FLOWER, 4 + BELL_H + TASSEL);
  const n2 = fit(3, SMALL, 4 + PEN_H);

  const end1 = y0 + 4 + n1 * FLOWER;
  const end2 = y0 + 4 + n2 * SMALL;

  const body = (
    <g>
      {/* long strand: garland, bell, tassel */}
      <line x1={x1} y1="0" x2={x1} y2={end1 + 2} stroke="#8A5A12" strokeWidth="1.8" />
      {Array.from({ length: n1 }, (_, i) => (
        <use key={i} href="#ds-marigold" x={x1 - FLOWER / 2 + (i % 2 ? 1.6 : -1.6)} y={y0 + 4 + i * FLOWER} width={FLOWER} height={FLOWER} />
      ))}
      <use href="#ds-bell" x={x1 - BELL_W / 2} y={end1} width={BELL_W} height={BELL_H} />
      {[-4.4, 0, 4.4].map((dx, i) => (
        <g key={dx}>
          <line x1={x1 + dx * 0.5} y1={end1 + BELL_H - 3} x2={x1 + dx * 1.7} y2={end1 + BELL_H + TASSEL - 3} stroke={i === 1 ? '#EE9627' : '#8A0E02'} strokeWidth="1.6" />
          <circle cx={x1 + dx * 1.7} cy={end1 + BELL_H + TASSEL - 2} r="2" fill="url(#ds-gold)" />
        </g>
      ))}

      {/* short strand: marigolds and a saffron pennant */}
      <line x1={x2} y1="0" x2={x2} y2={end2 + 2} stroke="#8A5A12" strokeWidth="1.8" />
      {Array.from({ length: n2 }, (_, i) => (
        <use key={i} href="#ds-marigold" x={x2 - SMALL / 2 + (i % 2 ? -1.2 : 1.2)} y={y0 + 4 + i * SMALL} width={SMALL} height={SMALL} />
      ))}
      <path d={`M${x2 - PEN_W / 2} ${end2}H${x2 + PEN_W / 2}V${end2 + PEN_H}L${x2} ${end2 + PEN_H - 7}L${x2 - PEN_W / 2} ${end2 + PEN_H}Z`} fill="url(#ds-flag-fill)" />
      <path d={`M${x2 - PEN_W / 2} ${end2}H${x2 + PEN_W / 2}`} stroke="#C98A0B" strokeWidth="1.8" />
      <circle cx={x2} cy={end2 + 10} r="3.6" fill="#FBE5A9" />
      <circle cx={x2} cy={end2} r="2.2" fill="url(#ds-gold)" />
    </g>
  );
  return mirror ? <g transform={`translate(${w} 0) scale(-1 1)`}>{body}</g> : body;
}

function HangingSvg({ w, h, intro, mirror, className }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${w} ${h}`} className={`ds-sway ${className}`}>
      <Strands w={w} h={h} intro={intro} mirror={mirror} />
    </svg>
  );
}

// Under the sticky header. Fades out once the page is scrolled: the header is
// sticky, so the pennants would otherwise ride over the text scrolling beneath.
export function Header({ scrolled = false }) {
  return (
    <Strip
      pattern="ds-bunting"
      height={28}
      className={`absolute left-0 right-0 top-full transition-opacity duration-300 ${scrolled ? 'opacity-0' : 'opacity-100'}`}
    />
  );
}

// Offers band: marigold-and-mango-leaf toran along the top, a faint temple
// skyline standing along the bottom (behind the offer cards).
export function Offers() {
  return (
    <>
      <Strip pattern="ds-toran" height={42} className="absolute inset-x-0 top-0" />
      <Strip pattern="ds-skyline" height={60} className="absolute inset-x-0 bottom-0 opacity-[0.1]" />
    </>
  );
}

// Bow and arrow with rules either side - sits under section headings.
export function Divider({ className = '' }) {
  return (
    <svg aria-hidden="true" width="220" height="40" viewBox="0 0 220 40" className={`pointer-events-none mx-auto block ${className}`} focusable="false">
      <line x1="0" y1="20" x2="70" y2="20" stroke="#D9A21B" strokeWidth="1.2" opacity=".7" />
      <line x1="150" y1="20" x2="220" y2="20" stroke="#D9A21B" strokeWidth="1.2" opacity=".7" />
      <use href="#ds-bow-arrow" x="74" y="4" width="72" height="32" />
      <use className="ds-twinkle" href="#ds-spark" x="54" y="12" width="12" height="12" />
      <use className="ds-twinkle ds-twinkle-b" href="#ds-spark" x="154" y="12" width="12" height="12" />
    </svg>
  );
}

// Footer: bow-and-arrow divider on its top edge, bunting along the bottom.
export function Footer() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-5 z-10 flex justify-center">
        <Divider />
      </div>
      <Strip pattern="ds-bunting" height={28} className="absolute inset-x-0 bottom-0" />
    </>
  );
}

// Footer body: a hanging garland-and-bell on each side. Footer.jsx reserves
// real horizontal room for these (see its `hasSideArt`/`sidePad`), sized a
// little wider than the boxes below at every breakpoint, so they sit in
// genuinely empty space next to the text columns - never over a word of it.
export function FooterSide() {
  const common = 'pointer-events-none select-none absolute top-0 aspect-[922/1536] w-[72px] sm:w-[88px] md:w-[86px] lg:w-[108px] xl:w-[132px] 2xl:w-[160px]';
  return (
    <>
      <HangingSvg w={92} h={154} className={`${common} left-0`} />
      <HangingSvg w={92} h={154} mirror className={`${common} right-0`} />
    </>
  );
}

// Product photo: a marigold posy in each bottom corner.
export function Gallery() {
  return (
    <>
      <svg aria-hidden="true" viewBox="0 0 64 56" className="pointer-events-none absolute bottom-2 left-2 z-10 w-11 sm:w-14"><use href="#ds-posy" width="64" height="56" /></svg>
      <svg aria-hidden="true" viewBox="0 0 64 56" className="pointer-events-none absolute bottom-2 right-2 z-10 w-11 sm:w-14 -scale-x-100"><use href="#ds-posy" width="64" height="56" /></svg>
    </>
  );
}

// Sticky add-to-cart bar: pennants strung along its top edge.
export function Sticky() {
  return <Strip pattern="ds-bunting" height={28} className="absolute inset-x-0 bottom-full" />;
}

// Category banner: a swag of pennants across the top of the banner image.
export function Listing() {
  return <Strip pattern="ds-bunting" height={28} className="absolute inset-x-0 top-0 z-10" />;
}

// MonthlyCampaign's promo panel: a hanging garland-and-bell from each top
// corner. Same boxes the Diwali art was sized to (short enough on mobile to
// stay clear of the heading below).
export function CampaignCorners() {
  return (
    <>
      <HangingSvg
        w={100} h={165.88}
        className="pointer-events-none select-none absolute top-0 left-2 sm:left-3 z-0 aspect-[340/564] w-[46px] sm:w-[64px] lg:w-[80px]"
      />
      <HangingSvg
        w={100} h={156.76} mirror
        className="pointer-events-none select-none absolute top-0 right-2 sm:right-3 z-0 aspect-[340/533] w-[46px] sm:w-[64px] lg:w-[80px]"
      />
    </>
  );
}

// Shop By Category: a hanging garland-and-bell either side of the heading,
// pulled up so the rope runs into the hero banner above it. The offsets and
// widths are the same collision-checked boxes used for the Diwali art
// (against the heading, the carousel viewport, its arrows and the mobile
// row, at 375/640/768/1024/1280px) - the bare-rope `intro` is the part that
// overlaps the banner, so the flowers and bell sit below its edge.
export function CategorySide() {
  return (
    <>
      <HangingSvg
        w={100} h={156.76} intro={0.42}
        className="pointer-events-none select-none absolute -top-[45px] sm:-top-12 lg:-top-[53px] left-3 sm:left-4 lg:left-16 z-0 aspect-[340/533] w-14 sm:w-20 lg:w-[87px]"
      />
      <HangingSvg
        w={100} h={165.88} intro={0.42} mirror
        className="pointer-events-none select-none absolute -top-[45px] sm:-top-12 lg:-top-[53px] right-3 sm:right-4 lg:right-16 z-0 aspect-[340/564] w-14 sm:w-20 lg:w-[82px]"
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
      <svg width="100" height="100%" style={{ marginLeft: side === 'left' ? -44 : 0 }} opacity=".16">
        <rect width="100" height="100%" fill="url(#ds-mandalas)" />
      </svg>
    </div>
  );
  return <>{strip('left')}{strip('right')}</>;
}
