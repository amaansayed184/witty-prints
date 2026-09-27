import { useState, useEffect } from 'react';
import { Palette, Plus, Pencil, Trash2, CheckCircle } from 'lucide-react';
import { adminAPI } from '../../../services/api';
import ActiveFestivalPanel from '../components/ActiveFestivalPanel';

export default function ThemesPage() {
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTheme, setEditingTheme] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    loadThemes();
  }, []);

  async function loadThemes() {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.listThemes();
      setThemes(response.themes || []);
    } catch (err) {
      setError(err.message || 'Failed to load themes');
    } finally {
      setLoading(false);
    }
  }

  function themeId(theme) {
    return theme.slug || theme.PK?.replace('THEME#', '');
  }

  async function handleActivate(theme) {
    const id = themeId(theme);
    setBusyId(id);
    try {
      await adminAPI.updateTheme(id, { isActive: true });
      await loadThemes();
    } catch (err) {
      alert(err.message || 'Failed to activate theme');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(theme) {
    const id = themeId(theme);
    if (!confirm(`Delete the "${theme.name}" theme? This can't be undone.`)) return;
    setBusyId(id);
    try {
      await adminAPI.deleteTheme(id);
      await loadThemes();
    } catch (err) {
      alert(err.message || 'Failed to delete theme');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Themes</h1>
          <p className="text-gray-500 mt-1">Manage seasonal themes and banners</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Theme
        </button>
      </div>

      <ActiveFestivalPanel themes={themes} />

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={loadThemes} className="font-medium underline">Retry</button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mx-auto" />
          <p className="mt-4 text-gray-500">Loading themes...</p>
        </div>
      ) : themes.length === 0 && !error ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-12 text-center">
          <Palette className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No themes yet</h3>
          <p className="text-gray-500">
            Create a theme for festivals like Diwali, Raksha Bandhan, etc. — with custom colors and a banner.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {themes.map((theme) => {
            const id = themeId(theme);
            const colors = theme.colors && theme.colors.length > 0 ? theme.colors : ['#5b3d8e', '#f97316'];
            return (
              <div
                key={id}
                className={`bg-white rounded-xl border-2 p-6 ${
                  theme.isActive ? 'border-indigo-500' : 'border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-gray-900">{theme.name}</h4>
                  {theme.isActive && (
                    <span className="flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                      <CheckCircle className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                {theme.description && (
                  <p className="text-xs text-gray-500 mb-3 line-clamp-2">{theme.description}</p>
                )}
                <div className="flex gap-2 mb-4">
                  {colors.map((color, i) => (
                    <div
                      key={i}
                      className="w-8 h-8 rounded-full border-2 border-white shadow"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingTheme(theme)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  {!theme.isActive && (
                    <button
                      onClick={() => handleActivate(theme)}
                      disabled={busyId === id}
                      className="flex-1 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {busyId === id ? '...' : 'Activate'}
                    </button>
                  )}
                  <button
                    onClick={() => handleDelete(theme)}
                    disabled={busyId === id}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50"
                    title="Delete theme"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <ThemeModal
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); loadThemes(); }}
        />
      )}
      {editingTheme && (
        <ThemeModal
          theme={editingTheme}
          onClose={() => setEditingTheme(null)}
          onSaved={() => { setEditingTheme(null); loadThemes(); }}
        />
      )}
    </div>
  );
}

function ThemeModal({ theme, onClose, onSaved }) {
  const isEditing = !!theme;
  const existingId = theme?.slug || theme?.PK?.replace('THEME#', '') || '';
  const [formData, setFormData] = useState({
    name: theme?.name || '',
    description: theme?.description || '',
    bannerImage: theme?.bannerImage || '',
    colorPrimary: theme?.colors?.[0] || '#5b3d8e',
    colorSecondary: theme?.colors?.[1] || '#f97316',
    startDate: theme?.startDate ? theme.startDate.slice(0, 10) : '',
    endDate: theme?.endDate ? theme.endDate.slice(0, 10) : '',
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    const payload = {
      name: formData.name,
      description: formData.description,
      bannerImage: formData.bannerImage,
      colors: [formData.colorPrimary, formData.colorSecondary],
      startDate: formData.startDate || null,
      endDate: formData.endDate || null,
    };
    try {
      if (isEditing) {
        await adminAPI.updateTheme(existingId, payload);
      } else {
        await adminAPI.createTheme(payload);
      }
      onSaved();
    } catch (err) {
      setFormError(err.message || `Failed to ${isEditing ? 'update' : 'create'} theme`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-xl w-full max-w-md shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{isEditing ? `Edit Theme — ${theme.name}` : 'Create Theme'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {formError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{formError}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              placeholder="e.g., Diwali"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows={2}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Banner Image URL</label>
            <input
              type="text"
              value={formData.bannerImage}
              onChange={(e) => setFormData({ ...formData, bannerImage: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              placeholder="https://..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
              <input
                type="color"
                value={formData.colorPrimary}
                onChange={(e) => setFormData({ ...formData, colorPrimary: e.target.value })}
                className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Secondary Color</label>
              <input
                type="color"
                value={formData.colorSecondary}
                onChange={(e) => setFormData({ ...formData, colorSecondary: e.target.value })}
                className="w-full h-10 border border-gray-300 rounded-lg cursor-pointer"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
          <div className="flex gap-4 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium transition-colors"
            >
              {saving ? (isEditing ? 'Saving...' : 'Creating...') : (isEditing ? 'Save Changes' : 'Create Theme')}
            </button>
            <button type="button" onClick={onClose} className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
