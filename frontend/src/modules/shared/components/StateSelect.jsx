import React from 'react';
import { INDIAN_STATES } from '../constants/indianStates';

export default function StateSelect({ value, onChange, required = false, error, label = 'State', id }) {
  const selectId = id || 'state';
  return (
    <div className="flex flex-col gap-1.5 w-full font-sans">
      <label htmlFor={selectId} className="text-[11px] font-bold text-brand-850 uppercase tracking-wide select-none">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      <select
        id={selectId}
        value={value || ''}
        onChange={onChange}
        className={`w-full px-4 py-3 bg-brand-50/50 border rounded-xl text-xs text-brand-900 outline-none transition-all focus:bg-white appearance-none cursor-pointer ${
          error ? 'border-red-400 focus:border-red-500' : 'border-brand-200 focus:border-brand-500'
        }`}
      >
        <option value="">Select a state…</option>
        {INDIAN_STATES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {error && (
        <span className="text-[10px] font-semibold text-red-500 block px-0.5">{error}</span>
      )}
    </div>
  );
}
