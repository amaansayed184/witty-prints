import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Container } from '../../../shared/components';
import productService from '../../../../services/product.service';
import FestivalDecor from '../../../../festival/FestivalDecor';
import { useFestival } from '../../../../festival/festivalContext';

export default function ThemeSection() {
  const { festival, pack } = useFestival();
  const [themes, setThemes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    productService.getThemes()
      .then(setThemes)
      .catch((err) => console.error('Failed to load themes', err))
      .finally(() => setLoading(false));
  }, []);

  // Real, admin-managed data — nothing to show once there's genuinely
  // nothing there, rather than falling back to fabricated placeholder themes.
  if (!loading && themes.length === 0) return null;

  return (
    <section className="pt-2 pb-10 bg-white" aria-label="Shop by Theme">
      <Container className="space-y-8" clean>
        <h2 className="font-sans font-bold text-2xl sm:text-3xl text-zinc-900 text-center leading-tight">
          Shop By Theme
        </h2>
        <FestivalDecor slot="divider" className="-mt-5 mb-0" />

        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 max-w-7xl mx-auto px-4 sm:px-6">
          {themes.map((theme) => (
            <Link
              key={theme.slug}
              to={`/categories/${theme.slug}`}
              className={`
                flex flex-col items-center gap-2 p-4 text-center
                sm:flex-row sm:items-center sm:gap-4 sm:p-5 sm:text-left
                bg-white border border-zinc-200/80 rounded-[20px]
                hover:shadow-md hover:border-zinc-300 transition-all duration-300 group select-none
                ${pack && theme.slug === festival ? 'fest-theme-active' : ''}
              `}
            >
              {/* Theme Icon / Circular Thumbnail */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center bg-zinc-50 border border-zinc-100">
                {theme.image ? (
                  <img
                    src={theme.image}
                    alt={theme.name}
                    className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-[4.5rem] h-[4.5rem] rounded-full bg-zinc-100"></div>
                )}
              </div>

              {/* Theme Name */}
              <span className="font-sans font-semibold text-[15px] sm:text-[17px] lg:text-[19px] text-zinc-800 transition-colors group-hover:text-brand-600 leading-tight">
                {theme.name}
              </span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
