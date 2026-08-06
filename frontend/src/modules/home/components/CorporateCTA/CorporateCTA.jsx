import React from 'react';
import { Container, Button, SectionTitle } from '../../../shared/components';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle } from 'lucide-react';

export default function CorporateCTA() {
  const benefits = [
    "Custom logos & branding illustrations",
    "Special bulk wholesale pricing tiers",
    "Tailored custom size charts & fit kits",
    "Express logistics dispatch for event deadlines"
  ];

  return (
    <section className="py-8" aria-label="Corporate Custom Orders">
      <Container clean>
        <div className="bg-white border border-brand-100/70 rounded-3xl p-8 sm:p-12 shadow-sm flex flex-col lg:flex-row items-center justify-between gap-10">
          
          {/* Left Text Detail */}
          <div className="space-y-6 flex-1">
            <div className="flex items-center gap-2 text-accent-500 font-bold">
              <Building2 className="w-5 h-5" />
              <span className="text-xs uppercase tracking-widest font-sans">B2B & Group Orders</span>
            </div>

            <SectionTitle 
              title="Bulk Custom Printing For Festivals & Events" 
              subtitle="Corporate Orders"
            />

            <p className="text-xs text-brand-500 leading-relaxed font-sans font-light">
              Planning group outfits for Diwali workplace events, school festivals, family gatherings, or brand campaigns? We customize designs and scale prints to match your specific quantity needs.
            </p>

            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {benefits.map((benefit, i) => (
                <li key={i} className="flex items-center gap-2 text-xs font-semibold text-brand-800">
                  <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Right Action Frame */}
          <div className="bg-brand-50/50 border border-brand-100 rounded-2xl p-6 text-center w-full lg:max-w-sm shrink-0 flex flex-col items-center gap-5 justify-center">
            <span className="text-xs font-bold text-brand-850">Starting at 20 Minimum Order Qty</span>
            <p className="text-[11px] text-brand-400 max-w-xs font-sans">Get matched with a dedicated design associate to assist your bulk order customization flow.</p>
            <Link to="/corporate" className="w-full">
              <Button variant="primary" size="lg" className="w-full justify-center">
                Submit Bulk Enquiry
              </Button>
            </Link>
          </div>

        </div>
      </Container>
    </section>
  );
}
