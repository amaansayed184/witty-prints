import React, { useEffect, useRef, useState } from 'react';

/**
 * UrgencyBanner
 * Deep-purple countdown section — "Only 17 Left In Stock"
 * Shows HH / MM / SS blocks with a live countdown.
 */
export default function UrgencyBanner({
  stockCount = 17,
  initialSeconds = 64660, // ~17h 57m 40s default
  soldThisWeek = 1200,
  productLabel = 'Diwali Outfits',
}) {
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const intervalRef = useRef(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setTimeLeft((t) => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const hours = String(Math.floor(timeLeft / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((timeLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(timeLeft % 60).padStart(2, '0');

  return (
    <section className="w-full bg-gradient-to-br from-[#3d2d8c] via-[#5e4da1] to-[#7c6bc7] py-12 px-6 max-sm:py-9 max-sm:px-4" aria-label="Limited Stock Alert">
      <div className="max-w-[600px] mx-auto text-center">
        <h2 className="font-sans text-[24px] sm:text-[36px] font-extrabold text-white tracking-tight mb-6 max-sm:text-[22px]">
          Only {stockCount} Left In Stock
        </h2>

        {/* Countdown blocks */}
        <div className="flex justify-center gap-3 mb-6 max-sm:gap-2">
          {[
            { value: hours, label: 'Hours' },
            { value: minutes, label: 'Minutes' },
            { value: seconds, label: 'Seconds' },
          ].map(({ value, label }) => (
            <div key={label} className="bg-white rounded-lg w-[88px] py-3.5 px-2 pb-2.5 flex flex-col items-center gap-1 shadow-md max-sm:w-[72px] max-sm:py-2.5 max-sm:px-1.5 max-sm:pb-2">
              <span className="font-sans text-[28px] font-extrabold text-[#1e1b24] leading-none tracking-tight max-sm:text-[22px]">{value}</span>
              <span className="text-[11px] font-medium text-zinc-500 capitalize font-sans max-sm:text-[10px]">{label}</span>
            </div>
          ))}
        </div>

        <p className="text-[14px] text-white/90 leading-relaxed font-sans max-sm:text-[13px]">
          {soldThisWeek.toLocaleString()}+ {productLabel} Sold this Week.
          <br />
          Hurry Before Festive Stock Runs Out!
        </p>
      </div>
    </section>
  );
}
