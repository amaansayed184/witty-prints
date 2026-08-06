import React from 'react';
import { Link } from 'react-router-dom';

export default function CategoryCard({
  category,
  className = '',
}) {
  const { name, slug, image } = category;

  return (
    <Link
      to={`/categories/${slug}`}
      className="group flex flex-col items-center select-none focus:outline-none w-full"
    >
      {/* Light grey card container for image — image fills the card edge-to-edge */}
      <div className={`w-full aspect-square bg-[#e8e8e8] rounded-[20px] overflow-hidden transition-all duration-300 hover:shadow-md hover:scale-[1.01] ${className}`}>
        {image ? (
          <img
            src={image}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-12 h-12 rounded-full bg-zinc-300"></div>
          </div>
        )}
      </div>
      {/* Category Name centered below the card */}
      <span className="mt-3.5 font-sans font-medium text-[14px] sm:text-[15px] text-zinc-800 transition-colors group-hover:text-brand-600 text-center leading-tight">
        {name}
      </span>
    </Link>
  );
}
