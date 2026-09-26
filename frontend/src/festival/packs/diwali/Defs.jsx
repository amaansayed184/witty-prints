// Shared vector art for the Diwali pack, defined once in a hidden <svg> and
// referenced everywhere with <use>/pattern fills. Pure code - no image files.

const LIGHT_COLORS = ['#FFD54A', '#FF9F1C', '#FF6FA5', '#FFE9A8'];

// One swag of string lights, 110 wide, that tiles seamlessly.
const bulbs = Array.from({ length: 6 }, (_, j) => {
  const t = (j + 0.5) / 6;
  return { x: 110 * t, y: 5 + 4 * t * (1 - t) * 9 + 5, c: LIGHT_COLORS[j % LIGHT_COLORS.length] };
});

// One swag of marigolds, 120 wide.
const flowers = Array.from({ length: 6 }, (_, j) => {
  const t = (j + 0.5) / 6;
  return { x: 120 * t - 10, y: 6 + 4 * t * (1 - t) * 12 + 3 - 10 };
});

const ROSETTE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export default function Defs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="dw-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#FFE9A8" stopOpacity=".95" />
          <stop offset="1" stopColor="#FFB020" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="dw-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F9D46B" />
          <stop offset="1" stopColor="#D98E0B" />
        </linearGradient>
        <linearGradient id="dw-flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFF3B0" />
          <stop offset="1" stopColor="#FF8A00" />
        </linearGradient>
        <linearGradient id="dw-lantern-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A1F" />
          <stop offset="1" stopColor="#C2185B" />
        </linearGradient>

        <symbol id="dw-diya" viewBox="0 0 64 56">
          <ellipse cx="32" cy="15" rx="22" ry="15" fill="url(#dw-glow)" />
          <path d="M32 3C39 12 39 20 32 26C25 20 25 12 32 3Z" fill="url(#dw-flame)" />
          <path d="M32 12C35 17 35 21 32 24C29 21 29 17 32 12Z" fill="#FFF6C9" />
          <path d="M6 30H58C56 44 46 52 32 52C18 52 8 44 6 30Z" fill="url(#dw-gold)" />
          <path d="M6 30H58" stroke="#B26F00" strokeWidth="2" />
          <path d="M14 38Q32 46 50 38" stroke="#FFF1B8" strokeWidth="1.5" fill="none" opacity=".7" />
        </symbol>

        <symbol id="dw-lantern" viewBox="0 0 48 90">
          <rect x="18" y="0" width="12" height="7" rx="2" fill="url(#dw-gold)" />
          <path d="M24 7L42 36L24 66L6 36Z" fill="url(#dw-lantern-fill)" />
          <path d="M24 7V66M6 36H42" stroke="#FFE7A0" strokeWidth="1.2" opacity=".75" />
          <circle cx="24" cy="36" r="15" fill="url(#dw-glow)" />
          <path d="M24 66L20 80M24 66V86M24 66L28 80" stroke="#F9D46B" strokeWidth="2" strokeLinecap="round" />
        </symbol>

        <symbol id="dw-bauble" viewBox="0 0 24 34">
          <rect x="8" y="0" width="8" height="5" rx="1.5" fill="url(#dw-gold)" />
          <circle cx="12" cy="20" r="13" fill="url(#dw-lantern-fill)" />
          <circle cx="8" cy="16" r="3.5" fill="#fff" opacity=".35" />
        </symbol>

        <symbol id="dw-spark" viewBox="0 0 24 24">
          <path d="M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0Z" fill="#FFE08A" />
        </symbol>

        <symbol id="dw-marigold" viewBox="0 0 28 28">
          <g fill="#FF9F1C">
            <circle cx="14" cy="5" r="5" /><circle cx="14" cy="23" r="5" />
            <circle cx="5" cy="14" r="5" /><circle cx="23" cy="14" r="5" />
            <circle cx="7.6" cy="7.6" r="4.6" /><circle cx="20.4" cy="7.6" r="4.6" />
            <circle cx="7.6" cy="20.4" r="4.6" /><circle cx="20.4" cy="20.4" r="4.6" />
          </g>
          <circle cx="14" cy="14" r="6.5" fill="#FFC43D" />
          <circle cx="14" cy="14" r="2.6" fill="#E65100" />
        </symbol>

        <symbol id="dw-rosette" viewBox="0 0 100 100">
          <g fill="#F28C28">
            {ROSETTE_ANGLES.map((a) => <ellipse key={a} cx="50" cy="24" rx="9" ry="22" transform={`rotate(${a} 50 50)`} />)}
          </g>
          <g fill="#C2185B">
            {ROSETTE_ANGLES.map((a) => <ellipse key={a} cx="50" cy="33" rx="5.5" ry="14" transform={`rotate(${a + 22.5} 50 50)`} />)}
          </g>
          <circle cx="50" cy="50" r="12" fill="#FFC43D" />
          <circle cx="50" cy="50" r="5" fill="#E65100" />
        </symbol>

        {/* Tiling strips: fill a full-width <rect> and they repeat at any width. */}
        <pattern id="dw-lights" width="110" height="24" patternUnits="userSpaceOnUse">
          <path d="M0 5Q55 23 110 5" stroke="#C58A1A" strokeWidth="1.4" fill="none" />
          {bulbs.map((b) => (
            <g key={b.x}>
              <circle cx={b.x} cy={b.y} r="7" fill={b.c} opacity=".28" />
              <circle cx={b.x} cy={b.y} r="3" fill={b.c} />
            </g>
          ))}
        </pattern>
        <pattern id="dw-garland" width="120" height="34" patternUnits="userSpaceOnUse">
          <path d="M0 6Q60 30 120 6" stroke="#2E7D32" strokeWidth="2" fill="none" />
          {flowers.map((f) => <use key={f.x} href="#dw-marigold" x={f.x} y={f.y} width="20" height="20" />)}
        </pattern>
        <pattern id="dw-rosettes" width="100" height="92" patternUnits="userSpaceOnUse">
          <use href="#dw-rosette" x="2" y="0" width="96" height="96" />
        </pattern>
      </defs>
    </svg>
  );
}
