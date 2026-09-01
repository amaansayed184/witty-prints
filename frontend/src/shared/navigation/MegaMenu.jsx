import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';

export default function MegaMenu({ isOpen, onClose }) {
  // Mock festival collections data. The 4 festivals that are real in the
  // catalog (relationship, bakrid, ramadan, mothers-day) carry a `logo` and
  // a real `slug` so they link and render correctly; the rest stay as
  // placeholder entries with gradient/initials icons.
  const festivals = [
    { name: "Diwali", desc: "Lights, sweets, and family custom outfits", date: "Nov 2026", color: "from-amber-500 to-red-500" },
    { name: "Ganesh Chaturthi", desc: "Modak-sweet vibes & baby rompers", date: "Sep 2026", color: "from-orange-500 to-yellow-500", slug: "ganesh-chaturthi", logo: "/logos/ganesh chaturthi.png" },
    { name: "Christmas", desc: "Cozy custom holiday sweaters & shirts", date: "Dec 2026", color: "from-emerald-600 to-red-600" },
    { name: "Ramadan", desc: "Elegant designs for festive Iftars", date: "Mar 2026", color: "from-indigo-600 to-purple-600", slug: "ramadan", logo: "/logos/Eid-al-Fitr-Collection.png" },
    { name: "Raksha Bandhan", desc: "Siblings themed matching sets", date: "Aug 2026", color: "from-pink-500 to-rose-500" },
    { name: "Eid", desc: "Festive family matching apparel", date: "Apr 2026", color: "from-teal-600 to-emerald-600" },
    { name: "Janmashtami", desc: "Little Krishna themed baby wear", date: "Aug 2026", color: "from-sky-500 to-indigo-500" },
    { name: "Navratri", desc: "Dandiya night personalized collection", date: "Oct 2026", color: "from-orange-600 to-rose-600", slug: "navratri", logo: "/logos/Happy-Navratri.png" },
    { name: "Independence Day", desc: "Tricolour proud graphic tees", date: "Aug 15", color: "from-orange-400 to-emerald-500" },
    { name: "New Year", desc: "Start the year with personalized designs", date: "Jan 1", color: "from-blue-600 to-violet-600" },
    { name: "Birthday", desc: "Milestone custom birthday tees & onesies", date: "Year-Round", color: "from-pink-500 to-violet-500" },
    { name: "Relationship", desc: "Bonded-by-love matching family sets", date: "Year-Round", color: "from-rose-500 to-red-500", slug: "relationship", logo: "/logos/Relationship-Collection.png" },
    { name: "Mother's Day", desc: "Heartfelt custom apparel for Mom", date: "May 2026", color: "from-rose-400 to-pink-500", slug: "mothers-day", logo: "/logos/Mothers-Day-Collection.png" },
    { name: "Father's Day", desc: "Personalized Father-Child combos", date: "Jun 2026", color: "from-sky-600 to-blue-700" },
    { name: "Bakrid", desc: "Qurbani Eid special printed sets", date: "Jun 2026", color: "from-green-600 to-teal-700", slug: "bakrid", logo: "/logos/Bakrid-Collection.png" }
  ];

  if (!isOpen) return null;

  return (
    <div 
      className="absolute top-full left-0 w-full bg-white border-b border-brand-100 shadow-xl z-50 transition-all duration-300 ease-out origin-top animate-fade-in"
      onMouseLeave={onClose}
    >
      <div className="max-w-7xl mx-auto grid grid-cols-4 gap-8 p-8">
        
        {/* Left Side: Editorial Banner */}
        <div className="col-span-1 bg-gradient-to-br from-brand-900 to-brand-950 rounded-2xl p-6 text-white flex flex-col justify-between relative overflow-hidden shadow-inner">
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 rounded-full blur-2xl"></div>
          <div className="absolute -bottom-8 -left-8 w-24 h-24 bg-accent-500/10 rounded-full blur-xl"></div>
          
          <div>
            <span className="text-[10px] tracking-widest uppercase font-bold text-accent-400">Campaign Spotlight</span>
            <h4 className="font-display font-bold text-xl mt-2 leading-tight">Celebrate Every Festival In Style</h4>
            <p className="text-xs text-brand-200 mt-2 font-sans">Get customized prints for your kids, cousins, and the whole family.</p>
          </div>

          <div className="mt-8">
            <Link 
              to="/categories/festival"
              onClick={onClose}
              className="inline-flex items-center gap-1 bg-accent-500 hover:bg-accent-600 text-white font-medium text-xs px-4 py-2.5 rounded-xl shadow-lg shadow-accent-500/20 active:scale-95 transition-all duration-150"
            >
              <span>Explore All Festivals</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Side: Scrollable Grid of Festivals */}
        <div className="col-span-3">
          <div className="flex items-center justify-between pb-3 border-b border-brand-50 mb-4">
            <span className="text-xs font-bold text-brand-900 uppercase tracking-wider">Festival & Season Catalog</span>
            <span className="text-xs text-brand-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-accent-500" />
              <span>Upcoming campaigns marked below</span>
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-2">
            {festivals.map((fest) => (
              <Link
                key={fest.name}
                to={`/categories/${fest.slug || fest.name.toLowerCase().replace(/\s+/g, '-')}`}
                onClick={onClose}
                className="group flex gap-3 p-3 rounded-xl hover:bg-brand-50/50 border border-transparent hover:border-brand-100 transition-all duration-200"
              >
                {/* Visual Accent Box — real logo for the 4 live festivals, gradient/initials placeholder otherwise */}
                {fest.logo ? (
                  <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-sm shadow-black/5 bg-white border border-brand-100">
                    <img src={fest.logo} alt={fest.name} className="w-full h-full object-contain" loading="lazy" />
                  </div>
                ) : (
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${fest.color} text-white flex items-center justify-center font-display font-semibold shrink-0 shadow-sm shadow-black/5`}>
                    {fest.name.slice(0, 2)}
                  </div>
                )}
                
                {/* Text Metadata */}
                <div className="flex flex-col justify-center">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold text-sm text-brand-950 group-hover:text-brand-600 transition-colors">
                      {fest.name}
                    </span>
                    <span className="text-[9px] font-semibold text-accent-600 bg-accent-50 px-1.5 py-0.5 rounded-full font-sans uppercase">
                      {fest.date}
                    </span>
                  </div>
                  <span className="text-[11px] text-brand-500 mt-0.5 line-clamp-1">
                    {fest.desc}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
