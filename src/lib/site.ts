export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
  "https://donyehamilton.com";

export const siteConfig = {
  name: "Donye Hamilton",
  legalName: "Donye Tyler Hamilton",
  domain: "DonyeHamilton.com",
  title:
    "Donyé Hamilton (Ty Spacely) | 4SCRN Founder",
  description:
    "Donyé Hamilton (Donye Tyler Hamilton), known in music as Ty Spacely, founded 4SCRN and co-founded Abraxas Innovations, where GreenPrint is in development.",
  shortDescription:
    "Founder of 4SCRN. Co-founder of Abraxas Innovations. Also known as Ty Spacely.",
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
    "Donyé Hamilton",
    "Ty Spacely",
    "GreenPrint Abraxas Innovations",
    "Derek Pethel",
    "Derek Pethel GreenPrint",
    "funding-rate arbitrage",
    "technology founder",
    "AI automation",
    "productivity software",
  ],
};

export const navigation = [
  { label: "About", href: "#about" },
  { label: "Founder Timeline", href: "#founder" },
  { label: "Abraxas Innovations", href: "#abraxas" },
  { label: "4SCRN", href: "#4scrn" },
  { label: "Projects", href: "#projects" },
  { label: "My Philosophy", href: "#philosophy" },
  { label: "Articles", href: "#articles" },
  { label: "Contact", href: "#contact" },
] as const;

export const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": `${siteUrl}/#person`,
  name: siteConfig.name,
  alternateName: ["Donyé Hamilton", "Donye Tyler Hamilton", "Ty Spacely"],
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
    "Digital products",
    "Independent music",
    "Funding-rate arbitrage",
    "Financial technology",
  ],
};

export const abraxasOrganizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#organization-abraxas`,
  name: "Abraxas Innovations",
  founder: [
    { "@id": `${siteUrl}/#person` },
    {
      "@type": "Person",
      "@id": `${siteUrl}/#derek-pethel`,
      name: "Derek Pethel",
      jobTitle: "Co-Founder of Abraxas Innovations",
      description: "Originator of GreenPrint and lead for its financial research and technical development.",
      affiliation: { "@id": `${siteUrl}/#organization-abraxas` },
      subjectOf: { "@id": `${siteUrl}/articles/greenprint-funding-rate-arbitrage` },
      knowsAbout: ["Funding-rate arbitrage", "Financial technology", "Trading automation"],
    },
  ],
  foundingDate: "2025",
  foundingLocation: {
    "@type": "Place",
    name: "Dayton, Ohio",
  },
  description:
    "Technology company co-founded by Donyé Hamilton and Derek Pethel, behind 4SCRN and GreenPrint, a cryptocurrency funding-rate arbitrage technology project in development.",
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
    { "@id": `${siteUrl}/#person` },
    { "@id": `${siteUrl}/#organization-abraxas` },
    { "@id": `${siteUrl}/#organization-4scrn` },
    "Ty Spacely",
    "GreenPrint",
    "Funding-rate arbitrage",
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
