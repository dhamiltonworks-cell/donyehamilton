"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { ArticleSummary } from "@/lib/articles";

function formatArticleDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

type ArticlesIndexProps = {
  articles: ArticleSummary[];
  featuredArticles: ArticleSummary[];
  categories: string[];
};

function ArticleCard({ article, featured = false }: { article: ArticleSummary; featured?: boolean }) {
  return (
    <Link
      href={article.url}
      className={`premium-card group block rounded-[2rem] p-6 transition duration-300 hover:-translate-y-1 hover:border-cyan-300/30 ${
        featured ? "lg:grid lg:grid-cols-[0.45fr_0.55fr] lg:gap-8 lg:p-8" : ""
      }`}
    >
      <div className="relative flex min-h-52 items-end overflow-hidden rounded-[1.5rem] border border-white/10 bg-gradient-to-br from-cyan-300/15 via-indigo-400/10 to-white/[0.03] p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">
            {article.category}
          </p>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            {article.readingTime}
          </p>
        </div>
      </div>
      <div className={`${featured ? "mt-6 lg:mt-0" : "mt-6"}`}>
        <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-slate-500">
          <span>{formatArticleDate(article.date)}</span>
          {article.updated !== article.date ? <span>Updated {formatArticleDate(article.updated)}</span> : null}
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-[-0.04em] text-white transition group-hover:text-cyan-100 sm:text-3xl">
          {article.title}
        </h2>
        <p className="mt-4 leading-7 text-slate-400">{article.description}</p>
        <div className="mt-6 flex flex-wrap gap-2">
          {article.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-xs text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>
    </Link>
  );
}

export function ArticlesIndex({ articles, featuredArticles, categories }: ArticlesIndexProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  const filteredArticles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return articles.filter((article) => {
      const matchesCategory = category === "All" || article.category === category;
      const searchable = [article.title, article.description, article.category, article.cluster, ...article.tags, ...article.keywords]
        .join(" ")
        .toLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [articles, category, query]);

  const primaryFeatured = featuredArticles[0] ?? articles[0];
  const newestArticles = filteredArticles.filter((article) => article.slug !== primaryFeatured?.slug);

  return (
    <main className="min-h-screen px-5 py-8 sm:px-6 lg:px-8">
      <div className="noise-overlay pointer-events-none fixed inset-0 opacity-[0.035]" />
      <section className="mx-auto max-w-7xl pt-10 sm:pt-16">
        <Link href="/" className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 transition hover:text-cyan-200">
          Back to DonyeHamilton.com
        </Link>
        <div className="mt-10 grid gap-10 lg:grid-cols-[0.62fr_0.38fr] lg:items-end">
          <div>
            <p className="eyebrow">Articles by Donye Hamilton</p>
            <h1 className="mt-5 max-w-4xl text-5xl font-semibold tracking-[-0.065em] text-white sm:text-7xl">
              Original writing on AI, founder systems, 4SCRN, and personal branding.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-400">
              Articles from Donye Hamilton on entrepreneurship, practical technology, building trust online, and the systems behind stronger founder-led companies.
            </p>
          </div>
          <div className="premium-card rounded-[2rem] p-5">
            <label htmlFor="article-search" className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
              Search
            </label>
            <input
              id="article-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search articles, tags, keywords..."
              className="mt-3 w-full rounded-2xl border border-white/10 bg-black/25 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"
            />
            <div className="mt-5 flex flex-wrap gap-2">
              {["All", ...categories].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={`rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-[0.16em] transition ${
                    category === item
                      ? "border-cyan-300/60 bg-cyan-300/10 text-cyan-100"
                      : "border-white/10 bg-white/[0.035] text-slate-400 hover:border-white/20 hover:text-white"
                  }`}
                >
                  Category {item}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">Featured article</h2>
          <span className="text-sm text-slate-500">{articles.length} total articles</span>
        </div>
        {primaryFeatured ? (
          <ArticleCard article={primaryFeatured} featured />
        ) : (
          <div className="premium-card rounded-[2rem] p-8 text-center">
            <h2 className="text-3xl font-semibold tracking-[-0.04em] text-white">Publishing engine ready.</h2>
            <p className="mx-auto mt-4 max-w-2xl leading-7 text-slate-400">
              Hermes can now publish approved MDX files from content/articles/published. Drafts stay in content/articles/drafts until founder approval.
            </p>
          </div>
        )}
      </section>

      <section className="mx-auto mt-12 max-w-7xl pb-20">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.24em] text-cyan-200">Newest articles</h2>
          <span className="text-sm text-slate-500">Pagination ready for future volume</span>
        </div>
        {newestArticles.length ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {newestArticles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        ) : (
          <div className="rounded-[2rem] border border-dashed border-white/12 bg-white/[0.025] p-8 text-center text-slate-500">
            No matching articles yet. The platform is ready for hundreds of future posts.
          </div>
        )}
      </section>
    </main>
  );
}
