import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  className = '',
}) {
  if (totalPages <= 1) return null;

  // Generate range of page numbers to display
  const getPageNumbers = () => {
    const range = [];
    const maxVisible = 5;
    
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      range.push(i);
    }
    return range;
  };

  return (
    <nav 
      className={`flex items-center justify-center gap-1.5 font-sans select-none ${className}`}
      aria-label="Pagination Navigation"
    >
      {/* Previous button */}
      <button
        onClick={() => currentPage > 1 && onPageChange && onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="w-9 h-9 rounded-xl border border-brand-200 bg-white hover:bg-brand-50 text-brand-700 flex items-center justify-center transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Go to previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Page Numbers */}
      {getPageNumbers().map((num) => {
        const isActive = currentPage === num;

        return (
          <button
            key={num}
            onClick={() => onPageChange && onPageChange(num)}
            aria-current={isActive ? 'page' : undefined}
            className={`w-9 h-9 rounded-xl text-xs font-semibold flex items-center justify-center transition-all ${
              isActive 
                ? 'bg-brand-600 text-white shadow-md shadow-brand-500/10' 
                : 'border border-brand-200 bg-white hover:bg-brand-50 text-brand-700'
            }`}
          >
            {num}
          </button>
        );
      })}

      {/* Next button */}
      <button
        onClick={() => currentPage < totalPages && onPageChange && onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="w-9 h-9 rounded-xl border border-brand-200 bg-white hover:bg-brand-50 text-brand-700 flex items-center justify-center transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
        aria-label="Go to next page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
