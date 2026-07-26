export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "https://donyehamilton.com";

export const siteConfig = {
  name: "Donye Hamilton",
  legalName: "Donye Tyler Hamilton",
  domain: "DonyeHamilton.com",
  title:
    "Donye Hamilton | Co-Founder of Abraxas Innovations and Founder of 4SCRN",
  description:
    "The official website of Donye Hamilton, co-founder of Abraxas Innovations and founder of 4SCRN. Learn about his founder story, technology products, AI automation work, and future ventures.",
  shortDescription:
    "Co-Founder of Abraxas Innovations. Founder of 4SCRN. Technology Builder.",
  socialPreviewImage: "/social-preview.svg",
  email: "contact@donyehamilton.com",
  keywords: [
    "Donye Hamilton",
    "Donye Tyler Hamilton",
    "Donye Hamilton Founder",
    "Donye Hamilton Entrepreneur",
    "Donye Hamilton Abraxas Innovations",
    "Abraxas Innovations",
    "Donye Hamilton 4SCRN",
    "4SCRN founder",
    "Donye Hamilton AI",
    "Donye Hamilton philosophy",
    "technology founder",
    "AI automation",
    "productivity software",
  ],
};

export const navigation = [
  { label: "Home", href: "#home" },
  { label: "About", href: "#about" },
  { label: "Philosophy", href: "#philosophy" },
  { label: "Founder", href: "#founder" },
  { label: "4SCRN", href: "#4scrn" },
  { label: "Projects", href: "#projects" },
  { label: "Media", href: "#media" },
  { label: "Insights", href: "#insights" },
  { label: "Contact", href: "#contact" },
] as const;

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: siteConfig.name,
  alternateName: ["Donye Tyler Hamilton", "Ty Spacely"],
  url: siteUrl,
  image: `${siteUrl}${siteConfig.socialPreviewImage}`,
  jobTitle: "Co-Founder of Abraxas Innovations and Founder of 4SCRN",
  mainEntityOfPage: {
    "@type": "WebPage",
    "@id": siteUrl,
  },
  birthDate: "1994-04-14",
  birthPlace: {
    "@type": "Place",
    name: "Dayton, Ohio",
  },
  description: siteConfig.description,
  founder: [
    {
      "@id": `${siteUrl}/#organization-abraxas`,
    },
    {
      "@id": `${siteUrl}/#organization-4scrn`,
    },
  ],
  affiliation: {
    "@id": `${siteUrl}/#organization-abraxas`,
  },
  alumniOf: {
    "@type": "EducationalOrganization",
    name: "Fairborn High School",
  },
  brand: {
    "@type": "Brand",
    name: siteConfig.domain,
  },
  knowsAbout: [
    "Technology entrepreneurship",
    "Software companies",
    "Productivity software",
    "Artificial intelligence",
    "AI automation",
    "Product development",
    "Business strategy",
    "Digital media",
  ],
  sameAs: [
    "https://www.4scrn.com",
    "https://4scrn.com",
  ],
};

export const abraxasOrganizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization-abraxas`,
  name: "Abraxas Innovations",
  founder: {
    "@id": `${siteUrl}/#person`,
  },
  foundingDate: "2025",
  foundingLocation: {
    "@type": "Place",
    name: "Dayton, Ohio",
  },
  description:
    "Technology company focused on building innovative software, digital products, and future ventures.",
  subOrganization: {
    "@id": `${siteUrl}/#organization-4scrn`,
  },
};

export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization-4scrn`,
  name: "4SCRN",
  url: "https://4scrn.com",
  founder: {
    "@id": `${siteUrl}/#person`,
  },
  parentOrganization: {
    "@id": `${siteUrl}/#organization-abraxas`,
  },
  foundingLocation: {
    "@type": "Place",
    name: "Dayton, Ohio",
  },
  description:
    "4SCRN is a productivity platform built to help people organize multiple websites, applications, and live content within a single workspace.",
};

export const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${siteUrl}/#website`,
  name: siteConfig.domain,
  url: siteUrl,
  description: siteConfig.description,
  publisher: {
    "@id": `${siteUrl}/#person`,
  },
  about: [
    "Donye Hamilton",
    "Abraxas Innovations",
    "4SCRN",
    "Technology entrepreneurship",
    "Productivity software",
    "Artificial intelligence",
    "Founder philosophy",
  ],
  inLanguage: "en-US",
};

export const webPageJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  "@id": `${siteUrl}/#webpage`,
  url: siteUrl,
  name: siteConfig.title,
  description: siteConfig.description,
  isPartOf: {
    "@id": `${siteUrl}/#website`,
  },
  mainEntity: {
    "@id": `${siteUrl}/#person`,
  },
  about: {
    "@id": `${siteUrl}/#person`,
  },
  hasPart: navigation.map((item) => ({
    "@type": "WebPageElement",
    name: item.label,
    url: `${siteUrl}/${item.href}`,
  })),
  inLanguage: "en-US",
};
