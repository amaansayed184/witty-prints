import React, { useEffect, useRef } from 'react';
import useClickOutside from '../hooks/useClickOutside';
import { X } from 'lucide-react';
import gsap from 'gsap';

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md', // sm, md, lg, xl
  className = '',
}) {
  const modalRef = useRef(null);
  const backdropRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
      
      // GSAP Entrance
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.25, ease: 'power2.out' });
      gsap.fromTo(modalRef.current, 
        { scale: 0.95, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.4)' }
      );
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  // Click outside to close
  useClickOutside(modalRef, () => {
    if (isOpen) onClose();
  });

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      {/* Backdrop */}
      <div 
        ref={backdropRef}
        className="fixed inset-0 bg-brand-950/40 backdrop-blur-xs opacity-0 transition-opacity"
      ></div>

      {/* Modal Container */}
      <div 
        ref={modalRef}
        className={`relative w-full bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-brand-100 z-10 opacity-0 ${sizes[size]} ${className}`}
      >
        {/* Header */}
        <div className="p-5 border-b border-brand-50 flex items-center justify-between">
          <h3 id="modal-title" className="font-display font-bold text-base text-brand-900">
            {title}
          </h3>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-brand-50 hover:bg-brand-100 flex items-center justify-center text-brand-800 transition-colors active:scale-95"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="p-6 overflow-y-auto max-h-[75vh]">
          {children}
        </div>
      </div>
    </div>
  );
}
