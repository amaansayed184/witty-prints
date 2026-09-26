import React from 'react';
import FestivalDecor from '../../../festival/FestivalDecor';

/**
 * ProductGallery
 * Renders the main preview image and a list of clickable thumbnails.
 */
export default function ProductGallery({
  images = [],
  activeImage = '',
  onActiveImageChange,
}) {
  return (
    <div className="w-full flex flex-col gap-4">
      {/* Large Main Product Image */}
      <div className="w-full aspect-square bg-[#f9f9f9] border border-zinc-200 rounded-2xl overflow-hidden flex items-center justify-center relative">
        <FestivalDecor slot="gallery" />
        <img
          src={activeImage}
          alt="Product Preview"
          className="w-full h-full object-contain block transition-all duration-300 ease-in-out hover:scale-105"
        />
      </div>

      {/* Thumbnails row */}
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto pb-1.5 scrollbar-thin select-none">
          {images.map((img, idx) => {
            const isActive = activeImage === img;
            return (
              <button
                key={idx}
                onClick={() => onActiveImageChange && onActiveImageChange(img)}
                className={`w-20 h-20 sm:w-22 sm:h-22 rounded-xl border-2 bg-white flex items-center justify-center overflow-hidden shrink-0 cursor-pointer transition-all duration-200 ${
                  isActive ? 'border-[#5e4da1] shadow-xs' : 'border-zinc-250 hover:border-zinc-400'
                }`}
                aria-label={`View thumbnail ${idx + 1}`}
              >
                <img
                  src={img}
                  alt={`Thumbnail ${idx + 1}`}
                  className="w-full h-full object-contain block"
                  loading="lazy"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
