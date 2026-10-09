import React from 'react';
import { Link } from 'react-router-dom';
import { SUB_GALLERIES } from './subGalleries';

export default function ThemeSubGallery({ themeSlug }) {
  const gallery = SUB_GALLERIES[themeSlug];
  if (!gallery) return null;

  return (
    <div className="w-full bg-white py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 text-center mb-8">
          {gallery.title}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {gallery.items.map((item) => (
            <Link
              key={item.slug}
              to={`/categories/${themeSlug}/${item.slug}`}
              className="group bg-white border border-zinc-200/60 rounded-[16px] shadow-sm hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden"
            >
              <div className="w-full aspect-square relative overflow-hidden bg-white flex items-center justify-center">
                <img
                  src={`/logos/${gallery.folder}/${item.file}`}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="py-2.5 px-2 text-center">
                <span className="font-sans font-semibold text-sm text-zinc-800 group-hover:text-brand-600 transition-colors">
                  {item.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
