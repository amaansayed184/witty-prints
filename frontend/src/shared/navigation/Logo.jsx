import React from 'react';
import { Link } from 'react-router-dom';
import { useFestival } from '../../festival/festivalContext';

const DEFAULT_LOGO = '/logos/Witty-prints-logo-scaled-1-300x117.webp';

export default function Logo({
  className = '',
  ...props
}) {
  // A pack may supply its own logo (e.g. Diwali's diya-themed W); any other
  // festival, or no pack loaded, keeps the default mark.
  const { pack } = useFestival();
  const src = pack?.logo || DEFAULT_LOGO;

  return (
    <Link
      to="/"
      className={`inline-flex items-center group transition-transform duration-200 active:scale-95 ${className}`}
      aria-label="Festival Witty Prints Home"
      {...props}
    >
      <img
        src={src}
        alt="Witty Prints Logo"
        className="w-[90px] min-[375px]:w-[110px] md:w-[130px] lg:w-[171px] h-auto object-contain transition-all duration-300 group-hover:opacity-90"
      />
    </Link>
  );
}