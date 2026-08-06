import React, { useEffect, useRef } from 'react';
import useClickOutside from '../hooks/useClickOutside';
import { X } from 'lucide-react';
import gsap from 'gsap';

export default function Drawer({
  isOpen,
  onClose,
  title,
  children,
  placement = 'right', // left, right, top, bottom
  size = 'md', // sm, md, lg, xl
  className = '',
}) {
  const drawerRef = useRef(null);
  const backdropRef = useRef(null);

  // Close on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleEscape);
      
      // GSAP sliding configuration
      const duration = 0.35;
      const ease = 'power3.out';
      
      gsap.to(backdropRef.current, { opacity: 1, duration: 0.25, ease });
      
      let fromState = {};
      if (placement === 'right') fromState = { x: '100%' };
      else if (placement === 'left') fromState = { x: '-100%' };
      else if (placement === 'top') fromState = { y: '-100%' };
      else if (placement === 'bottom') fromState = { y: '100%' };

      gsap.fromTo(drawerRef.current, 
        fromState,
        { x: 0, y: 0, duration, ease }
      );
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      window.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose, placement]);

  // Click outside to close
  useClickOutside(drawerRef, () => {
    if (isOpen) onClose();
  });

  const sizeStyles = {
    right: {
      sm: 'max-w-xs w-full h-full',
      md: 'max-w-md w-full h-full',
      lg: 'max-w-lg w-full h-full',
      xl: 'max-w-2xl w-full h-full',
    },
    left: {
      sm: 'max-w-xs w-full h-full',
      md: 'max-w-md w-full h-full',
      lg: 'max-w-lg w-full h-full',
      xl: 'max-w-2xl w-full h-full',
    },
    top: {
      sm: 'h-64 w-full',
      md: 'h-96 w-full',
      lg: 'h-[50vh] w-full',
      xl: 'h-[75vh] w-full',
    },
    bottom: {
      sm: 'h-64 w-full rounded-t-3xl',
      md: 'h-96 w-full rounded-t-3xl',
      lg: 'h-[50vh] w-full rounded-t-3xl',
      xl: 'h-[75vh] w-full rounded-t-3xl',
    }
  };

  const placements = {
    right: 'inset-y-0 right-0 justify-end',
    left: 'inset-y-0 left-0 justify-start',
    top: 'inset-x-0 top-0 justify-start flex-col',
    bottom: 'inset-x-0 bottom-0 justify-end flex-col',
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      {/* Backdrop */}
      <div 
        ref={backdropRef}
        onClick={onClose}
        className="fixed inset-0 bg-brand-950/40 backdrop-blur-xs opacity-0 transition-opacity"
      ></div>

      {/* Drawer Body container */}
      <div 
        ref={drawerRef}
        className={`fixed bg-white shadow-2xl flex flex-col z-10 ${placements[placement]} ${sizeStyles[placement][size]} ${className}`}
      >
        {/* Header */}
        <div className="p-4 border-b border-brand-50 flex items-center justify-between">
          <span id="drawer-title" className="font-display font-bold text-base text-brand-900">
            {title}
          </span>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-brand-50 hover:bg-brand-100 flex items-center justify-center text-brand-800 transition-colors"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto p-5">
          {children}
        </div>
      </div>
    </div>
  );
}
