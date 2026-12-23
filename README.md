# EDUVORA

**Learn Smarter. Prepare Better. Move Closer to Your Goal.**

EDUVORA is a multi-examination learning platform for students preparing for JEE Main, JEE Advanced, NEET UG, MHT-CET PCM, MHT-CET PCB and selected school-board examinations.

## Platform experience

- Examination discovery and exam-specific learning paths.
- Subject, chapter and chapter-learning navigation.
- Dedicated areas for notes, formulas, original practice questions, authentic PYQs and video lessons.
- Mock-test interface, results, learning analytics and progress tracking.
- Study planner, profile, settings, support and subscription information.
- Homepage-only exam-specific 3D scenes; separate, lightweight page illustrations on inner pages.
- Responsive layouts and accessibility/performance helpers.

## Repository structure

- `index.html` — public homepage and examination selector.
- Root HTML files — examination, learning, student and information pages.
- `css/` — global design system, responsive styles, animations and page motion.
- `js/` — application modules, authentication, learning, mock tests, analytics and student tools.

## Run locally

This is a static HTML/CSS/JavaScript project. Open it through a local static web server rather than relying on `file://`, so browser routing and external services behave consistently.

For example, use the VS Code Live Server extension or Python's static server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Supabase configuration required

The repository currently has no live Supabase project URL or public anon/publishable key configured. In `js/config.js`, the following values are intentionally blank:

- `database.supabaseUrl`
- `database.supabaseAnonKey`

Add only the project's public anon/publishable key to the frontend configuration. **Never place a Supabase service-role key or payment secret in this repository.**

Before enabling student accounts or publishing real student data:

1. Create and review the database schema and indexes.
2. Enable Row Level Security on every student-owned table.
3. Add policies that restrict each student to their own records.
4. Configure email authentication and allowed redirect URLs.
5. Verify all database queries and error/empty states.
6. Test sign-up, sign-in, password reset, session expiry and sign-out.

## Launch checklist

The visual interface and client-side modules are present, but a repository commit alone does not prove that the deployed site or connected services work. Before launch, verify:

- Every page, navigation link, script and stylesheet in a real browser.
- Supabase authentication, database policies and real content.
- Correct, source-verified examination content and answer keys.
- Mock-test timing, autosave, submission, scoring and result persistence.
- Secure server-side payment verification before accepting payments.
- Mobile accessibility, performance, privacy and security.
- Load and concurrency behavior under realistic test conditions.

## Content integrity

Original practice questions must remain separate from authentic Previous Year Questions. Label a question as an authentic PYQ only after its examination, year, session/shift where applicable, source and answer have been verified. Do not display fabricated statistics, sample student results or placeholder question banks as real data.

---

EDUVORA is under active development. Features that depend on external configuration or verified content should remain clearly identified as unavailable until they have been tested.
