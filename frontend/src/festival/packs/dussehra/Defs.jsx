// Shared vector art for the Dussehra pack, defined once in a hidden <svg> and
// referenced everywhere with <use>/pattern fills. Pure code - no image files.
//
// Palette (sampled from the supplied banner): kumkum maroon #8A0E02, brick
// #AD3202, saffron #EE9627, marigold #F5BE6B, cream-gold #FBE5A9, temple
// brown #511909, mango-leaf green.

const PENNANTS = ['#EE9627', '#8A0E02', '#F5BE6B', '#C2410C'];

// One swag of pennants, 84 wide, that tiles seamlessly (the string starts and
// ends at the same height; no pennant crosses the tile edge).
const swagY = (t) => 4 + 16 * t * (1 - t);
const pennants = [10, 31, 52, 73].map((x, i) => ({ x, y: swagY(x / 84), c: PENNANTS[i % PENNANTS.length] }));

// Marigolds and hanging mango leaves along one 96-wide swag.
const toranY = (t) => 6 + 28 * t * (1 - t);
const toranFlowers = [24, 56, 88].map((x) => ({ x, y: toranY(x / 96) }));
const toranLeaves = [8, 40, 72].map((x) => ({ x, y: toranY(x / 96) }));

const PETALS = Array.from({ length: 12 }, (_, i) => i * 30);

// A small stepped-spire temple with a flag, centred on x=c, standing on y=60.
const temple = (c) => (
  <g key={c}>
    <path d={`M${c - 17} 60V46H${c + 17}V60ZM${c - 13} 46V37H${c + 13}V46ZM${c - 9} 37V29H${c + 9}V37ZM${c - 5} 29L${c} 12L${c + 5} 29Z`} />
    <rect x={c - 0.6} y="2" width="1.2" height="11" />
    <path d={`M${c + 0.6} 2L${c + 10} 5.5L${c + 0.6} 9Z`} />
  </g>
);
// A domed shrine centred on x=c.
const shrine = (c) => (
  <g key={c}>
    <path d={`M${c - 15} 60V47Q${c} 27 ${c + 15} 47V60Z`} />
    <rect x={c - 0.6} y="24" width="1.2" height="8" />
    <circle cx={c} cy="23" r="1.8" />
  </g>
);

export default function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ds-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F9D46B" />
          <stop offset="1" stopColor="#C98A0B" />
        </linearGradient>
        <linearGradient id="ds-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8F5E0A" />
          <stop offset=".45" stopColor="#F5D06B" />
          <stop offset="1" stopColor="#B07712" />
        </linearGradient>
        <linearGradient id="ds-leaf-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3E9A45" />
          <stop offset="1" stopColor="#1F5E27" />
        </linearGradient>
        <linearGradient id="ds-flag-fill" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#F59A23" />
          <stop offset="1" stopColor="#DE6A18" />
        </linearGradient>

        <symbol id="ds-marigold" viewBox="0 0 28 28">
          <g fill="#F28C1A">
            <circle cx="14" cy="5" r="5" /><circle cx="14" cy="23" r="5" />
            <circle cx="5" cy="14" r="5" /><circle cx="23" cy="14" r="5" />
            <circle cx="7.6" cy="7.6" r="4.6" /><circle cx="20.4" cy="7.6" r="4.6" />
            <circle cx="7.6" cy="20.4" r="4.6" /><circle cx="20.4" cy="20.4" r="4.6" />
          </g>
          <circle cx="14" cy="14" r="6.5" fill="#FFC23A" />
          <circle cx="14" cy="14" r="2.6" fill="#C2410C" />
        </symbol>

        <symbol id="ds-leaf" viewBox="0 0 16 30">
          <path d="M8 0C15 7 15 21 8 30C1 21 1 7 8 0Z" fill="url(#ds-leaf-fill)" />
          <path d="M8 3V28" stroke="#BFE3B0" strokeWidth=".9" opacity=".7" />
        </symbol>

        <symbol id="ds-flag" viewBox="0 0 34 48">
          <rect x="2" y="0" width="2.4" height="48" rx="1.2" fill="#6B3A12" />
          <circle cx="3.2" cy="2" r="2.6" fill="url(#ds-gold)" />
          <path d="M4.4 5H32L25 13.5L32 22H4.4Z" fill="url(#ds-flag-fill)" />
          <path d="M4.4 5H32M4.4 22H32" stroke="#C98A0B" strokeWidth="1" />
          <circle cx="13" cy="13.5" r="3.4" fill="#FBE5A9" />
        </symbol>

        <symbol id="ds-bell" viewBox="0 0 28 38">
          <circle cx="14" cy="3" r="2.6" fill="none" stroke="#B07712" strokeWidth="1.6" />
          <path d="M6 25C6 14 9.5 8 14 8C18.5 8 22 14 22 25Z" fill="url(#ds-brass)" />
          <path d="M3.5 25H24.5L23.2 29.5H4.8Z" fill="#C98A0B" />
          <path d="M3.5 25H24.5" stroke="#F5D06B" strokeWidth="1" />
          <circle cx="14" cy="32.6" r="2.7" fill="url(#ds-gold)" />
          <path d="M10 12C9 16 8.6 20 8.8 24" stroke="#FFF3C4" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
        </symbol>

        {/* Ram's bow with the arrow drawn back - the divider's centrepiece. */}
        <symbol id="ds-bow-arrow" viewBox="0 0 72 32">
          <path d="M14 3Q1 16 14 29" fill="none" stroke="#6B3A12" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M14 3Q2.6 16 14 29" fill="none" stroke="#E7B24A" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M14 3V29" stroke="#8A0E02" strokeWidth=".9" />
          <path d="M8 16H64" stroke="#6B3A12" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M64 16L55 11.5L57.5 16L55 20.5Z" fill="url(#ds-gold)" />
          <path d="M8 16L14 12L13 16L14 20Z" fill="#C2185B" />
        </symbol>

        <symbol id="ds-spark" viewBox="0 0 24 24">
          <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="#F5BE6B" />
        </symbol>

        {/* Three marigolds and two leaves: product-photo corner posy. */}
        <symbol id="ds-posy" viewBox="0 0 64 56">
          <use href="#ds-leaf" x="3" y="16" width="14" height="26" transform="rotate(-34 10 29)" />
          <use href="#ds-leaf" x="44" y="14" width="14" height="26" transform="rotate(30 51 27)" />
          <use href="#ds-marigold" x="6" y="24" width="26" height="26" />
          <use href="#ds-marigold" x="32" y="20" width="26" height="26" />
          <use href="#ds-marigold" x="19" y="4" width="24" height="24" />
        </symbol>

        {/* Sun-mandala, for the faint page margins on very wide screens. */}
        <symbol id="ds-mandala" viewBox="0 0 100 100">
          <g fill="#F28C28">
            {PETALS.map((a) => <ellipse key={a} cx="50" cy="23" rx="6" ry="21" transform={`rotate(${a} 50 50)`} />)}
          </g>
          <g fill="#AD3202">
            {PETALS.map((a) => <ellipse key={a} cx="50" cy="34" rx="4" ry="11" transform={`rotate(${a + 15} 50 50)`} />)}
          </g>
          <circle cx="50" cy="50" r="12" fill="#FFC23A" />
          <circle cx="50" cy="50" r="5" fill="#8A0E02" />
        </symbol>

        {/* Tiling strips: fill a full-width <rect> and they repeat at any width. */}
        <pattern id="ds-bunting" width="84" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 4Q42 12 84 4" stroke="#8A5A12" strokeWidth="1.2" fill="none" />
          {pennants.map((f) => (
            <g key={f.x}>
              <path d={`M${f.x - 6} ${f.y}H${f.x + 6}L${f.x} ${f.y + 15}Z`} fill={f.c} />
              <path d={`M${f.x - 6} ${f.y}H${f.x + 6}`} stroke="#C98A0B" strokeWidth="1.2" />
            </g>
          ))}
        </pattern>
        <pattern id="ds-toran" width="96" height="42" patternUnits="userSpaceOnUse">
          <path d="M0 6Q48 20 96 6" stroke="#2E7D32" strokeWidth="2" fill="none" />
          {toranLeaves.map((l) => <use key={l.x} href="#ds-leaf" x={l.x - 5} y={l.y - 1} width="10" height="22" />)}
          {toranFlowers.map((f) => <use key={f.x} href="#ds-marigold" x={f.x - 9} y={f.y - 9} width="18" height="18" />)}
        </pattern>
        <pattern id="ds-skyline" width="160" height="60" patternUnits="userSpaceOnUse">
          <g fill="#F5BE6B">
            {temple(30)}
            {shrine(80)}
            {temple(128)}
          </g>
        </pattern>
        <pattern id="ds-mandalas" width="100" height="92" patternUnits="userSpaceOnUse">
          <use href="#ds-mandala" x="2" y="0" width="96" height="96" />
        </pattern>
      </defs>
    </svg>
  );
}
