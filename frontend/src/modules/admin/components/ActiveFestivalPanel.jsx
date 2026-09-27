import { useEffect, useMemo, useState } from 'react';
import { Sparkles, Calendar, RotateCcw } from 'lucide-react';
import { adminAPI } from '../../../services/api';
import { KNOWN_FESTIVAL_SLUGS } from '../../../festival/registry';

const REASON_LABEL = {
  default: 'Showing the Default look.',
  scheduled: 'Saved, but its start date hasn’t arrived yet — the Default look shows until then.',
  active: 'Live on the storefront right now.',
  ended: 'Its end date has passed — the Default look is showing again.',
};

function toDateInput(value) {
  return value ? value.slice(0, 10) : '';
}

/**
 * Controls GET/PUT /admin/site/festival - which festival theme the whole
 * storefront wears (see festival/ on the frontend, festival.js on the
 * backend). Separate from a theme's own `isActive` flag, which only means
 * "listed under Shop By Theme" and is true for every theme at once.
 */
export default function ActiveFestivalPanel({ themes }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [live, setLive] = useState(null); // { festival, reason }
  const [selected, setSelected] = useState(''); // '' = Default
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedAt, setSavedAt] = useState(null);

  useEffect(() => { load(); }, []);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      const res = await adminAPI.getSiteFestival();
      setLive(res.live);
      setSelected(res.config?.festival || '');
      setStartDate(toDateInput(res.config?.startDate));
      setEndDate(toDateInput(res.config?.endDate));
    } catch (err) {
      setError(err.message || 'Failed to load the festival setting');
    } finally {
      setLoading(false);
    }
  }

  async function save(nextFestival, nextStart, nextEnd) {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await adminAPI.setSiteFestival({
        festival: nextFestival || null,
        startDate: nextStart || null,
        endDate: nextEnd || null,
      });
      setLive(res.live);
      setSavedAt(Date.now());
    } catch (err) {
      setSaveError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  const handleSave = (e) => {
    e.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      setSaveError('The start date must not be after the end date');
      return;
    }
    save(selected, startDate, endDate);
  };

  const handleReset = () => {
    setSelected('');
    setStartDate('');
    setEndDate('');
    save('', '', '');
  };

  const hasPack = (slug) => KNOWN_FESTIVAL_SLUGS.includes(slug);
  const selectedHasNoPack = selected && !hasPack(selected);

  const sortedThemes = useMemo(
    () => [...(themes || [])].sort((a, b) => Number(hasPack(b.slug)) - Number(hasPack(a.slug)) || a.name.localeCompare(b.name)),
    [themes],
  );

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-5 h-5 text-indigo-600" />
        <h2 className="text-lg font-semibold text-gray-900">Active Festival</h2>
      </div>
      <p className="text-sm text-gray-500 mb-4">
        Which festival theme the whole storefront wears — home, listings, product pages, header and footer. This is
        separate from a theme being &ldquo;Active&rdquo; below, which only controls whether it shows under Shop By Theme.
      </p>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700 flex items-center justify-between mb-4">
          <span>{error}</span>
          <button onClick={load} className="font-medium underline">Retry</button>
        </div>
      )}

      {live && (
        <div className={`rounded-lg p-3 mb-4 text-sm flex items-center gap-2 ${
          live.reason === 'active' ? 'bg-green-50 text-green-800 border border-green-200'
            : live.reason === 'default' ? 'bg-gray-50 text-gray-600 border border-gray-200'
              : 'bg-amber-50 text-amber-800 border border-amber-200'
        }`}
        >
          <Calendar className="w-4 h-4 shrink-0" />
          <span>
            <strong>{live.festival ? live.festival : 'Default'}</strong> &mdash; {REASON_LABEL[live.reason] || ''}
          </span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Festival</label>
          <select
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">Default (no festival theme)</option>
            {sortedThemes.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}{hasPack(t.slug) ? '' : ' — no theme built yet'}
              </option>
            ))}
          </select>
          {selectedHasNoPack && (
            <p className="text-xs text-amber-700 mt-1">
              No visual theme exists for this festival yet — saving this will keep the Default look on the storefront.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Starts (optional)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ends (optional)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
        <p className="text-xs text-gray-400 -mt-2">
          Leave both blank to go live immediately and stay live until you change it. Dates are whole days, Indian time.
        </p>

        {saveError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">{saveError}</div>}
        {savedAt && !saveError && !saving && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-sm text-green-700">Saved.</div>
        )}

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="flex-1 sm:flex-none px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 font-medium transition-colors"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={saving || (!selected && !startDate && !endDate)}
            className="flex items-center gap-1.5 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 font-medium transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Default
          </button>
        </div>
      </form>
    </div>
  );
}
