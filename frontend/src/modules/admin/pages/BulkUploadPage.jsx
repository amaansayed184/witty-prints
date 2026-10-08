import { useState, useRef } from 'react';
import { Upload, FileText, Check, AlertCircle, Download, X, Image as ImageIcon, Link as LinkIcon, FolderOpen } from 'lucide-react';
import { adminAPI, uploadAPI } from '../../../services/api';
import { normalizeCategorySlug } from '../../../services/product.service';

export default function BulkUploadPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [uploading, setUploading] = useState(false);
  const [results, setResults] = useState(null);
  const [csvData, setCsvData] = useState(null);
  const [, setImagePreview] = useState(null);
  const [imageResults, setImageResults] = useState([]);
  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);

  const tabs = [
    { id: 'products', label: 'Products CSV', icon: FileText },
    { id: 'images', label: 'Product Images', icon: ImageIcon },
  ];

  // ── CSV Parsing ──

  function parseCSV(text) {
    const lines = text.split('\n').filter((line) => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = [];

    for (let i = 1; i < lines.length; i++) {
      const values = [];
      let current = '';
      let inQuotes = false;

      for (const char of lines[i]) {
        if (char === '"') { inQuotes = !inQuotes; continue; }
        if (char === ',' && !inQuotes) { values.push(current.trim()); current = ''; continue; }
        current += char;
      }
      values.push(current.trim());

      const row = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx] || '';
      });
      rows.push(row);
    }

    return rows;
  }

  async function handleCSVUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = parseCSV(text);
      setCsvData(data);
      setResults(null);
    } catch {
      setResults({ success: false, error: 'Failed to parse CSV file' });
    }
  }

  /**
   * Parse hierarchical Categories field like:
   *   "Festival > Bakrid Collection, Festival, Festival > Bakrid Collection > Onesie"
   * to extract festival and product type.
   */
  function parseCategories(catStr) {
    if (!catStr) return { festival: '', category: '', subCategory: '' };
    const parts = catStr.split(',').map(p => p.trim()).filter(Boolean);
    // Find the deepest hierarchical path, e.g. "Festival > Bakrid Collection > Onesie"
    let festival = '';
    let category = '';
    let subCategory = '';
    for (const p of parts) {
      const segments = p.split('>').map(s => s.trim());
      if (segments.length === 3) {
        // e.g. Festival > Bakrid Collection > Onesie
        const base = segments[0].toLowerCase();
        if (base === 'festival') {
          festival = segments[1];
          category = segments[2];
        }
      } else if (segments.length === 2 && segments[0].toLowerCase() === 'festival' && !festival) {
        festival = segments[1];
      }
    }
    return { festival, category, subCategory };
  }

  /**
   * Parse the full WooCommerce-compatible CSV format with variable products and variations.
   */
  async function handleCSVImport() {
    if (!csvData || csvData.length === 0) return;

    setUploading(true);
    setResults(null);

    try {
      const defaultSizes = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];

      // Separate parent and variation rows
      const parentRows = csvData.filter(row => row.Type === 'variable');
      const variationRows = csvData.filter(row => row.Type === 'variation');

      // Group variations by parent ID
      const variationsByParent = {};
      for (const v of variationRows) {
        const parentRef = (v.Parent || '').replace('id:', '').trim();
        if (parentRef) {
          if (!variationsByParent[parentRef]) variationsByParent[parentRef] = [];
          variationsByParent[parentRef].push(v);
        }
      }

      // Build product objects
      const products = [];

      for (const row of parentRows) {
        const parentId = (row.ID || '').trim();
        const cats = parseCategories(row['Categories']);

        // Parse attribute values (comma-delimited for parent)
        const sizesStr = row['Attribute 1 value(s)'] || '';
        const colorsStr = row['Attribute 2 value(s)'] || '';
        const sizes = sizesStr.split(',').map(s => s.trim()).filter(Boolean);
        const colors = colorsStr.split(',').map(c => c.trim()).filter(Boolean);

        // Get matching variations for this parent
        const variations = variationsByParent[parentId] || [];

        // Build variation data per color
        const colorVariants = {};
        for (const v of variations) {
          const color = (v['Attribute 2 value(s)'] || '').trim();
          if (!color) continue;
          const price = parseFloat(v['Sale price'] || v['Regular price'] || 0);
          const regularPrice = parseFloat(v['Regular price'] || 0);
          const imagesStr = v['Images'] || '';
          const images = imagesStr.split(',').map(img => img.trim()).filter(img => img.startsWith('http'));

          colorVariants[color.toLowerCase()] = {
            color,
            sku: v.SKU || `${row.SKU}-${color.toLowerCase().replace(/\s+/g, '-')}`,
            salePrice: price > 0 ? price : 0,
            regularPrice: regularPrice > 0 ? regularPrice : 0,
            images: images,
          };
        }

        // Get parent image (first image from parent's Images column, usually white/main)
        const parentImages = (row['Images'] || '').split(',')
          .map(img => img.trim()).filter(img => img.startsWith('http'));

        products.push({
          sku: row.SKU || '',
          name: row.Name || '',
          shortDescription: (row['Short description'] || ''),
          longDescription: (row['Description'] || ''),
          festival: cats.festival,
          category: normalizeCategorySlug((cats.category || '').toLowerCase().trim().replace(/\s+/g, '-')) || 'onesie',
          subCategory: cats.subCategory,
          // Use parent pricing, fall back to variation pricing if parent is 0
          basePrice: parseFloat(row['Regular price']) || 
            Math.max(...Object.values(colorVariants).map(v => v.regularPrice).filter(Boolean), 0) || 950,
          salePrice: parseFloat(row['Sale price']) || 
            Math.max(...Object.values(colorVariants).map(v => v.salePrice).filter(Boolean), 0) || 750,
          featured: (row['Is featured?'] || '').toLowerCase() === '1',
          trending: false,
          colors: colors,
          sizes: sizes.length > 0 ? sizes : defaultSizes,
          tags: (row.Tags || '').split(',').map(t => t.trim()).filter(Boolean),
          stock: parseInt(row.Stock || '100'),
          images: parentImages,
          // Per-color variation overrides
          colorVariants: colorVariants,
        });
      }

      const response = await adminAPI.bulkUpload(products);
      setResults(response);
      setCsvData(null);
    } catch (error) {
      setResults({
        success: false,
        error: error.message || 'Upload failed',
      });
    } finally {
      setUploading(false);
    }
  }

  // ── Image Parsing from Filename ──

  /**
   * Parse product SKU, color, and angle from image filename.
   * Supports WordPress export naming:
   *   {Color} {ProductType} - S{Angle}__{Festival} designs-{Light/Dark}-{DesignNumber:02d}.jpg
   *   {Color} {ProductType}__{Festival} designs-{Light/Dark}-{DesignNumber:02d}.jpg  (main)
   *   size chart.jpg
   * Also supports custom naming:
   *   {SKU}-{color}-{angle}.jpg  e.g. RELATIONSHIP-ROMPER-2000-black-main.jpg
   */
  function parseImageFilename(filename) {
    const name = filename.replace(/\.[^.]+$/, '');

    // Pattern 1: Custom format: SKU-color-angle.ext
    const customMatch = name.match(/^(WP-[\w-]+?)-([a-z]+(?:-[a-z]+)?)-(\w+)$/i);
    if (customMatch) {
      return {
        sku: customMatch[1],
        color: customMatch[2].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        angle: customMatch[3],
        confidence: 'high',
      };
    }

    // Pattern 2: WordPress export: {Color} {Type} - S{N}__...{DesignNo}.ext
    const wpMatch = name.match(/^(.+?)__(.+)$/);
    if (wpMatch) {
      const before = wpMatch[1];
      const after = wpMatch[2];

      // Extract angle
      let angle = 'main';
      let colorPart = before;
      const angleMatch = before.match(/- (S\d)$/);
      if (angleMatch) {
        angle = angleMatch[1];
        colorPart = before.replace(/\s*-\s*S\d\s*$/, '');
      }

      // Remove product type suffix
      let color = colorPart;
      const typePatterns = ['Onesie', 'Romper', 'Sleep Suit', 'Tshirt', 'SleepSuit'];
      for (const type of typePatterns) {
        const regex = new RegExp(`\\s+${type}\\s*$`, 'i');
        if (regex.test(color)) {
          color = color.replace(regex, '');
          break;
        }
      }

      // Extract design info from "Designations-{type}-{num}"
      let designCode = '';
      const designMatch = after.match(/-(\d{2})$/);
      if (designMatch) {
        designCode = `DN-${designMatch[1]}`;
      }

      return {
        sku: null, // Will need SKU lookup from design code
        designCode,
        color: color.trim(),
        angle: angle === 'main' ? 'main' : `s${angle.replace('S', '')}`,
        confidence: 'medium',
      };
    }

    // Pattern 3: Size chart
    if (name.toLowerCase().includes('size chart') || name.toLowerCase().includes('sizechart')) {
      return { sku: null, color: null, angle: 'size-chart', confidence: 'high' };
    }

    return null;
  }

  async function handleImageUpload(event) {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    setUploading(true);
    setResults(null);
    setImagePreview(null);

    try {
      // Parse all files
      const parsedFiles = files.map(f => ({
        file: f,
        parsed: parseImageFilename(f.name),
      }));

      // Group by SKU+color
      const groups = {};
      for (const pf of parsedFiles) {
        if (!pf.parsed) {
          const key = 'unmatched';
          if (!groups[key]) groups[key] = [];
          groups[key].push(pf);
          continue;
        }
        const key = pf.parsed.sku
          ? `${pf.parsed.sku}|${pf.parsed.color}`
          : `${pf.parsed.designCode || 'unknown'}|${pf.parsed.color || 'unknown'}`;
        if (!groups[key]) groups[key] = [];
        groups[key].push(pf);
      }

      const uploadResults = [];
      let uploaded = 0;
      let failed = 0;

      // Upload each group
      for (const [groupKey, items] of Object.entries(groups)) {
        const [sku, color] = groupKey.split('|');

        // Generate presigned URLs
        const filesMeta = items.map(({ file, parsed }) => ({
          name: file.name,
          type: file.type,
          size: file.size,
          sku: parsed?.sku || null,
          color: color === 'unknown' ? null : (parsed?.color || color),
          angle: parsed?.angle || 'main',
        }));

        const urlResponse = await uploadAPI.batchPresignedUrls(filesMeta);
        const urlData = urlResponse.uploads || urlResponse.urls || [];

        // Upload each file to its presigned URL
        for (let i = 0; i < items.length; i++) {
          const urlInfo = urlData[i];
          if (!urlInfo) {
            failed++;
            continue;
          }

          try {
            await uploadAPI.uploadFile(urlInfo.presignedUrl, items[i].file);
            uploaded++;

            uploadResults.push({
              name: items[i].file.name,
              status: 'uploaded',
              url: urlInfo.publicUrl,
              sku: urlInfo.sku,
              color: urlInfo.color,
              angle: urlInfo.angle,
            });
          } catch (err) {
            failed++;
            uploadResults.push({
              name: items[i].file.name,
              status: 'failed',
              error: err.message,
            });
          }
        }

        // Link images to variant if we have SKU and color
        if (sku && color && color !== 'unknown') {
          const variantUrls = uploadResults
            .filter(r => r.status === 'uploaded' && r.sku === sku && r.color === color)
            .map(r => r.url);

          if (variantUrls.length > 0) {
            try {
              await uploadAPI.linkImages(sku, color, variantUrls);
              uploadResults.push({
                name: `→ ${sku} / ${color}`,
                status: 'linked',
                count: variantUrls.length,
              });
            } catch (err) {
              console.warn('Failed to link images:', err);
            }
          }
        }
      }

      setImageResults(uploadResults);
      setResults({
        success: failed === 0,
        message: `Uploaded ${uploaded} images${failed > 0 ? `, ${failed} failed` : ''}`,
      });
    } catch (error) {
      setResults({
        success: false,
        error: error.message || 'Image upload failed',
      });
    } finally {
      setUploading(false);
      if (imageInputRef.current) {
        imageInputRef.current.value = '';
      }
    }
  }

  // ── Template Download ──

  function downloadTemplate() {
    const cols = [
      'ID','Parent','Type','Name','Published','Is featured?','Visibility in catalog',
      'Short description','Description','Date sale price starts','Date sale price ends',
      'Tax status','Tax class','In stock?','Stock','Low stock amount','Backorders allowed?',
      'Sold individually?','Weight (g)','Length (cm)','Width (cm)','Height (cm)',
      'Allow customer reviews?','Purchase note','Sale price','Regular price',
      'Categories','Tags','Shipping class','Images','Download limit','Download expiry days',
      'Grouped products','Upsells','Cross-sells','External URL','Button text','Position',
      'Brands','Attribute 1 name','Attribute 1 value(s)','Attribute 1 visible',
      'Attribute 1 global','Attribute 2 name','Attribute 2 value(s)','Attribute 2 visible',
      'Attribute 2 global','SKU'
    ];

    // Quote any field containing a comma, quote, or newline (doubling embedded
    // quotes) — this is what was missing before. The old version hand-built
    // each row as a handful of comma-joined string fragments and relied on
    // getting the exact comma count right by eye; it didn't (a real re-parse
    // came out at 49 fields for the parent row and 54 for each variation row,
    // against 48 headers — SKU, festival, colors, sizes, and every variant's
    // images all landed in the wrong column). One array slot per real column,
    // joined here in one place, makes that class of bug impossible.
    const csvField = (value) => {
      const str = String(value ?? '');
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csvRow = (fields) => fields.map(csvField).join(',');

    const sizes = '0-3 Months, 3-6 Months, 6-9 Months, 9-12 Months, 12-18 Months';
    const colors = 'Black, Blue, Cream, Pink, Red, Sky Blue, White';
    const categories = 'Festival > Bakrid Collection, Festival, Festival > Bakrid Collection > Onesie';
    const salePrice = '675';
    const regPrice = '900';
    const mainImg = 'https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/white/main.jpg';

    const parentRow = csvRow([
      '2000', '', 'variable', 'Customized Onesie - Aaradhya', '1', '0', 'visible',
      'Customized onesie for your little one',
      'Beautiful customized onesie for your little one, perfect for Bakrid celebrations.',
      '', '', 'taxable', '', '1', '', '', '0', '0', '', '', '', '', '1', '',
      salePrice, regPrice, categories, '', '', mainImg, '', '', '', '', '', '', '', '0',
      '', 'Sizes', sizes, '1', '0', 'Colours', colors, '1', '0', 'BAKRAEID-ONESIE-2000',
    ]);

    const varTemplate = (id, color, colorSlug, pos) => {
      const imgs = [
        `https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/${colorSlug}/main.jpg`,
        `https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/${colorSlug}/angle-3.jpg`,
        `https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/${colorSlug}/angle-2.jpg`,
        `https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/${colorSlug}/angle-1.jpg`,
        `https://wittyprints-images-360168612248.s3.ap-south-1.amazonaws.com/products/DN-XX/size-chart.jpg`,
      ].join(', ');
      return csvRow([
        '', `id:${id}`, 'variation', `Customized Onesie - Aaradhya - ${color}`, '1', '0', 'visible',
        '', '',
        '', '', 'taxable', '', '1', '', '', '0', '0', '', '', '', '', '0', '',
        salePrice, regPrice, '', '', '', imgs, '', '', '', '', '', '', '', String(pos),
        '', 'Sizes', '', '0', '0', 'Colours', color, '0', '0', `BAKRAEID-ONESIE-2000-${colorSlug.toUpperCase()}`,
      ]);
    };

    const colorList = [
      ['Black','BLACK'],['Blue','BLUE'],['Cream','CREAM'],['Pink','PINK'],
      ['Red','RED'],['Sky Blue','SKY-BLUE'],['White','WHITE']
    ];

    let template = cols.join(',') + '\n' + parentRow + '\n';
    colorList.forEach(([c, cs], i) => {
      template += varTemplate('2000', c, cs.toLowerCase(), i + 1) + '\n';
    });

    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'product-upload-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bulk Upload</h1>
          <p className="text-gray-500 mt-1">Import products via CSV or upload images in bulk</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 border-b border-gray-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setResults(null);
              setCsvData(null);
              setImageResults([]);
            }}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Products CSV Tab */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <FileText className="w-5 h-5 text-blue-600" />
              <div className="flex-1">
                <p className="text-sm text-blue-800">
                  Download the CSV template to see the required format
                </p>
              </div>
              <button
                onClick={downloadTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
              >
                <Download className="w-4 h-4" />
                Download Template
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-indigo-400 transition-colors">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Drag and drop your CSV file here, or click to browse
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleCSVUpload}
                className="hidden"
                id="csv-upload"
              />
              <label
                htmlFor="csv-upload"
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                Select CSV File
              </label>
            </div>

            {csvData && csvData.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-medium text-gray-900">
                    Preview: {csvData.length} products found
                  </h3>
                  <button onClick={() => setCsvData(null)} className="text-gray-400 hover:text-gray-600">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="overflow-x-auto border border-gray-200 rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Colors</th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">                        {csvData.slice(0, 8).map((row, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 text-sm text-gray-900">{row.SKU}</td>
                            <td className="px-4 py-3 text-sm text-gray-900 max-w-[200px] truncate">{row.Name}</td>
                            <td className="px-4 py-3 text-sm">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${row.Type === 'variable' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-600'}`}>
                                {row.Type}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-600">{row['Attribute 2 value(s)'] || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-900">₹{row['Sale price'] || row['Regular price'] || '-'}</td>
                          </tr>
                      ))}
                    </tbody>
                  </table>
                  {csvData.length > 8 && (
                    <div className="px-4 py-3 text-sm text-gray-500 text-center border-t border-gray-200">
                      And {csvData.length - 8} rows...
                    </div>
                  )}
                </div>

                <div className="mt-4 flex gap-4">
                  <button
                    onClick={handleCSVImport}
                    disabled={uploading}
                    className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Import {csvData.length} Products
                      </>
                    )}
                  </button>
                  <button onClick={() => setCsvData(null)} className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50">
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Images Tab */}
      {activeTab === 'images' && (
        <div className="space-y-6">
          {/* Instructions */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-5 space-y-3">
            <div className="flex items-start gap-3">
              <ImageIcon className="w-5 h-5 text-indigo-600 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-indigo-900">Auto-detect products & colors from filenames</p>
                <p className="text-sm text-indigo-700 mt-1">
                  Name your images so the system can auto-detect the SKU, color, and angle:
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
              <div className="bg-white rounded-lg p-3 border border-indigo-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">WordPress Export Format</p>
                <code className="text-xs text-indigo-700 block leading-relaxed">
                  Black Onesie - S1__Relationship designs-Dark-01.jpg<br />
                  Black Onesie__Relationship designs-Dark-01.jpg<br />
                  Cream Romper - S2__Relationship designs-Light-02.jpg<br />
                  size chart.jpg
                </code>
              </div>
              <div className="bg-white rounded-lg p-3 border border-indigo-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Custom Format</p>
                <code className="text-xs text-indigo-700 block leading-relaxed">
                  RELATIONSHIP-ROMPER-2000-black-main.jpg<br />
                  RELATIONSHIP-ROMPER-2000-black-s1.jpg<br />
                  RELATIONSHIP-ROMPER-2000-black-s2.jpg
                </code>
              </div>
            </div>
          </div>

          {/* Upload Area */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-12 text-center hover:border-indigo-400 transition-colors">
              <FolderOpen className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">
                Select multiple product images (JPG, PNG, WebP)
              </p>
              <p className="text-xs text-gray-400 mb-6">
                Images are auto-categorized by SKU and color based on filename. CloudFront CDN URLs are baked in.
              </p>
              <div className="flex gap-4 justify-center">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Select Images
                </label>
              </div>
            </div>
          </div>

          {/* Upload Results */}
          {imageResults.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100">
                <h3 className="font-medium text-gray-900">
                  Upload Results ({imageResults.length} actions)
                </h3>
              </div>
              <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
                {imageResults.map((r, i) => (
                  <div key={i} className="px-6 py-3 flex items-center gap-3 text-sm">
                    {r.status === 'uploaded' && <Check className="w-4 h-4 text-green-500 shrink-0" />}
                    {r.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />}
                    {r.status === 'linked' && <LinkIcon className="w-4 h-4 text-blue-500 shrink-0" />}
                    <span className="text-gray-700 truncate flex-1">{r.name}</span>
                    {r.status === 'uploaded' && <span className="text-xs text-green-600 shrink-0">✓ Uploaded</span>}
                    {r.status === 'linked' && <span className="text-xs text-blue-600 shrink-0">{r.count} images linked</span>}
                    {r.status === 'failed' && <span className="text-xs text-red-600 shrink-0">{r.error}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Results Toast */}
      {results && activeTab === 'products' && (
        <div className={`rounded-xl p-6 ${results.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
          <div className="flex items-start gap-3">
            {results.success ? (
              <Check className="w-5 h-5 text-green-600 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
            )}
            <div className="flex-1">
              <p className={results.success ? 'text-green-800 font-medium' : 'text-red-800 font-medium'}>
                {results.message || results.error}
              </p>
              {results.imported && (
                <p className="text-sm text-green-700 mt-1">
                  Successfully imported {results.imported} products
                </p>
              )}
              {results.errors && results.errors.length > 0 && (
                <div className="mt-3 space-y-1">
                  {results.errors.map((err, index) => (
                    <p key={index} className="text-sm text-red-700">
                      • {err.sku}: {err.error}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setResults(null)} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
