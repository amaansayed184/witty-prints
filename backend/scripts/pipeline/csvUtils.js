/**
 * csvUtils.js — CSV parsing shared across the ingestion pipeline.
 *
 * parseCSV/parseCSVLine are lifted as-is from download-csv-images.js (a
 * proven, already-working quoted-field parser handling the real
 * WooCommerce export shape) rather than re-implemented — see PIPELINE
 * verdict in the migration plan. extractParentId is the same fix already
 * applied there for the "Parent: id:2000" format.
 */

function parseCSV(content) {
  const lines = content.split('\n').map(l => l.trim());
  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = parseCSVLine(lines[0]);
  const rows = [];

  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]) continue;
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => { row[h] = values[idx] || ''; });
    rows.push(row);
  }

  return { headers, rows };
}

function parseCSVLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;

  for (const char of line) {
    if (char === '"') { inQuotes = !inQuotes; continue; }
    if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; continue; }
    current += char;
  }
  values.push(current.trim());

  return values;
}

// "id:2000" -> "2000". Variation rows' own ID column is empty; the parent
// link is the Parent column, in this format.
function extractParentId(parentField) {
  if (!parentField) return null;
  const match = String(parentField).trim().match(/^id:(.+)$/i);
  return match ? match[1] : String(parentField).trim();
}

// Splits a comma-separated attribute value list ("Black, Blue, Cream") into
// a clean array. Handles the empty-string case (variation rows leave
// Attribute value(s) blank since it only repeats on the parent row).
function splitAttributeList(value) {
  if (!value) return [];
  return value.split(',').map(v => v.trim()).filter(Boolean);
}

/**
 * Groups raw WooCommerce CSV rows into { parent, variations[] } records,
 * one per distinct product, sorted by numeric parent ID ascending — this
 * ascending order is what contentScanner.js zips positionally against the
 * naturally-sorted DN-xx design folders (verified 1:1 correspondence
 * across every festival/category combination; there is no DesignCode
 * column in any of the real CSVs to link them explicitly).
 */
function groupRows(rows) {
  const parents = new Map();
  const variationsByParent = new Map();

  for (const row of rows) {
    if (row.Type === 'variable') {
      parents.set(row.ID, row);
    } else if (row.Type === 'variation') {
      const parentId = extractParentId(row.Parent);
      if (!variationsByParent.has(parentId)) variationsByParent.set(parentId, []);
      variationsByParent.get(parentId).push(row);
    }
  }

  const grouped = [...parents.entries()].map(([id, parent]) => ({
    parentId: id,
    parent,
    variations: variationsByParent.get(id) || [],
  }));

  grouped.sort((a, b) => Number(a.parentId) - Number(b.parentId));
  return grouped;
}

module.exports = { parseCSV, parseCSVLine, extractParentId, splitAttributeList, groupRows };
