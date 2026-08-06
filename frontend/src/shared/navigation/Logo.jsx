import React from 'react';
import { Link } from 'react-router-dom';

export default function Logo({
  className = '',
  ...props
}) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center group transition-transform duration-200 active:scale-95 ${className}`}
      aria-label="Festival Witty Prints Home"
      {...props}
    >
      <img
        src="/logos/Witty-prints-logo-scaled-1-300x117.webp"
        alt="Witty Prints Logo"
        className="w-[90px] min-[375px]:w-[110px] md:w-[130px] lg:w-[171px] h-auto object-contain transition-all duration-300 group-hover:opacity-90"
      />
    </Link>
  );
}