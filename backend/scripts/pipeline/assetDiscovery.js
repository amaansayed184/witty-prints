/**
 * assetDiscovery.js — classifies every file inside one design folder
 * (content/<festival>/<type>/Organized Designs/DN-xx/) into a per-color
 * image list, a size chart, and any anomalies (stray non-image files,
 * unrecognized filenames, ambiguous "main" image collisions).
 *
 * Real filename pattern confirmed across all 16 CSV/folder pairs:
 *   "{Color}[ {TypeWord}][ - S{1,2,3}]__{DesignLabel}.jpg"
 * The type word is sometimes entirely absent (romper's angle shots, e.g.
 * "Black - S1__....jpg" has no "Romper" in it at all) — so it's stripped
 * opportunistically, not assumed present, using the category's known word
 * list rather than a hardcoded global color list (colors vary by category).
 */

const fs = require('fs');
const path = require('path');

const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];

// Category folder -> type-word variants that may appear in filenames for
// that category, longest-first so "sleep suit" matches before a shorter
// accidental partial match would.
const TYPE_WORDS = {
  onesie: ['onesie'],
  romper: ['romper'],
  sleepsuit: ['sleep suit', 'sleepsuit'],
  tshirt: ['t-shirt', 't shirt', 'tshirt'],
};

function stripTypeWord(text, categoryFolder) {
  const words = TYPE_WORDS[categoryFolder] || [];
  const trimmed = text.trim();
  for (const word of words) {
    const re = new RegExp(`\\s*${word.replace(/\s+/g, '\\s+')}\\s*$`, 'i');
    if (re.test(trimmed)) return trimmed.replace(re, '').trim();
  }
  return trimmed;
}

// Known filename-vs-CSV color spelling mismatches. Ganesh Chaturthi's
// filenames say "Skyblue" (one word) across onesie/romper/sleepsuit, but the
// CSV's Attribute 2 value(s) says "Sky Blue" (two words, matching every
// other festival's convention) - without this fix, masterCatalogBuilder's
// CSV price lookup (exact case-insensitive string match) would silently
// drop every Sky Blue variant as "missing price in CSV".
const COLOR_NAME_ALIASES = { skyblue: 'Sky Blue' };
function normalizeColorName(name) {
  const alias = COLOR_NAME_ALIASES[name.trim().toLowerCase()];
  return alias || name.trim();
}

/**
 * @returns {{
 *   designCode: string,
 *   colors: { [colorName: string]: Array<{ filePath: string, ext: string, angle: 'main'|1|2|3 }> },
 *   sizeChart: string|null,
 *   warnings: string[],
 * }}
 */
function classifyDesignFolder(folderPath, categoryFolder) {
  const designCode = path.basename(folderPath);
  const colors = {};
  let sizeChart = null;
  const warnings = [];

  const entries = fs.readdirSync(folderPath, { withFileTypes: true });

  for (const entry of entries) {
    if (!entry.isFile()) {
      warnings.push(`Unexpected non-file entry "${entry.name}" inside ${designCode} — ignored.`);
      continue;
    }

    const fname = entry.name;
    const ext = path.extname(fname).toLowerCase();
    const filePath = path.join(folderPath, fname);

    if (!IMAGE_EXTS.includes(ext)) {
      // e.g. the stray DN-01.rar found sitting inside ramadan eid/onesie —
      // flagged, not silently dropped, and definitely not treated as an image.
      warnings.push(`Non-image file "${fname}" found in ${designCode} — ignored.`);
      continue;
    }

    const base = path.basename(fname, ext);

    if (/sizes?\s*chart/i.test(base)) {
      if (sizeChart) warnings.push(`Multiple size-chart images in ${designCode} — using "${fname}", ignoring the earlier one.`);
      sizeChart = filePath;
      continue;
    }

    // Split off the design-label suffix ("__Relationship designs-Dark-01").
    const dunderIdx = base.indexOf('__');
    const leftPart = dunderIdx === -1 ? base : base.slice(0, dunderIdx);

    // Angle marker: " - S1" / " - S2" / " - S3" / " - S4" at the end of
    // leftPart, with an optional type word wedged between the dash and the
    // S-number ("Pink - Onesie S1", confirmed across all 28 Ganesh
    // Chaturthi onesie designs - the type word normally comes BEFORE the
    // dash instead, e.g. "White Onesie - S1", handled by stripTypeWord()
    // below; this is the same word in the other position).
    const typeWords = TYPE_WORDS[categoryFolder] || [];
    const typeWordAlt = typeWords.length
      ? `(?:${typeWords.map((w) => w.replace(/\s+/g, '\\s+')).join('|')})\\s+`
      : '';
    const angleRe = new RegExp(`-\\s*(?:${typeWordAlt})?S([1234])\\s*$`, 'i');
    const angleMatch = leftPart.match(angleRe);
    const angle = angleMatch ? Number(angleMatch[1]) : 'main';
    const withoutAngle = angleMatch ? leftPart.slice(0, angleMatch.index) : leftPart;

    const colorName = normalizeColorName(stripTypeWord(withoutAngle, categoryFolder));
    if (!colorName) {
      warnings.push(`Could not determine color from filename "${fname}" in ${designCode} — ignored.`);
      continue;
    }

    if (!colors[colorName]) colors[colorName] = [];
    colors[colorName].push({ filePath, ext, angle });
  }

  if (!sizeChart) {
    warnings.push(`No size-chart image found in ${designCode}.`);
  }

  // Resolve the "main" slot per color. Normally exactly one image has
  // angle === 'main' (no "- S{n}" suffix by convention). Ramadan's data has
  // at least one case (onesie/DN-01, color Blue) where 4 differently
  // "-numbered" filenames all lack the "- S{n}" marker, i.e. 4 candidates
  // for "main" — order is genuinely ambiguous in the source data, so it's
  // resolved deterministically (sorted by filename) and flagged, rather
  // than silently keeping only one and losing the other 3 images.
  for (const [colorName, images] of Object.entries(colors)) {
    const mains = images.filter(i => i.angle === 'main');
    if (mains.length > 1) {
      warnings.push(
        `${designCode} / ${colorName}: ${mains.length} images all look like the "main" shot ` +
        `(no "- S1/S2/S3" angle marker) — order resolved by filename, first one used as the thumbnail.`
      );
      mains.sort((a, b) => path.basename(a.filePath).localeCompare(path.basename(b.filePath)));
      // Keep the first as 'main'; renumber the rest into the next free angle slots.
      const usedAngles = new Set(images.filter(i => i.angle !== 'main').map(i => i.angle));
      let nextAngle = 1;
      for (let i = 1; i < mains.length; i++) {
        while (usedAngles.has(nextAngle)) nextAngle++;
        mains[i].angle = nextAngle;
        usedAngles.add(nextAngle);
        nextAngle++;
      }
    }
  }

  return { designCode, colors, sizeChart, warnings };
}

/**
 * Orders one color's images into a flat gallery array — this is what ends
 * up as the VARIANT item's `images[]` in DynamoDB, and images[0] becomes
 * that color's featuredImage/thumbnail.
 *
 * Matches the two original WordPress bulk-upload scripts this catalog's
 * photography was organized around (see skuGenerator.js FESTIVALS.imageOrder):
 *   'main-first' — main, angle-1, angle-2, angle-3 (main is the thumbnail)
 *   's1-first'   — angle-1, main, angle-2, angle-3 (the S1 angle shot is
 *                  the thumbnail instead) — falls back to main-first if a
 *                  color has no angle-1 image at all, rather than losing
 *                  the thumbnail slot entirely.
 * Any extra images beyond angle-3 (see the Ramadan Blue ambiguous-"main"
 * case above) are always appended last, regardless of mode.
 */
function orderColorImages(images, mode = 'main-first') {
  const byAngle = (a) => images.filter(i => i.angle === a);
  const main = byAngle('main');
  const a1 = byAngle(1);
  const a2 = byAngle(2);
  const a3 = byAngle(3);
  const rest = images
    .filter(i => i.angle !== 'main' && i.angle !== 1 && i.angle !== 2 && i.angle !== 3)
    .sort((a, b) => a.angle - b.angle);

  if (mode === 's1-first' && a1.length > 0) {
    return [...a1, ...main, ...a2, ...a3, ...rest];
  }
  return [...main, ...a1, ...a2, ...a3, ...rest];
}

module.exports = { classifyDesignFolder, orderColorImages, IMAGE_EXTS };
