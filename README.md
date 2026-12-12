# AI Job Matcher

Upload your CV, paste a job description, and get an AI analysis of how well you match: a percentage score, matched and missing skills, specific CV edits and a draft cover letter.

**Live demo:** https://job-matcher-iota-eight.vercel.app/

## Features

- CV upload (PDF or Word) with text extraction, or paste your CV text
- Job description by pasting text or loading a job posting link (pages that need JavaScript or a login can't be read; paste those instead)
- Match score (0-100%) with a plain-language explanation
- Matched and missing skills side by side
- Concrete CV bullet suggestions
- Cover letter draft with a copy button
- Model fallback: if one Gemini model is busy, the next is tried automatically

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS, Vercel AI SDK with Google Gemini, Zod (structured output), Vitest, Playwright, GitHub Actions CI, Vercel hosting.

## Run locally

```bash
npm install
```

Create `.env.local` with a free Gemini API key from https://aistudio.google.com/apikey:

```
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
```

```bash
npm run dev     # http://localhost:3000
npm test        # unit tests
npm run test:e2e  # Playwright end-to-end tests (AI calls are mocked)
npm run lint
npm run build
```

## How it works

1. `/api/extract` reads the uploaded PDF/Word file and returns its text. `/api/job-url` fetches a job posting link (public addresses only, to prevent SSRF) and returns its text.
2. `/api/match` sends the CV and job description to Gemini and asks for JSON matching a Zod schema (score, summary, skills, suggestions, cover letter).
3. The page renders the validated result.

## Roadmap

- Sign-in and history of past analyses
