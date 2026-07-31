#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import matter from "gray-matter";

const root = process.cwd();
const contentRoot = join(root, "content");
const draftsDir = join(contentRoot, "articles", "drafts");
const publishedDir = join(contentRoot, "articles", "published");
const reportsDir = join(contentRoot, "reports");
const today = process.env.EDITORIAL_ANALYSIS_DATE || "2026-07-30";

const plannedTopics = [
  {
    title: "Why Your Name Matters More Than Your Company",
    slug: "why-your-name-matters-more-than-your-company",
    cluster: "Personal Branding",
    category: "Personal Branding",
    keywords: ["founder personal brand", "founder brand", "personal brand strategy"],
    type: "supporting",
  },
  {
    title: "Building Authority Online",
    slug: "building-authority-online",
    cluster: "Personal Branding",
    category: "Marketing",
    keywords: ["building authority online", "online authority", "founder credibility"],
    type: "supporting",
  },
  {
    title: "Why Every Founder Needs an AI Operating System",
    slug: "why-every-founder-needs-an-ai-operating-system",
    cluster: "AI",
    category: "AI",
    keywords: ["AI operating system for founders", "founder automation", "AI systems"],
    type: "pillar",
  },
  {
    title: "How SEO Compounds Like Investing",
    slug: "how-seo-compounds-like-investing",
    cluster: "SEO",
    category: "SEO",
    keywords: ["SEO compounding", "content strategy", "long term marketing"],
    type: "supporting",
  },
  {
    title: "The Long-Term Vision Behind PersonaOS",
    slug: "the-long-term-vision-behind-personaos",
    cluster: "AI",
    category: "AI",
    keywords: ["PersonaOS", "personal AI operating system", "AI automation"],
    type: "supporting",
  },
  {
    title: "Founder Website SEO: Building a Source of Record",
    slug: "founder-website-seo-source-of-record",
    cluster: "SEO",
    category: "SEO",
    keywords: ["founder website SEO", "source of record", "personal brand SEO"],
    type: "supporting",
  },
  {
    title: "AI Content Workflow for Founders",
    slug: "ai-content-workflow-for-founders",
    cluster: "AI",
    category: "AI",
    keywords: ["AI content workflow", "AI for founders", "content operations"],
    type: "supporting",
  },
  {
    title: "What Is 4SCRN? A Practical Guide to One-Screen Multitasking",
    slug: "what-is-4scrn",
    cluster: "4SCRN",
    category: "4SCRN",
    keywords: ["what is 4SCRN", "desktop productivity", "multitasking workspace"],
    type: "pillar",
  },
];

function ensureDirs() {
  mkdirSync(draftsDir, { recursive: true });
  mkdirSync(publishedDir, { recursive: true });
  mkdirSync(reportsDir, { recursive: true });
}

function stableWriteJson(fileName, data) {
  writeFileSync(join(reportsDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}

function articleFiles(directory) {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .filter((file) => file.endsWith(".mdx") || file.endsWith(".md"))
    .sort()
    .map((file) => join(directory, file));
}

function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function wordsFromMarkdown(content) {
  const plain = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_`~\-|]/g, " ")
    .replace(/\s+/g, " ");
  return plain.match(/\b[A-Za-z0-9][A-Za-z0-9']*\b/g) ?? [];
}

function sentencesFromMarkdown(content) {
  const plain = content.replace(/\s+/g, " ").trim();
  return plain.split(/[.!?]+\s+/).filter((sentence) => /[A-Za-z]/.test(sentence));
}

function syllables(word) {
  const clean = String(word).toLowerCase().replace(/[^a-z]/g, "");
  if (!clean) return 0;
  const vowels = "aeiouy";
  let count = 0;
  let previousVowel = false;
  for (const char of clean) {
    const isVowel = vowels.includes(char);
    if (isVowel && !previousVowel) count += 1;
    previousVowel = isVowel;
  }
  if (clean.endsWith("e") && count > 1) count -= 1;
  return Math.max(count, 1);
}

function readability(content) {
  const words = wordsFromMarkdown(content);
  const sentences = sentencesFromMarkdown(content);
  const wordCount = words.length;
  const sentenceCount = Math.max(sentences.length, 1);
  const syllableCount = words.reduce((sum, word) => sum + syllables(word), 0);
  const fleschReadingEase = 206.835 - 1.015 * (wordCount / sentenceCount) - 84.6 * (syllableCount / Math.max(wordCount, 1));
  const averageSentenceWords = wordCount / sentenceCount;
  let level = "hard";
  if (fleschReadingEase >= 70) level = "easy";
  else if (fleschReadingEase >= 60) level = "standard";
  else if (fleschReadingEase >= 45) level = "moderate";
  return {
    fleschReadingEase: Number(fleschReadingEase.toFixed(1)),
    averageSentenceWords: Number(averageSentenceWords.toFixed(1)),
    level,
  };
}

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeLinks(value) {
  return toArray(value)
    .map((item) => {
      if (typeof item === "string") return { label: item, url: item };
      if (item && typeof item === "object") return { label: String(item.label ?? item.title ?? item.url ?? ""), url: String(item.url ?? item.href ?? "") };
      return { label: "", url: "" };
    })
    .filter((item) => item.label && item.url)
    .sort((left, right) => left.url.localeCompare(right.url) || left.label.localeCompare(right.label));
}

function pct(complete, total) {
  return total ? Number((complete / total).toFixed(2)) : 0;
}

function completeness(fields) {
  const entries = Object.entries(fields);
  const complete = entries.filter(([, value]) => {
    if (Array.isArray(value)) return value.length > 0;
    if (value && typeof value === "object") return Object.keys(value).length > 0;
    return value !== undefined && value !== null && value !== "";
  });
  return {
    complete: complete.length,
    total: entries.length,
    ratio: pct(complete.length, entries.length),
    missing: entries.filter(([, value]) => {
      if (Array.isArray(value)) return value.length === 0;
      if (value && typeof value === "object") return Object.keys(value).length === 0;
      return value === undefined || value === null || value === "";
    }).map(([field]) => field).sort(),
  };
}

function extractPotentialClaims(content) {
  const lines = content.split("\n").map((line) => line.trim()).filter(Boolean);
  return lines
    .filter((line) => /(should|must|can|will|is|are|does|supports|works|means|matters)/i.test(line))
    .filter((line) => !line.startsWith("#") && !line.startsWith("-"))
    .slice(0, 8);
}

function makeFounderReview(article) {
  const primaryKeyword = article.keywords[0] ?? slugify(article.title).replace(/-/g, " ");
  const secondaryKeywords = article.keywords.slice(1);
  return {
    executiveSummary: `${article.title} is a ${article.contentRole} ${article.status} in the ${article.cluster} cluster. It targets ${primaryKeyword} and should strengthen Donye Hamilton's founder-led source of record before publication.`,
    targetAudience: inferAudience(article),
    searchIntent: inferSearchIntent(article),
    primaryKeyword,
    secondaryKeywords,
    whyThisArticleMatters: `${article.title} supports the ${article.cluster} cluster and gives future articles a clear page to reference for related topics.`,
    suggestedImprovements: founderSuggestedImprovements(article),
    personalStoriesToAdd: [
      "Add a specific founder moment, customer conversation, or product decision that proves the lesson.",
      "Add one short quote in Donye's own words if this topic connects to Abraxas Innovations, 4SCRN, Hermes, or PersonaOS.",
    ],
    founderExperienceOpportunities: [
      `Explain how this topic connects to Donye's current building work in ${article.cluster}.`,
      "Clarify what is shipped, what is planned, and what is only a future concept before publication.",
    ],
    factualClaimsToVerify: extractPotentialClaims(article.content),
  };
}

function inferAudience(article) {
  const text = `${article.title} ${article.category} ${article.cluster} ${article.keywords.join(" ")}`.toLowerCase();
  if (text.includes("4scrn")) return "4SCRN users, productivity-focused professionals, sports fans, traders, builders, and researchers.";
  if (text.includes("ai")) return "Founders, operators, builders, and professionals trying to use AI without losing trust or control.";
  if (text.includes("seo") || text.includes("brand")) return "Founders and creators building long-term authority around their name, company, or product.";
  return "Readers interested in Donye Hamilton's founder journey, products, and practical technology principles.";
}

function inferSearchIntent(article) {
  const text = `${article.title} ${article.keywords.join(" ")}`.toLowerCase();
  if (text.startsWith("what is") || text.includes("what is")) return "informational definition and product/problem education";
  if (text.includes("how")) return "informational how-to and strategic guidance";
  if (text.includes("why")) return "informational reasoning and founder perspective";
  return "informational research and founder-led analysis";
}

function founderSuggestedImprovements(article) {
  const improvements = [];
  if (article.wordCount < 1200 && article.contentRole === "pillar") improvements.push("Expand this pillar article with stronger examples, subtopics, and FAQ coverage.");
  if (article.internalLinks.length < 3) improvements.push("Add more internal links to related drafts or planned supporting articles.");
  if (article.externalCitations.length < 2) improvements.push("Add authoritative external citations or mark citation needs before publishing.");
  if ((article.schema?.faq ?? []).length < 3) improvements.push("Add at least three FAQ items and keep FAQ schema aligned with the body FAQ.");
  if (article.readability.fleschReadingEase < 55) improvements.push("Shorten sentences and simplify dense sections before publication.");
  if (!improvements.length) improvements.push("Review for founder-specific stories, factual verification, and brand voice before approval.");
  return improvements.sort();
}

function qualityMetrics(article) {
  const h2Count = (article.content.match(/^##\s+/gm) ?? []).length;
  const h3Count = (article.content.match(/^###\s+/gm) ?? []).length;
  const hasBodyFaq = /^##\s+FAQ/im.test(article.content);
  const metadataCompleteness = article.metadataCompleteness;
  const schemaFields = {
    articleType: article.schema?.articleType,
    faq: article.schema?.faq ?? [],
  };
  const schemaCompleteness = completeness(schemaFields);
  const topicalTerms = [...new Set([article.category, article.cluster, ...article.keywords, ...article.tags].map((item) => String(item).toLowerCase()).filter(Boolean))];
  const bodyLower = article.content.toLowerCase();
  const coveredTerms = topicalTerms.filter((term) => bodyLower.includes(term.toLowerCase()));

  return {
    metadataCompleteness: {
      status: metadataCompleteness.ratio >= 0.9 ? "complete" : metadataCompleteness.ratio >= 0.7 ? "partial" : "weak",
      completeFields: metadataCompleteness.complete,
      totalFields: metadataCompleteness.total,
      missingFields: metadataCompleteness.missing,
    },
    schemaCompleteness: {
      status: schemaCompleteness.ratio >= 1 && (article.schema?.faq ?? []).length >= 3 ? "complete" : "needs_work",
      articleType: article.schema?.articleType ?? null,
      faqCount: (article.schema?.faq ?? []).length,
      bodyFaqPresent: hasBodyFaq,
      missingFields: schemaCompleteness.missing,
    },
    internalLinkingQuality: {
      status: article.internalLinks.length >= 4 ? "strong" : article.internalLinks.length >= 2 ? "adequate" : "weak",
      linkCount: article.internalLinks.length,
      outgoingSlugs: article.internalLinks.map((link) => link.url.replace(/^\/articles\//, "")).sort(),
    },
    readability: {
      status: article.readability.level,
      fleschReadingEase: article.readability.fleschReadingEase,
      averageSentenceWords: article.readability.averageSentenceWords,
    },
    topicalCoverage: {
      status: pct(coveredTerms.length, topicalTerms.length) >= 0.7 ? "covered" : "thin",
      coveredTerms: coveredTerms.sort(),
      missingTerms: topicalTerms.filter((term) => !coveredTerms.includes(term)).sort(),
    },
    keywordCoverage: {
      status: article.keywordCoverage.missing.length ? "partial" : "covered",
      targetKeywords: article.keywords,
      missingKeywordsInBody: article.keywordCoverage.missing,
      presentKeywordsInBody: article.keywordCoverage.present,
    },
    contentStructure: {
      status: h2Count >= 6 && h3Count >= 3 ? "strong" : h2Count >= 3 ? "adequate" : "weak",
      h2Count,
      h3Count,
      hasIntroduction: !article.content.trim().startsWith("##"),
      hasFaqSection: hasBodyFaq,
    },
    mediaCompleteness: {
      status: article.featuredImage && article.featuredImageAlt && article.featuredImagePrompt ? "complete" : "needs_work",
      featuredImage: article.featuredImage || null,
      featuredImageAlt: article.featuredImageAlt || null,
      featuredImagePromptPresent: Boolean(article.featuredImagePrompt),
    },
    freshness: {
      status: article.daysSinceUpdated <= 180 ? "current" : article.daysSinceUpdated <= 365 ? "watch" : "stale",
      lastUpdated: article.lastUpdated,
      daysSinceUpdated: article.daysSinceUpdated,
    },
    editorialCompleteness: {
      status: article.founderReview.factualClaimsToVerify.length <= 8 && article.externalCitations.length >= 1 ? "review_ready" : "needs_editorial_review",
      founderReviewPresent: Boolean(article.founderReview),
      factualClaimCount: article.founderReview.factualClaimsToVerify.length,
      externalCitationCount: article.externalCitations.length,
    },
  };
}

function daysBetween(dateValue, fallback = today) {
  const start = Date.parse(`${dateValue || fallback}T00:00:00Z`);
  const end = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.round((end - start) / 86400000));
}

function loadArticles() {
  const sources = [
    { directory: draftsDir, status: "draft" },
    { directory: publishedDir, status: "published" },
  ];
  const articles = [];
  for (const source of sources) {
    for (const file of articleFiles(source.directory)) {
      const raw = readFileSync(file, "utf8");
      const parsed = matter(raw);
      const data = parsed.data;
      const title = String(data.title ?? basename(file).replace(/\.mdx?$/, ""));
      const slug = String(data.slug ?? slugify(title));
      const keywords = toArray(data.keywords).map(String).sort((a, b) => a.localeCompare(b));
      const tags = toArray(data.tags).map(String).sort((a, b) => a.localeCompare(b));
      const internalLinks = normalizeLinks(data.internalLinks);
      const externalCitations = normalizeLinks(data.externalCitations);
      const schema = data.schema && typeof data.schema === "object" ? data.schema : {};
      const content = parsed.content.trim();
      const wordCount = wordsFromMarkdown(content).length;
      const read = readability(content);
      const bodyLower = content.toLowerCase();
      const keywordPresent = keywords.filter((keyword) => bodyLower.includes(keyword.toLowerCase())).sort((a, b) => a.localeCompare(b));
      const keywordMissing = keywords.filter((keyword) => !bodyLower.includes(keyword.toLowerCase())).sort((a, b) => a.localeCompare(b));
      const publishDate = String(data.date ?? "");
      const lastUpdated = String(data.updated ?? publishDate);
      const article = {
        title,
        slug,
        status: source.status,
        publishDate,
        lastUpdated,
        category: String(data.category ?? "Uncategorized"),
        cluster: String(data.cluster ?? data.category ?? "Unclustered"),
        contentRole: data.pillar === true ? "pillar" : "supporting",
        keywords,
        tags,
        internalLinks,
        externalCitations,
        schema: {
          articleType: String(schema.articleType ?? "Article"),
          faq: toArray(schema.faq).map((item) => ({ question: String(item.question ?? ""), answer: String(item.answer ?? "") })).filter((item) => item.question && item.answer),
        },
        featured: Boolean(data.featured),
        draft: data.draft !== false,
        wordCount,
        readability: read,
        metadataCompleteness: completeness({
          title: data.title,
          slug: data.slug,
          description: data.description,
          keywords: data.keywords,
          author: data.author,
          date: data.date,
          updated: data.updated,
          category: data.category,
          tags: data.tags,
          canonical: data.canonical,
          seoTitle: data.seoTitle,
          seoDescription: data.seoDescription,
          featuredImage: data.featuredImage,
          featuredImageAlt: data.featuredImageAlt,
          featuredImagePrompt: data.featuredImagePrompt,
          draft: data.draft,
          featured: data.featured,
          schema: data.schema,
          internalLinks: data.internalLinks,
          externalCitations: data.externalCitations,
          cluster: data.cluster,
          pillar: data.pillar,
        }),
        media: {
          featuredImage: String(data.featuredImage ?? ""),
          featuredImageAlt: String(data.featuredImageAlt ?? ""),
          featuredImagePrompt: String(data.featuredImagePrompt ?? ""),
        },
        featuredImage: String(data.featuredImage ?? ""),
        featuredImageAlt: String(data.featuredImageAlt ?? ""),
        featuredImagePrompt: String(data.featuredImagePrompt ?? ""),
        keywordCoverage: {
          present: keywordPresent,
          missing: keywordMissing,
        },
        daysSinceUpdated: daysBetween(lastUpdated),
        sourcePath: file.replace(`${root}/`, ""),
        content,
      };
      article.founderReview = makeFounderReview(article);
      articles.push(article);
    }
  }
  return articles.sort((left, right) => left.status.localeCompare(right.status) || left.cluster.localeCompare(right.cluster) || left.slug.localeCompare(right.slug));
}

function buildInventory(articles) {
  return {
    schemaVersion: 1,
    generatedAt: today,
    summary: {
      totalArticles: articles.length,
      drafts: articles.filter((article) => article.status === "draft").length,
      published: articles.filter((article) => article.status === "published").length,
      pillarPages: articles.filter((article) => article.contentRole === "pillar").length,
      supportingArticles: articles.filter((article) => article.contentRole === "supporting").length,
      clusters: [...new Set(articles.map((article) => article.cluster))].sort(),
    },
    articles: articles.map(({ content, sourcePath, ...article }) => ({ ...article, sourcePath })),
  };
}

function buildTopicMap(articles) {
  const nodes = [];
  const edges = [];
  const addNode = (id, label, type, meta = {}) => {
    if (!nodes.some((node) => node.id === id)) nodes.push({ id, label, type, ...meta });
  };
  const addEdge = (source, target, relationship, meta = {}) => edges.push({ source, target, relationship, ...meta });

  for (const article of articles) {
    const articleId = `article:${article.slug}`;
    addNode(articleId, article.title, "article", { status: article.status, role: article.contentRole, cluster: article.cluster });
    const categoryId = `category:${slugify(article.category)}`;
    addNode(categoryId, article.category, "category");
    addEdge(articleId, categoryId, "belongs_to_category");
    const clusterId = `cluster:${slugify(article.cluster)}`;
    addNode(clusterId, article.cluster, "cluster");
    addEdge(articleId, clusterId, "belongs_to_cluster");
    for (const keyword of article.keywords) {
      const keywordId = `keyword:${slugify(keyword)}`;
      addNode(keywordId, keyword, "keyword");
      addEdge(articleId, keywordId, "targets_keyword");
      addEdge(keywordId, clusterId, "supports_cluster");
    }
    if (article.contentRole === "pillar") addEdge(articleId, clusterId, "anchors_cluster");
    for (const link of article.internalLinks) {
      if (link.url.startsWith("/articles/")) {
        addEdge(articleId, `article:${link.url.replace("/articles/", "")}`, "links_to", { label: link.label });
      }
    }
  }

  const articleSlugs = new Set(articles.map((article) => article.slug));
  const inbound = new Map(articles.map((article) => [article.slug, 0]));
  for (const article of articles) {
    for (const link of article.internalLinks) {
      const target = link.url.replace(/^\/articles\//, "");
      if (articleSlugs.has(target)) inbound.set(target, (inbound.get(target) ?? 0) + 1);
    }
  }

  const clusters = [...new Set(articles.map((article) => article.cluster))].sort();
  const weakClusters = clusters
    .map((cluster) => {
      const clusterArticles = articles.filter((article) => article.cluster === cluster);
      return {
        cluster,
        articleCount: clusterArticles.length,
        pillarCount: clusterArticles.filter((article) => article.contentRole === "pillar").length,
        supportingCount: clusterArticles.filter((article) => article.contentRole === "supporting").length,
        reason: clusterArticles.filter((article) => article.contentRole === "pillar").length === 0 ? "missing pillar page" : clusterArticles.length < 3 ? "needs more supporting articles" : "healthy",
      };
    })
    .filter((cluster) => cluster.reason !== "healthy");

  const duplicateTopics = [];
  const seenTitles = new Map();
  for (const article of articles) {
    const key = slugify(article.title);
    if (!seenTitles.has(key)) seenTitles.set(key, []);
    seenTitles.get(key).push(article.slug);
  }
  for (const [topic, slugs] of seenTitles.entries()) {
    if (slugs.length > 1) duplicateTopics.push({ topic, slugs: slugs.sort() });
  }

  const overlappingArticles = [];
  for (let i = 0; i < articles.length; i += 1) {
    for (let j = i + 1; j < articles.length; j += 1) {
      const left = articles[i];
      const right = articles[j];
      const leftTerms = new Set(left.keywords.map((keyword) => keyword.toLowerCase()));
      const sharedKeywords = right.keywords.filter((keyword) => leftTerms.has(keyword.toLowerCase())).sort();
      if (sharedKeywords.length >= 2 || (left.cluster === right.cluster && left.category === right.category && left.title !== right.title)) {
        overlappingArticles.push({ articles: [left.slug, right.slug].sort(), sharedKeywords, cluster: left.cluster === right.cluster ? left.cluster : null });
      }
    }
  }

  const missingSupportingArticles = plannedTopics
    .filter((topic) => !articleSlugs.has(topic.slug))
    .map((topic) => ({ ...topic, reason: `Planned ${topic.type} content is not in draft or published inventory.` }))
    .sort((left, right) => left.cluster.localeCompare(right.cluster) || left.slug.localeCompare(right.slug));

  return {
    schemaVersion: 1,
    generatedAt: today,
    graph: {
      nodes: nodes.sort((left, right) => left.id.localeCompare(right.id)),
      edges: edges.sort((left, right) => `${left.source}:${left.relationship}:${left.target}`.localeCompare(`${right.source}:${right.relationship}:${right.target}`)),
    },
    orphanContent: articles
      .filter((article) => article.internalLinks.length === 0 && (inbound.get(article.slug) ?? 0) === 0)
      .map((article) => ({ slug: article.slug, title: article.title, status: article.status, reason: "no incoming or outgoing internal article links" })),
    weakClusters,
    duplicateTopics,
    overlappingArticles,
    missingSupportingArticles,
  };
}

function loadSearchConsole() {
  const candidates = [
    join(reportsDir, "search-console-data.json"),
    join(contentRoot, "search-console", "search-console-data.json"),
    join(root, "operations_state", "content_seo", "search_console_reports", "latest.json"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      try {
        return { status: "available", source: candidate.replace(`${root}/`, ""), data: JSON.parse(readFileSync(candidate, "utf8")) };
      } catch (error) {
        return { status: "unavailable", reason: `Search Console file exists but could not be parsed: ${candidate}`, error: String(error) };
      }
    }
  }
  return {
    status: "unavailable",
    reason: "No local Search Console report found. Falling back to content analysis only.",
    expectedSources: candidates.map((candidate) => candidate.replace(`${root}/`, "")),
  };
}

function recommendation(type, priority, reason, expectedSeoImpact, supportingCluster, suggestedKeywords, estimatedEffort, title = null) {
  return { type, title, priority, reason, expectedSeoImpact, supportingCluster, suggestedKeywords: suggestedKeywords.sort(), estimatedEffort };
}


function buildSearchConsoleIntelligence(articles, searchConsole) {
  const fallbackPages = articles
    .filter((article) => article.metadataCompleteness.ratio < 0.9 || article.internalLinks.length < 3 || article.externalCitations.length < 1)
    .slice(0, 8)
    .map((article) => ({
      slug: article.slug,
      title: article.title,
      status: article.status,
      reason: "Content-analysis fallback found metadata, linking, or citation gaps.",
      recommendedAction: "Improve metadata, internal links, citations, schema, and founder review notes before approval.",
    }));
  const keywordsToTarget = [...new Set(articles.flatMap((article) => article.keywordCoverage.missing.slice(0, 3)))].sort();
  const articlesToExpand = articles
    .filter((article) => article.wordCount < 1200 || (article.contentRole === "pillar" && article.wordCount < 2000))
    .map((article) => ({ slug: article.slug, title: article.title, wordCount: article.wordCount, reason: article.contentRole === "pillar" ? "pillar page needs depth" : "supporting draft is thin" }))
    .sort((left, right) => left.wordCount - right.wordCount || left.slug.localeCompare(right.slug));
  const pagesNeedingBetterTitles = articles
    .filter((article) => article.metadataCompleteness.missing.includes("seoTitle"))
    .map((article) => ({ slug: article.slug, title: article.title, reason: "seoTitle missing" }))
    .sort((left, right) => left.slug.localeCompare(right.slug));
  const pagesNeedingBetterMetaDescriptions = articles
    .filter((article) => article.metadataCompleteness.missing.includes("seoDescription"))
    .map((article) => ({ slug: article.slug, title: article.title, reason: "seoDescription missing" }))
    .sort((left, right) => left.slug.localeCompare(right.slug));

  if (searchConsole.status !== "available") {
    return {
      status: "unavailable",
      fallback: "content analysis only",
      reason: searchConsole.reason,
      metricsAnalyzed: ["content metadata", "keywords", "internal links", "schema", "readability", "freshness"],
      unavailableMetrics: ["impressions", "clicks", "CTR", "average position"],
      pagesToImprove: fallbackPages,
      keywordsToTarget,
      articlesToExpand,
      pagesNeedingBetterTitles,
      pagesNeedingBetterMetaDescriptions,
    };
  }

  const rows = Array.isArray(searchConsole.data.rows) ? searchConsole.data.rows : [];
  const underperformingRows = rows
    .filter((row) => Number(row.impressions ?? 0) > 0)
    .sort((left, right) => Number(right.impressions ?? 0) - Number(left.impressions ?? 0));
  return {
    status: "available",
    source: searchConsole.source,
    metricsAnalyzed: ["impressions", "clicks", "CTR", "average position"],
    pagesToImprove: underperformingRows.slice(0, 10).map((row) => ({
      page: row.page ?? row.url ?? null,
      query: row.query ?? null,
      impressions: Number(row.impressions ?? 0),
      clicks: Number(row.clicks ?? 0),
      ctr: Number(row.ctr ?? 0),
      averagePosition: Number(row.position ?? row.averagePosition ?? 0),
      recommendedAction: "Review title, meta description, content match, and internal links for this query/page pair.",
    })),
    keywordsToTarget: [...new Set(rows.map((row) => String(row.query ?? "")).filter(Boolean))].sort().slice(0, 25),
    articlesToExpand,
    pagesNeedingBetterTitles,
    pagesNeedingBetterMetaDescriptions,
  };
}

function buildEditorialPlan(articles, topicMap, searchConsole) {
  const recommendations = [];
  const bySlug = new Set(articles.map((article) => article.slug));
  const clusters = [...new Set(articles.map((article) => article.cluster))].sort();
  const weak = topicMap.weakClusters[0];
  const nextSupporting = plannedTopics.find((topic) => !bySlug.has(topic.slug) && (weak ? topic.cluster === weak.cluster : true)) ?? plannedTopics.find((topic) => !bySlug.has(topic.slug));
  if (nextSupporting) {
    recommendations.push(recommendation(
      "next_article",
      "high",
      `The ${nextSupporting.cluster} cluster needs supporting coverage around ${nextSupporting.title}.`,
      "Improves topical depth and creates an internal-link target for existing pillar/supporting content.",
      nextSupporting.cluster,
      nextSupporting.keywords,
      nextSupporting.type === "pillar" ? "high" : "medium",
      nextSupporting.title,
    ));
  }
  const missingPillarCluster = clusters.find((cluster) => !articles.some((article) => article.cluster === cluster && article.contentRole === "pillar"));
  if (missingPillarCluster) {
    recommendations.push(recommendation(
      "next_pillar_page",
      "high",
      `${missingPillarCluster} has drafts but no pillar anchor page yet.`,
      "Creates a hub page for supporting articles and stronger internal linking.",
      missingPillarCluster,
      [`${missingPillarCluster} guide`, `${missingPillarCluster} strategy`, `${missingPillarCluster} founder lessons`],
      "high",
      `${missingPillarCluster} pillar page`,
    ));
  }
  const lowLinkArticle = articles.find((article) => article.internalLinks.length < 3);
  if (lowLinkArticle) {
    recommendations.push(recommendation(
      "article_update",
      "medium",
      `${lowLinkArticle.title} has only ${lowLinkArticle.internalLinks.length} internal links.`,
      "Improves crawl paths and sends clearer topic signals across the article library.",
      lowLinkArticle.cluster,
      lowLinkArticle.keywords,
      "low",
      lowLinkArticle.title,
    ));
  }
  recommendations.push(recommendation(
    "seasonal_opportunity",
    "medium",
    "Q1 planning and new-year workflow topics can connect founder systems, AI workflows, and productivity content.",
    "Captures recurring planning demand and supports evergreen founder/productivity clusters.",
    "Business Systems",
    ["AI planning workflow", "founder operating system", "productivity system"],
    "medium",
    "Founder operating system planning guide",
  ));
  recommendations.push(recommendation(
    "evergreen_opportunity",
    "medium",
    "A practical 4SCRN explainer would connect Donye's founder brand to the active product surface.",
    "Creates a durable product education page and an internal link target for founder/productivity content.",
    "4SCRN",
    ["what is 4SCRN", "desktop productivity app", "multitasking workspace"],
    "medium",
    "What Is 4SCRN? A Practical Guide to One-Screen Multitasking",
  ));

  if (searchConsole.status === "available") {
    const rows = Array.isArray(searchConsole.data.rows) ? searchConsole.data.rows : [];
    for (const row of rows.slice(0, 5)) {
      recommendations.push(recommendation(
        "search_console_improvement",
        "high",
        `Search Console row indicates optimization potential: ${JSON.stringify(row).slice(0, 180)}.` ,
        "Uses live search demand to prioritize title, metadata, and article updates.",
        String(row.cluster ?? "Unknown"),
        toArray(row.keys ?? row.keywords).map(String),
        "medium",
      ));
    }
  }

  return {
    schemaVersion: 1,
    generatedAt: today,
    searchConsole: searchConsole.status === "available" ? { status: "available", source: searchConsole.source } : { status: "unavailable", fallback: "content analysis only", reason: searchConsole.reason, expectedSources: searchConsole.expectedSources },
    searchConsoleIntelligence: buildSearchConsoleIntelligence(articles, searchConsole),
    recommendations: recommendations.sort(prioritySort),
  };
}

function prioritySort(left, right) {
  const order = { high: 0, medium: 1, low: 2 };
  return (order[left.priority] ?? 9) - (order[right.priority] ?? 9) || String(left.type).localeCompare(String(right.type)) || String(left.title ?? "").localeCompare(String(right.title ?? ""));
}

function buildRefreshReport(articles) {
  const items = [];
  for (const article of articles) {
    const reasons = [];
    const actions = [];
    if (article.metadataCompleteness.ratio < 0.9) {
      reasons.push("metadata incomplete");
      actions.push(`Fill missing metadata fields: ${article.metadataCompleteness.missing.join(", ")}`);
    }
    if ((article.schema?.faq ?? []).length < 3) {
      reasons.push("missing or thin FAQ schema");
      actions.push("Add at least three FAQ entries and mirror them in the body FAQ section.");
    }
    if (article.internalLinks.length < 3) {
      reasons.push("low internal linking");
      actions.push("Add internal links to pillar/supporting articles in the same cluster.");
    }
    if (article.externalCitations.length < 1) {
      reasons.push("no external citations");
      actions.push("Add or verify authoritative external citations before publication.");
    }
    if (article.readability.fleschReadingEase < 55) {
      reasons.push("poor readability");
      actions.push("Shorten dense paragraphs and reduce average sentence length.");
    }
    if (article.daysSinceUpdated > 180) {
      reasons.push("stale update date");
      actions.push("Review facts, update dates, citations, screenshots, and examples.");
    }
    if (article.wordCount < 1200 && article.contentRole === "pillar") {
      reasons.push("pillar page too thin");
      actions.push("Expand pillar article to cover major subtopics and supporting links.");
    }
    if (reasons.length) {
      const priority = reasons.includes("pillar page too thin") || reasons.includes("metadata incomplete") ? "high" : reasons.length >= 3 ? "medium" : "low";
      items.push({ slug: article.slug, title: article.title, status: article.status, priority, reasons: reasons.sort(), recommendedActions: actions.sort() });
    }
  }
  return { schemaVersion: 1, generatedAt: today, policy: "report only; no automatic edits", items: items.sort(prioritySort) };
}

function buildQualityReport(articles) {
  const reportArticles = articles.map((article) => ({
    slug: article.slug,
    title: article.title,
    status: article.status,
    cluster: article.cluster,
    contentRole: article.contentRole,
    metrics: qualityMetrics(article),
  }));
  return {
    schemaVersion: 1,
    generatedAt: today,
    scoringPolicy: "Objective metrics are reported separately. No aggregate 100/100 score is produced.",
    articles: reportArticles.sort((left, right) => left.cluster.localeCompare(right.cluster) || left.slug.localeCompare(right.slug)),
  };
}

function buildCalendar(articles, editorialPlan) {
  const recommendations = editorialPlan.recommendations;
  const weeks = recommendations.slice(0, 8).map((item, index) => ({
    week: index + 1,
    cadence: "weekly",
    action: item.type,
    title: item.title ?? `${item.type} for ${item.supportingCluster}`,
    category: inferCategoryFromCluster(item.supportingCluster),
    cluster: item.supportingCluster,
    priority: item.priority,
    seasonalRelevance: item.type === "seasonal_opportunity" ? "seasonal" : "evergreen",
    estimatedEffort: item.estimatedEffort,
    status: "planned_for_review",
  }));

  const months = ["Month 1", "Month 2", "Month 3"].map((month, index) => ({
    month,
    cadence: "monthly",
    focus: index === 0 ? "Strengthen active draft cluster" : index === 1 ? "Build product/founder supporting content" : "Refresh and interlink approved drafts",
    plannedItems: weeks.slice(index * 2, index * 2 + 3).map((week) => week.title),
    filters: { priority: index === 0 ? "high" : "medium", seasonalRelevance: index === 0 ? "evergreen" : "mixed" },
  }));

  const clusters = [...new Set([...articles.map((article) => article.cluster), ...recommendations.map((item) => item.supportingCluster)])].filter(Boolean).sort();
  return {
    schemaVersion: 1,
    generatedAt: today,
    weekly: weeks,
    monthly: months,
    quarterlyRoadmap: [
      { quarter: "Q1", objective: "Approve and publish first pillar/supporting cluster", clusters: clusters.slice(0, 3), outputGoal: "1 pillar, 3 supporting articles, 1 refresh pass" },
      { quarter: "Q2", objective: "Expand product and founder authority coverage", clusters: clusters.slice(3, 6), outputGoal: "2 pillars, 6 supporting articles, refreshed metadata" },
      { quarter: "Q3", objective: "Use Search Console data once available", clusters, outputGoal: "Optimization backlog from live impressions/clicks/CTR/position" },
      { quarter: "Q4", objective: "Consolidate evergreen library and prepare annual refresh", clusters, outputGoal: "Content pruning, internal link audit, annual update roadmap" },
    ],
    filters: {
      categories: [...new Set(articles.map((article) => article.category))].sort(),
      clusters,
      priorities: ["high", "medium", "low"],
      seasonalRelevance: ["evergreen", "seasonal", "mixed"],
    },
  };
}

function inferCategoryFromCluster(cluster) {
  if (!cluster) return "Uncategorized";
  if (["AI", "SEO", "4SCRN"].includes(cluster)) return cluster;
  if (cluster.includes("Brand")) return "Personal Branding";
  if (cluster.includes("System")) return "Business Systems";
  return cluster;
}

function cleanForReports(articles) {
  return articles.map(({ content, ...article }) => article);
}

function run() {
  ensureDirs();
  const articles = loadArticles();
  const topicMap = buildTopicMap(articles);
  const searchConsole = loadSearchConsole();
  const editorialPlan = buildEditorialPlan(articles, topicMap, searchConsole);
  const refreshReport = buildRefreshReport(articles);
  const qualityReport = buildQualityReport(articles);
  const calendar = buildCalendar(articles, editorialPlan);
  const inventory = buildInventory(cleanForReports(articles));

  stableWriteJson("content-inventory.json", inventory);
  stableWriteJson("topic-map.json", topicMap);
  stableWriteJson("editorial-plan.json", editorialPlan);
  stableWriteJson("refresh-report.json", refreshReport);
  stableWriteJson("quality-report.json", qualityReport);
  stableWriteJson("publishing-calendar.json", calendar);

  console.log("Editorial Intelligence reports generated");
  console.log(`articles=${articles.length}`);
  console.log(`reports=${["content-inventory.json", "topic-map.json", "editorial-plan.json", "refresh-report.json", "quality-report.json", "publishing-calendar.json"].join(",")}`);
  console.log(`search_console=${searchConsole.status}`);
}

run();
