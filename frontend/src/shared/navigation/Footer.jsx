import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import FestivalDecor from '../../festival/FestivalDecor';
import { useFestival } from '../../festival/festivalContext';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const { pack } = useFestival();
  // Only a pack that actually supplies side art (Diwali's two lanterns) makes
  // room for it - reserved space, not a guess at leftover margin, so the art
  // can never sit over a word of text at any viewport width. Default (no
  // pack) keeps the plain `px-8` this always had.
  const hasSideArt = Boolean(pack?.slots?.footerSide);
  const sidePad = hasSideArt
    ? 'px-[88px] sm:px-[104px] md:px-[104px] lg:px-[130px] xl:px-[156px] 2xl:px-[188px]'
    : 'px-8';

  return (
    <footer className="font-sans select-none relative" aria-label="Global Footer">
      <FestivalDecor slot="footer" />

      {/* ── Section 1: Main footer body (405.6px) ──────────────────────── */}
      <div className="bg-[#f0ece4] md:h-[405px] flex items-start border-t border-zinc-300/40 relative overflow-hidden">
        <FestivalDecor slot="footerSide" />
        <div className={`w-full max-w-[1500px] mx-auto grid grid-cols-1 lg:grid-cols-[2fr_1fr_1.2fr] gap-12 items-start pt-12 pb-12 md:pb-0 relative z-10 ${sidePad}`}>

          {/* Column 1: Logo + Tagline + Socials */}
          <div className="flex flex-col gap-5 items-center text-center lg:items-start lg:text-left">
            <Logo />
            <p className="font-display font-bold text-2xl lg:text-3xl text-brand-700 leading-snug">
              Little Outfits, Big Memories
            </p>
            <div className="flex justify-center lg:justify-start items-center gap-3 mt-1">
              {/* Facebook */}
              <a href="https://facebook.com/wittyhubs" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#1877f2] flex items-center justify-center text-white hover:opacity-90 transition-opacity"
                aria-label="Facebook">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                </svg>
              </a>
              {/* Instagram */}
              <a href="https://instagram.com/wittyhubs" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:opacity-90 transition-opacity overflow-hidden"
                aria-label="Instagram"
                style={{ background: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)' }}>
                <svg className="w-5 h-5 fill-none stroke-current" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
              {/* YouTube */}
              <a href="https://youtube.com/@wittyhubs" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#ff0000] flex items-center justify-center text-white hover:opacity-90 transition-opacity"
                aria-label="YouTube">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.95C5.12 20 12 20 12 20s6.88 0 8.59-.47a2.78 2.78 0 0 0 1.95-1.95A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM10 15V9l5.2 3-5.2 3z" />
                </svg>
              </a>
              {/* Pinterest */}
              <a href="https://pinterest.com/wittyhubs" target="_blank" rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#e60023] flex items-center justify-center text-white hover:opacity-90 transition-opacity"
                aria-label="Pinterest">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 0C5.373 0 0 5.373 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738a.36.36 0 0 1 .083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.632-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12S18.627 0 12 0z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Useful Links */}
          <div className="flex flex-col gap-5 items-center text-center lg:items-start lg:text-left">              <h4 className="font-display font-bold text-xl text-brand-950">Useful links</h4>
            <ul className="space-y-3">
              <li>
                <Link to="/track-order" className="font-sans text-[15px] text-[#5e4da1] hover:underline transition-colors">
                  Track your order
                </Link>
              </li>
              <li>
                <Link to="/my-account" className="font-sans text-[15px] text-zinc-600 hover:text-[#5e4da1] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="font-sans text-[15px] text-zinc-600 hover:text-[#5e4da1] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms-of-service" className="font-sans text-[15px] text-zinc-600 hover:text-[#5e4da1] transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="font-sans text-[15px] text-[#5e4da1] hover:underline transition-colors">
                  Refund &amp; Returns Policy
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="font-sans text-[15px] text-zinc-600 hover:text-[#5e4da1] transition-colors">
                  Shipping Policy
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Got a question */}
          <div className="flex flex-col gap-5 items-center text-center lg:items-start lg:text-left">              <h4 className="font-display font-bold text-xl text-brand-950">Got a question?</h4>
            <p className="font-sans text-sm text-zinc-500">wittyhubs@gmail.com</p>
            <p className="font-sans text-sm text-zinc-500">+91 8340040018</p>
            <p className="font-sans text-sm text-zinc-500">Monday - Saturday</p>
            <p className="font-sans text-sm text-brand-600 font-medium">Hours: 11am to 11pm</p>
            <p className="font-sans text-xs text-zinc-400 leading-relaxed lg:max-w-[320px]">
              Office No: 17, Noor Tower, 2-892/2, Milad Rd, beside Harmain Hotel, Phool Bagh,
              Rein Bazar, Rein Bazaar, Hyderabad, Telangana 500023
            </p>
          </div>

        </div>
      </div>

      {/* ── Section 2: Bottom bar (108.8px) ────────────────────────────── */}
      <div className="bg-[#f0ece4] py-6 lg:h-[108px] border-t border-zinc-300 flex items-center">
        <div className="w-full max-w-[1500px] mx-auto px-8 flex flex-col lg:flex-row items-center justify-between gap-4">

          {/* Left: Copyright */}
          <span className="font-sans text-[18px] text-zinc-500 text-center lg:text-left">
            {currentYear} <span className="font-bold text-zinc-700">Witty Prints</span>. All rights reserved.
          </span>

          {/* Right: Bank / Payment icons image (non-clickable) */}
          <div aria-label="Accepted payment methods" className="lg:ml-auto">
            <img
              src="/footer img/bankIcons.webp"
              alt="Accepted payment methods"
              className="h-12 lg:h-16 w-auto object-contain"
              loading="lazy"
            />
          </div>

        </div>
      </div>

    </footer>
  );
}
