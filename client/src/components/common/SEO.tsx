import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  image?: string;
  type?: string;
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description = 'Charvik Staffing Consultancy provides verified commercial bus drivers, heavy vehicle operators, fleet maintenance management, passenger transit, and express cargo transport across Hyderabad and South India.',
  keywords = 'Charvik Staffing Consultancy, fleet staffing Hyderabad, bus driver recruitment, transport consultancy, fleet maintenance management, commercial vehicle drivers, bus captain supply, cargo delivery',
  canonical,
  image = 'https://charvikstaffingconsulrancy.in/logo-horizontal.png',
  type = 'website'
}) => {
  const location = useLocation();
  const currentPath = location.pathname;
  const baseUrl = typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost')
    ? window.location.origin
    : 'https://charvikstaffingconsulrancy.in';
  const canonicalUrl = canonical || `${baseUrl}${currentPath === '/' ? '' : currentPath}`;

  const fullTitle = title
    ? `${title} | Charvik Staffing Consultancy`
    : 'Charvik Staffing Consultancy | Fleet Maintenance & Transport Workforce Solutions';

  useEffect(() => {
    // 1. Update document title
    document.title = fullTitle;

    // 2. Helper to set or create meta tag
    const setMetaTag = (attributeName: string, attributeValue: string, content: string) => {
      let meta = document.querySelector(`meta[${attributeName}="${attributeValue}"]`);
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute(attributeName, attributeValue);
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', content);
    };

    // 3. Primary Meta Tags
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'keywords', keywords);
    setMetaTag('name', 'title', fullTitle);
    setMetaTag('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');

    // 4. OpenGraph Tags
    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', image);
    setMetaTag('property', 'og:type', type);
    setMetaTag('property', 'og:site_name', 'Charvik Staffing Consultancy');

    // 5. Twitter Cards
    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', image);
    setMetaTag('name', 'twitter:url', canonicalUrl);

    // 6. Canonical link tag
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonicalUrl);

    // 7. Google Search Console Verification code (loads from localStorage setting or env)
    const customGsc = localStorage.getItem('charvik_google_site_verification') ||
      import.meta.env.VITE_GOOGLE_SITE_VERIFICATION;
    if (customGsc && customGsc.trim()) {
      setMetaTag('name', 'google-site-verification', customGsc.trim());
    }
  }, [fullTitle, description, keywords, canonicalUrl, image, type]);

  return null;
};
