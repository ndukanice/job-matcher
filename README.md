# AI Job Matcher

Upload your CV, paste a job description, and get an AI analysis of how well you match: a percentage score, matched and missing skills, specific CV edits and a draft cover letter.

**Live demo:** https://job-matcher-iota-eight.vercel.app/

![AI Job Matcher showing a 78% match with skills, CV suggestions and a cover letter](docs/screenshot.png)

*Screenshot uses sample data.*

## Features

- CV upload (PDF or Word) with text extraction, or paste your CV text
- Job description by pasting text or loading a job posting link (pages that need JavaScript or a login can't be read; paste those instead)
- Match score (0-100%) with a plain-language explanation
- Matched and missing skills side by side
- Concrete CV bullet suggestions
- Cover letter draft with a copy button
- Model fallback: if one Gemini model is busy, the next is tried automatically
- Email and password sign-in; signed-in analyses are saved to a private history with an application status

## Tech stack

Next.js (App Router), TypeScript, Tailwind CSS, Vercel AI SDK with Google Gemini, Zod (structured output), Supabase (auth and Postgres), Vitest, Playwright, GitHub Actions CI, Vercel hosting.

## Run locally

```bash
npm install
```

Create `.env.local` with a free Gemini API key from https://aistudio.google.com/apikey:

```
GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
```

### Sign-in and history (Supabase)

These are optional: without the settings below the app runs, with sign-in switched off.

1. Create a free project at https://supabase.com.
2. In the SQL Editor, run `supabase/migrations/0001_analyses.sql`.
3. Add the project URL and publishable key (Project Settings > API keys) to `.env.local`, using the names in `.env.example`.
4. Under Authentication > URL Configuration, set the Site URL to your live address and add `http://localhost:3000/auth/confirm` and `https://your-site/auth/confirm` to the Redirect URLs.
5. On Vercel, add the same two Supabase variables and redeploy.

New accounts must confirm their email. Open the link in the same browser you signed up in. Supabase's built-in email sender is heavily rate limited, so set up custom SMTP before inviting real users.

```bash
npm run dev     # http://localhost:3000
npm test        # unit tests
npm run test:e2e  # Playwright end-to-end tests (AI calls are mocked)
npm run lint
npm run build
```

### Rate limiting (Vercel)

The analysis endpoint is public, so a Vercel Firewall rule limits how often each visitor can use it. It is set in the dashboard, not in this repo, and does not apply locally.

In the Vercel project, open Firewall > Configure > New Rule:

- If: Request Path equals `/api/match`
- Then: Rate Limit, Fixed Window, 5 requests per 10 minutes, keyed by IP, action Too Many Requests (429)

Save the rule, then review and publish the changes.

### Keeping the database awake

A daily Vercel cron job (`vercel.json`) calls `/api/keep-alive`, which makes one small database request, because Supabase pauses free projects after about a week without use.

## How it works

1. `/api/extract` reads the uploaded PDF/Word file and returns its text. `/api/job-url` fetches a job posting link (public addresses only, to prevent SSRF) and returns its text.
2. `/api/match` sends the CV and job description to Gemini and asks for JSON matching a Zod schema (score, summary, skills, suggestions, cover letter).
3. The page renders the validated result.
4. If you are signed in, the result and job description are saved. Row Level Security means each user can only read and change their own rows. Your CV text is not stored.

## Roadmap

- Password reset

## What I learned

- **Structured LLM output:** asking Gemini for JSON that matches a Zod schema, so the UI can trust the shape of the response instead of parsing free text.
- **Reliability around a flaky dependency:** trying several models in order with a time budget, so a busy model doesn't break the app.
- **Prompt design:** keeping the model to facts in the CV and ignoring personal or eligibility requirements when scoring.
- **Security:** fetching user-supplied URLs safely (SSRF protection with address checks and redirect validation).
- **Testing at two levels:** Vitest unit tests for the API routes and helpers, and Playwright end-to-end tests with the AI mocked so they are free and repeatable.
- **Shipping:** GitHub Actions CI (lint, type-check, tests, build, e2e) and deployment on Vercel.
