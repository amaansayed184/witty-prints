import React from 'react';
import { Gift, Sparkles, Lock, Check } from 'lucide-react';
import { FESTIVAL_TIERS, festivalProgress } from '../festivalTiers';
import './festivalSavingsMeter.css';

const inr = (n) => `₹${n.toLocaleString('en-IN')}`;

/**
 * The cart's "Festival Savings" card: a track with three milestones (₹100 / ₹200 /
 * ₹300 off) that fills as the cart grows, the next milestone pulsing, a badge for
 * what is being saved right now, and one bold line saying exactly how much more
 * unlocks the next step. Colours follow the active festival's brand ramp (so it
 * re-skins with Diwali/Dussehra) with a fixed gold accent.
 */
export default function FestivalSavingsMeter({ subtotal = 0, className = '' }) {
  const { saving, next, remaining, progress } = festivalProgress(subtotal);
  const maxed = !next;

  return (
    <section
      aria-label="Festival savings"
      className={`fsm relative overflow-hidden rounded-2xl border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-brand-50 p-4 sm:p-5 shadow-[0_10px_30px_-14px_rgba(217,119,6,0.55)] ${className}`}
    >
      <span className="fsm-shine" aria-hidden="true" />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="grid place-items-center w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md shrink-0">
            <Gift className="w-[18px] h-[18px]" />
          </span>
          <h3 className="font-display font-bold text-[15px] sm:text-base text-brand-900 leading-tight">
            Festival Savings
          </h3>
        </div>
        {saving > 0 ? (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-green-600 text-white text-xs font-bold px-3 py-1.5 shadow-sm">
            <Check className="w-3.5 h-3.5" /> Saving {inr(saving)}
          </span>
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1.5 border border-amber-300">
            <Sparkles className="w-3.5 h-3.5" /> Up to ₹300 OFF
          </span>
        )}
      </div>

      {/* The line that matters */}
      <p className="relative mt-3.5 text-[15px] sm:text-base text-gray-800 leading-snug">
        {maxed ? (
          <span className="font-extrabold text-green-700">🎉 Maximum savings of ₹300 unlocked!</span>
        ) : (
          <>
            Add <span className="font-extrabold text-brand-700 text-lg">{inr(remaining)}</span> more to get{' '}
            <span className="font-extrabold text-amber-700 text-lg">{inr(next.off)} OFF</span>
          </>
        )}
      </p>

      {/* Milestone track */}
      {/* px-9: room for the last milestone label, which is centred on the end of the track */}
      <div className="relative mt-5 mb-1 px-9">
        <div className="relative h-2.5 rounded-full bg-amber-100 ring-1 ring-amber-200/80">
          <div
            className="fsm-fill absolute inset-0 rounded-full bg-gradient-to-r from-amber-400 via-orange-400 to-brand-500"
            style={{ transform: `scaleX(${progress})` }}
          />
          {FESTIVAL_TIERS.map((tier, i) => {
            const unlocked = subtotal >= tier.min;
            const isNext = next && next.min === tier.min;
            return (
              <span
                key={tier.min}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
                style={{ left: `${((i + 1) / FESTIVAL_TIERS.length) * 100}%` }}
              >
                {isNext && <span className="fsm-pulse" aria-hidden="true" />}
                <span
                  className={`relative grid place-items-center w-7 h-7 rounded-full border-2 text-[11px] font-bold ${
                    unlocked
                      ? 'bg-green-600 border-white text-white shadow-md'
                      : isNext
                        ? 'bg-white border-amber-500 text-amber-600 shadow'
                        : 'bg-white border-amber-200 text-amber-300'
                  }`}
                >
                  {unlocked ? <Check className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                </span>
              </span>
            );
          })}
        </div>

        {/* Milestone labels */}
        <div className="relative mt-4 h-9">
          {FESTIVAL_TIERS.map((tier, i) => {
            const unlocked = subtotal >= tier.min;
            return (
              <div
                key={tier.min}
                className="absolute top-0 -translate-x-1/2 text-center leading-tight whitespace-nowrap"
                style={{ left: `${((i + 1) / FESTIVAL_TIERS.length) * 100}%` }}
              >
                <div className={`text-[13px] font-extrabold ${unlocked ? 'text-green-700' : 'text-amber-800'}`}>
                  {inr(tier.off)} OFF
                </div>
                <div className="text-[11px] text-gray-500 font-medium">on {inr(tier.min)}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
