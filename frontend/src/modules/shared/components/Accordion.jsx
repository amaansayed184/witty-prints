import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function Accordion({
  items = [],
  allowMultiple = false,
  className = '',
}) {
  const [openIndexes, setOpenIndexes] = useState([]);

  const handleToggle = (index) => {
    if (allowMultiple) {
      if (openIndexes.includes(index)) {
        setOpenIndexes(openIndexes.filter((i) => i !== index));
      } else {
        setOpenIndexes([...openIndexes, index]);
      }
    } else {
      if (openIndexes.includes(index)) {
        setOpenIndexes([]);
      } else {
        setOpenIndexes([index]);
      }
    }
  };

  return (
    <div className={`space-y-2.5 w-full ${className}`}>
      {items.map((item, index) => {
        const isOpen = openIndexes.includes(index);

        return (
          <div 
            key={index} 
            className={`border rounded-2xl overflow-hidden bg-white transition-all ${
              isOpen ? 'border-brand-200 shadow-sm' : 'border-brand-100'
            }`}
          >
            {/* Header / Button */}
            <button
              type="button"
              onClick={() => handleToggle(index)}
              className="w-full flex items-center justify-between p-4 font-display font-semibold text-xs text-brand-900 hover:text-brand-600 transition-colors text-left"
              aria-expanded={isOpen}
            >
              <span>{item.title}</span>
              <ChevronDown 
                className={`w-4 h-4 text-brand-400 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-brand-600' : ''
                }`} 
              />
            </button>

            {/* Content panel */}
            <div 
              className={`transition-all duration-200 ease-in-out overflow-hidden ${
                isOpen ? 'max-h-96 opacity-100 border-t border-brand-50' : 'max-h-0 opacity-0'
              }`}
            >
              <div className="p-4 text-xs leading-relaxed text-brand-500 font-sans">
                {item.content}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
