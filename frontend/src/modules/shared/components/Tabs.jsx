import React, { useState } from 'react';

export default function Tabs({
  tabs = [],
  defaultTabId,
  className = '',
}) {
  const [activeTab, setActiveTab] = useState(defaultTabId || (tabs[0]?.id || ''));

  return (
    <div className={`space-y-6 w-full ${className}`}>
      
      {/* Tabs Header bar */}
      <div className="flex border-b border-brand-100 overflow-x-auto scrollbar-none gap-2" role="tablist">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 px-4 font-display font-semibold text-xs tracking-wide border-b-2 transition-all outline-none shrink-0 cursor-pointer ${
                isActive 
                  ? 'border-brand-600 text-brand-700' 
                  : 'border-transparent text-brand-500 hover:text-brand-700'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tabs Content panel */}
      <div className="w-full">
        {tabs.map((tab) => {
          if (activeTab !== tab.id) return null;

          return (
            <div 
              key={tab.id} 
              role="tabpanel" 
              className="animate-fade-in text-xs text-brand-800 leading-relaxed font-sans"
            >
              {tab.content}
            </div>
          );
        })}
      </div>

    </div>
  );
}
