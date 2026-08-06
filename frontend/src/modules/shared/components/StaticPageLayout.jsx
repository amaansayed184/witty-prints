import SEO from './SEO';
import Container from './Container';

/**
 * StaticPageLayout
 * Consistent wrapper for all static content pages (privacy, terms, shipping, refund, etc.)
 * Provides: SEO meta, breadcrumb nav, consistent title, container, and responsive spacing.
 *
 * @param {object} props
 * @param {string} props.title - Page title (used for SEO & heading)
 * @param {string} props.seoTitle - Optional override for <title> meta (defaults to title)
 * @param {string} props.description - Meta description for SEO
 * @param {React.ReactNode} props.children - Page content (usually sections of <PolicySection>)
 * @param {string} props.lastUpdated - Optional "Last updated" date string
 */
export default function StaticPageLayout({ title, seoTitle, description, children, lastUpdated }) {
  return (
    <div className="min-h-screen bg-white">
      <SEO title={seoTitle || title} description={description} />

      {/* Title */}
      <Container className="py-6 sm:py-8">
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-brand-950 leading-tight">
          {title}
        </h1>
        {lastUpdated && (
          <p className="text-sm text-brand-400 font-sans mt-2">
            Last updated: {lastUpdated}
          </p>
        )}
      </Container>

      {/* Divider */}
      <div className="border-t border-brand-100" />

      {/* Content */}
      <Container className="py-8 sm:py-12 pb-16 sm:pb-20">
        <div className="max-w-4xl">
          {children}
        </div>
      </Container>
    </div>
  );
}

/**
 * PolicySection - A single heading + content block for policy pages
 */
export function PolicySection({ number, title, children }) {
  return (
    <section className="mb-8 sm:mb-10 last:mb-0">
      <h2 className="font-display font-bold text-xl sm:text-2xl text-brand-950 mb-3 sm:mb-4 flex items-start gap-2">
        {number && (
          <span className="text-accent-500 shrink-0">{number}.</span>
        )}
        <span>{title}</span>
      </h2>
      <div className="space-y-3 text-brand-600 font-sans text-[15px] sm:text-[16px] leading-relaxed">
        {children}
      </div>
    </section>
  );
}

/**
 * PolicySubSection - A smaller sub-heading within a section
 */
export function PolicySubSection({ title, children }) {
  return (
    <div className="ml-4 sm:ml-6 mt-4 mb-4">
      <h3 className="font-display font-semibold text-base sm:text-lg text-brand-800 mb-2">{title}</h3>
      <div className="space-y-2 text-brand-500 font-sans text-[14px] sm:text-[15px] leading-relaxed">
        {children}
      </div>
    </div>
  );
}
