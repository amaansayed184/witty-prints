import React from 'react';
import { Link } from 'react-router-dom';

// Curated sub-galleries for themes that have no products of their own -
// visiting them shows a fixed set of tiles instead, each drilling into its
// own (currently empty) product listing at /categories/<theme>/<slug>.
// Matches the same hardcoded-slide pattern already used for
// FESTIVAL_META/OCCASION_THUMB_FOLDERS in ProductListingPage.jsx.
export const SUB_GALLERIES = {
  'family-collection': {
    title: 'Family Collection',
    folder: 'family-collection-members',
    items: [
      { slug: 'mom-son', name: 'Mom & Son', file: 'mom-son.png' },
      { slug: 'mom-daughter', name: 'Mom & Daughter', file: 'mom-daughter.png' },
      { slug: 'dad-son', name: 'Dad & Son', file: 'dad-son.png' },
      { slug: 'dad-daughter', name: 'Dad & Daughter', file: 'dad-daughter.png' },
      { slug: 'brother', name: 'Brother', file: 'brother.png' },
      { slug: 'sister', name: 'Sister', file: 'sister.png' },
      { slug: 'dada-dadi', name: 'Dada-Dadi', file: 'dada-dadi.png' },
      { slug: 'nana-nani', name: 'Nana-Nani', file: 'nana-nani.png' },
      { slug: 'mamu', name: 'Mamu', file: 'mamu.png' },
      { slug: 'maasi', name: 'Maasi', file: 'maasi.png' },
      { slug: 'chaachu', name: 'Chaachu', file: 'chaachu.png' },
      { slug: 'phuppu', name: 'Phuppu', file: 'phuppu.png' },
      { slug: 'aunty', name: 'Aunty', file: 'aunty.png' },
    ],
  },
  'bday-collection': {
    title: 'Birthday Collection',
    folder: 'bday-collection',
    items: [
      { slug: '1st-month', name: '1st Month', file: '1st-month.png' },
      { slug: '2nd-month', name: '2nd Month', file: '2nd-month.png' },
      { slug: '3rd-month', name: '3rd Month', file: '3rd-month.png' },
      { slug: '100-days', name: '100 Days', file: '100-days.png' },
      { slug: '4th-month', name: '4th Month', file: '4th-month.png' },
      { slug: '5th-month', name: '5th Month', file: '5th-month.png' },
      { slug: '6th-month', name: '6th Month', file: '6th-month.png' },
      { slug: '7th-month', name: '7th Month', file: '7th-month.png' },
      { slug: '8th-month', name: '8th Month', file: '8th-month.png' },
      { slug: '9th-month', name: '9th Month', file: '9th-month.png' },
      { slug: '10th-month', name: '10th Month', file: '10th-month.png' },
      { slug: '11th-month', name: '11th Month', file: '11th-month.png' },
      { slug: '1-year', name: '1 Year', file: '1-year.png' },
    ],
  },
};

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
