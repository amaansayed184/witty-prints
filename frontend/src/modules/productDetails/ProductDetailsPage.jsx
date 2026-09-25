import React, { useState, useEffect } from 'react';
import { guardOnline } from '../shared/store/connectivityStore';
import { useParams, useNavigate } from 'react-router-dom';
import ProductGallery from './components/ProductGallery';
import ProductInfo from './components/ProductInfo';
import ProductAccordion from './components/ProductAccordion';
import ReviewsSection from './components/ReviewsSection';
import StickyPurchaseBar from './components/StickyPurchaseBar';
import RelatedProducts from './components/RelatedProducts';
import productService from '../../services/product.service';
import { useNavigationStore } from '../shared/store/navigationStore';
import { accountAPI, uploadAPI } from '../../services/api';
import { recordProductView } from '../shared/utils/recentlyViewed';

const PHOTO_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const PHOTO_MAX_SIZE = 10 * 1024 * 1024; // 10MB — must match backend PHOTO_MAX_SIZE in api.js

/**
 * ProductDetailsPage
 * Orchestrates variation selections, gallery previews, customization fields,
 * specification sheets, and checkout triggers for detailed item views.
 */
export default function ProductDetailsPage() {
  const { productSlug } = useParams();
  const navigate = useNavigate();
  const { addToCart, isLoggedIn, setLoginDrawerOpen } = useNavigationStore();

  const [product, setProduct] = useState(null);
  const [relatedProductsList, setRelatedProductsList] = useState([]);
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [activeImage, setActiveImage] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // State Management for Customization fields
  const [babyName, setBabyName] = useState('');
  // The uploaded photo's S3 key (private bucket — only ever accessed via a
  // short-lived presigned URL, see accountAPI.getPhotoViewUrl), the file's
  // objectURL for an immediate local preview, and upload progress/error.
  const [photoKey, setPhotoKey] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError(null);
    
    // Fetch product details from the backend API
    productService.getProductBySlug(productSlug)
      .then(fetchedProduct => {
        setProduct(fetchedProduct);

        // Initialize variation selections. Colors come back from the backend
        // sorted alphabetically by color slug (e.g. "black" before "white"),
        // which is not a meaningful default — White is the platform's
        // standard default color wherever a product offers it.
        let defaultColorObj = null;
        if (fetchedProduct.colors) {
          const colorKeys = Object.keys(fetchedProduct.colors);
          const whiteKey = colorKeys.find(
            (key) => fetchedProduct.colors[key]?.name?.toLowerCase() === 'white'
          );
          const defaultColorKey = whiteKey || colorKeys[0];
          defaultColorObj = fetchedProduct.colors[defaultColorKey];
          setSelectedColor(defaultColorObj);
          setActiveImage(defaultColorObj ? defaultColorObj.featuredImage : null);
        }

        if (fetchedProduct.sizes && fetchedProduct.sizes.length > 0) {
          setSelectedSize(fetchedProduct.sizes[0]);
        }

        // Real browsing-history tracking for the "Recently Viewed" sections
        // (home page + category pages) — not a fabricated relabeling of a
        // generic products query. localStorage works immediately for both
        // anonymous and logged-in visitors; the server-side sync (fire-
        // and-forget, logged-in only) additionally lets it survive across
        // devices and shows up in the admin customer-360 view.
        recordProductView({
          id: fetchedProduct.id,
          slug: fetchedProduct.slug,
          name: fetchedProduct.title,
          price: fetchedProduct.originalPrice,
          salePrice: fetchedProduct.price,
          image: defaultColorObj?.featuredImage || '',
          rating: fetchedProduct.rating,
        });
        if (isLoggedIn) {
          accountAPI.recordRecentlyViewed({
            productId: fetchedProduct.id,
            slug: fetchedProduct.slug,
            name: fetchedProduct.title,
            salePrice: fetchedProduct.price,
            image: defaultColorObj?.featuredImage || '',
          }).catch((err) => console.error('Failed to sync recently-viewed', err));
        }

        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load product details', err);
        setError(err);
        setLoading(false);
      });

    // Fetch related products dynamically
    productService.getAllProducts({ limit: 4 })
      .then(res => {
        setRelatedProductsList(res.products);
      })
      .catch(err => {
        console.error('Failed to load related products', err);
      });
  }, [productSlug]);

  // Sync variations gallery when color is updated by user
  const handleColorChange = (color) => {
    setSelectedColor(color);
    setActiveImage(color.featuredImage);
  };

  const handleAddToCart = () => {
    if (!product || !selectedColor) return;
    addToCart(
      {
        id: product.id,
        name: product.title,
        price: product.price,
        image: selectedColor.featuredImage,
      },
      selectedSize,
      selectedColor.name,
      quantity,
      babyName.trim(),
      photoKey
    );
  };

  const handleBuyNow = () => {
    if (!product || !selectedColor) return;
    if (!guardOnline('Please connect to the internet to buy this item.')) return;
    addToCart(
      {
        id: product.id,
        name: product.title,
        price: product.price,
        image: selectedColor.featuredImage,
      },
      selectedSize,
      selectedColor.name,
      quantity,
      babyName.trim(),
      photoKey
    );
    navigate('/cart');
  };

  // Uploading a personalization photo requires an authenticated presigned
  // URL (the upload bucket is private, keyed per-user) — a guest gets sent
  // to the login drawer instead of a file picker, same login-gate pattern
  // used elsewhere for protected actions.
  const handlePhotoUpload = async (file) => {
    if (!file) return;
    setPhotoError('');

    if (!isLoggedIn) {
      setLoginDrawerOpen(true);
      return;
    }
    if (!PHOTO_ALLOWED_TYPES.includes(file.type)) {
      setPhotoError('Only JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > PHOTO_MAX_SIZE) {
      setPhotoError('Image must be 10MB or smaller.');
      return;
    }

    setPhotoPreviewUrl(URL.createObjectURL(file));
    setPhotoUploading(true);
    setPhotoKey(null);

    try {
      const { uploadUrl, key } = await accountAPI.getPhotoUploadUrl(file);
      await uploadAPI.uploadFile(uploadUrl, file);
      setPhotoKey(key);
    } catch (err) {
      setPhotoError(err.message || 'Photo upload failed. Please try again.');
      setPhotoPreviewUrl(null);
    } finally {
      setPhotoUploading(false);
    }
  };

  // Scroll to top on slug/page change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productSlug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] w-full flex items-center justify-center bg-white py-12 text-zinc-500 font-sans">
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center bg-white py-12 space-y-4 font-sans">
        <h2 className="text-xl font-bold text-zinc-800">Product Not Found</h2>
        <p className="text-zinc-500 text-sm">We couldn't retrieve the details for this product. It may have been removed.</p>
        <button onClick={() => navigate('/')} className="px-4 py-2 bg-[#5b3d8e] text-white rounded-xl text-sm font-semibold hover:bg-[#4a3075] transition-colors">
          Go back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="w-full bg-white py-2 sm:py-6">
      <div className="max-w-7xl mx-auto px-4">

        {/*
          Two-column sticky layout.
          Left  → sticky gallery (stays in place while right scrolls)
          Right → all product content (longer, scrolls naturally)
          This is the standard WooCommerce sticky-gallery pattern.
        */}
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">

          {/* ─── Left Column: Sticky Product Gallery ─── */}
          <div className="w-full lg:w-[48%] lg:sticky lg:top-24 lg:self-start">
            {selectedColor && (
              <ProductGallery
                images={selectedColor.galleryImages}
                activeImage={activeImage}
                onActiveImageChange={setActiveImage}
              />
            )}
          </div>

          {/* ─── Right Column: All product content (scrolls normally) ─── */}
          <div className="w-full lg:w-[52%] flex flex-col gap-8">

            {/* Product variations, options, customization & CTA */}
            <ProductInfo
              product={product}
              selectedColor={selectedColor}
              onColorChange={handleColorChange}
              selectedSize={selectedSize}
              onSizeChange={setSelectedSize}
              quantity={quantity}
              onQuantityChange={setQuantity}
              babyName={babyName}
              onBabyNameChange={setBabyName}
              onPhotoUpload={handlePhotoUpload}
              photoPreviewUrl={photoPreviewUrl}
              photoUploading={photoUploading}
              photoError={photoError}
              onAddToCart={handleAddToCart}
              onBuyNow={handleBuyNow}
            />

            {/* Product description / wash care / delivery accordions */}
            <ProductAccordion product={product} />

            {/* Ratings, review list, and the add-a-review form */}
            <ReviewsSection productId={product.id} />

            {/* Related products grid */}
            <RelatedProducts products={relatedProductsList} />

          </div>
        </div>

        {/* Scroll-activated sticky bottom purchase bar (portal-style) */}
        {selectedColor && (
          <StickyPurchaseBar
            product={product}
            selectedColor={selectedColor}
            quantity={quantity}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        )}

      </div>
    </div>
  );
}
