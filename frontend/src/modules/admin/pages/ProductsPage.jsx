import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Search, Eye, UploadCloud, GripVertical } from 'lucide-react';
import { adminAPI, uploadAPI } from '../../../services/api';

// The real festival slugs as they exist in the live catalog (verified
// against actual product data) — not to be confused with whatever a form
// might have offered historically. Shared between the list-page filter and
// the Add/Edit modal so both always agree with reality.
const FESTIVALS = [
  { value: 'bakrid', label: 'Bakra Eid' },
  { value: 'ramadan', label: 'Ramadan Eid' },
  { value: 'mothers-day', label: "Mother's Day" },
  { value: 'relationship', label: 'Relationship' },
  { value: 'navratri', label: 'Navratri' },
  { value: 'ganesh-chaturthi', label: 'Ganesh Chaturthi' },
  { value: 'raksha-bandhan', label: 'Raksha Bandhan' },
  { value: 'milad-un-nabi', label: 'Milad-un-Nabi' },
];

/**
 * Inline S3 upload — gets a presigned URL, uploads the file directly to S3,
 * then hands the resulting public URL back. Reuses the same presigned-URL
 * infra Bulk Upload already proves works; this is just a single-file path.
 */
function ImageUploadButton({ sku, color, onUploaded }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef(null);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const urlResponse = await uploadAPI.batchPresignedUrls([{
        name: file.name, type: file.type, size: file.size,
        sku: sku || null, color: color || null, angle: 'main',
      }]);
      const uploadInfo = (urlResponse.uploads || urlResponse.urls || [])[0];
      if (!uploadInfo) throw new Error('No upload URL returned');
      await uploadAPI.uploadFile(uploadInfo.presignedUrl, file);
      onUploaded(uploadInfo.publicUrl);
    } catch (err) {
      alert(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs text-gray-600 hover:bg-gray-50 cursor-pointer transition-colors">
      <UploadCloud className="w-3.5 h-3.5" />
      {uploading ? 'Uploading...' : 'Upload'}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
        disabled={uploading}
      />
    </label>
  );
}

/**
 * Editable gallery for one color variant — supports any number of images
 * (paste a URL or upload a file), each individually removable, and
 * drag-to-reorder. Order matters: the first image is used as that color's
 * thumbnail/featured image, so dragging a photo to the front is how an
 * admin promotes it to be the one customers see first.
 */
function VariantImageList({ images, onAdd, onRemove, onReorder, sku, color }) {
  const [urlInput, setUrlInput] = useState('');
  const [dragIndex, setDragIndex] = useState(null);
  const [dropIndex, setDropIndex] = useState(null);

  function handleAddUrl() {
    if (!urlInput.trim()) return;
    onAdd(urlInput.trim());
    setUrlInput('');
  }

  function handleDrop(targetIndex) {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      onReorder(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setDropIndex(null);
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          type="url"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="https://...color-main.jpg"
          className="flex-1 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs text-gray-600 hover:bg-gray-50"
        >
          Add
        </button>
        <ImageUploadButton sku={sku} color={color} onUploaded={onAdd} />
      </div>
      {images.length > 0 && (
        <>
          {images.length > 1 && (
            <p className="text-[11px] text-gray-400 mt-1.5">Drag to reorder — first image is the thumbnail.</p>
          )}
          <div className="flex flex-wrap gap-2 mt-1.5">
            {images.map((url, i) => (
              <div
                key={i}
                draggable
                onDragStart={() => setDragIndex(i)}
                onDragOver={(e) => { e.preventDefault(); if (dropIndex !== i) setDropIndex(i); }}
                onDragLeave={() => setDropIndex((d) => (d === i ? null : d))}
                onDrop={(e) => { e.preventDefault(); handleDrop(i); }}
                onDragEnd={() => { setDragIndex(null); setDropIndex(null); }}
                className={`relative group cursor-grab active:cursor-grabbing transition-opacity ${dragIndex === i ? 'opacity-40' : ''}`}
                title="Drag to reorder"
              >
                <img
                  src={url}
                  alt={`${color} ${i === 0 ? 'thumbnail' : `angle ${i}`}`}
                  className={`w-14 h-14 object-cover rounded border pointer-events-none ${
                    i === 0 ? 'border-indigo-400 ring-1 ring-indigo-400' : 'border-gray-200'
                  } ${dropIndex === i && dragIndex !== null && dragIndex !== i ? 'ring-2 ring-offset-1 ring-emerald-400' : ''}`}
                  onError={(e) => { e.target.style.opacity = '0.3'; }}
                />
                <div className="absolute top-0.5 left-0.5 w-3.5 h-3.5 flex items-center justify-center bg-black/40 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  <GripVertical className="w-2.5 h-2.5 text-white" />
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(i)}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 flex items-center justify-center bg-red-500 text-white rounded-full text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Remove image"
                >
                  &times;
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function ProductsPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterFestival, setFilterFestival] = useState('');
  const [showAddModal, setShowAddModal] = useState(location.pathname.endsWith('/new'));
  const [editingProduct, setEditingProduct] = useState(null);
  const [editLoading, setEditLoading] = useState(false);

  // Server-side search/filter (M9) — was fetching up to 100 products
  // unfiltered and filtering client-side; debounced so typing doesn't fire
  // a request per keystroke. Festival and category combine (AND), so
  // "Bakra Eid" + "Onesie" narrows to just Bakra Eid onesies.
  useEffect(() => {
    const handle = setTimeout(loadProducts, 300);
    return () => clearTimeout(handle);
  }, [searchQuery, filterCategory, filterFestival]);

  // The list fetch only returns each product's META row (no variant images),
  // so opening the edit form re-fetches the single-product endpoint, which
  // includes variants (color -> images[]) — without this the form always
  // shows every color as blank regardless of what's actually saved.
  async function openEditModal(product) {
    setEditLoading(true);
    try {
      const response = await adminAPI.getProduct(product.sku);
      setEditingProduct(response.product || product);
    } catch (err) {
      console.error('Failed to load product detail:', err);
      setEditingProduct(product);
    } finally {
      setEditLoading(false);
    }
  }

  // Deep-link support: /admin/products/new opens the add modal,
  // /admin/products/:id/edit opens that product's edit modal once loaded.
  useEffect(() => {
    if (id && products.length > 0 && !editingProduct) {
      const match = products.find((p) => p.sku === id);
      if (match) openEditModal(match);
    }
  }, [id, products]);

  async function loadProducts() {
    try {
      setLoading(true);
      const response = await adminAPI.listProducts({ search: searchQuery, category: filterCategory, festival: filterFestival });
      setProducts(response.products || []);
    } catch (error) {
      console.error('Failed to load products:', error);
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(sku) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      await adminAPI.deleteProduct(sku);
      setProducts(products.filter((p) => p.sku !== sku));
    } catch {
      alert('Failed to delete product');
    }
  }


  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Products</h1>
          <p className="text-gray-500 mt-1">{products.length} total products</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>
        <select
          value={filterFestival}
          onChange={(e) => setFilterFestival(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Themes</option>
          {FESTIVALS.map((f) => (
            <option key={f.value} value={f.value}>{f.label}</option>
          ))}
        </select>
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Categories</option>
          <option value="onesie">Onesie</option>
          <option value="romper">Romper</option>
          <option value="sleep-suit">Sleep Suit</option>
          <option value="tshirt">T-Shirt</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
            <p className="mt-4 text-gray-500">Loading products...</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            No products found
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Price</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((product) => (
                <tr key={product.sku} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      {product.featuredImage ? (
                        <img
                          src={product.featuredImage}
                          alt={product.title || product.name || ''}
                          className="w-10 h-10 object-cover rounded-lg border border-gray-200 bg-gray-100"
                          onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.nextSibling.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className="w-10 h-10 bg-gray-100 rounded-lg items-center justify-center"
                        style={{ display: product.featuredImage ? 'none' : 'flex' }}
                      >
                        <span className="text-xs font-medium text-gray-500">
                          {(product.title || product.name || '??').substring(0, 2)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{product.title || product.name}</p>
                        <p className="text-xs text-gray-500">{product.festival}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 font-mono">{product.sku}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 capitalize">{product.category}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    <span className="line-through text-gray-400 mr-2">₹{product.basePrice}</span>
                    ₹{product.salePrice}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      product.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {product.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <a
                        href={`/product/${product.slug}`}
                        target="_blank"
                        className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                      >
                        <Eye className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => openEditModal(product)}
                        disabled={editLoading}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-50"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(product.sku)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add/Edit Modal */}
      {(showAddModal || editingProduct) && (
        <ProductModal
          product={editingProduct}
          onClose={() => {
            setShowAddModal(false);
            setEditingProduct(null);
            if (location.pathname !== '/admin/products') navigate('/admin/products');
          }}
          onSave={() => {
            setShowAddModal(false);
            setEditingProduct(null);
            if (location.pathname !== '/admin/products') navigate('/admin/products');
            loadProducts();
          }}
        />
      )}
    </div>
  );
}

function ProductModal({ product, onClose, onSave }) {
  const [formData, setFormData] = useState({
    sku: product?.sku || '',
    title: product?.title || product?.name || '',
    shortDescription: product?.shortDescription || '',
    longDescription: product?.longDescription || '',
    category: product?.category || 'onesie',
    festival: product?.festival || 'relationship',
    basePrice: product?.basePrice || 750,
    salePrice: product?.salePrice || 750,
    featured: product?.featured || false,
    trending: product?.trending || false,
    colors: product?.colors || [],
    tags: (product?.tags || []).join(', '),
    gender: product?.gender || 'unisex',
    ageGroup: product?.ageGroup || 'infant',
  });
  // `product.variants` (color -> real images[]) comes from the single-product
  // GET, which includes each color's VARIANT row. `product.colors` (a bare
  // string array) is what the list endpoint returns — no image data — so it's
  // only used as a fallback if variants weren't fetched for some reason.
  const [colorVariants, setColorVariants] = useState(
    (product?.variants && Array.isArray(product.variants) && product.variants.length > 0)
      ? product.variants.map(v => ({
          name: v.color || '',
          colorCode: v.colorCode || '#CCCCCC',
          images: Array.isArray(v.images) ? [...v.images] : [],
        }))
      : (product?.colors && Array.isArray(product.colors))
        ? product.colors.map(c => ({
            name: typeof c === 'string' ? c : c.name,
            colorCode: (typeof c === 'object' && c.colorCode) || '#CCCCCC',
            images: [],
          }))
        : [{ name: '', colorCode: '#CCCCCC', images: [] }]
  );
  const ALL_SIZES = ['0-3 Months', '3-6 Months', '6-9 Months', '9-12 Months', '12-18 Months'];

  // Initialize selected sizes from product or defaults
  const [selectedSizes, setSelectedSizes] = useState(
    (product?.sizes && Array.isArray(product.sizes)) ? [...product.sizes] : [...ALL_SIZES]
  );
  const [saving, setSaving] = useState(false);
  const [featuredImageUrl, setFeaturedImageUrl] = useState(product?.featuredImage || '');

  function addColorVariant() {
    setColorVariants([...colorVariants, { name: '', colorCode: '#CCCCCC', images: [] }]);
  }

  function removeColorVariant(index) {
    if (colorVariants.length <= 1) return;
    setColorVariants(colorVariants.filter((_, i) => i !== index));
  }

  function updateColorVariant(index, field, value) {
    const updated = [...colorVariants];
    updated[index] = { ...updated[index], [field]: value };
    setColorVariants(updated);
  }

  function addVariantImage(index, url) {
    if (!url) return;
    const updated = [...colorVariants];
    updated[index] = { ...updated[index], images: [...updated[index].images, url] };
    setColorVariants(updated);
  }

  function removeVariantImage(index, imageIndex) {
    const updated = [...colorVariants];
    updated[index] = { ...updated[index], images: updated[index].images.filter((_, i) => i !== imageIndex) };
    setColorVariants(updated);
  }

  // Drag-and-drop reorder within one color's image list — same array-splice
  // move used everywhere else reordering comes up, just scoped to whichever
  // color variant the drag happened in.
  function reorderVariantImage(index, fromImageIndex, toImageIndex) {
    const updated = [...colorVariants];
    const images = [...updated[index].images];
    const [moved] = images.splice(fromImageIndex, 1);
    images.splice(toImageIndex, 0, moved);
    updated[index] = { ...updated[index], images };
    setColorVariants(updated);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);

    // Build colors array from variants
    const colors = colorVariants
      .filter(v => v.name.trim())
      .map(v => v.name.trim());

    // Build variants array with images
    const variants = colorVariants
      .filter(v => v.name.trim())
      .map(v => ({
        color: v.name.trim(),
        images: v.images,
        colorCode: v.colorCode,
      }));

    const tags = formData.tags.split(',').map(t => t.trim()).filter(Boolean);

    const payload = {
      ...formData,
      tags,
      colors,
      sizes: selectedSizes,
      variants,
      featuredImage: featuredImageUrl || (variants[0]?.images?.[0] || ''),
    };

    try {
      if (product) {
        await adminAPI.updateProduct(product.sku, payload);
      } else {
        await adminAPI.createProduct(payload);
      }
      onSave();
    } catch (error) {
      alert(error.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{product ? 'Edit Product' : 'Add Product'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Basic Info */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SKU *</label>
              <input
                type="text"
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                required
                disabled={!!product}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Short Description</label>
            <textarea
              value={formData.shortDescription}
              onChange={(e) => setFormData({ ...formData, shortDescription: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows="2"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Long Description
              <span className="text-xs text-gray-400 ml-2">(shown on the product detail page)</span>
            </label>
            <textarea
              value={formData.longDescription}
              onChange={(e) => setFormData({ ...formData, longDescription: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows="4"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tags
              <span className="text-xs text-gray-400 ml-2">(comma-separated, e.g. Best Seller, 100% Cotton)</span>
            </label>
            <input
              type="text"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Category + Festival + Gender + Age */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="onesie">Onesie</option>
                <option value="romper">Romper</option>
                <option value="sleep-suit">Sleep Suit</option>
                <option value="tshirt">T-Shirt</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Festival</label>
              <select
                value={formData.festival}
                onChange={(e) => setFormData({ ...formData, festival: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                {FESTIVALS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="unisex">Unisex</option>
                <option value="boy">Boy</option>
                <option value="girl">Girl</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Age Group</label>
              <select
                value={formData.ageGroup}
                onChange={(e) => setFormData({ ...formData, ageGroup: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="infant">Infant (0-12 mo)</option>
                <option value="toddler">Toddler (1-3 yr)</option>
                <option value="kids">Kids (3-8 yr)</option>
              </select>
            </div>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Base Price (₹)</label>
              <input
                type="number"
                value={formData.basePrice}
                onChange={(e) => setFormData({ ...formData, basePrice: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Sale Price (₹)</label>
              <input
                type="number"
                value={formData.salePrice}
                onChange={(e) => setFormData({ ...formData, salePrice: e.target.value === '' ? '' : parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Featured Image URL */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Featured Image
              <span className="text-xs text-gray-400 ml-2">(upload a file, or paste a CDN URL)</span>
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={featuredImageUrl}
                onChange={(e) => setFeaturedImageUrl(e.target.value)}
                placeholder="https://xxxx.cloudfront.net/products/WP-001/main.jpg"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
              <ImageUploadButton
                sku={formData.sku}
                onUploaded={(url) => setFeaturedImageUrl(url)}
              />
            </div>
            {featuredImageUrl && (
              <img
                src={featuredImageUrl}
                alt="Featured preview"
                className="mt-2 w-20 h-20 object-cover rounded-lg border border-gray-200"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            )}
          </div>

          {/* Sizes Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">Available Sizes</label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setSelectedSizes([...ALL_SIZES])}
                  className="px-2 py-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSizes([])}
                  className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 font-medium"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {ALL_SIZES.map((size) => {
                const isSelected = selectedSizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      if (isSelected) {
                        setSelectedSizes(selectedSizes.filter(s => s !== size));
                      } else {
                        setSelectedSizes([...selectedSizes, size]);
                      }
                    }}
                    className={`px-3.5 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                      isSelected
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm'
                        : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:text-gray-800'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
            {selectedSizes.length === 0 && (
              <p className="text-xs text-red-500 mt-1">At least one size must be selected.</p>
            )}
          </div>

          {/* Color Variants with Images */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-medium text-gray-700">Color Variants & Images</label>
              <button
                type="button"
                onClick={addColorVariant}
                className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Color
              </button>
            </div>

            <div className="space-y-3">
              {colorVariants.map((variant, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  {/* Color Name + Swatch */}
                  <div className="flex-1">
                    <label className="block text-xs text-gray-500 mb-1">Color Name</label>
                    <input
                      type="text"
                      value={variant.name}
                      onChange={(e) => updateColorVariant(index, 'name', e.target.value)}
                      placeholder="e.g., Black, White, Blue"
                      className="w-full px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Color Hex */}
                  <div className="w-20">
                    <label className="block text-xs text-gray-500 mb-1">Hex</label>
                    <div className="flex gap-1">
                      <input
                        type="color"
                        value={variant.colorCode}
                        onChange={(e) => updateColorVariant(index, 'colorCode', e.target.value)}
                        className="w-9 h-9 rounded cursor-pointer border border-gray-300"
                      />
                      <input
                        type="text"
                        value={variant.colorCode}
                        onChange={(e) => updateColorVariant(index, 'colorCode', e.target.value)}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs font-mono focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Gallery Images — the first image is the color's thumbnail;
                      the rest are the gallery/angle shots shown when this
                      color is selected on the storefront. */}
                  <div className="flex-[2]">
                    <label className="block text-xs text-gray-500 mb-1">
                      Images
                      <span className="text-gray-400 font-normal ml-1">(first = thumbnail)</span>
                    </label>
                    <VariantImageList
                      images={variant.images}
                      onAdd={(url) => addVariantImage(index, url)}
                      onRemove={(imgIndex) => removeVariantImage(index, imgIndex)}
                      onReorder={(fromIdx, toIdx) => reorderVariantImage(index, fromIdx, toIdx)}
                      sku={formData.sku}
                      color={variant.name}
                    />
                  </div>

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => removeColorVariant(index)}
                    className="mt-5 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Remove color"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {colorVariants.length === 0 && (
              <p className="text-sm text-gray-400 italic">No color variants. Add at least one.</p>
            )}
          </div>

          {/* Featured + Trending checkboxes */}
          <div className="flex items-center gap-6 pt-2">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">Featured Product</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.trending}
                onChange={(e) => setFormData({ ...formData, trending: e.target.checked })}
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">Trending</span>
            </label>
          </div>

          {/* Submit */}
          <div className="flex gap-4 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium transition-colors"
            >
              {saving ? 'Saving...' : product ? 'Update Product' : 'Create Product'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
