import React from 'react';
import { Check } from 'lucide-react';
import { PASSWORD_REQUIREMENTS } from './passwordRules';

/**
 * Live-ticking password requirements checklist. Renders nothing until the
 * user has started typing a password (avoids cluttering the form up front).
 */
export default function PasswordRequirementsChecklist({ password, className = '' }) {
  if (!password) return null;

  return (
    <ul className={`grid grid-cols-2 gap-x-3 gap-y-1.5 mt-1.5 ${className}`}>
      {PASSWORD_REQUIREMENTS.map((req) => {
        const met = req.test(password);
        return (
          <li
            key={req.id}
            className={`flex items-center gap-1.5 text-xs transition-colors duration-200 ${
              met ? 'text-green-700' : 'text-gray-500'
            }`}
          >
            <span
              className={`flex items-center justify-center w-4 h-4 shrink-0 rounded-full border transition-all duration-200 ${
                met
                  ? 'bg-green-600 border-green-600 scale-100'
                  : 'bg-white border-gray-300 scale-95'
              }`}
            >
              {met && <Check className="w-2.5 h-2.5 text-white" strokeWidth={3} />}
            </span>
            <span>{req.label}</span>
          </li>
        );
      })}
    </ul>
  );
}
