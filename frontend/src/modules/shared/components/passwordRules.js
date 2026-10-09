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
