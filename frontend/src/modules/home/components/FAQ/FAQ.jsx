import React from 'react';
import { Container, SectionTitle, Accordion } from '../../../shared/components';
import { faq } from '../../mock/faq';

export default function FAQ() {
  return (
    <section className="py-8" aria-label="Frequently Asked Questions">
      <Container className="max-w-4xl mx-auto space-y-8" clean>
        <SectionTitle 
          title="Frequently Asked Questions" 
          subtitle="Support Center"
          align="center"
          accent
        />

        <Accordion items={faq} />
      </Container>
    </section>
  );
}
