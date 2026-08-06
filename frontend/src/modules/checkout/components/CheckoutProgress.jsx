import React from 'react';
import { Link } from 'react-router-dom';

const steps = [
  { label: 'SHOPPING CART', to: '/cart' },
  { label: 'CHECKOUT', to: '/checkout' },
  { label: 'ORDER COMPLETE', to: null },
];

/**
 * CheckoutProgress
 * Exact replica of the original progress bar on festival.wittyprints.in:
 * - Full-width purple background.
 * - Spans the entire screen (w-full).
 * - Left-aligned text content centered inside a max-w-[1200px] container.
 * - Active step "CHECKOUT" is fully bright white, bold, and has a solid underline.
 * - Inactive steps are slightly faded white/60, normal weight, and not underlined.
 */
export default function CheckoutProgress({ activeStep = 1 }) {
  return (
    <div className="w-full bg-[#8424e3] py-4 select-none">
      <div className="max-w-[1400px] mx-auto px-3 sm:px-6 h-[40px]">
        <ol className="flex items-center gap-2 flex-wrap text-[15px] sm:text-[20px] font-sans tracking-wide">
          {steps.map((step, idx) => {
            const isActive = idx === activeStep;
            const isLast = idx === steps.length - 1;

            const textClass = isActive
              ? 'text-white font-bold border-b-2 border-white pb-0.5'
              : 'text-white/70 font-normal hover:text-white transition-colors';

            return (
              <React.Fragment key={step.label}>
                <li className="flex items-center">
                  {step.to && !isActive ? (
                    <Link to={step.to} className={textClass}>
                      {step.label}
                    </Link>
                  ) : (
                    <span className={textClass}>{step.label}</span>
                  )}
                </li>
                {!isLast && (
                  <span className="text-white/40 font-light mx-2" aria-hidden="true">
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
