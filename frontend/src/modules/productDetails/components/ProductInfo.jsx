import React from 'react';
import { Upload } from 'lucide-react';
import { useFestivalBadge } from '../../../festival/festivalContext';

export default function ProductInfo({
  product,
  selectedColor,
  onColorChange,
  selectedSize,
  onSizeChange,
  quantity,
  onQuantityChange,
  babyName,
  onBabyNameChange,
  onPhotoUpload,
  photoPreviewUrl,
  photoUploading,
  photoError,
  onAddToCart,
  onBuyNow,
}) {
  const { title, price, originalPrice, discount, badges, features, colors, sizes } = product;
  const festivalBadge = useFestivalBadge(product);

  return (
    <div className="w-full flex flex-col gap-5 text-[#1e1b24] font-sans">
      
      {/* Badges / Category info */}
      <div className="flex flex-wrap gap-1.5 items-center select-none">
        {badges.map((badge) => (
          <span
            key={badge}
            className="bg-[#f3eefc] text-[#5e4da1] text-[12px] sm:text-[14px] font-semibold px-2 py-0.5 rounded-md uppercase tracking-wider"
          >
            {badge}
          </span>
        ))}
      </div>

      {festivalBadge && <span className="fest-badge self-start">{festivalBadge}</span>}

      {/* Title */}
      <h1 className="font-sans text-[24px] sm:text-[28px] font-semibold leading-tight text-zinc-900 tracking-tight">
        {title}
      </h1>

      {/* Star rating — only shown once real reviews exist; no fabricated count */}
      {product.reviewsCount > 0 && (
        <div className="flex items-center gap-1.5 select-none -mt-2">
          <div className="flex text-[#facc15] text-[22px]">
            {'★'.repeat(Math.round(product.rating))}
            {'☆'.repeat(5 - Math.round(product.rating))}
          </div>
          <span className="text-[18px] text-zinc-500 font-medium">({product.reviewsCount} verified customer reviews)</span>
        </div>
      )}

      {/* Pricing row */}
      <div className="flex items-baseline gap-3 border-b border-zinc-100 pb-4">
        <span className="text-[26px] sm:text-[32px] font-black text-[#5e4da1]">
          ₹{price.toFixed(2)}
        </span>
        <span className="text-zinc-400 line-through text-[20px] sm:text-[26px] font-medium">
          ₹{originalPrice.toFixed(2)}
        </span>
        <span className="bg-red-500 text-white text-[16px] font-extrabold py-0.5 px-2 rounded-md">
          {discount}
        </span>
      </div>

      {/* Live countdown/sold alert */}
      <div className="bg-[#fffbeb] border border-amber-100 rounded-xl p-3 flex.col gap-1 text-[18px] leading-relaxed text-amber-800">
        <p className="font-semibold flex items-center gap-1.5">
          <span>🔥</span> 1,200+ sold this week.
        </p>
        <p className="text-[16px] text-amber-700/90 font-medium">
          Guaranteed high demand. Order soon to secure your custom piece!
        </p>
      </div>

      {/* Colors Swatches Selector */}
      <div className="flex flex-col gap-2 mt-1">
        <span className="text-md font-semibold text-zinc-700 uppercase tracking-wider">
          Color: <span className="text-[#5e4da1] capitalize font-extrabold">{selectedColor.name}</span>
        </span>
        <div className="flex flex-wrap gap-2.5">
          {Object.keys(colors).map((colorKey) => {
            const color = colors[colorKey];
            const isSelected = selectedColor.name === color.name;
            return (
              <button
                key={color.name}
                onClick={() => onColorChange && onColorChange(color)}
                className={`w-10 h-10 rounded-full border flex items-center justify-center cursor-pointer transition-all duration-200 ${
                  isSelected ? 'border-[#5e4da1] ring-2 ring-[#5e4da1]/30 scale-110 shadow-xs' : 'border-zinc-300 hover:scale-105'
                }`}
                style={{ backgroundColor: color.colorCode === '#FFFFFF' ? '#FBFBFB' : color.colorCode }}
                aria-label={`Select color ${color.name}`}
              >
                {isSelected && (
                  <span
                    className={`w-3 h-3 rounded-full ${
                      color.name === 'White' || color.name === 'Cream' ? 'bg-[#333]' : 'bg-white'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sizes Swatches Selector */}
      <div className="flex flex-col gap-2 mt-1">
        <span className="text-md font-semibold text-zinc-700 uppercase tracking-wider">
          Size: <span className="text-[#5e4da1] font-extrabold">{selectedSize}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => {
            const isSelected = selectedSize === size;
            return (
              <button
                key={size}
                onClick={() => onSizeChange && onSizeChange(size)}
                className={`px-3.5 py-1.5 rounded-lg border text-md font-semibold font-sans cursor-pointer transition-all duration-200 ${
                  isSelected
                    ? 'border-[#5e4da1] bg-[#fdfcff] text-[#5e4da1] shadow-xs'
                    : 'border-zinc-200 bg-white text-zinc-650 hover:border-zinc-400 hover:text-zinc-800'
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      {/* Customization Inputs */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-4 flex flex-col gap-4 mt-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-md font-extrabold text-zinc-700 uppercase tracking-wider">
            Enter Baby Name (Optional)
          </label>
          <input
            type="text"
            value={babyName}
            onChange={(e) => onBabyNameChange && onBabyNameChange(e.target.value)}
            placeholder="e.g. Shriya"
            className="bg-white border border-zinc-250 rounded-xl px-4 py-2 text-md text-zinc-800 focus:outline-none focus:border-[#5e4da1] font-sans"
            maxLength={15}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-md font-extrabold text-zinc-700 uppercase tracking-wider">
            Upload custom design/photo (Optional)
          </label>
          {photoPreviewUrl ? (
            <div className="flex items-center gap-3 border border-zinc-200 rounded-xl bg-white p-3">
              <img src={photoPreviewUrl} alt="Uploaded preview" className="w-14 h-14 object-cover rounded-lg border border-zinc-200" />
              <div className="flex-1 text-[14px]">
                {photoUploading ? (
                  <span className="text-zinc-500">Uploading...</span>
                ) : photoError ? (
                  <span className="text-red-600">{photoError}</span>
                ) : (
                  <span className="text-green-600 font-semibold">Photo uploaded</span>
                )}
              </div>
              <label className="text-[13px] font-semibold text-[#5e4da1] cursor-pointer hover:underline">
                Change
                <input
                  type="file"
                  onChange={(e) => onPhotoUpload && onPhotoUpload(e.target.files[0])}
                  className="hidden"
                  accept="image/jpeg,image/png,image/webp"
                />
              </label>
            </div>
          ) : (
            <div className="border border-dashed border-zinc-300 rounded-xl bg-white p-4 text-center flex flex-col items-center justify-center cursor-pointer hover:border-[#5e4da1] transition-colors relative">
              <input
                type="file"
                onChange={(e) => onPhotoUpload && onPhotoUpload(e.target.files[0])}
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                accept="image/jpeg,image/png,image/webp"
              />
              <Upload className="w-10 h-10 text-zinc-400 mb-1" />
              <span className="text-[14px] font-semibold text-zinc-600">Click to Upload Image</span>
              <span className="text-[14px] text-zinc-450 mt-0.5">JPEG, PNG, or WebP up to 10MB</span>
            </div>
          )}
          {photoError && !photoPreviewUrl && (
            <p className="text-[13px] text-red-600">{photoError}</p>
          )}
        </div>
      </div>

      {/* Quantity & Cart Action row */}
      <div className="flex gap-3 items-center mt-3 max-sm:flex-col max-sm:items-stretch">
        {/* Quantity selector */}
        <div className="flex items-center border border-zinc-300 rounded-xl bg-white select-none shrink-0 h-12 max-sm:justify-between max-sm:px-4">
          <button
            onClick={() => onQuantityChange && onQuantityChange(Math.max(1, quantity - 1))}
            className="w-10 h-full text-lg font-semibold text-zinc-600 hover:text-black flex items-center justify-center cursor-pointer"
          >
            -
          </button>
          <span className="w-10 text-center font-semibold text-md text-zinc-800">{quantity}</span>
          <button
            onClick={() => onQuantityChange && onQuantityChange(quantity + 1)}
            className="w-10 h-full text-lg font-semibold text-zinc-600 hover:text-black flex items-center justify-center cursor-pointer"
          >
            +
          </button>
        </div>

        {/* Add to Cart */}
        <button
          onClick={onAddToCart}
          className="flex-1 py-2 bg-white border border-[#5e4da1] text-[#5e4da1] h-12 rounded-xl text-lg font-semibold hover:bg-[#5e4da1]/5 transition-colors cursor-pointer"
        >
          Add to Cart
        </button>

        {/* Buy Now */}
        <button
          onClick={onBuyNow}
          className="flex-1 py-2 bg-[#5e4da1] hover:bg-[#4d3d91] text-white h-12 rounded-xl text-lg font-semibold shadow-lg shadow-[#5e4da1]/20 active:scale-98 transition-all cursor-pointer"
        >
          Buy Now
        </button>
      </div>

      {/* ── 1. Payment Icons Banner ── */}
      <div className="pt-4 border-t border-zinc-100">
        <img
          src="/product_detailed_imgs/bankIcons.webp"
          alt="Accepted payment methods"
          className="w-auto h-16 sm:h-18 object-contain block mx-auto"
        />
      </div>

      {/* ── 2. Offer Section ── */}
      <div className="flex flex-col gap-1.5 mt-4 bg-[#fffbeb] border border-amber-100 rounded-xl px-4 py-3">
        <p className="text-[18px] font-semibold text-zinc-500 uppercase tracking-wider mb-0.5">Available Offers</p>
        {[
          { spend: '₹1198', save: '₹100' },
          { spend: '₹1797', save: '₹200' },
          { spend: '₹2396', save: '₹300' },
        ].map(({ spend, save }) => (
          <div key={spend} className="flex items-center gap-2 text-[15px] sm:text-[18px] text-amber-800 font-semibold">
            <span className="text-base leading-none">🛍</span>
            <span>
              Shop for <span className="text-amber-900 font-semibold">{spend}</span> &amp; Get{' '}
              <span className="text-green-700 font-semibold">{save} OFF</span>
            </span>
          </div>
        ))}
      </div>

      {/* ── 3. Trusted Parents + Urgency + Shipping ── */}
      <div className="flex flex-col gap-2 mt-4 bg-zinc-50 border border-zinc-200/70 rounded-xl px-4 py-3.5">
        {/* Trusted count */}
        <p className="flex items-center gap-1.5 text-[22px] font-semibold text-zinc-800">
          <span className="text-green-600 text-base">✔</span>
          Trusted by <span className="text-[#5e4da1]">5000+ parents</span>
        </p>

        {/* Stock urgency */}
        <p className="text-[18px] text-red-600 font-semibold flex flex-col items-center gap-1.5 leading-snug">
          <span>⏳</span>
          Only 3 left in stock – selling out fast!
          <span className=" text-zinc-600 font-semibold"></span>
          <span className=" text-zinc-600 font-semibold">324 Sold This Week.</span>
        </p>

        {/* Limited stock note */}
        <p className="text-[18px] text-amber-700 font-semibold leading-snug">
          Hurry! Limited festive stock available for Ganesh Chaturthi.
        </p>

        {/* Shipping cut-off */}
        <p className="flex items-center gap-1.5 text-[15px] text-zinc-700 font-semibold leading-snug">
          <span>🚚</span>
          Order within 2 hrs to get your suit shipped PAN India.
        </p>
      </div>

      {/* ── 4. Handmade With Love Banner ── */}
      <div className="mt-4">
        <img
          src="/product_detailed_imgs/icons-for-the-website-2.webp"
          alt="Handmade With Love"
          className="w-auto h-30 sm:h-40 rounded-xl block"
        />
      </div>
      {/* ── 5. Product Highlights Checklist ── */}
      <div className="flex flex-col gap-2.5 mt-2 bg-zinc-50 p-4 rounded-xl border border-zinc-200/60">
        <h4 className="text-md font-semibold text-zinc-700 uppercase tracking-wider">Product Highlights</h4>
        <ul className="flex flex-col gap-1.5">
          {features.map((feat) => (
            <li key={feat.title} className="flex gap-2 text-md text-zinc-650 leading-relaxed items-start">
              <span className="text-[#5e4da1] font-semibold mt-0.5">✓</span>
              <span>
                <strong className="text-zinc-800">{feat.title}:</strong> {feat.desc}
              </span>
            </li>
          ))}
        </ul>
      </div>

    </div>
  );
}
