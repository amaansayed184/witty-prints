import React from 'react';

export default function SectionTitle({
  title,
  subtitle,
  align = 'left', // left, center, right
  className = '',
  accent = false,
}) {
  const alignments = {
    left: 'text-left items-start',
    center: 'text-center items-center',
    right: 'text-right items-end',
  };

  return (
    <div className={`flex flex-col gap-1.5 ${alignments[align]} ${className}`}>
      {subtitle && (
        <span className="text-[10px] font-bold text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full uppercase tracking-wider select-none font-sans w-fit">
          {subtitle}
        </span>
      )}
      <h2 className="font-display font-bold text-2xl sm:text-3xl text-brand-950 leading-tight">
        {title}
      </h2>
      {accent && (
        <div className={`h-1 w-12 bg-gradient-to-r from-accent-500 to-amber-500 rounded-full mt-1.5 ${align === 'center' ? 'mx-auto' : ''}`}></div>
      )}
    </div>
  );
}
