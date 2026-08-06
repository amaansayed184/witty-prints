import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight } from 'lucide-react';
import Badge from './Badge';

export default function FestivalCard({
  festival,
  className = '',
}) {
  const { name, desc, date, color = 'from-brand-600 to-brand-400', slug, image } = festival;

  return (
    <div 
      className={`group rounded-3xl overflow-hidden bg-white border border-brand-100/60 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between p-5 relative ${className}`}
    >
      
      {/* Top Details */}
      <div className="space-y-4">
        {/* Visual Showcase Card */}
        <div className={`relative rounded-2xl aspect-16/10 bg-gradient-to-tr ${color} text-white flex flex-col justify-between p-4 shadow-sm overflow-hidden select-none`}>
          {image && (
            <img src={image} alt={name} className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:scale-105 transition-transform duration-500" />
          )}
          
          {/* Timing Tag */}
          <div className="relative z-10 self-start">
            <Badge variant="accent" className="bg-white/95 text-brand-950 border-none font-bold">
              {date}
            </Badge>
          </div>
          
          {/* Visual Initial Emblem */}
          <span className="relative z-10 font-display font-bold text-4xl opacity-20 self-end select-none">
            {name.slice(0, 2).toUpperCase()}
          </span>
        </div>

        {/* Text descriptions */}
        <div className="space-y-1.5">
          <h3 className="font-display font-bold text-base text-brand-950 group-hover:text-brand-600 transition-colors">
            {name}
          </h3>
          <p className="text-xs text-brand-500 font-sans leading-relaxed line-clamp-2">
            {desc}
          </p>
        </div>
      </div>

      {/* Button link footer */}
      <div className="mt-6 pt-3 border-t border-brand-50">
        <Link
          to={`/categories/${slug || name.toLowerCase().replace(/\s+/g, '-')}`}
          className="w-full inline-flex items-center justify-between text-xs font-semibold text-brand-900 group-hover:text-brand-600 transition-colors py-1.5"
        >
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-accent-500" />
            <span>Shop Custom Collection</span>
          </div>
          <ChevronRight className="w-4 h-4 translate-x-0 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

    </div>
  );
}
