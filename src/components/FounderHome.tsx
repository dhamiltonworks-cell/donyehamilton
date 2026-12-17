"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import type { ArticleSummary } from "@/lib/articles";
import { navigation, siteConfig } from "@/lib/site";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0 },
};

const metrics = [
  { label: "Company", value: "Co-Founder of Abraxas" },
  { label: "Product", value: "Founder of 4SCRN" },
  { label: "Music", value: "Ty Spacely" },
  { label: "In Development", value: "GreenPrint" },
] as const;

const biographySections = [
  {
    eyebrow: "Early Life",
    title: "A quiet curiosity shaped by sports, music, business, and technology.",
    paragraphs: [
      "Donye Tyler Hamilton was born on April 14, 1994, in Dayton, Ohio, and grew up with three brothers and three sisters. Quiet by nature and curious by habit, he paid attention to how things worked and how they could be made better.",
      "Sports, music, business, and technology became different ways to study the same ideas: discipline, creativity, teamwork, problem solving, and the ability to connect with people.",
    ],
  },
  {
    eyebrow: "Athletics",
    title: "Competition taught structure before entrepreneurship had a name.",
    paragraphs: [
      "Throughout childhood and high school, Hamilton participated in baseball, football, basketball, and track before graduating from Fairborn High School in 2013. Athletics gave him an early education in preparation, resilience, and adapting under pressure.",
    ],
  },
  {
    eyebrow: "Music",
    title: "Independent music became an early lesson in brand building.",
    paragraphs: [
      "After high school, Hamilton pursued music professionally under the stage name Ty Spacely. He taught himself songwriting, recording, promotion, and performance before larger opportunities arrived.",
      "Through independent promotion and consistent work, he built an audience across Ohio and the Midwest, opened for Wiz Khalifa, and spent several years touring across the United States with rapper Mark Battles. Those years taught him how brands are built through consistency, trust, and memorable experiences.",
    ],
  },
  {
    eyebrow: "Business",
    title: "The founder path grew from studying markets and solving real problems.",
    paragraphs: [
      "While music remained part of his story, Hamilton continued studying investing, financial markets, business strategy, and emerging technology. He became increasingly drawn to a simple belief: lasting companies are built by solving practical problems with focus and persistence.",
      "In 2025, he co-founded Abraxas Innovations with business partner Derek Pethel. Early meetings in a local public library eventually grew into an office in downtown Dayton, reinforcing a lesson that still guides his work: keep learning, keep building, and keep moving forward.",
      "Abraxas Innovations now serves as the parent innovation company for current and future technology products, including 4SCRN, its publicly available desktop product, and GreenPrint, its funding-rate arbitrage technology in development.",
    ],
  },
  {
    eyebrow: "Technology",
    title: "4SCRN began with a simple question about modern attention.",
    paragraphs: [
      "The idea for 4SCRN came from a moment of everyday frustration. As a lifelong sports fan, Hamilton often found himself watching one game on a television, another on a laptop, another on a tablet, and another on his phone.",
      "Trying to follow everything at once meant switching between devices and missing important moments. Instead of accepting the friction, he asked: Why can't everything exist on one screen?",
      "That question became the foundation of 4SCRN, a productivity platform built to help people organize multiple websites, applications, and live content within a single workspace.",
    ],
    quote: "Why can't everything exist on one screen?",
  },
  {
    eyebrow: "Vision",
    title: "The long-term mission is practical technology that improves daily work.",
    paragraphs: [
      "What started as a sports solution revealed broader potential for traders, students, businesses, developers, creators, and anyone trying to manage information across screens.",
      "Today, Hamilton continues building through Abraxas Innovations while leading the development of 4SCRN with a long-term vision for productivity software across desktop, mobile, television, and future connected platforms. 4SCRN is the first step in a larger mission to build useful tools that help people work, learn, create, and connect with less friction.",
    ],
    quote: "Build practical technology that helps people focus on what matters.",
  },
] as const;

const philosophyPrinciples = [
  {
    title: "Solve real problems.",
    body: "The best products begin with honest friction. If a tool does not make life easier, faster, clearer, or more useful, it has not earned its place.",
  },
  {
    title: "Simplicity scales.",
    body: "Complexity can look impressive, but simplicity is what people trust. Products should feel clear from the first use and stronger over time.",
  },
  {
    title: "Save time, do not create work.",
    body: "Technology should reduce the mental load. The goal is to help people focus on what matters instead of managing the tools around the work.",
  },
  {
    title: "Never stop learning.",
    body: "Every chapter offers a lesson. Sports, music, business, and software all reward the same habit: stay curious and keep improving.",
  },
  {
    title: "Think in decades.",
    body: "Meaningful companies are built with patience. Short-term wins matter, but long-term value comes from discipline, consistency, and trust.",
  },
  {
    title: "Build with integrity.",
    body: "Trust compounds. The way a product is built, described, supported, and improved should match the promises made to the people using it.",
  },
  {
    title: "Create long-term value.",
    body: "The work should outlast the moment. Build foundations that can grow, serve people well, and make the next product better than the last.",
  },
] as const;

const timeline = [
  { year: "1994", title: "Born", body: "Born in Dayton, Ohio." },
  {
    year: "Athletics",
    title: "Sports Foundation",
    body: "Baseball, football, basketball, and track shaped discipline and competitiveness.",
  },
  {
    year: "Music",
    title: "Ty Spacely",
    body: "Built an independent music audience, opened for major artists, and toured nationally.",
  },
  {
    year: "Business",
    title: "Entrepreneurial Shift",
    body: "Studied markets, strategy, and company building through practical experience.",
  },
  {
    year: "Technology",
    title: "Product Builder",
    body: "Moved deeper into software, AI automation, and productivity-focused tools.",
  },
  {
    year: "Abraxas",
    title: "Co-Founder",
    body: "Co-founded Abraxas Innovations as the parent company for current and future technology products.",
  },
  {
    year: "4SCRN",
    title: "Founder",
    body: "Founded 4SCRN to simplify multi-screen workflows through one focused workspace.",
  },
  {
    year: "Future",
    title: "GreenPrint",
    body: "Developing funding-rate arbitrage technology at Abraxas Innovations.",
  },
] as const;

const umbrellaCompany = {
  title: "Abraxas Innovations",
  status: "Parent Innovation Company",
  description:
    "Technology company behind 4SCRN and GreenPrint, focused on practical software and financial technology research.",
  body: "Co-founded by Donyé Hamilton and Derek Pethel in 2025, Abraxas Innovations is the company behind 4SCRN and the development of GreenPrint.",
  tags: ["Software", "Productivity", "Financial Technology"],
} as const;

const ecosystemProjects = [
  {
    title: "4SCRN",
    status: "Available Now",
    summary:
      "A productivity platform for organizing multiple websites, applications, and live content in one workspace.",
    details:
      "4SCRN is the first active product in the Abraxas Innovations ecosystem and an expression of Hamilton's broader focus on reducing workflow friction. The platform is designed for sports fans, creators, students, traders, developers, and professionals who need more context visible at once.",
    tags: ["Productivity", "Desktop", "Workflows"],
  },
  {
    title: "GreenPrint",
    status: "In Development",
    summary:
      "Financial technology in development at Abraxas Innovations, led by Derek Pethel, to monitor cryptocurrency funding rates and evaluate hedged arbitrage opportunities.",
    details:
      "Derek Pethel originated GreenPrint and leads its financial research and technical development, while Donyé Hamilton supports marketing, advertising and business development. GreenPrint explores funding-rate arbitrage using spot assets and perpetual futures. The goal is to reduce directional market exposure while evaluating funding payments, fees, execution and risk. Funding rates can reverse and losses are possible. GreenPrint is not publicly available and no returns are guaranteed.",
    tags: ["Funding-Rate Arbitrage", "Financial Technology", "Research"],
  },
] as const;

function formatPublishedDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(new Date(`${value}T00:00:00`));
}

function ExpandableSection({
  id,
  eyebrow,
  title,
  summary,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  summary: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const contentId = `${id}-content`;

  return (
    <section id={id} className="mx-auto max-w-7xl px-5 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <motion.button
          type="button"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          whileHover={{ y: -2 }}
          onClick={() => setIsOpen((current) => !current)}
          aria-expanded={isOpen}
          aria-controls={contentId}
          className="premium-card focus-ring group w-full rounded-[2rem] px-6 py-8 text-center transition duration-300 sm:px-8 sm:py-10"
        >
          <span className="relative eyebrow">{eyebrow}</span>
          <span className="relative mx-auto mt-4 block max-w-3xl text-3xl font-semibold leading-tight tracking-[-0.045em] text-white sm:text-5xl">
            {title}
          </span>
          <span className="relative mx-auto mt-4 block max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
            {summary}
          </span>
          <span className="relative mx-auto mt-6 flex size-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.055] text-xl font-light text-slate-200 transition duration-300 group-hover:border-cyan-300/30 group-hover:text-cyan-200">
            <span aria-hidden="true">{isOpen ? "-" : "+"}</span>
            <span className="sr-only">
              {isOpen ? "Collapse section" : "Expand section"}
            </span>
          </span>
        </motion.button>
        <motion.div
          id={contentId}
          initial={false}
          animate={{
            height: isOpen ? "auto" : 0,
            opacity: isOpen ? 1 : 0,
          }}
          transition={{ duration: 0.42, ease: "easeInOut" }}
          aria-hidden={!isOpen}
          inert={!isOpen}
          className="overflow-hidden"
        >
          <div className="pt-6 sm:pt-8">{children}</div>
        </motion.div>
      </div>
    </section>
  );
}

function Button({
  children,
  href,
  variant = "primary",
}: {
  children: ReactNode;
  href: string;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const styles = {
    primary:
      "bg-white text-slate-950 shadow-[0_18px_56px_rgba(255,255,255,0.16)] hover:bg-cyan-100",
    secondary:
      "border border-white/15 bg-white/8 text-white shadow-[0_16px_44px_rgba(0,0,0,0.18)] hover:border-white/30 hover:bg-white/12",
    ghost:
      "border border-transparent bg-transparent text-slate-300 hover:text-white",
  };
  const isExternal = href.startsWith("http");

  return (
    <motion.a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noreferrer" : undefined}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      className={`focus-ring inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-semibold transition duration-300 sm:h-[3.25rem] sm:px-7 ${styles[variant]}`}
    >
      {children}
      <span aria-hidden="true" className="ml-2">
        &rarr;
      </span>
    </motion.a>
  );
}

function Navbar() {
  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className="fixed left-0 right-0 top-0 z-50 border-b border-white/8 bg-[#05060a]/76 px-4 py-3 backdrop-blur-2xl sm:py-4"
    >
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-7xl items-center justify-center gap-4"
      >
        <div className="hidden items-center gap-4 text-sm text-slate-300 xl:flex xl:gap-6">
          {navigation.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="focus-ring relative rounded-full transition hover:text-white after:absolute after:-bottom-1 after:left-0 after:h-px after:w-0 after:bg-cyan-300 after:transition-all hover:after:w-full"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>
      <nav
        aria-label="Mobile section navigation"
        className="mx-auto mt-3 flex max-w-7xl gap-2 overflow-x-auto pb-1 text-xs text-slate-300 xl:hidden"
      >
        {navigation.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="focus-ring shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-3 py-2"
          >
            {item.label}
          </a>
        ))}
      </nav>
    </motion.header>
  );
}

function HeroVisual() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
      className="relative min-h-[32rem] lg:min-h-[38rem]"
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : { scale: [1, 1.04, 1], opacity: [0.18, 0.28, 0.18] }
        }
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-4 rounded-full bg-cyan-300/18 blur-3xl"
      />
      <div
        role="img"
        aria-label="Professional photo placeholder for Donye Hamilton."
        className="premium-card relative mx-auto flex min-h-[32rem] max-w-lg flex-col justify-between rounded-[2.25rem] p-5 sm:p-6 lg:min-h-[38rem]"
      >
        <div className="subtle-grid absolute inset-0 opacity-30" />
        <div className="absolute inset-x-8 top-8 h-56 rounded-full bg-gradient-to-br from-white/15 via-cyan-300/12 to-indigo-400/10 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">
            Founder / Builder
          </span>
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-cyan-300 shadow-[0_0_24px_rgba(103,232,249,0.85)]"
          />
        </div>
        <div className="relative mx-auto mt-10 flex size-64 items-center justify-center rounded-[2.25rem] border border-white/12 bg-gradient-to-br from-white/14 to-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] sm:size-72">
          <div className="absolute inset-6 rounded-[1.8rem] border border-cyan-300/10" />
          <div className="absolute -inset-3 rounded-[2.6rem] border border-white/[0.06]" />
          <div className="flex size-44 items-center justify-center rounded-full border border-white/12 bg-black/35 text-center text-sm uppercase tracking-[0.24em] text-slate-400 sm:size-48">
            Photo
            <br />
            Placeholder
          </div>
        </div>
        <div className="relative rounded-[1.5rem] border border-white/10 bg-black/40 p-5 backdrop-blur-xl sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
            Official Profile
          </p>
          <h1 className="text-xl font-semibold tracking-[-0.03em] text-white">
            Donyé Hamilton
          </h1>
          <p className="mt-2 text-sm text-slate-300">Donye Tyler Hamilton · Also known as Ty Spacely</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            Founder of 4SCRN, co-founder of Abraxas Innovations and the recording artist known as Ty Spacely. Now building practical software and supporting GreenPrint, a funding-rate arbitrage technology project led by his business partner Derek Pethel.
          </p>
        </div>
      </div>
    </motion.div>
  );
}

function ProfileHero() {
  return (
    <section
      id="home"
      className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center px-5 pb-16 pt-44 text-center sm:px-6 lg:px-8 lg:pb-20 lg:pt-36"
    >
      <div className="pointer-events-none absolute left-1/2 top-24 z-[-1] h-[34rem] w-[70rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(103,232,249,0.14),rgba(99,102,241,0.09)_38%,transparent_68%)] blur-3xl" />
      <HeroVisual />
      <dl className="mt-10 grid w-full max-w-4xl gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric, index) => (
          <motion.div
            key={metric.value}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.18 + index * 0.06, duration: 0.5 }}
            className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 shadow-[0_16px_42px_rgba(0,0,0,0.18)]"
          >
            <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-slate-500">
              {metric.label}
            </dt>
            <dd className="mt-2 text-sm font-semibold text-slate-100">
              {metric.value}
            </dd>
          </motion.div>
        ))}
      </dl>
      <div className="mt-5 flex flex-wrap justify-center gap-4 text-sm text-cyan-200">
        <Link className="hover:underline" href="/articles/ty-spacely-to-4scrn">From Ty Spacely to 4SCRN</Link>
        <a className="hover:underline" href="https://4scrn.com">Try 4SCRN free on desktop</a>
      </div>
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button href="#about">Explore The Story</Button>
        <Button href="/articles/who-is-donye-hamilton" variant="secondary">Founder Profile</Button>
        <Button href="#contact" variant="secondary">
          Contact
        </Button>
      </div>
    </section>
  );
}

function AboutSection() {
  return (
    <ExpandableSection
      id="about"
      eyebrow="About"
      title="The story behind the builder."
      summary="From music as Ty Spacely to founding 4SCRN and developing GreenPrint at Abraxas Innovations, Donyé Hamilton brings creativity and entrepreneurship together."
    >
      <div className="mx-auto max-w-4xl">
        <div className="mb-6 rounded-[1.75rem] border border-white/10 bg-white/[0.035] p-6 text-center">
          <p className="mx-auto max-w-2xl text-sm leading-7 text-slate-400">
            From sports and music to business and technology, the throughline is
            consistent: learn the system, find the friction, and build something
            better.
          </p>
        </div>
        <div className="space-y-4">
          {biographySections.map((section, index) => (
            <motion.article
              key={section.title}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: index * 0.05, duration: 0.65 }}
              className="premium-card rounded-[2rem] p-6 sm:p-8"
            >
              <div className="relative grid gap-6 sm:grid-cols-[5rem_1fr]">
                <div>
                  <div className="flex size-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-sm font-semibold text-cyan-300">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                </div>
                <div>
                  <p className="eyebrow">{section.eyebrow}</p>
                  <h3 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-white sm:text-3xl">
                    {section.title}
                  </h3>
                  <div className="mt-5 space-y-4 text-base leading-8 text-slate-400 sm:text-lg">
                    {section.paragraphs.map((paragraph) => (
                      <p key={paragraph}>{paragraph}</p>
                    ))}
                  </div>
                  {"quote" in section ? (
                    <blockquote className="mt-7 rounded-[1.5rem] border border-cyan-300/18 bg-cyan-300/[0.06] p-5 text-xl font-semibold leading-8 tracking-[-0.035em] text-white sm:text-2xl">
                      &ldquo;{section.quote}&rdquo;
                    </blockquote>
                  ) : null}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </ExpandableSection>
  );
}

function SectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto h-px max-w-7xl bg-gradient-to-r from-transparent via-white/10 to-transparent"
    />
  );
}

function PhilosophySection() {
  return (
    <ExpandableSection
      id="philosophy"
      eyebrow="My Philosophy"
      title="Build things that earn trust over time."
      summary="A practical standard for building useful products, durable companies, and a body of work that can grow for decades."
    >
      <div className="mx-auto grid max-w-4xl gap-4">
          {philosophyPrinciples.map((principle, index) => (
            <motion.article
              key={principle.title}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-80px" }}
              transition={{ delay: index * 0.045, duration: 0.55 }}
              whileHover={{ y: -3 }}
              className="premium-card rounded-[1.75rem] p-6 transition duration-300 sm:p-7"
            >
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.055] text-sm font-semibold text-cyan-300">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="text-2xl font-semibold tracking-[-0.035em] text-white">
                    {principle.title}
                  </h3>
                  <p className="mt-3 text-base leading-7 text-slate-400">
                    {principle.body}
                  </p>
                </div>
              </div>
            </motion.article>
          ))}
      </div>
    </ExpandableSection>
  );
}

function TimelineSection() {
  return (
    <ExpandableSection
      id="founder"
      eyebrow="Founder Timeline"
      title="A founder journey built across disciplines."
      summary="Each chapter contributed a different skill: discipline from sports, storytelling from music, resilience from business, and leverage from technology."
    >
      <div className="relative mx-auto max-w-5xl">
        <div className="absolute left-4 top-4 h-[calc(100%-2rem)] w-px bg-gradient-to-b from-cyan-300 via-white/20 to-transparent sm:left-1/2" />
        {timeline.map((item, index) => (
          <motion.div
            key={`${item.year}-${item.title}`}
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-120px" }}
            transition={{ delay: index * 0.06, duration: 0.6 }}
            className={`relative mb-8 grid gap-6 pl-12 sm:grid-cols-2 sm:pl-0 ${
              index % 2 === 0 ? "sm:pr-10" : "sm:pl-10 sm:[&>article]:col-start-2"
            }`}
          >
            <span
              aria-hidden="true"
              className="absolute left-[0.55rem] top-8 flex size-4 items-center justify-center rounded-full border border-cyan-300/30 bg-[#05060a] shadow-[0_0_24px_rgba(103,232,249,0.55)] sm:left-1/2 sm:-translate-x-1/2"
            >
              <span className="size-1.5 rounded-full bg-cyan-300" />
            </span>
            <motion.article
              whileHover={{ y: -3 }}
              className="premium-card rounded-[1.75rem] p-6"
            >
              <div className="relative flex items-start justify-between gap-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
                    Chapter {String(index + 1).padStart(2, "0")}
                  </p>
                  <p className="mt-2 text-sm font-semibold uppercase tracking-[0.18em] text-slate-500">
                    {item.year}
                  </p>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400">
                  Milestone
                </span>
              </div>
              <h3 className="relative mt-5 text-2xl font-semibold tracking-[-0.03em] text-white">
                {item.title}
              </h3>
              <p className="relative mt-3 leading-7 text-slate-400">{item.body}</p>
            </motion.article>
          </motion.div>
        ))}
      </div>
    </ExpandableSection>
  );
}

function AbraxasSection() {
  return (
    <ExpandableSection
      id="abraxas"
      eyebrow="Abraxas Innovations"
      title="The parent innovation company for current and future products."
      summary="Co-founded by Donyé Hamilton and Derek Pethel, Abraxas Innovations is behind 4SCRN and GreenPrint, a funding-rate arbitrage project in development."
    >
      <div className="premium-card mx-auto max-w-5xl rounded-[2rem] p-7 text-center sm:p-8">
        <div className="relative mx-auto max-w-3xl">
          <p className="eyebrow">{umbrellaCompany.status}</p>
          <h3 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-white sm:text-5xl">
            {umbrellaCompany.title}
          </h3>
          <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            {umbrellaCompany.description}
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-500">
            Abraxas Innovations provides a focused home for building, organizing,
            and expanding current and future technology products.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {["4SCRN — Available now", "GreenPrint — In development"].map((item) => (
              <div
                key={item}
                className="rounded-2xl border border-white/10 bg-black/25 px-4 py-4 text-sm font-semibold text-slate-200"
              >
                {item}
              </div>
            ))}
          </div>
        </div>
      </div>
    </ExpandableSection>
  );
}

function FourScrnSection() {
  return (
    <ExpandableSection
      id="4scrn"
      eyebrow="4SCRN"
      title="Your space. Your workflow. All in one."
      summary="A focused desktop productivity platform built to help users manage websites, applications, and workflows from a single workspace."
    >
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="premium-card rounded-[2.25rem] p-3 sm:p-4"
        >
          <video
            src="/videos/4scrn-promo.mp4"
            controls
            preload="metadata"
            playsInline
            className="relative aspect-video w-full rounded-[1.75rem] border border-white/10 bg-black object-cover shadow-[0_24px_80px_rgba(0,0,0,0.36)]"
            aria-label="4SCRN promotional video showing the desktop productivity platform."
          />
        </motion.div>
        <div className="text-center lg:text-left">
          <p className="eyebrow">Desktop Productivity</p>
          <h3 className="mt-4 text-4xl font-semibold leading-tight tracking-[-0.05em] text-white sm:text-5xl">
            Your space. Your workflow. All in one.
          </h3>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-slate-400 lg:mx-0">
            4SCRN is a desktop productivity platform designed to help users
            organize, manage, and focus on multiple websites and applications
            from a single workspace.
          </p>
          <div className="mt-7">
            <motion.a
              href="https://4scrn.com"
              target="_blank"
              rel="noreferrer"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="focus-ring inline-flex h-12 items-center justify-center rounded-2xl border border-cyan-300/24 bg-cyan-300/[0.08] px-5 text-sm font-semibold text-cyan-100 shadow-[0_18px_56px_rgba(103,232,249,0.08)] transition hover:border-cyan-300/45 hover:bg-cyan-300/[0.12]"
            >
              Download 4SCRN
              <span aria-hidden="true" className="ml-2">
                &rarr;
              </span>
            </motion.a>
          </div>
        </div>
      </div>
    </ExpandableSection>
  );
}

function ProjectsSection() {
  const [activeProject, setActiveProject] = useState<string>(
    ecosystemProjects[0].title,
  );

  return (
    <ExpandableSection
      id="projects"
      eyebrow="Projects"
      title="What we are building at Abraxas Innovations."
      summary="4SCRN is available on desktop today. GreenPrint is in development, exploring funding-rate arbitrage across digital asset markets."
    >
      <div className="mx-auto max-w-5xl">
        <motion.article
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="premium-card rounded-[2rem] p-7 text-center sm:p-8"
        >
          <div className="relative mx-auto max-w-3xl">
            <p className="eyebrow">{umbrellaCompany.status}</p>
            <h3 className="mt-4 text-4xl font-semibold tracking-[-0.05em] text-white sm:text-5xl">
              {umbrellaCompany.title}
            </h3>
            <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              {umbrellaCompany.description}
            </p>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-500">
              {umbrellaCompany.body}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {umbrellaCompany.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-xs text-slate-400"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </motion.article>

        <div className="mx-auto my-6 h-10 w-px bg-gradient-to-b from-cyan-300/45 to-white/10" />
        <p className="mb-5 text-center text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">
          Developed under the Abraxas Innovations ecosystem
        </p>

        <div className="grid gap-5 lg:grid-cols-2">
        {ecosystemProjects.map((project, index) => {
          const expanded = activeProject === project.title;
          const detailsId = `project-details-${project.title
            .toLowerCase()
            .replace(/\s+/g, "-")}`;

          return (
            <motion.article
              key={project.title}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              transition={{ delay: index * 0.08, duration: 0.6 }}
              whileHover={{ y: -4 }}
              className={`premium-card rounded-[1.75rem] p-6 transition duration-300 ${
                expanded ? "border-cyan-300/28" : ""
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveProject(project.title)}
                aria-expanded={expanded}
                aria-controls={detailsId}
                className="focus-ring relative w-full rounded-2xl text-left"
              >
                <span className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
                    {project.status}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sm text-slate-300"
                  >
                    {expanded ? "-" : "+"}
                  </span>
                </span>
                <span className="mt-6 block text-3xl font-semibold tracking-[-0.045em] text-white">
                  {project.title}
                </span>
                <span className="mt-4 block leading-7 text-slate-400">
                  {project.summary}
                </span>
                <span className="mt-6 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/10 bg-black/25 px-3 py-1 text-xs text-slate-400"
                    >
                      {tag}
                    </span>
                  ))}
                </span>
              </button>
              <AnimatePresence initial={false}>
                {expanded ? (
                  <motion.div
                    id={detailsId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <p className="relative mt-6 border-t border-white/10 pt-5 text-sm leading-7 text-slate-300">
                      {project.details}
                    </p>
                    {project.title === "GreenPrint" ? (
                      <Link href="/articles/greenprint-funding-rate-arbitrage" className="relative mt-5 inline-block text-sm font-semibold text-cyan-200 hover:underline">
                        Read the GreenPrint founder story
                      </Link>
                    ) : (
                      <div className="relative mt-5 rounded-2xl border border-white/10 bg-black/25 p-4 text-xs uppercase tracking-[0.18em] text-slate-500">
                        Expansion-ready company module
                      </div>
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </motion.article>
          );
        })}
        </div>
      </div>
    </ExpandableSection>
  );
}

function ArticlesSection({ articles }: { articles: ArticleSummary[] }) {
  return (
    <ExpandableSection
      id="articles"
      eyebrow="Articles"
      title="Original writing connected to the publishing engine."
      summary="Founder-approved articles appear here automatically after they move from drafts to published."
    >
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[0.42fr_0.58fr] lg:items-start">
        <div className="text-center lg:text-left">
          <p className="mx-auto max-w-md text-base leading-7 text-slate-400 lg:mx-0">
            This section reads from the approved publishing directory, so every
            future published article can appear here without changing the
            homepage code.
          </p>
        </div>
        <div className="premium-card rounded-[2rem] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <h3 className="text-2xl font-semibold tracking-[-0.035em]">
                Published Articles
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Pulled automatically from content/articles/published.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400">
              {articles.length} Live
            </span>
          </div>
          {articles.length ? (
            <div className="relative mt-6 grid gap-4">
              {articles.map((article) => (
                <Link
                  key={article.slug}
                  href={article.url}
                  className="group rounded-[1.5rem] border border-white/10 bg-black/25 p-5 text-left transition duration-300 hover:-translate-y-1 hover:border-cyan-300/30 hover:bg-white/[0.04]"
                >
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <span>{article.category}</span>
                    {article.date ? <span>{formatPublishedDate(article.date)}</span> : null}
                  </div>
                  <h4 className="mt-4 text-2xl font-semibold tracking-[-0.035em] text-white transition group-hover:text-cyan-100">
                    {article.title}
                  </h4>
                  {article.description ? (
                    <p className="mt-3 text-sm leading-6 text-slate-500">
                      {article.description}
                    </p>
                  ) : null}
                  <span className="mt-5 inline-flex text-sm font-semibold text-cyan-200">
                    Read article <span aria-hidden="true" className="ml-2">&rarr;</span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="relative mt-8 min-h-48 rounded-[1.5rem] border border-dashed border-white/14 bg-white/[0.025] p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                No published articles yet
              </p>
              <p className="mt-8 text-lg font-semibold text-white">
                The publishing engine is ready.
              </p>
              <p className="mt-3 text-sm leading-6 text-slate-500">
                Founder-approved MDX files will appear here automatically after
                they move into content/articles/published.
              </p>
            </div>
          )}
        </div>
      </div>
    </ExpandableSection>
  );
}

function ContactSection() {
  return (
    <ExpandableSection
      id="contact"
      eyebrow="Contact"
      title="Reach out about technology, press, or future opportunities."
      summary="A simple professional contact area for thoughtful inquiries, future press, and company-related conversations."
    >
      <div className="premium-card mx-auto max-w-5xl rounded-[2.5rem] p-6 sm:p-10 lg:p-12">
        <div className="grid gap-10 lg:grid-cols-[0.46fr_0.54fr] lg:items-start">
          <div className="text-center lg:text-left">
            <p className="mt-5 leading-8 text-slate-400">
              Use this form for professional inquiries. Social links and a press
              kit can be added here as the public presence expands.
            </p>
            <div className="relative mt-8 rounded-[1.5rem] border border-white/10 bg-black/25 p-5">
              <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                Future Social Links
              </p>
              <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
                <span>GitHub</span>
                <span>LinkedIn</span>
                <span>Press Kit</span>
              </div>
            </div>
          </div>
          <form
            action={`mailto:${siteConfig.email}`}
            method="post"
            encType="text/plain"
            className="relative grid gap-4 rounded-[2rem] border border-white/10 bg-black/25 p-4 sm:p-6"
          >
            <label className="grid gap-2 text-sm font-semibold text-slate-300">
              Name
              <input
                name="name"
                required
                autoComplete="name"
                className="focus-ring h-[3.25rem] rounded-2xl border border-white/10 bg-white/[0.035] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/45"
                placeholder="Your name"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-300">
              Email
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                className="focus-ring h-[3.25rem] rounded-2xl border border-white/10 bg-white/[0.035] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/45"
                placeholder="your@email.com"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-slate-300">
              Message
              <textarea
                name="message"
                required
                rows={6}
                className="focus-ring resize-none rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/45"
                placeholder="Tell me what you would like to discuss."
              />
            </label>
            <motion.button
              type="submit"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              className="focus-ring h-[3.25rem] rounded-2xl bg-white px-5 text-sm font-semibold text-slate-950 shadow-[0_18px_56px_rgba(255,255,255,0.14)] transition hover:bg-cyan-100"
            >
              Send Message
            </motion.button>
            <p className="text-center text-xs leading-5 text-slate-500">
              This opens your email client. A dedicated contact backend can be
              connected when the production deployment is ready.
            </p>
          </form>
        </div>
      </div>
    </ExpandableSection>
  );
}

function SiteFooter() {
  const year = new Date().getFullYear();
  const links = [
    { label: "Privacy", href: "#contact" },
    { label: "Terms", href: "#contact" },
    { label: "Security", href: "#contact" },
    { label: "Contact", href: "#contact" },
    { label: "GitHub", href: "#contact" },
    { label: "LinkedIn", href: "#contact" },
  ] as const;

  return (
    <footer className="px-6 py-8 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col items-center gap-4 border-t border-white/10 pt-8">
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
        >
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="focus-ring rounded-full text-[13px] text-slate-500 transition-colors duration-200 hover:text-cyan-300"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <p className="text-center text-[12px] text-slate-600">
          &copy; {year} {siteConfig.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}

export function FounderHome({ publishedArticles }: { publishedArticles: ArticleSummary[] }) {
  return (
    <main className="relative isolate overflow-hidden bg-[#05060a] text-white">
      <div className="noise-overlay pointer-events-none fixed inset-0 z-[-1] opacity-[0.04]" />
      <Navbar />
      <ProfileHero />
      <SectionDivider />
      <AboutSection />
      <SectionDivider />
      <TimelineSection />
      <SectionDivider />
      <AbraxasSection />
      <SectionDivider />
      <FourScrnSection />
      <SectionDivider />
      <ProjectsSection />
      <SectionDivider />
      <PhilosophySection />
      <SectionDivider />
      <ArticlesSection articles={publishedArticles} />
      <SectionDivider />
      <ContactSection />
      <SiteFooter />
    </main>
  );
}
