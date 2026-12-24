# Contributing to IIITians Network

Thanks for your interest in contributing. This project is maintained by students in their free time, so please read this guide fully before opening an issue or pull request — it saves everyone time, including yours.

## The Critical Rule

**You must understand your code.** If you cannot explain what your changes do and how they interact with the rest of the system without the aid of AI tools, do not submit the contribution yet. Take the time to learn it first — we are happy to help people who are genuinely learning.

## AI Usage Policy

AI tools are welcome here as assistants, but they do not replace understanding. The following rules apply to all outside contributions:

- **Disclose AI usage.** If any part of your contribution was AI-assisted, state it in the pull request description (the PR template has a section for this), including which tool you used and to what extent.
- **A human must fully understand and own the change.** You are responsible for every line you submit — its correctness, its edge cases, and its effect on the rest of the codebase. "The AI wrote it" is not an acceptable answer in review.
- **No blind AI-generated pull requests.** Submitting generated code you have not read, run, and tested locally will get the PR closed without review.
- **Issues and comments must be human-reviewed.** AI may help you draft, but trim the verbosity and make sure every claim is accurate before posting. Copy-pasted AI walls of text will be closed.
- **No AI-generated media** (images, logos, videos) in contributions.

Maintainers may close any contribution that violates this policy. Repeated violations will result in being blocked from the repository.

## Anti-Spam Rules

We value quality over quantity. To keep the project manageable:

- **Comment on an issue before starting work on it**, so two people do not build the same thing and maintainers can confirm the approach.
- **First-time contributors: one open pull request at a time** until your first PR is merged.
- **No PR farming.** Trivial or cosmetic pull requests opened only to inflate contribution counts (whitespace changes, typo fixes in files you have not read, mass find-and-replace) will be closed.
- **No duplicate pull requests.** Search existing issues and PRs before opening a new one.
- **Do not open pull requests for unassigned feature ideas** without discussing them in an issue first.

Spam pull requests will be closed without review. Repeated spam will result in being blocked from the repository.

## Ways to Contribute

- Fix bugs or improve existing features
- Pick up issues labelled `good first issue` if you are new to the project
- Improve documentation, including the Docusaurus site under `docs-site/`
- Suggest new features through an issue before building them

## Local Setup

You will need Node.js 20.9 or later and npm.

1. Fork the repository, then clone your fork:

   ```bash
   git clone https://github.com/<your-username>/IIITians-Network-Nextjs.git
   cd IIITians-Network-Nextjs
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env.local
   ```

   On Windows (PowerShell): `Copy-Item .env.example .env.local`

3. Fill in `.env.local` with **your own** development credentials:

   - `MONGODB_URI` — create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas) and use its connection string.
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — create a free [Cloudinary](https://cloudinary.com) account and copy the values from its dashboard.
   - `JWT_SECRET` and `ADMIN_SETUP_KEY` — generate any long random strings yourself.
   - `NEXT_PUBLIC_API_BASE_URL` — optional; leave it empty to use the default `/api`.

   Never use or ask for production credentials, and never commit your `.env.local` file.

4. Start the development server:

   ```bash
   npm run dev
   ```

   The app runs at [http://localhost:3000](http://localhost:3000). The documentation site under `/docs/` is built automatically before the dev server starts.

## Making Changes

1. Create a branch from `main` with a descriptive name, for example `fix/gallery-upload-error` or `feat/clubs-search`.
2. Keep each pull request focused on one change. Large, unrelated changes bundled together will be asked to split.
3. Follow the existing code style. The project uses TypeScript and ESLint; run the checks before pushing:

   ```bash
   npm run lint
   npm run build
   ```

4. Test your change locally and describe how you tested it in the PR description.
5. Write clear commit messages, for example `fix: prevent duplicate alumni submissions` or `docs: update setup instructions`.
6. Open a pull request against `main`, fill in the PR template completely, and link the related issue.

## Labels & Triage

Suitable labels are applied automatically to issues and pull requests:

- **Issues** created from the Bug report or Feature request templates automatically receive `bug` or `enhancement` along with `needs triage`.
- **Pull requests** are automatically labelled based on changed file paths (`.github/labeler.yml`) and title prefixes (e.g., `fix:`, `feat:`, `docs:`, `chore(deps):`, `chore(ci):`, or keywords like `seo` and `security`).
- **Dependabot PRs** automatically receive `dependencies` (and `ci` for GitHub Actions updates).
- Using clear prefixes in your PR and issue titles helps keep triage accurate. Maintainers will update or add labels such as `in progress`, `blocked`, `good first issue`, or `help wanted` during review.

## Review Process

- A maintainer will review your PR and may request changes. Address feedback with new commits on the same branch; do not open a new PR for the same change.
- Be ready to explain your approach in your own words. If you cannot, the PR will be closed until you can.
- Reviews are done by students alongside classes and exams, so responses may take a few days. Please do not ping maintainers repeatedly.

## Reporting Bugs and Suggesting Features

Use GitHub Issues with the provided templates. Search first to avoid duplicates. For bugs, include steps to reproduce, what you expected, and what actually happened. For feature requests, explain the problem the feature solves.

## Security Issues

Do not open a public issue for security vulnerabilities. Follow the process in [SECURITY.md](SECURITY.md) instead.

## Code of Conduct

By participating in this project, you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).