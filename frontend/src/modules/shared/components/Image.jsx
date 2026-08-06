import React, { useState, useEffect } from 'react';
import Skeleton from './Skeleton';
import { ImageIcon } from 'lucide-react';

export default function Image({
  src,
  alt = '',
  className = '',
  loading = 'lazy',
  ...props
}) {
  const [status, setStatus] = useState('loading'); // loading, loaded, error

  useEffect(() => {
    if (!src) {
      setStatus('error');
      return;
    }
    
    setStatus('loading');
    const img = new window.Image();
    img.src = src;
    img.onload = () => setStatus('loaded');
    img.onerror = () => setStatus('error');
  }, [src]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      
      {/* 1. Rendering Skeletons during load */}
      {status === 'loading' && (
        <Skeleton variant="rect" width="100%" height="100%" className="absolute inset-0 z-10" />
      )}

      {/* 2. Loading Failed fallback */}
      {status === 'error' && (
        <div className="absolute inset-0 bg-brand-50 border border-brand-100 flex flex-col items-center justify-center text-brand-300 gap-1.5 p-3">
          <ImageIcon className="w-8 h-8 stroke-1" />
          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-400">
            Image Unavailable
          </span>
        </div>
      )}

      {/* 3. Image display */}
      {src && status !== 'error' && (
        <img
          src={src}
          alt={alt}
          loading={loading}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            status === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
          {...props}
        />
      )}

    </div>
  );
}
