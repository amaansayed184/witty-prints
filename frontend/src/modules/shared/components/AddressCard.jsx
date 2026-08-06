import React from 'react';
import { Link } from 'react-router-dom';
import { PenSquare } from 'lucide-react';

/**
 * AddressCard — read-only rendered address block. Used by Profile
 * (with an edit link), and by the Admin customer view (without one —
 * omit `editTo` for a plain read-only card).
 */
export default function AddressCard({ title, address, editTo, emptyLabel = 'Not set' }) {
  return (
    <div className="flex-1 min-w-0">
      {title && (
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-brand-900">{title}</h3>
          {editTo && (
            <Link to={editTo} className="inline-flex items-center gap-1 text-xs text-brand-600 hover:underline">
              <PenSquare className="w-3.5 h-3.5" />
              {address ? 'Edit' : 'Add'}
            </Link>
          )}
        </div>
      )}

      {address ? (
        <address className="not-italic text-sm text-brand-700 leading-relaxed bg-brand-50/40 rounded-xl p-3">
          <div className="font-medium text-brand-900">{address.fullName}</div>
          {address.companyName && <div>{address.companyName}</div>}
          <div>{address.address1}</div>
          {address.address2 && <div>{address.address2}</div>}
          {address.landmark && <div>{address.landmark}</div>}
          <div>{address.city}, {address.state} {address.postalCode}</div>
          <div>{address.country}</div>
          {address.phone && <div>{address.phone}</div>}
          {address.email && <div>{address.email}</div>}
        </address>
      ) : (
        <p className="text-sm text-brand-400 italic">{emptyLabel}</p>
      )}
    </div>
  );
}
