import fs from "node:fs";
import path from "node:path";
import { getConversationProfile, getFounderDNASummary } from "./founder-dna-profile.js";
import { getFounderMemorySummary } from "./founder-memory-engine.js";
import { getVaultSummary } from "./founder-intelligence-vault.js";
import { getHermesFounderAssistantSummary, showRecentIdeas } from "./hermes-founder-assistant.js";
import { getResearchIntelligenceSummary } from "./research-intelligence-engine.js";
import { getNewsIntelligenceSummary } from "./news-intelligence-engine.js";
import { getWeeklyObjectiveSummary } from "./weekly-founder-objective-system.js";
import { getDraftGenerationSummary } from "./draft-generation-engine.js";
import { getFounderReviewSummary } from "./founder-review-approval-system.js";
import { getPersonaOSGoogleIntelligence, GOOGLE_INTELLIGENCE_AWAITING } from "./personaos-google-intelligence.js";

export const MORNING_ROUTINE_PRIORITY_ORDER = Object.freeze([
  "founder_reviews_waiting",
  "weekly_objective",
  "draft_completion",
  "research_needing_review",
  "news_opportunities",
  "founder_memory_reminders",
]);

const SAFETY = Object.freeze({
  informationalOnly: true,
  privateByDefault: true,
  founderApprovalRequiredForProtectedActions: true,
  automaticPublishingPerformed: false,
  automaticDeploymentPerformed: false,
  automaticIndexingPerformed: false,
  automaticApprovalPerformed: false,
  liveWebRetrievalPerformed: false,
  automaticConversationCapturePerformed: false,
  privateNotesExposed: false,
  conversationBodiesExposed: false,
  credentialsExposed: false,
  draftBodiesExposed: false,
});

function clean(value) {
  return String(value ?? "").trim();
}

function plural(count, singular, pluralLabel = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralLabel}`;
}

function section(title, items) {
  const cleaned = items.map(clean).filter(Boolean);
  return cleaned.length ? { title, items: cleaned } : null;
}

function reportPath(...parts) {
  return path.join(process.cwd(), ...parts);
}

function readJsonIfExists(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function countPublishedArticles() {
  const publishedDir = reportPath("content", "articles", "published");
  try {
    return fs.readdirSync(publishedDir).filter((file) => /\.mdx?$/.test(file)).length;
  } catch {
    return 0;
  }
}

function getWebsiteStatus(google) {
  const sitemapRoute = fs.existsSync(reportPath("src", "app", "sitemap.ts"));
  return {
    publishedArticleCount: countPublishedArticles(),
    sitemapStatus: sitemapRoute ? "Sitemap healthy" : "Sitemap status unavailable",
    searchConsoleStatus: google.searchConsole.propertyStatus === GOOGLE_INTELLIGENCE_AWAITING ? GOOGLE_INTELLIGENCE_AWAITING : google.searchConsole.propertyStatus,
  };
}

function getPublishingStatus() {
  const readiness = readJsonIfExists(reportPath("content", "publishing", "publish-readiness.json"));
  return {
    status: readiness ? "Publishing readiness report available" : "Publishing readiness report unavailable",
    canPublish: readiness?.canPublish === true,
    automaticPublishingEnabled: false,
  };
}

function highestPriorityTask({ reviews, objectives, drafts, research, news, memory }) {
  if (reviews.dashboard.pendingReviews > 0) {
    const pending = reviews.pendingReviews?.[0] || reviews.recentReviews?.find((item) => item.currentStatus === "Pending");
    return {
      source: "founder_reviews_waiting",
      text: pending ? `Review ${pending.title}.` : "Review pending founder approval packages.",
    };
  }
  if (objectives.currentWeeklyObjective) {
    return {
      source: "weekly_objective",
      text: objectives.currentWeeklyObjective.title,
    };
  }
  const bestDraft = drafts.recentDrafts?.slice().sort((a, b) => (b.draftReadinessScore || 0) - (a.draftReadinessScore || 0))[0];
  if (bestDraft) {
    return {
      source: "draft_completion",
      text: `Finish ${bestDraft.title} (${bestDraft.draftReadinessScore}% ready).`,
    };
  }
  if (research.packagesRequiringReview > 0) {
    return {
      source: "research_needing_review",
      text: "Review research packages that still need verification.",
    };
  }
  if (news.highPriorityOpportunities?.length > 0) {
    return {
      source: "news_opportunities",
      text: `Review ${news.highPriorityOpportunities[0].title}.`,
    };
  }
  const reminder = memory.recentConversations?.[0];
  if (reminder) {
    return {
      source: "founder_memory_reminders",
      text: `Review recent memory: ${reminder.title}.`,
    };
  }
  return {
    source: "none",
    text: "Set this week's objective.",
  };
}

function projectItems(drafts, reviews, publishing) {
  const items = [];
  if (drafts.totalDrafts > 0) {
    const bestDraft = drafts.recentDrafts?.slice().sort((a, b) => (b.draftReadinessScore || 0) - (a.draftReadinessScore || 0))[0];
    if (bestDraft) items.push(`Draft readiness: ${bestDraft.title} is ${bestDraft.draftReadinessScore}% ready`);
    if (drafts.dashboard.draftsReadyForReview > 0) items.push(`${plural(drafts.dashboard.draftsReadyForReview, "draft")} ready for review`);
  }
  if (reviews.dashboard.pendingReviews > 0) items.push(`Pending reviews: ${reviews.dashboard.pendingReviews}`);
  if (items.length > 0 && publishing.status) items.push(`Publishing status: ${publishing.canPublish ? "Ready only after Founder approval" : publishing.status}`);
  return items;
}

function researchItems(research, news) {
  const items = [];
  if (research.verifiedPackages > 0) items.push(`Verified research: ${plural(research.verifiedPackages, "package")}`);
  if (research.packagesRequiringReview > 0) items.push(`Needs research review: ${plural(research.packagesRequiringReview, "package")}`);
  if (news.highPriorityOpportunities?.length > 0) items.push(`Important stored news: ${news.highPriorityOpportunities[0].title}`);
  if (research.totalResearchPackages > 0 || news.totalOpportunities > 0) items.push("No live retrieval");
  return items;
}

function founderItems(assistant, dna, ideas, vault) {
  const items = [];
  const recentIdeaCount = (ideas.totalProductIdeas || 0) + (ideas.totalBusinessIdeas || 0) + (ideas.totalArticleIdeas || 0);
  if (recentIdeaCount > 0) items.push(`Recent ideas: ${recentIdeaCount}`);
  const goals = [...(dna.longTermGoals || []), ...(vault.recentEntries || []).filter((item) => item.category === "founder_goal").map((item) => item.title)];
  if (goals.length > 0) items.push(`Active goals: ${goals.slice(0, 2).join(", ")}`);
  if (assistant.totalLessonsLearned > 0) items.push(`Lessons learned: ${assistant.totalLessonsLearned}`);
  if (dna.activeTopics?.length > 0) items.push(`Current focus areas: ${dna.activeTopics.slice(0, 3).join(", ")}`);
  return items;
}

function businessItems({ assistant, dna, research, news, objectives, drafts, reviews, website, google }) {
  const operational = [assistant.privateByDefault, dna.privateByDefault, research.privateByDefault, news.privateByDefault, objectives.privateByDefault, drafts.privateByDefault, reviews.privateByDefault].every(Boolean);
  const items = [];
  items.push(`System health: ${operational ? "Operational" : "Needs review"}`);
  const seoSignals = [];
  if (drafts.totalDrafts > 0) seoSignals.push(`${plural(drafts.totalDrafts, "draft")}`);
  if (research.totalResearchPackages > 0) seoSignals.push(`${plural(research.totalResearchPackages, "research package")}`);
  if (seoSignals.length > 0) items.push(`SEO summary: ${seoSignals.join(", ")}`);
  items.push(`Website status: ${plural(website.publishedArticleCount, "published article")}; ${website.sitemapStatus}; Search Console: ${website.searchConsoleStatus}`);
  if (google.searchConsole.totalImpressions !== GOOGLE_INTELLIGENCE_AWAITING) {
    items.push(`Search Console: ${google.searchConsole.propertyStatus}`);
    items.push(`Impressions: ${google.searchConsole.totalImpressions.toLocaleString("en-US")}`);
    items.push(`Clicks: ${google.searchConsole.totalClicks.toLocaleString("en-US")}`);
    items.push(`Average Position: ${google.searchConsole.averagePosition}`);
  } else {
    items.push(`Search Console: ${GOOGLE_INTELLIGENCE_AWAITING}`);
  }
  if (google.analytics.users !== GOOGLE_INTELLIGENCE_AWAITING) {
    items.push(`Analytics: ${google.analytics.users.toLocaleString("en-US")} users this week`);
  }
  return items;
}

export function getFounderMorningRoutine(input = {}) {
  const date = clean(input.date) || new Date().toISOString().slice(0, 10);
  const conversationProfile = getConversationProfile();
  const dna = getFounderDNASummary();
  const assistant = getHermesFounderAssistantSummary(5);
  const memory = getFounderMemorySummary(5);
  const vault = getVaultSummary(5);
  const ideas = showRecentIdeas(5);
  const research = getResearchIntelligenceSummary(5);
  const news = getNewsIntelligenceSummary(5);
  const objectives = getWeeklyObjectiveSummary(date, 5);
  const drafts = getDraftGenerationSummary(5);
  const reviews = getFounderReviewSummary(5);
  const google = getPersonaOSGoogleIntelligence({ date });
  const publishing = getPublishingStatus();
  const website = getWebsiteStatus(google);
  const recommended = highestPriorityTask({ reviews, objectives, drafts, research, news, memory });

  const focusItems = [];
  if (objectives.currentWeeklyObjective) focusItems.push(objectives.currentWeeklyObjective.title);
  if (recommended.text) focusItems.push(`Highest-priority task: ${recommended.text}`);

  const sections = [
    section("Today's Focus", focusItems),
    section("Projects", projectItems(drafts, reviews, publishing)),
    section("Research", researchItems(research, news)),
    section("Founder", founderItems(assistant, dna, ideas, vault)),
    section("Business", businessItems({ assistant, dna, research, news, objectives, drafts, reviews, website, google })),
    section("Suggested Next Action", [recommended.text]),
  ].filter(Boolean);

  return {
    kind: "founder_morning_routine",
    date,
    founderName: clean(conversationProfile.founderName) || "Founder",
    priorityOrder: [...MORNING_ROUTINE_PRIORITY_ORDER],
    prioritySource: recommended.source,
    suggestedNextAction: recommended,
    sections,
    data: {
      summaries: {
        assistant,
        dna,
        memory,
        vault,
        research,
        news,
        objectives,
        drafts,
        reviews,
        publishing,
        website,
        google,
      },
    },
    safety: { ...SAFETY },
  };
}

export function formatFounderMorningRoutineForIMessage(brief) {
  const lines = [`Good morning, ${brief.founderName || "Founder"}.`];
  for (const section of brief.sections || []) {
    lines.push("", section.title);
    for (const item of section.items || []) lines.push(`• ${item}`);
  }
  return lines.join("\n").slice(0, 1600);
}
