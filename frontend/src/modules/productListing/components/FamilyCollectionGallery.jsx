import React from 'react';
import { Link } from 'react-router-dom';

// Curated sub-gallery for the "Family Collection" theme - these aren't
// products or admin-managed themes, just a fixed set of family-relation
// tiles that each drill into their own (currently empty) product listing at
// /categories/family-collection/<slug>. Matches the same hardcoded-slide
// pattern already used for FESTIVAL_META/OCCASION_THUMB_FOLDERS above.
const FAMILY_MEMBERS = [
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
              className="group flex flex-col items-center gap-2 p-3 rounded-2xl border border-zinc-200/80 hover:shadow-md hover:border-zinc-300 transition-all duration-300"
            >
              <div className="w-full aspect-square rounded-xl overflow-hidden bg-black">
                <img
                  src={`/logos/family-collection-members/${member.file}`}
                  alt={member.name}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
