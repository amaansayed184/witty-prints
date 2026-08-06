import { useState } from 'react';
import { Eye, Loader2 } from 'lucide-react';

/**
 * Fetches a short-lived presigned view URL for a customer's uploaded
 * personalization photo and opens it in a new tab. The photo itself is
 * never a public URL (see CUSTOMER_UPLOADS_BUCKET) — a fresh signed URL is
 * requested on every click rather than cached, since these expire quickly.
 */
export default function ViewPhotoButton({ photoKey, getViewUrl, className = '' }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!photoKey) return null;

  async function handleClick() {
    setLoading(true);
    setError('');
    try {
      const { viewUrl } = await getViewUrl(photoKey);
      window.open(viewUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.message || 'Could not load photo');
    } finally {
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className={`inline-flex items-center gap-1 text-xs font-semibold text-[#5b3d8e] hover:underline disabled:opacity-50 ${className}`}
      >
        {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Eye className="w-3.5 h-3.5" />}
        View uploaded photo
      </button>
      {error && <span className="text-xs text-red-500">{error}</span>}
    </span>
  );
}
