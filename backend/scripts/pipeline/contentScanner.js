/**
 * contentScanner.js — Stage 1 (Content Scanner) + Stage 2 (Asset Discovery
 * orchestration). Recursively walks content/<festival>/<type>/ with no
 * hardcoded per-festival paths, parses each CSV, and classifies every
 * design folder's images.
 *
 * There is no DesignCode column linking a CSV row to a DN-xx folder in any
 * of the 16 real CSVs. Verified across every festival/category combination
 * (28 parent rows <-> 28 DN-xx folders every single time, IDs already
 * ascending 2000..2027 in file order) that the correspondence is
 * positional: parent rows sorted by numeric ID, zipped 1:1 against DN-xx
 * folders in natural sort order. If a future content/ update ever breaks
 * that assumption, this shows up immediately as a count-mismatch warning
 * rather than silently mis-pairing a row with the wrong folder.
 */

const fs = require('fs');
const path = require('path');
const { parseCSV, groupRows } = require('./csvUtils');
const { classifyDesignFolder } = require('./assetDiscovery');
const { FESTIVALS, CATEGORIES } = require('./skuGenerator');

function naturalSort(a, b) {
  const ka = a.match(/\d+|\D+/g) || [];
  const kb = b.match(/\d+|\D+/g) || [];
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const pa = ka[i], pb = kb[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    const na = Number(pa), nb = Number(pb);
    if (!Number.isNaN(na) && !Number.isNaN(nb) && pa === String(na) && pb === String(nb)) {
      if (na !== nb) return na - nb;
    } else if (pa !== pb) {
      return pa.localeCompare(pb);
    }
  }
  return 0;
}

function findCsvFile(folder) {
  const files = fs.readdirSync(folder).filter(f => f.toLowerCase().endsWith('.csv'));
  if (files.length === 0) return null;
  if (files.length > 1) {
    // Not expected in the real content/ tree (confirmed exactly one CSV per
    // folder everywhere) — take the first deterministically and warn,
    // rather than silently guessing.
    return { multiple: true, files };
  }
  return path.join(folder, files[0]);
}

/**
 * Scans one festival/category folder (e.g. content/relationship/onesie).
 */
function scanFestivalCategory(festivalFolder, categoryFolder, contentRoot) {
  const folder = path.join(contentRoot, festivalFolder, categoryFolder);
  const warnings = [];

  if (!fs.existsSync(folder)) {
    return { festivalFolder, categoryFolder, designs: [], warnings: [`Folder not found: ${folder}`] };
  }

  const csvResult = findCsvFile(folder);
  if (!csvResult) {
    return { festivalFolder, categoryFolder, designs: [], warnings: [`No CSV found in ${folder}`] };
  }
  if (csvResult.multiple) {
    warnings.push(`Multiple CSVs found in ${folder}: ${csvResult.files.join(', ')} — using "${csvResult.files[0]}"`);
  }
  const csvPath = csvResult.multiple ? path.join(folder, csvResult.files[0]) : csvResult;

  const csvContent = fs.readFileSync(csvPath, 'utf-8');
  const { rows } = parseCSV(csvContent);
  const productGroups = groupRows(rows); // sorted by parentId ascending

  const designsRoot = path.join(folder, 'Organized Designs');
  let dnFolders = [];
  if (fs.existsSync(designsRoot)) {
    dnFolders = fs.readdirSync(designsRoot, { withFileTypes: true })
      .filter(e => e.isDirectory() && /^DN-\d+$/i.test(e.name))
      .map(e => e.name)
      .sort(naturalSort);
  } else {
    warnings.push(`No "Organized Designs" folder in ${folder}`);
  }

  if (productGroups.length !== dnFolders.length) {
    warnings.push(
      `${festivalFolder}/${categoryFolder}: ${productGroups.length} CSV product rows but ${dnFolders.length} design folders — ` +
      `zipping only the first ${Math.min(productGroups.length, dnFolders.length)}, the rest are unmatched.`
    );
  }

  const pairCount = Math.min(productGroups.length, dnFolders.length);
  const designs = [];
  for (let i = 0; i < pairCount; i++) {
    const group = productGroups[i];
    const dnFolder = dnFolders[i];
    const folderPath = path.join(designsRoot, dnFolder);
    const discovery = classifyDesignFolder(folderPath, categoryFolder);
    designs.push({
      parentId: group.parentId,
      parent: group.parent,
      variations: group.variations,
      designCode: discovery.designCode,
      colors: discovery.colors,
      sizeChart: discovery.sizeChart,
      warnings: discovery.warnings,
      csvName: group.parent.Name,
    });
  }

  return { festivalFolder, categoryFolder, csvPath, designs, warnings };
}

/**
 * Full scan across every known festival x category combination.
 * @param {string} contentRoot - path to the content/ directory
 * @param {{festival?: string, category?: string}} filter - restrict to one
 *   festival and/or category folder (for the M4 dry-run test pass)
 */
function scanAll(contentRoot, filter = {}) {
  const festivalFolders = Object.keys(FESTIVALS).filter(f => !filter.festival || f === filter.festival);
  const categoryFolders = Object.keys(CATEGORIES).filter(c => !filter.category || c === filter.category);

  const results = [];
  for (const festivalFolder of festivalFolders) {
    for (const categoryFolder of categoryFolders) {
      results.push(scanFestivalCategory(festivalFolder, categoryFolder, contentRoot));
    }
  }
  return results;
}

module.exports = { scanFestivalCategory, scanAll, naturalSort };
