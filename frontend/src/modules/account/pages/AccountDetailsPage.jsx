import React, { useState, useEffect } from 'react';
import { Check, AlertCircle } from 'lucide-react';
import AccountFormInput from '../components/AccountFormInput';
import PasswordRequirementsChecklist from '../../shared/components/PasswordRequirementsChecklist';
import { isPasswordValid } from '../../shared/components/passwordRules';
import { accountAPI, authAPI } from '../../../services/api';
import { useNavigationStore } from '../../shared/store/navigationStore';

/**
 * AccountDetailsPage
 * WooCommerce-style account details form, wired to the real API.
 *
 * Layout:
 *  - Amber temporary password notice
 *  - Row 1: First Name | Last Name (two columns)
 *  - Row 2: Display Name (full width)
 *  - Row 3: Email (full width, read-only — changing it requires Cognito
 *    re-verification, not supported yet)
 *  - Password Change bordered card
 *  - Save Changes button
 */
export default function AccountDetailsPage() {
  const storeUser = useNavigationStore((state) => state.user);
  const updateUser = useNavigationStore((state) => state.updateUser);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', message }

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      try {
        const { profile } = await accountAPI.getProfile();
        if (cancelled || !profile) return;

        // Existing records only have a single `name` field — split it as a
        // one-time best-effort default. Once firstName/lastName are saved
        // via this form, they take over directly.
        const [guessedFirst = '', ...guessedRest] = (profile.name || '').split(' ');
        setFirstName(profile.firstName || guessedFirst);
        setLastName(profile.lastName || guessedRest.join(' '));
        setDisplayName(profile.displayName || profile.name || storeUser?.username || '');
        setEmail(profile.email || storeUser?.email || '');
        setPhone(profile.phone || '');
      } catch {
        // Fall back to whatever the store already has (e.g. right after
        // login) rather than showing a blank form on a transient failure.
        setFirstName(storeUser?.name?.split(' ')[0] || '');
        setLastName(storeUser?.name?.split(' ').slice(1).join(' ') || '');
        setDisplayName(storeUser?.displayName || storeUser?.username || '');
        setEmail(storeUser?.email || '');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadProfile();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus(null);

    if (newPassword && !isPasswordValid(newPassword)) {
      setStatus({ type: 'error', message: 'New password doesn\'t meet all the requirements shown below.' });
      return;
    }
    if (newPassword && newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New password and confirmation do not match.' });
      return;
    }

    setSaving(true);
    try {
      const name = `${firstName} ${lastName}`.trim() || displayName;
      await accountAPI.updateProfile({ firstName, lastName, displayName, name, phone });
      updateUser({ name, displayName, phone });

      if (newPassword) {
        if (!currentPassword) {
          setStatus({ type: 'error', message: 'Enter your current password to set a new one.' });
          setSaving(false);
          return;
        }
        await authAPI.changePassword(currentPassword, newPassword);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }

      setStatus({ type: 'success', message: 'Changes saved.' });
    } catch (err) {
      setStatus({ type: 'error', message: err.message || 'Failed to save changes.' });
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
        <div className="h-10 bg-gray-100 rounded" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {status && (
        <div
          className={`flex items-start gap-3 px-4 py-3 rounded-[4px] mb-6 text-sm ${
            status.type === 'success'
              ? 'bg-green-50 border border-green-200 text-green-800'
              : 'bg-red-50 border border-red-200 text-red-800'
          }`}
        >
          {status.type === 'success' ? (
            <Check className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          {status.message}
        </div>
      )}

      {/* ── Row 1: First Name + Last Name ── */}
      <div className="flex flex-col sm:flex-row gap-4 mb-4">
        <AccountFormInput
          id="first-name"
          label="First name"
          required
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="flex-1"
        />
        <AccountFormInput
          id="last-name"
          label="Last name"
          required
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          className="flex-1"
        />
      </div>

      {/* ── Row 2: Display Name ── */}
      <div className="mb-4">
        <AccountFormInput
          id="display-name"
          label="Display name"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          helperText="This will be how your name will be displayed in the account section and in reviews"
        />
      </div>

      {/* ── Row 3: Email (read-only) ── */}
      <div className="mb-2">
        <AccountFormInput
          id="email"
          label="Email address"
          type="email"
          required
          value={email}
          disabled
          onChange={() => {}}
        />
      </div>
      <p className="text-xs text-gray-500 italic mb-6">
        Email address changes aren't supported yet — contact support if this needs to change.
      </p>

      {/* ── Phone ── */}
      <div className="mb-6">
        <AccountFormInput
          id="phone"
          label="Phone number"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
      </div>

      {/* ── Password Change section ── */}
      <fieldset className="border border-gray-200 rounded-[4px] px-5 pt-4 pb-5 mb-6">
        <legend className="text-sm font-semibold text-gray-800 px-2">
          Password change
        </legend>

        <div className="flex flex-col gap-4 mt-2">
          <AccountFormInput
            id="current-password"
            label="Current password (leave blank to leave unchanged)"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <div>
            <AccountFormInput
              id="new-password"
              label="New password (leave blank to leave unchanged)"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <PasswordRequirementsChecklist password={newPassword} />
          </div>
          <AccountFormInput
            id="confirm-password"
            label="Confirm new password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
      </fieldset>

      {/* ── Save Changes button ── */}
      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-medium rounded-[4px] transition-colors duration-200 disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save changes'}
      </button>
    </form>
  );
}
