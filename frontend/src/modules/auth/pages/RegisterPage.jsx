import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useNavigationStore } from '../../shared/store/navigationStore';
import { authAPI } from '../../../services/api';
import AccountPageBanner from '../../account/components/AccountPageBanner';
import PasswordRequirementsChecklist from '../../shared/components/PasswordRequirementsChecklist';
import { isPasswordValid } from '../../shared/components/passwordRules';

/**
 * RegisterPage
 * Replicates the WooCommerce My Account / Register page from festival.wittyprints.in.
 * Calls the Cognito-backed auth API, falls back to mock registration if API is unreachable.
 */
export default function RegisterPage() {
  const { setLoginDrawerOpen, registerUser } = useNavigationStore();
  const navigate = useNavigate();
  const location = useLocation();
  // Wherever the user was before clicking "Create an Account" (passed by
  // LoginDrawer) - falls back home if they landed here directly (e.g. a
  // bookmarked /auth/register URL, which has no meaningful "back to").
  const redirectTarget = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isPasswordValid(password)) {
      setError('Password doesn\'t meet all the requirements below.');
      return;
    }

    setLoading(true);

    try {
      // Try real Cognito registration (auto-confirms + auto-logins)
      const response = await authAPI.register({
        email: email.trim(),
        password,
        name: name.trim() || email.split('@')[0],
      });

      // Auto-login with tokens from the registration response
      if (response.tokens && response.autoConfirmed) {
        registerUser(
          email.trim(),
          response.tokens,
          response.user
        );
      } else if (response.autoLoginFailed) {
        // Registration worked but auto-login failed — still log in via mock
        registerUser(email.trim());
      } else {
        registerUser(email.trim());
      }

      navigate(redirectTarget);
    } catch (err) {
      // Map registration errors to user-friendly messages
      const msg = err.message || '';
      if (msg.includes('already exists') || msg.includes('UsernameExistsException')) {
        // Account already exists — try to auto-login instead of showing error
        try {
          const loginResponse = await authAPI.login(email.trim(), password);
          if (loginResponse.tokens) {
            registerUser(email.trim(), loginResponse.tokens, loginResponse.user);
            navigate(redirectTarget);
          } else {
            setError('An account with this email already exists. Please log in with your password.');
          }
        } catch {
          // Auto-login also failed — show friendly message
          setError('An account with this email already exists. Please log in instead.');
        }
        setLoading(false);
        return;
      } else if (err.status === 400) {
        setError(msg || 'Registration failed. Please check your details and try again.');
        setLoading(false);
        return;
      } else if (msg.includes('InvalidParameterException') || msg.toLowerCase().includes('password')) {
        setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
        setLoading(false);
        return;
      } else if (msg.includes('TooManyRequestsException') || msg.includes('rate')) {
        setError('Too many attempts. Please wait a moment and try again.');
        setLoading(false);
        return;
      } else if (err.status || err.code) {
        setError(msg || 'Registration failed. Please try again.');
        setLoading(false);
        return;
      } else {
        // Network error — fall back to mock
        console.warn('API unreachable, using mock registration:', msg);
        registerUser(email.trim());
        navigate(redirectTarget);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[60vh] bg-white">
      {/* ── Purple page banner ── */}
      <AccountPageBanner />

      {/* ── Main content area ── */}
      <div className="w-full max-w-7xl mx-auto px-4 py-10">
        <div className="flex flex-col md:flex-row gap-0 md:gap-8 items-start">

          {/* ───── LEFT COLUMN — Register form ───── */}
          <div className="w-full md:flex-1 pb-8 md:pb-0 md:pr-8 md:border-r md:border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Register</h2>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-[3px] px-4 py-3 mb-4">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            )}

            <form onSubmit={handleRegister} noValidate className="flex flex-col gap-4">
              {/* Name */}
              <div className="flex flex-col gap-1">
                <label htmlFor="register-name" className="text-sm text-gray-700">
                  Name&nbsp;<span className="text-red-500">*</span>
                </label>
                <input
                  id="register-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  autoComplete="name"
                  className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
                />
              </div>

              {/* Email address */}
              <div className="flex flex-col gap-1">
                <label htmlFor="register-email" className="text-sm text-gray-700">
                  Email address&nbsp;<span className="text-red-500">*</span>
                </label>
                <input
                  id="register-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                  className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
                />
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1">
                <label htmlFor="register-password" className="text-sm text-gray-700">
                  Password&nbsp;<span className="text-red-500">*</span>
                </label>
                <input
                  id="register-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="new-password"
                  minLength={8}
                  className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
                />
                <PasswordRequirementsChecklist password={password} />
              </div>

              {/* Helper text */}
              <p className="text-sm text-gray-600 leading-relaxed">
                Your personal data will be used to support your experience throughout this
                website, to manage access to your account, and for other purposes described
                in our{' '}
                <a href="#" className="text-[#5b3d8e] hover:underline">
                  privacy policy
                </a>
                .
              </p>

              {/* Register button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-semibold rounded-[3px] transition-colors duration-200 mt-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Creating account...' : 'Register'}
              </button>
            </form>
          </div>

          {/* ───── RIGHT COLUMN — Login section ───── */}
          <div className="w-full md:flex-1 md:pl-8 pt-8 md:pt-0 border-t border-gray-200 md:border-t-0">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Login</h2>

            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              Already have an account? Log in to access your order status and history.
            </p>

            {/* Login button — opens the LoginDrawer */}
            <button
              type="button"
              onClick={() => setLoginDrawerOpen(true)}
              className="px-6 h-10 border border-gray-300 bg-white hover:bg-gray-50 text-sm text-gray-700 font-medium rounded-[3px] transition-colors duration-200"
            >
              Login
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
