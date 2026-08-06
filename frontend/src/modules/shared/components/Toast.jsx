import React, { useEffect, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import gsap from 'gsap';

export default function Toast({
  message,
  type = 'info', // success, error, info
  onClose,
  duration = 4000,
  className = '',
}) {
  const toastRef = React.useRef(null);

  const handleDismiss = useCallback(() => {
    gsap.to(toastRef.current, {
      y: 20,
      opacity: 0,
      scale: 0.95,
      duration: 0.25,
      ease: 'power2.in',
      onComplete: () => {
        if (onClose) onClose();
      }
    });
  }, [onClose]);

  // Auto close trigger and GSAP slides
  useEffect(() => {
    // Entrance Animation
    gsap.fromTo(toastRef.current, 
      { y: 50, opacity: 0, scale: 0.95 },
      { y: 0, opacity: 1, scale: 1, duration: 0.35, ease: 'back.out(1.2)' }
    );

    // Auto-close Timer
    const timer = setTimeout(() => {
      handleDismiss();
    }, duration);

    return () => clearTimeout(timer);
  }, [duration, handleDismiss]);


  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
  };

  const backgrounds = {
    success: 'bg-white border-emerald-100 shadow-emerald-500/5',
    error: 'bg-white border-red-100 shadow-red-500/5',
    info: 'bg-white border-blue-100 shadow-blue-500/5',
  };

  return (
    <div
      ref={toastRef}
      role="alert"
      className={`fixed bottom-5 right-5 z-50 max-w-sm w-full p-4 border rounded-2xl shadow-xl flex items-start gap-3 bg-white font-sans ${backgrounds[type]} ${className}`}
    >
      {/* Icon */}
      {icons[type]}

      {/* Message */}
      <div className="flex-1">
        <p className="text-xs font-semibold text-brand-900 leading-normal">
          {message}
        </p>
      </div>

      {/* Dismiss button */}
      <button
        onClick={handleDismiss}
        className="w-6 h-6 rounded-full hover:bg-brand-50 flex items-center justify-center text-brand-400 hover:text-brand-800 transition-colors"
        aria-label="Close notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
