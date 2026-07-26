"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import type { ReactNode } from "react";
import { navigation, siteConfig } from "@/lib/site";

const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0 },
};

const metrics = [
  { label: "Company", value: "Co-Founder of Abraxas" },
  { label: "Focus", value: "Productivity Software" },
  { label: "Discipline", value: "Entrepreneurship" },
  { label: "Frontier", value: "AI Automation" },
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
      "Abraxas Innovations now serves as the parent innovation company for current and future technology products, including the development of 4SCRN and other software ideas as they mature.",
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
    title: "Future Companies",
    body: "Building the foundation for a long-term ecosystem of practical technology companies.",
  },
] as const;

const umbrellaCompany = {
  title: "Abraxas Innovations",
  status: "Parent Innovation Company",
  description:
    "Technology company focused on building innovative software, digital products, and future ventures.",
  body: "Abraxas Innovations is the umbrella organization for Donye Hamilton's current and future product work. It gives the website a clear home for new companies, software ideas, and long-term technology initiatives as they develop.",
  tags: ["Software", "Digital Products", "Future Ventures"],
} as const;

const ecosystemProjects = [
  {
    title: "4SCRN",
    status: "Active Company",
    summary:
      "A productivity platform for organizing multiple websites, applications, and live content in one workspace.",
    details:
      "4SCRN is the first active product in the Abraxas Innovations ecosystem and an expression of Hamilton's broader focus on reducing workflow friction. The platform is designed for sports fans, creators, students, traders, developers, and professionals who need more context visible at once.",
    tags: ["Productivity", "Desktop", "Workflows"],
  },
  {
    title: "Hermes AI",
    status: "Exploration",
    summary:
      "A future AI automation concept focused on faster communication, operations, and intelligent workflows.",
    details:
      "Hermes AI is reserved for future development under the Abraxas Innovations ecosystem as Hamilton's work in artificial intelligence and automation expands. The architecture leaves room for product pages, case studies, documentation, and launch material when the project is ready.",
    tags: ["AI", "Automation", "Operations"],
  },
  {
    title: "Future Ventures",
    status: "Long-Term",
    summary:
      "A holding area for future companies, products, investments, and public initiatives.",
    details:
      "The site is intentionally structured to grow beyond one company. Future ventures can be added beneath Abraxas Innovations as new cards, detailed sections, press announcements, or standalone pages without changing the foundation.",
    tags: ["Ventures", "Research", "Long-Term"],
  },
] as const;

const mediaItems = [
  {
    title: "Interviews",
    body: "Founder conversations, profile pieces, and long-form Q&A features.",
  },
  {
    title: "Podcasts",
    body: "Audio appearances covering entrepreneurship, software, AI, and company building.",
  },
  {
    title: "YouTube Videos",
    body: "Product demos, founder updates, and future educational video content.",
  },
  {
    title: "Press Mentions",
    body: "News coverage, announcements, and media references as the companies grow.",
  },
  {
    title: "Keynote Speaking",
    body: "Conference talks, panels, workshops, and future public speaking engagements.",
  },
  {
    title: "Press Kit",
    body: "Approved biography, headshots, company descriptions, and media assets.",
  },
] as const;

const insightCategories = [
  {
    title: "Technology",
    description: "Practical software, product strategy, and emerging platforms.",
  },
  {
    title: "Artificial Intelligence",
    description: "AI automation, intelligent workflows, and applied tools.",
  },
  {
    title: "Entrepreneurship",
    description: "Company building, resilience, and early-stage execution.",
  },
  {
    title: "Leadership",
    description: "Decision-making, discipline, teams, and long-term thinking.",
  },
  {
    title: "Business",
    description: "Markets, strategy, positioning, and durable operations.",
  },
  {
    title: "Marketing",
    description: "Brand, audience, storytelling, and launch strategy.",
  },
  {
    title: "Productivity",
    description: "Focus, systems, workflows, and better use of time.",
  },
  {
    title: "Personal Development",
    description: "Lessons from sports, music, entrepreneurship, and technology.",
  },
] as const;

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

function BrandMark() {
  return (
    <a href="#home" className="focus-ring flex items-center gap-3 rounded-full">
      <div className="grid size-10 grid-cols-2 gap-1 rounded-xl border border-white/15 bg-white/10 p-1.5 shadow-2xl shadow-cyan-500/10">
        <span className="rounded-[4px] bg-white" />
        <span className="rounded-[4px] bg-cyan-300" />
        <span className="rounded-[4px] bg-slate-300" />
        <span className="rounded-[4px] bg-indigo-300" />
      </div>
      <span className="text-sm font-semibold uppercase tracking-[0.24em] text-white sm:text-base">
        Donye Hamilton
      </span>
    </a>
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
        className="mx-auto flex max-w-7xl items-center justify-between gap-4"
      >
        <BrandMark />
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
        <a
          href="#contact"
          className="focus-ring hidden h-10 items-center rounded-full border border-white/15 bg-white/8 px-4 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/12 sm:inline-flex"
        >
          Contact
        </a>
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
            Donye Tyler Hamilton
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            Co-Founder of Abraxas Innovations and Founder of 4SCRN, focused on
            building innovative technology products that improve productivity,
            simplify workflows, and solve real-world problems.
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
      <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
        <Button href="#about">Explore The Story</Button>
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
      summary="A concise founder biography shaped by sports, music, business, Abraxas Innovations, 4SCRN, and a long-term focus on building useful companies."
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

function FourScrnSection() {
  return (
    <ExpandableSection
      id="4scrn"
      eyebrow="4SCRN"
      title="A productivity company built from real workflow friction."
      summary="4SCRN exists because modern work often forces people to scatter attention across tabs, devices, windows, and feeds."
    >
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
        <div className="text-center lg:text-left">
          <p className="mx-auto max-w-2xl text-lg leading-8 text-slate-400 lg:mx-0">
            The mission is to bring important context into one calm, organized
            workspace so people can spend less time managing screens and more
            time doing meaningful work.
          </p>
        </div>
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.65 }}
          className="premium-card rounded-[2.25rem] p-5"
        >
          <div className="relative rounded-[1.75rem] border border-white/10 bg-black/45 p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {["Live content", "Research", "Dashboards", "AI workflows"].map(
                (label, index) => (
                  <div
                    key={label}
                    className="flex min-h-36 flex-col justify-between rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/[0.025] p-4"
                  >
                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">
                      Panel {index + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-200">
                      {label}
                    </span>
                  </div>
                ),
              )}
            </div>
          </div>
          <p className="relative mt-4 text-center text-sm text-slate-500">
            Screenshot placeholder area for future 4SCRN product visuals.
          </p>
        </motion.div>
      </div>
      <div className="mx-auto mt-10 grid max-w-5xl gap-5 md:grid-cols-3">
        {[
          {
            title: "Mission",
            body: "Help people spend less time managing screens and more time doing meaningful work.",
          },
          {
            title: "Vision",
            body: "Create a practical productivity ecosystem across desktop, mobile, television, and future connected platforms.",
          },
          {
            title: "Roadmap",
            body: "Expand from a focused desktop experience into shared workspaces, AI assistance, cloud sync, and companion experiences.",
          },
        ].map((item, index) => (
          <motion.article
            key={item.title}
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ delay: index * 0.08, duration: 0.6 }}
            className="premium-card rounded-[1.75rem] p-7"
          >
            <h3 className="text-2xl font-semibold tracking-[-0.03em] text-white">
              {item.title}
            </h3>
            <p className="mt-4 leading-7 text-slate-400">{item.body}</p>
          </motion.article>
        ))}
      </div>
      <div className="mx-auto mt-10 max-w-5xl rounded-[2rem] border border-cyan-300/20 bg-cyan-300/[0.07] p-7 text-center sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="md:text-left">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-300">
              Company CTA
            </p>
            <h3 className="mt-3 text-2xl font-semibold tracking-[-0.035em]">
              Explore the company behind the first product.
            </h3>
          </div>
          <Button href="https://4scrn.com">Visit 4SCRN</Button>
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
      title="Abraxas Innovations is the umbrella for future products."
      summary="A clear structure for current software, emerging concepts, and future ventures developed under the Abraxas Innovations ecosystem."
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

        <div className="grid gap-5 lg:grid-cols-3">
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
                    <div className="relative mt-5 rounded-2xl border border-white/10 bg-black/25 p-4 text-xs uppercase tracking-[0.18em] text-slate-500">
                      Expansion-ready company module
                    </div>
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

function MediaSection() {
  return (
    <ExpandableSection
      id="media"
      eyebrow="Media"
      title="A professional home for future public appearances."
      summary="Structured for interviews, podcasts, videos, speaking, news, and press as Donye Hamilton's public profile grows."
    >
      <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="premium-card rounded-[2rem] p-6 sm:p-8"
        >
          <p className="eyebrow">Featured Placeholder</p>
          <div className="relative mt-8 flex min-h-72 items-center justify-center rounded-[1.5rem] border border-dashed border-white/16 bg-black/30 text-center">
            <div>
              <p className="text-3xl font-semibold tracking-[-0.045em] text-white">
                Future feature interview
              </p>
              <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-slate-500">
                Reserved for a high-value video, podcast, press feature, or
                keynote appearance.
              </p>
            </div>
          </div>
        </motion.div>
        <div className="grid gap-4 sm:grid-cols-2">
        {mediaItems.map((item, index) => (
          <motion.div
            key={item.title}
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            transition={{ delay: index * 0.05, duration: 0.55 }}
            whileHover={{ y: -3 }}
            className="premium-card rounded-[1.5rem] p-6"
          >
            <p className="relative text-lg font-semibold text-white">
              {item.title}
            </p>
            <p className="relative mt-3 text-sm leading-6 text-slate-500">
              {item.body}
            </p>
          </motion.div>
        ))}
        </div>
      </div>
    </ExpandableSection>
  );
}

function InsightsSection() {
  return (
    <ExpandableSection
      id="insights"
      eyebrow="Insights"
      title="The future SEO engine for ideas and expertise."
      summary="No fake articles are published here. The structure is ready for original writing across technology, AI, entrepreneurship, and leadership."
    >
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[0.42fr_0.58fr] lg:items-start">
        <div className="text-center lg:text-left">
          <p className="mx-auto max-w-md text-base leading-7 text-slate-400 lg:mx-0">
            Future articles can become the long-term source of record for
            Donye&apos;s ideas, product lessons, and company-building perspective.
          </p>
        </div>
        <div className="premium-card rounded-[2rem] p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <h3 className="text-2xl font-semibold tracking-[-0.035em]">
                Editorial Categories
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Ready for future long-form publishing.
              </p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-400">
              Coming Soon
            </span>
          </div>
          <div className="relative mt-6 grid gap-3 sm:grid-cols-2">
            {insightCategories.map((category) => (
              <article
                key={category.title}
                className="rounded-[1.25rem] border border-white/10 bg-black/25 p-4"
              >
                <h4 className="text-sm font-semibold text-slate-100">
                  {category.title}
                </h4>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  {category.description}
                </p>
              </article>
            ))}
          </div>
          <div className="relative mt-8 grid gap-4 sm:grid-cols-2">
            {["Long-form article", "Founder note"].map((slot) => (
              <div
                key={slot}
                className="min-h-48 rounded-[1.5rem] border border-dashed border-white/14 bg-white/[0.025] p-5"
              >
                <p className="text-sm uppercase tracking-[0.2em] text-slate-500">
                  {slot}
                </p>
                <p className="mt-8 text-lg font-semibold text-white">
                  Reserved for original insights.
                </p>
                <p className="mt-3 text-sm leading-6 text-slate-500">
                  SEO-ready placeholder with category, title, excerpt, publish
                  date, and schema support to be added when content is real.
                </p>
              </div>
            ))}
          </div>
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
      title="Reach out about technology, media, or future opportunities."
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

export function FounderHome() {
  return (
    <main className="relative isolate overflow-hidden bg-[#05060a] text-white">
      <div className="noise-overlay pointer-events-none fixed inset-0 z-[-1] opacity-[0.04]" />
      <Navbar />
      <ProfileHero />
      <SectionDivider />
      <AboutSection />
      <SectionDivider />
      <PhilosophySection />
      <SectionDivider />
      <TimelineSection />
      <SectionDivider />
      <FourScrnSection />
      <SectionDivider />
      <ProjectsSection />
      <SectionDivider />
      <MediaSection />
      <SectionDivider />
      <InsightsSection />
      <SectionDivider />
      <ContactSection />
      <SiteFooter />
    </main>
  );
}
