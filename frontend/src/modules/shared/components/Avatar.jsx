import React, { useState } from 'react';

export default function Avatar({
  src,
  name = '',
  size = 'md', // sm, md, lg
  className = '',
}) {
  const [hasError, setHasError] = useState(false);

  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
  };

  // Extract initials from name
  const getInitials = (fullName) => {
    if (!fullName) return 'U';
    const parts = fullName.split(' ').filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
    return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
  };

  return (
    <div 
      className={`rounded-full overflow-hidden shrink-0 border border-brand-100 flex items-center justify-center font-display font-bold select-none ${sizes[size]} ${
        src && !hasError ? 'bg-transparent' : 'bg-brand-100 text-brand-700'
      } ${className}`}
    >
      {src && !hasError ? (
        <img 
          src={src} 
          alt={name || 'Avatar'} 
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
}
