import React, { useEffect, useRef, useState } from 'react';
import { guardOnline } from '../../modules/shared/store/connectivityStore';
import { useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, User, Loader2 } from 'lucide-react';
import gsap from 'gsap';
import { authAPI } from '../../services/api';
import { useNavigationStore } from '../../modules/shared/store/navigationStore';

/**
 * LoginDrawer
 * WooCommerce-style right-side sliding authentication drawer.
 * Calls the Cognito-backed auth API, falls back to mock login if API is unreachable.
 */
export default function LoginDrawer() {
  const { isLoginDrawerOpen, setLoginDrawerOpen, loginUser } = useNavigationStore();
  const drawerRef  = useRef(null);
  const backdropRef = useRef(null);
  const navigate   = useNavigate();
  const location   = useLocation();

  // The drawer is an overlay on top of whatever page the user was already
  // on, so a successful login just needs to close it - no navigation, they
  // stay exactly where they were. The one exception: if they got here via
  // the register page's own "Login" button, staying put would leave them
  // looking at the register form after logging in, so send them home
  // instead of back to an auth page.
  const afterAuthSuccess = () => {
    if (location.pathname.startsWith('/auth')) navigate('/');
  };

  // Form state
  const [username,      setUsername]      = useState('');
  const [password,      setPassword]      = useState('');
  const [showPassword,  setShowPassword]  = useState(false);
  const [rememberMe,    setRememberMe]    = useState(false);
  const [loading,       setLoading]       = useState(false);
  const [loginError,    setLoginError]    = useState(null);

  // Email OTP — a second way in alongside password, not a replacement.
  const [loginMode,  setLoginMode]  = useState('password'); // 'password' | 'otp'
  const [otpStep,    setOtpStep]    = useState('email');    // 'email' | 'code'
  const [otpEmail,   setOtpEmail]   = useState('');
  const [otpCode,    setOtpCode]    = useState('');
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpError,   setOtpError]   = useState(null);
  const [otpNotice,  setOtpNotice]  = useState(null);

  // ── GSAP open / close animation ──────────────────────────────────────────
  useEffect(() => {
    if (isLoginDrawerOpen) {
      document.body.style.overflow = 'hidden';
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.to(drawerRef.current,   { x: 0,     duration: 0.35, ease: 'power3.out' });
    } else {
      document.body.style.overflow = 'unset';
      if (drawerRef.current)   gsap.to(drawerRef.current,   { x: '100%', duration: 0.3, ease: 'power3.in' });
      if (backdropRef.current) gsap.to(backdropRef.current, { opacity: 0, duration: 0.25, ease: 'power2.in' });
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isLoginDrawerOpen]);

  // Escape key
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') { setLoginDrawerOpen(false); setLoginError(null); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setLoginDrawerOpen]);

  // Clear error/OTP state when drawer closes — a stale "code sent" step
  // shouldn't greet the next time this drawer opens.
  useEffect(() => {
    if (!isLoginDrawerOpen) {
      setLoginError(null);
      setLoading(false);
      setLoginMode('password');
      setOtpStep('email');
      setOtpEmail('');
      setOtpCode('');
      setOtpLoading(false);
      setOtpError(null);
      setOtpNotice(null);
    }
  }, [isLoginDrawerOpen]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const handleClose = () => { setLoginDrawerOpen(false); setLoginError(null); };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError(null);
    if (!guardOnline('Please connect to the internet to sign in.')) return;

    if (!username.trim() || !password.trim()) {
      setLoginError('Please enter both email/username and password.');
      return;
    }

    setLoading(true);

    try {
      // Try real Cognito login
      const response = await authAPI.login(username.trim(), password);

      // Use real tokens and user data from the API
      if (response.tokens) {
        loginUser(
          username.trim(),
          response.tokens,
          response.user
        );
      } else {
        loginUser(username.trim());
      }

      handleClose();
      afterAuthSuccess();
    } catch (err) {
      // Map common Cognito/API errors to user-friendly messages
      const msg = err.message || '';
      if (msg.includes('UserNotConfirmedException') || msg.includes('not confirmed')) {
        setLoginError('Please verify your email address before logging in. Check your inbox for the verification code.');
      } else if (msg.includes('NotAuthorizedException') || msg.includes('incorrect') || msg.includes('wrong') || msg.includes('Invalid')) {
        setLoginError('Invalid email or password. Please try again.');
      } else if (msg.includes('UserNotFoundException') || msg.includes('does not exist') || msg.includes('not found')) {
        setLoginError('No account found with this email address. Please register first.');
      } else if (msg.includes('PasswordResetRequiredException')) {
        setLoginError('Your password has expired. Please use the "Lost your password?" link to reset it.');
      } else if (msg.includes('TooManyRequestsException') || msg.includes('rate') || msg.includes('throttl')) {
        setLoginError('Too many login attempts. Please wait a moment and try again.');
      } else if (msg.includes('NetworkError') || msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
        // Network error — fall back to mock
        console.warn('API unreachable, using mock login:', msg);
        loginUser(username.trim());
        handleClose();
        afterAuthSuccess();
      } else {
        setLoginError(msg || 'Login failed. Please check your credentials and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setOtpError(null);
    setOtpNotice(null);
    if (!guardOnline('Please connect to the internet to sign in.')) return;

    if (!otpEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(otpEmail.trim())) {
      setOtpError('Please enter a valid email address.');
      return;
    }

    setOtpLoading(true);
    try {
      await authAPI.requestOtp(otpEmail.trim());
      setOtpStep('code');
      setOtpNotice(`We sent a 6-digit code to ${otpEmail.trim()}.`);
    } catch (err) {
      setOtpError(err.message || 'Could not send a code right now. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setOtpError(null);
    if (!guardOnline('Please connect to the internet to sign in.')) return;

    if (!otpCode.trim()) {
      setOtpError('Please enter the code from your email.');
      return;
    }

    setOtpLoading(true);
    try {
      const response = await authAPI.verifyOtp(otpEmail.trim(), otpCode.trim());
      loginUser(otpEmail.trim(), response.tokens, response.user);
      handleClose();
      afterAuthSuccess();
    } catch (err) {
      setOtpError(err.message || 'Incorrect code. Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleCreateAccount = () => {
    handleClose();
    navigate('/auth/register', { state: { from: location.pathname } });
  };

  if (!isLoginDrawerOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in"
    >
      {/* ── Backdrop ──────────────────────────────────────────────────────── */}
      <div
        ref={backdropRef}
        onClick={handleClose}
        className="fixed inset-0 bg-black/50 opacity-0"
      />

      {/* ── Drawer Panel ─────────────────────────────────────────────────── */}
      <div
        ref={drawerRef}
        className="relative w-full max-w-[360px] bg-white h-full shadow-2xl flex flex-col translate-x-full z-10 overflow-y-auto"
      >
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Sign in</h2>
          <button
            onClick={handleClose}
            className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 transition-colors"
            aria-label="Close sign in drawer"
          >
            <span className="text-lg leading-none">&times;</span>
            <span>Close</span>
          </button>
        </div>

        {/* ── Mode toggle: Password vs Email OTP ─────────────────────────────── */}
        <div className="flex px-6 pt-5 gap-1 border-b border-gray-200">
          <button
            type="button"
            onClick={() => setLoginMode('password')}
            className={`px-3 pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
              loginMode === 'password' ? 'border-[#5b3d8e] text-[#5b3d8e]' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => setLoginMode('otp')}
            className={`px-3 pb-3 text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer ${
              loginMode === 'otp' ? 'border-[#5b3d8e] text-[#5b3d8e]' : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Email OTP
          </button>
        </div>

        {/* ── Password Form ───────────────────────────────────────────────── */}
        {loginMode === 'password' && (
        <form onSubmit={handleLogin} noValidate className="px-6 pt-6 pb-4 flex flex-col gap-4">
          {/* Username / Email */}
          <div className="flex flex-col gap-1">
            <label htmlFor="login-username" className="text-sm text-gray-700">
              Username or email address&nbsp;
              <span className="text-red-500">*</span>
            </label>
            <input
              id="login-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
            />
          </div>

          {/* Password */}
          <div className="flex flex-col gap-1">
            <label htmlFor="login-password" className="text-sm text-gray-700">
              Password&nbsp;
              <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full h-10 px-3 pr-10 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                tabIndex={-1}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword
                  ? <EyeOff className="w-4 h-4" />
                  : <Eye    className="w-4 h-4" />
                }
              </button>
            </div>
          </div>

          {/* Error message */}
          {loginError && (
            <div className="bg-red-50 border border-red-200 rounded-[3px] px-4 py-3">
              <p className="text-sm text-red-700">{loginError}</p>
            </div>
          )}

          {/* Log in button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-semibold rounded-[3px] transition-colors duration-200 mt-1 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              'Log in'
            )}
          </button>

          {/* Remember me + Lost password row */}
          <div className="flex items-center justify-between text-sm">
            <label className="flex items-center gap-2 cursor-pointer select-none text-gray-700">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 accent-[#5b3d8e]"
              />
              <span>Remember me</span>
            </label>
            <button
              type="button"
              className="text-[#5b3d8e] hover:underline text-sm"
            >
              Lost your password?
            </button>
          </div>
        </form>
        )}

        {/* ── Email OTP Form ──────────────────────────────────────────────── */}
        {loginMode === 'otp' && (
          <div className="px-6 pt-6 pb-4 flex flex-col gap-4">
            {otpStep === 'email' ? (
              <form onSubmit={handleSendOtp} noValidate className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <label htmlFor="otp-email" className="text-sm text-gray-700">
                    Email address&nbsp;
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="otp-email"
                    type="email"
                    value={otpEmail}
                    onChange={(e) => setOtpEmail(e.target.value)}
                    required
                    autoComplete="email"
                    className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all"
                  />
                </div>

                {otpError && (
                  <div className="bg-red-50 border border-red-200 rounded-[3px] px-4 py-3">
                    <p className="text-sm text-red-700">{otpError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full h-12 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-semibold rounded-[3px] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {otpLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending code...
                    </>
                  ) : (
                    'Send Code'
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} noValidate className="flex flex-col gap-4">
                {otpNotice && (
                  <p className="text-sm text-gray-600">{otpNotice}</p>
                )}

                <div className="flex flex-col gap-1">
                  <label htmlFor="otp-code" className="text-sm text-gray-700">
                    6-digit code&nbsp;
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    required
                    autoComplete="one-time-code"
                    className="w-full h-10 px-3 border border-gray-300 rounded-[3px] text-sm text-gray-900 bg-white outline-none focus:border-[#5b3d8e] focus:ring-1 focus:ring-[#5b3d8e] transition-all tracking-[6px] text-center font-semibold"
                  />
                </div>

                {otpError && (
                  <div className="bg-red-50 border border-red-200 rounded-[3px] px-4 py-3">
                    <p className="text-sm text-red-700">{otpError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={otpLoading}
                  className="w-full h-12 bg-[#5b3d8e] hover:bg-[#4a3075] text-white text-sm font-semibold rounded-[3px] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {otpLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    'Verify & Sign In'
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => { setOtpStep('email'); setOtpCode(''); setOtpError(null); setOtpNotice(null); }}
                  className="text-sm text-gray-500 hover:text-gray-700 hover:underline self-center cursor-pointer"
                >
                  Use a different email
                </button>
              </form>
            )}
          </div>
        )}

        {/* ── Illustration + Create Account ────────────────────────────────── */}
        <div className="flex flex-col items-center gap-3 pt-6 pb-8 px-6 border-t border-gray-100">
          {/* Gray user circle illustration */}
          <div className="w-24 h-24 rounded-full bg-gray-100 flex items-center justify-center">
            <User className="w-14 h-14 text-gray-300" strokeWidth={1.2} />
          </div>

          <p className="text-sm text-gray-700 font-medium mt-1">No account yet?</p>

          <button
            type="button"
            onClick={handleCreateAccount}
            className="text-sm text-gray-900 underline hover:text-[#5b3d8e] transition-colors"
          >
            Create an Account
          </button>
        </div>
      </div>
    </div>
  );
}
