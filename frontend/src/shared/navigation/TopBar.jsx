import React from 'react';
import { Sparkles } from 'lucide-react';

export default function TopBar() {
  const activeCampaign = "Pre book by 15th Oct for Diwali Delivery 🎁✨ | Free Shipping PAN India";

  return (
    <div
      className="bg-brand-700 h-10 px-4 select-none flex items-center justify-center font-sans text-sm text-white"
      role="complementary"
      aria-label="Announcements"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-accent-400 animate-pulse" />
        <span className="text:sm lg:text-lg font-semibold tracking-tight">{activeCampaign}</span>
      </div>
    </div>
  );
}