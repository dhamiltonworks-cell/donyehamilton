# DonyeHamilton.com Content Publishing Workflow

Status: approval-gated.

This repository publishes article pages through GitHub and Vercel, but nothing should be moved from draft to published without founder approval.

## Directory contract

- `content/articles/drafts/` stores review-only MDX drafts.
- `content/articles/published/` stores articles that the site is allowed to render.
- `content/images/` stores future article images and approved media.
- `content/clusters/` stores topic-cluster planning files.
- `content/templates/` stores reusable article templates.
- `content/knowledge/` stores the Knowledge Engine reports: Founder Profile, Entity Graph, Source Library, Research Queue, Verification Report, Knowledge Summary, and reusable verified facts.
- `src/content/articles/` remains as a legacy compatibility fallback only.

The site reads published articles only. Drafts do not render on `/articles`, do not generate article routes, and do not enter the sitemap.

## Frontmatter contract

Every article should include:

```yaml
---
title: ""
slug: ""
description: ""
keywords: []
author: "Donye Hamilton"
date: "YYYY-MM-DD"
updated: "YYYY-MM-DD"
category: ""
tags: []
canonical: "https://donyehamilton.com/articles/<slug>"
featuredImage: "/social-preview.svg"
featuredImageAlt: ""
draft: true
featured: false
schema:
  faq: []
  articleType: "Article"
internalLinks: []
externalCitations: []
cluster: ""
pillar: false
---
```

Compatibility aliases supported by code:

- `canonical` maps to `canonicalUrl`
- `featuredImage` maps to `coverImage`
- existing `seoTitle` and `seoDescription` remain optional

## Draft workflow

Create a draft:

```bash
npm run content:draft -- "Article topic"
```

Validate all draft and published content:

```bash
npm run content:validate
npm run test:content-engine
npm run build
```

## Approval-gated publish workflow

Only after founder approval:

```bash
npm run content:publish -- <slug> --approved
```

Then use GitHub/Vercel:

```bash
git checkout -b content/publish-<slug>
git add content src scripts package.json
git commit -m "content: publish <slug>"
git push -u origin HEAD
gh pr create --title "content: publish <slug>" --body "Approval-gated article publish."
```

After merge to `main`, Vercel should deploy automatically from GitHub. Verify:

```bash
curl -I https://donyehamilton.com/articles/<slug>
curl -s https://donyehamilton.com/sitemap.xml | grep "https://donyehamilton.com/articles/<slug>"
```

## Editorial Intelligence workflow

Generate the long-term content strategy reports:

```bash
npm run editorial:analyze
npm run test:editorial-intelligence
```

Generated reports:

- `content/reports/content-inventory.json`
- `content/reports/topic-map.json`
- `content/reports/editorial-plan.json`
- `content/reports/refresh-report.json`
- `content/reports/quality-report.json`
- `content/reports/publishing-calendar.json`

These reports are deterministic, machine-readable, and safe for future dashboards. Search Console intelligence falls back to content analysis when no Search Console report is available locally.

## Knowledge Engine workflow

Build or refresh the reusable knowledge foundation:

```bash
npm run knowledge:build
npm run knowledge:verify
```

Generated reports:

- `content/knowledge/knowledge-base.json`
- `content/knowledge/founder-profile.json`
- `content/knowledge/entity-graph.json`
- `content/knowledge/source-library.json`
- `content/knowledge/research-queue.json`
- `content/knowledge/verification-report.json`
- `content/knowledge/knowledge-summary.json`

The Knowledge Engine is independent from articles. Future drafts should reuse approved Founder Profile language, preferred terminology, verified facts, approved citations, internal-link suggestions, and the research queue before publication.

The verification report separates factual claims into: verified facts, needs verification, founder opinion, prediction, and marketing statement. Consistency corrections remain recommendations only.

## Publishing & Distribution Engine workflow

Prepare local-only publishing, deployment, indexing, social, and media reports:

```bash
npm run publishing:prepare
npm run publishing:verify
```

Generated reports:

- `content/publishing/publishing-pipeline.json`
- `content/publishing/publish-readiness.json`
- `content/publishing/deployment-plan.json`
- `content/publishing/indexing-plan.json`
- `content/publishing/social-package.json`
- `content/publishing/media-package.json`
- `content/publishing/publish-history.json`
- `content/publishing/approval-report.json`

The Publishing & Distribution Engine validates draft frontmatter, metadata, structured data, required internal links, featured images, canonical URLs, slug uniqueness, category consistency, knowledge references, and editorial approval. It generates readiness scores and plans, but never publishes, deploys, pushes, opens PRs, requests Search Console indexing, or posts to social media.

Founder approval is required before any draft can move to `content/articles/published/` or before any production action can be executed.

## PersonaOS Orchestrator workflow

Coordinate the full content lifecycle without replacing any Phase 2-6 system:

```bash
npm run personaos:orchestrate
npm run personaos:verify
```

Generated dashboard reports:

- `content/personaos/workflow-status.json`
- `content/personaos/article-status.json`
- `content/personaos/approval-status.json`
- `content/personaos/queue-status.json`
- `content/personaos/project-overview.json`
- `content/personaos/phase-summary.json`
- `content/personaos/system-health.json`
- `content/personaos/automation-rules.json`
- `content/personaos/service-registry.json`
- `content/personaos/architecture-diagram.json`

PersonaOS orchestrates: Idea → Research → Knowledge Validation → Article Draft → Editorial Review → SEO Review → Media Package → Publishing Readiness → Founder Approval → Deployment Ready.

It adds deterministic article states, a reusable task queue, approval actions, health monitoring, automation rules, and a service registry for future integrations such as Analytics, Search Console, social APIs, newsletter, email, CRM, and PersonaOS clients. It does not publish, deploy, push, index, or post.

## Integration & Automation Layer workflow

Prepare report-only external service integrations:

```bash
npm run integrations:prepare
npm run integrations:verify
```

Generated dashboard reports:

- `content/integrations/integration-status.json`
- `content/integrations/plugin-health.json`
- `content/integrations/credential-status.json`
- `content/integrations/analytics-summary.json`
- `content/integrations/deployment-summary.json`
- `content/integrations/social-status.json`
- `content/integrations/service-health.json`
- `content/integrations/system-readiness.json`
- `content/integrations/plugin-registry.json`
- `content/integrations/monitoring-report.json`

Every plugin exposes the same report-only interface: `connect()`, `authenticate()`, `health()`, `validate()`, `execute()`, `rollback()`, and `disconnect()`.

Supported plugins include Google Search Console, GA4, GitHub, Vercel, LinkedIn, X, Facebook, Instagram, Threads, YouTube, newsletter, and CRM. Plugins register with the PersonaOS service registry automatically and report unavailable credentials without modifying production credentials.

## Security & Identity Layer workflow

Prepare the report-only security foundation before live integrations:

```bash
npm run security:prepare
npm run security:verify
```

Generated dashboard reports:

- `content/security/security-status.json`
- `content/security/credential-inventory.json`
- `content/security/role-permissions.json`
- `content/security/approval-policies.json`
- `content/security/audit-summary.json`
- `content/security/encryption-status.json`
- `content/security/risk-report.json`
- `content/security/plugin-security.json`
- `content/security/security-events.jsonl`

The security layer centralizes credential metadata, encryption-at-rest utilities, RBAC roles, founder approval policies, immutable audit logging, plugin permission checks, and future readiness for multi-user organizations, client workspaces, API keys, OAuth providers, SSO, and MFA.

No credential values are written to repo. Phase 9 validates only metadata and environment variable mapping, and production actions remain blocked until explicit Founder approval.

## Live Service Activation workflow

Activate read-only service checks after the security layer is in place:

```bash
npm run live:services
npm run live:verify
```

Generated dashboard reports:

- `content/live-services/live-services.json`
- `content/live-services/plugin-status.json`
- `content/live-services/account-health.json`
- `content/live-services/analytics-health.json`
- `content/live-services/search-console-health.json`
- `content/live-services/github-health.json`
- `content/live-services/vercel-health.json`
- `content/live-services/social-health.json`
- `content/live-services/execution-readiness.json`
- `content/live-services/monitoring.json`
- `content/live-services/write-abort-log.jsonl`

Phase 10 performs read-only live checks only when credentials are available from the environment. Missing credentials are reported as `Credential Missing`, not treated as hard failures. Write operations are always blocked, aborted, and logged until explicit Founder approval exists.

## Safety rules

- Do not publish drafts without founder approval.
- Do not push article publication changes directly to `main` unless explicitly requested.
- Do not change existing pages automatically based on Search Console data. Surface recommendations for approval.
- Do not edit articles automatically from refresh or quality reports. Generate recommendations only.
- Do not claim deployment succeeded until the live URL and sitemap are verified.
