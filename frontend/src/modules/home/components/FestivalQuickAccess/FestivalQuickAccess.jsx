import React from 'react';
import { FestivalCard, SectionTitle, Container } from '../../../shared/components';
import { festivalData } from '../../mock/festivalData';

export default function FestivalQuickAccess() {
  // Pulling a subset of festivals for quick access
  const quickFestivals = festivalData.slice(0, 3);

  return (
    <section className="py-8" aria-label="Festival Quick Access Catalog">
      <Container className="space-y-8" clean>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <SectionTitle 
            title="Celebrate Every Occasion" 
            subtitle="Campaign Showcase"
            accent
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {quickFestivals.map((fest) => (
            <FestivalCard 
              key={fest.id} 
              festival={fest}
            />
          ))}
        </div>
      </Container>
    </section>
  );
}
