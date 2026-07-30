import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ComponentPropsWithoutRef } from "react";
import { MDXRemote } from "next-mdx-remote/rsc";
import {
  articleMetadata,
  articleToJsonLd,
  breadcrumbJsonLd,
  faqJsonLd,
  formatArticleDate,
  getAdjacentArticles,
  getAllArticles,
  getArticleBySlug,
  getRelatedArticles,
} from "@/lib/articles";

export function generateStaticParams() {
  return getAllArticles().map((article) => ({ slug: article.slug }));
}

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return {
      title: "Article not found",
    };
  }

  return articleMetadata(article);
}

function contentId(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const mdxComponents = {
  h2: ({ children, ...props }: ComponentPropsWithoutRef<"h2">) => {
    const title = String(children ?? "");
    return (
      <h2 {...props} id={contentId(title)} className="scroll-mt-28 pt-10 text-3xl font-semibold tracking-[-0.045em] text-white">
        {children}
      </h2>
    );
  },
  h3: ({ children, ...props }: ComponentPropsWithoutRef<"h3">) => {
    const title = String(children ?? "");
    return (
      <h3 {...props} id={contentId(title)} className="scroll-mt-28 pt-8 text-2xl font-semibold tracking-[-0.035em] text-white">
        {children}
      </h3>
    );
  },
  p: (props: ComponentPropsWithoutRef<"p">) => <p {...props} className="text-lg leading-9 text-slate-300" />,
  a: (props: ComponentPropsWithoutRef<"a">) => (
    <a {...props} className="text-cyan-200 underline decoration-cyan-300/30 underline-offset-4 transition hover:text-cyan-100" />
  ),
  ul: (props: ComponentPropsWithoutRef<"ul">) => <ul {...props} className="my-7 space-y-3 pl-6 text-slate-300 marker:text-cyan-300" />,
  ol: (props: ComponentPropsWithoutRef<"ol">) => <ol {...props} className="my-7 list-decimal space-y-3 pl-6 text-slate-300 marker:text-cyan-300" />,
  li: (props: ComponentPropsWithoutRef<"li">) => <li {...props} className="leading-8" />,
  blockquote: (props: ComponentPropsWithoutRef<"blockquote">) => (
    <blockquote {...props} className="my-8 border-l-2 border-cyan-300/60 pl-6 text-xl leading-9 text-cyan-50" />
  ),
  code: (props: ComponentPropsWithoutRef<"code">) => <code {...props} className="rounded-md border border-white/10 bg-black/30 px-1.5 py-1 text-sm text-cyan-100" />,
  pre: (props: ComponentPropsWithoutRef<"pre">) => <pre {...props} className="my-8 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-5 text-sm leading-7 text-slate-200" />,
  table: (props: ComponentPropsWithoutRef<"table">) => (
    <div className="my-8 overflow-x-auto">
      <table {...props} className="w-full border-collapse text-left text-sm text-slate-300" />
    </div>
  ),
  th: (props: ComponentPropsWithoutRef<"th">) => <th {...props} className="border-b border-white/10 px-4 py-3 font-semibold text-white" />,
  td: (props: ComponentPropsWithoutRef<"td">) => <td {...props} className="border-b border-white/10 px-4 py-3" />,
};

function SmallArticleLink({ href, label, title }: { href: string; label: string; title: string }) {
  return (
    <Link href={href} className="premium-card block rounded-[1.5rem] p-5 transition hover:-translate-y-1 hover:border-cyan-300/30">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">{label}</p>
      <p className="mt-3 font-semibold leading-6 text-white">{title}</p>
    </Link>
  );
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) notFound();

  const related = getRelatedArticles(article);
  const adjacent = getAdjacentArticles(article.slug);
  const schemas = [articleToJsonLd(article), breadcrumbJsonLd(article), faqJsonLd(article)].filter(Boolean);

  return (
    <main className="min-h-screen px-5 py-8 sm:px-6 lg:px-8">
      <div className="noise-overlay pointer-events-none fixed inset-0 opacity-[0.035]" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schemas).replace(/</g, "\\u003c"),
        }}
      />

      <article className="mx-auto max-w-7xl pb-20 pt-8 sm:pt-14">
        <Link href="/articles" className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500 transition hover:text-cyan-200">
          Back to Articles
        </Link>

        <header className="mt-10 grid gap-10 lg:grid-cols-[0.7fr_0.3fr] lg:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
              <span>{article.category}</span>
              <span className="text-slate-600">/</span>
              <span>{article.readingTime}</span>
            </div>
            <h1 className="mt-5 max-w-5xl text-5xl font-semibold tracking-[-0.065em] text-white sm:text-7xl">
              {article.title}
            </h1>
            <p className="mt-6 max-w-3xl text-xl leading-9 text-slate-400">{article.description}</p>
          </div>
          <div className="premium-card rounded-[2rem] p-6 text-sm leading-7 text-slate-400">
            <p><span className="text-slate-500">Author</span><br />{article.author}</p>
            <p className="mt-4"><span className="text-slate-500">Published date</span><br />{formatArticleDate(article.date)}</p>
            <p className="mt-4"><span className="text-slate-500">Updated date</span><br />{formatArticleDate(article.updated)}</p>
          </div>
        </header>

        <div className="mt-12 grid gap-10 lg:grid-cols-[0.25fr_0.75fr] lg:items-start">
          <aside className="lg:sticky lg:top-8">
            <div className="premium-card rounded-[2rem] p-6">
              <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200">Table of contents</h2>
              {article.tableOfContents.length ? (
                <nav className="mt-5 space-y-3 text-sm text-slate-400">
                  {article.tableOfContents.map((item) => (
                    <a key={item.id} href={`#${item.id}`} className={`block transition hover:text-white ${item.level === 3 ? "pl-4" : ""}`}>
                      {item.title}
                    </a>
                  ))}
                </nav>
              ) : (
                <p className="mt-4 text-sm leading-6 text-slate-500">Headings will appear here automatically when the MDX article includes them.</p>
              )}
              <div className="mt-8 border-t border-white/10 pt-6">
                <h2 className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200">Share</h2>
                <div className="mt-4 grid gap-2 text-sm text-slate-400">
                  <button type="button" className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-left transition hover:border-cyan-300/30 hover:text-white">
                    Copy link
                  </button>
                  <button type="button" className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-left transition hover:border-cyan-300/30 hover:text-white">
                    Share to X
                  </button>
                  <button type="button" className="rounded-full border border-white/10 bg-white/[0.035] px-4 py-2 text-left transition hover:border-cyan-300/30 hover:text-white">
                    Share to LinkedIn
                  </button>
                </div>
              </div>
            </div>
          </aside>

          <div className="premium-card rounded-[2.5rem] p-6 sm:p-10 lg:p-12">
            <div className="space-y-5">
              <MDXRemote source={article.content} components={mdxComponents} />
            </div>
          </div>
        </div>

        <section className="mt-12 grid gap-5 lg:grid-cols-3">
          {related.length ? (
            related.map((item) => (
              <SmallArticleLink key={item.slug} href={item.url} label="Related" title={item.title} />
            ))
          ) : (
            <div className="rounded-[1.5rem] border border-dashed border-white/12 bg-white/[0.025] p-6 text-sm leading-7 text-slate-500 lg:col-span-3">
              Related articles will appear automatically as the library grows.
            </div>
          )}
        </section>

        <nav className="mt-8 grid gap-5 md:grid-cols-2">
          {adjacent.previous ? <SmallArticleLink href={adjacent.previous.url} label="Previous" title={adjacent.previous.title} /> : <div />}
          {adjacent.next ? <SmallArticleLink href={adjacent.next.url} label="Next" title={adjacent.next.title} /> : <div />}
        </nav>
      </article>
    </main>
  );
}
