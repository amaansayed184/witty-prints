import { Helmet } from 'react-helmet-async';

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://wittyprints.in';
const SITE_NAME = 'Witty Prints';
const DEFAULT_TITLE = 'Witty Prints - Customized Baby & Kids Apparel | Personalized Onesies, Rompers';
const DEFAULT_DESC = 'Shop personalized baby onesies, rompers, and t-shirts for every occasion. Custom name prints for Diwali, Raksha Bandhan, and more. Free shipping on orders above ₹999.';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;

export default function SEO({
  title,
  description,
  image,
  url,
  type = 'website',
  product,
  article,
  breadcrumbs,
  noindex = false,
}) {
  const pageTitle = title ? `${title} | ${SITE_NAME}` : DEFAULT_TITLE;
  const pageDesc = description || DEFAULT_DESC;
  const pageImage = image || DEFAULT_IMAGE;
  const pageUrl = url ? `${SITE_URL}${url}` : SITE_URL;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={pageDesc} />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link rel="canonical" href={pageUrl} />
      {/* Pages that must never appear in search results (e.g. the 404 page). */}
      {noindex && <meta name="robots" content="noindex" />}

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={pageDesc} />
      <meta property="og:image" content={pageImage} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:locale" content="en_IN" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={pageDesc} />
      <meta name="twitter:image" content={pageImage} />

      {/* Product-specific meta */}
      {product && (
        <>
          <meta property="product:price:amount" content={product.salePrice || product.price} />
          <meta property="product:price:currency" content="INR" />
          <meta property="product:availability" content={product.inStock ? 'in stock' : 'out of stock'} />
        </>
      )}

      {/* JSON-LD Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(generateStructuredData({
          type,
          title: pageTitle,
          description: pageDesc,
          image: pageImage,
          url: pageUrl,
          product,
          article,
          breadcrumbs,
        }))}
      </script>
    </Helmet>
  );
}

function generateStructuredData({ type, title, description, image, url, product, article, breadcrumbs }) {
  const base = {
    '@context': 'https://schema.org',
  };

  if (type === 'product' && product) {
    return {
      ...base,
      '@type': 'Product',
      name: product.name || title,
      description: description,
      image: product.images || [image],
      sku: product.sku,
      brand: {
        '@type': 'Brand',
        name: SITE_NAME,
      },
      offers: {
        '@type': 'Offer',
        url,
        priceCurrency: 'INR',
        price: product.salePrice || product.price,
        priceValidUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        availability: product.inStock
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
        seller: {
          '@type': 'Organization',
          name: SITE_NAME,
        },
      },
      ...(product.rating && {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: product.rating,
          reviewCount: product.reviewCount || 0,
        },
      }),
    };
  }

  if (type === 'article' && article) {
    return {
      ...base,
      '@type': 'Article',
      headline: title,
      description,
      image,
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
      },
      datePublished: article.datePublished,
      dateModified: article.dateModified || article.datePublished,
    };
  }

  if (breadcrumbs) {
    return {
      ...base,
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url ? `${SITE_URL}${crumb.url}` : undefined,
      })),
    };
  }

  // Default: WebSite / Organization
  return {
    ...base,
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    description: DEFAULT_DESC,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}
