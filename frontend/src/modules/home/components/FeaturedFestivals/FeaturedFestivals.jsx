import React from 'react';
import { FestivalCard, SectionTitle, Container } from '../../../shared/components';
import { festivalData } from '../../mock/festivalData';

export default function FeaturedFestivals() {
  // Pulling another subset of campaigns (e.g., indices 3 to 6) representing active seasons
  const activeCampaigns = festivalData.slice(3, 7);

  return (
    <section className="py-8" aria-label="Featured Festival Campaigns">
      <Container className="space-y-8" clean>
        <SectionTitle 
          title="Active & Upcoming Collections" 
          subtitle="Featured Campaigns"
          accent
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {activeCampaigns.map((fest) => (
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
