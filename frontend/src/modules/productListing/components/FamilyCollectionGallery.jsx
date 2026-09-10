import React from 'react';
import { Link } from 'react-router-dom';

// Curated sub-gallery for the "Family Collection" theme - these aren't
// products or admin-managed themes, just a fixed set of family-relation
// tiles that each drill into their own (currently empty) product listing at
// /categories/family-collection/<slug>. Matches the same hardcoded-slide
// pattern already used for FESTIVAL_META/OCCASION_THUMB_FOLDERS above.
const FAMILY_MEMBERS = [
  { slug: 'mom-son', name: 'Mom & Son', file: 'mom-son-v2.png' },
  { slug: 'mom-daughter', name: 'Mom & Daughter', file: 'mom-daughter-v2.png' },
  { slug: 'dad-son', name: 'Dad & Son', file: 'dad-son-v2.png' },
  { slug: 'dad-daughter', name: 'Dad & Daughter', file: 'dad-daughter-v2.png' },
  { slug: 'brother', name: 'Brother', file: 'brother-v2.png' },
  { slug: 'sister', name: 'Sister', file: 'sister-v2.png' },
  { slug: 'dada-dadi', name: 'Dada-Dadi', file: 'dada-dadi-v2.png' },
  { slug: 'nana-nani', name: 'Nana-Nani', file: 'nana-nani-v2.png' },
  { slug: 'mamu', name: 'Mamu', file: 'mamu-v2.png' },
  { slug: 'maasi', name: 'Maasi', file: 'maasi-v2.png' },
  { slug: 'chaachu', name: 'Chaachu', file: 'chaachu-v2.png' },
  { slug: 'phuppu', name: 'Phuppu', file: 'phuppu-v2.png' },
  { slug: 'aunty', name: 'Aunty', file: 'aunty-v2.png' },
];

export default function FamilyCollectionGallery() {
  return (
    <div className="w-full bg-white py-10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 text-center mb-8">
          Family Collection
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {FAMILY_MEMBERS.map((member) => (
            <Link
              key={member.slug}
              to={`/categories/family-collection/${member.slug}`}
              className="group bg-white border border-zinc-200/60 rounded-[16px] shadow-sm hover:shadow-md transition-all duration-300 flex flex-col overflow-hidden"
            >
              <div className="w-full aspect-square relative overflow-hidden bg-white flex items-center justify-center">
                <img
                  src={`/logos/family-collection-members/${member.file}`}
                  alt={member.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="py-2.5 px-2 text-center">
                <span className="font-sans font-semibold text-sm text-zinc-800 group-hover:text-brand-600 transition-colors">
                  {member.name}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
