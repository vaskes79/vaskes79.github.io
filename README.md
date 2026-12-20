# Vasily Guzov

**Full-stack developer · Web accessibility · AI integration**

[Live portfolio](https://vaskes79.github.io/) · [LinkedIn](https://www.linkedin.com/in/vasily-guzov-6a7813167/)

I build accessible web applications and use AI to take repetitive work out of existing tools. I’ve worked in commercial development since 2016, leading projects from architecture and API design through CI/CD and production releases. I work primarily with TypeScript, React, Next.js, and Node.js, and test accessibility with screen readers as well as automated checks.

**Open to remote full-stack roles.**

## 01 / Selected work

### From chat to published actor profiles

A casting director can send materials in a chat instead of re-entering them in an admin panel. I connected an AI assistant to Payload CMS so it can add, update, or remove actor profiles; each change triggers an Astro rebuild.

[![Portfolio illustration: content cards flow into a web page](images/content-workflow.svg)](https://vaskes79.github.io/#casting-case)

[Read the case study →](https://vaskes79.github.io/#casting-case)

- **Enterprise accessibility platform** — Led frontend development on a Next.js site, pairing WCAG-based implementation with screen-reader testing with real users.
- **AI-assisted translation** — Added an English edition to an agency blog using WordPress and WPML. AI drafts translations; a human reviews them before publication.
- **[Video Notes](https://github.com/vaskes79/vdn)** — A React app for timestamped video notes, with local IndexedDB storage and Markdown export.

## 02 / About this site

The portfolio pairs bold editorial typography with a code-editor-style hero and system-aware Dracula and Alucard themes. It’s bilingual (English and Russian), supports reduced motion, and ships to GitHub Pages as plain HTML, CSS, and JavaScript with no build step.

### Contact form configuration

Set `RELAY_BASE_URL` to Relay’s public HTTPS base URL (for example, `https://relay.example.com`), without the `/v1/forms/...` endpoint path. This is browser-visible configuration, not a secret. Set it where the portfolio is served:

- **GitHub Pages:** repository **Settings → Secrets and variables → Actions → Variables → New repository variable**. Name it `RELAY_BASE_URL`, then run **Actions → Deploy static portfolio → Run workflow**. The workflow writes `relay-base-url.txt` into the Pages artifact.
- **Coolify:** open the **portfolio application → Environment Variables**, add `RELAY_BASE_URL` as a runtime variable, then redeploy. The Caddy deployment serves the value directly at `/relay-base-url.txt`.
- **Local static server:** create an untracked `relay-base-url.txt` in the site root containing the HTTPS base URL on one line. Open the site via `http://localhost`, not `file://`.

Relay must allow the portfolio’s origin via CORS, including the `OPTIONS` preflight and `POST` with `Content-Type: application/json`. The form treats only HTTP `202` as acceptance.
