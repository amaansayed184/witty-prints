import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, AlertCircle, Store } from 'lucide-react';
import { authAPI } from '../../../services/api';
import { useNavigationStore } from '../../shared/store/navigationStore';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { loginUser } = useNavigationStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleLogin(e) {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password.');
      return;
    }

    setLoading(true);

    try {
      // Try Cognito authentication
      const response = await authAPI.login(email, password);
      const { tokens, user: profile } = response;

      // The backend resolves role from the caller's own DynamoDB profile
      // record (never a client-editable claim). Gate admin UI access on
      // that verified value — don't grant it just because Cognito auth
      // succeeded, since that would let any real customer see the admin
      // shell (their API calls would then 403, but they shouldn't get
      // this far in the first place).
      if (profile?.role !== 'admin') {
        setError('This account does not have admin access.');
        setLoading(false);
        return;
      }

      // Record session start for expiry tracking
      localStorage.setItem('witty_session_start', String(Date.now()));
      localStorage.setItem('witty_is_admin', 'true');

      // Pass the real, verified profile through so `role` (and the rest
      // of the user object) is set correctly and persisted to
      // localStorage — previously this call omitted `profile` entirely,
      // which made loginUser() fall back to a role:'Customer' object and
      // silently overwrite what this page had just written. A manual
      // getState() mutation used to paper over that, but it never
      // touched localStorage and didn't survive a page reload.
      loginUser(email, tokens, profile);

      navigate('/admin');
    } catch (err) {
      console.error('Admin login failed:', err);

      // Map common Cognito errors to user-friendly messages
      const msg = err.message || '';
      if (msg.includes('UserNotConfirmedException') || msg.includes('not confirmed')) {
        setError('Please verify your email address before logging in.');
      } else if (msg.includes('NotAuthorizedException') || msg.includes('incorrect') || msg.includes('wrong') || msg.includes('User does not exist')) {
        setError('Invalid email or password. Please try again.');
      } else if (msg.includes('UserNotFoundException') || msg.includes('User does not exist')) {
        setError('No admin account found with this email address.');
      } else if (msg.includes('PasswordResetRequiredException')) {
        setError('Your password has expired. Please reset it.');
      } else if (msg.includes('TooManyRequestsException')) {
        setError('Too many login attempts. Please wait a moment and try again.');
      } else {
        setError(msg || 'Login failed. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent-500/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-brand-700/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <img
            src="/logos/Witty-prints-logo-scaled-1-300x117.webp"
            alt="Witty Prints"
            className="w-auto h-20 object-contain mx-auto"
          />
        </div>

        {/* Login Card */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <p className="text-sm text-red-300">{error}</p>
              </div>
            )}

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@wittyprints.in"
                  required
                  autoComplete="email"
                  className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400/30 transition-all"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-white/60 uppercase tracking-wider mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                  autoComplete="current-password"
                  className="w-full pl-10 pr-12 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder:text-white/20 outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400/30 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-brand-500 hover:bg-brand-400 text-white font-semibold text-sm rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98] shadow-lg shadow-brand-500/20"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Signing in...
                </span>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          {/* Back to Store */}
          <div className="mt-6 text-center">
            <a
              href="/"
              className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white/60 transition-colors"
            >
              <Store className="w-4 h-4" />
              Back to Store
            </a>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center mt-6 text-xs text-white/20">
          Witty Prints Admin Panel &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
