import React from 'react';
import { Check } from 'lucide-react';

// Mirrors the real Cognito password policy (infrastructure/lib/witty-prints-stack.ts
// passwordPolicy) — every rule shown here is genuinely enforced server-side, so a
// fully-ticked checklist means the password will actually be accepted, not just
// "looks strong."
export const PASSWORD_REQUIREMENTS = [
  { id: 'length', label: 'At least 8 characters', test: (pw) => pw.length >= 8 },
  { id: 'lowercase', label: 'One lowercase letter', test: (pw) => /[a-z]/.test(pw) },
  { id: 'uppercase', label: 'One uppercase letter', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'digit', label: 'One number', test: (pw) => /[0-9]/.test(pw) },
];

export function isPasswordValid(password) {
  return PASSWORD_REQUIREMENTS.every((r) => r.test(password || ''));
}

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
