import React from 'react';

export default function Skeleton({
  variant = 'rect', // rect, circle, text
  width = '100%',
  height = '100%',
  className = '',
  ...props
}) {
  const variants = {
    rect: 'rounded-xl',
    circle: 'rounded-full',
    text: 'rounded-md h-3.5 w-4/5',
  };

  const style = {
    width: variant === 'text' ? undefined : width,
    height: variant === 'text' ? undefined : height,
  };

  return (
    <div 
      className={`animate-pulse bg-brand-100/70 border border-brand-100/20 ${variants[variant]} ${className}`}
      style={style}
      {...props}
    ></div>
  );
}
