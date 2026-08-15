# Lab 1 — AI Use and Reflection

**LLM/agent used:** Antigravity and Gemini

## Selected key prompts (6–10)

| # | Prompt (summarised) | What I did with the result |
|---|---------------------|----------------------------|
| 1 | The instructions don't explicitly mention Docker, only PostgreSQL. Why should I use Docker instead of a local install? | Evaluated technical tradeoffs between containerization and local binaries, deciding to use Docker Compose to guarantee environment parity and isolate database state. |
| 2 | How do I construct my Prisma database connection string securely using the `docker-compose.yml` values? | Critically analyzed environment configuration best practices, mapped container credentials into `server/.env`, and verified `.env` was ignored by git to prevent secret leaks. |
| 3 | My `.env` file has `PORT=3000` but the Docker config exposes port 5432. Will these conflict? | Analyzed network topology and port allocations, confirming port 3000 targets the Express REST API while 5432 is strictly scoped to PostgreSQL TCP traffic. |
| 4 | The lab sheet requires specific fields for the Category model. How do I map this safely so the Prisma seed doesn't create duplicates? | Examined Prisma schema definitions and modified the seed script to use idempotent `upsert` queries rather than naive `create` operations to prevent duplicate primary key errors. |
| 5 | I'm checking my `.gitignore` file. It blocks `.env` but allows `.env.example`. Is this the correct standard practice? | Audited security protocols to ensure credentials stay local while committing `.env.example` as a documented contract for team onboarding. |
| 6 | Since my Pull Request is already open, how does pushing these database fixes affect the existing PR? | Traced GitHub git reference tracking to verify that pushing targeted fix commits updates the open PR seamlessly for peer review without needing duplicate PRs. |
| 7 | How do I fix the ENOENT error when running `npm run test` inside the root directory? | Diagnosed workspace configuration issues, recognizing client and server hold independent `package.json` contexts, and structured targeted package-level execution scripts. |
| 8 | How do I write a Vitest test for the React App component that mocks fetch and handles success/error states? | Critically reviewed test isolation principles, implementing mock fetch handlers for both resolved state rendering and rejected network error resilience. |
| 9 | Why am I getting a TypeScript error saying 'Cannot find name global' in my Vitest test? | Rejected the AI's initial Node.js legacy recommendation (`global`) and explicitly replaced it with `globalThis` to maintain cross-environment JS spec compatibility. |
| 10 | What is the exact sequence of documentation updates required before my teammate approves the Issue 4 PR? | Planned a disciplined Git workflow, ensuring test evidence, peer review logs, and AI reflections were committed to the feature branch before seeking final PR approval. |

## Reflection

Using AI effectively required continuous critical thinking and domain verification rather than blindly accepting generated boilerplate. While the model provided fast structural recommendations, every code snippet had to be evaluated against project requirements, security constraints, and spec standards. For example, when the model suggested using the Node.js legacy `global` keyword in a Vitest test environment, I rejected the suggestion after diagnosing the browser-like DOM context and replaced it with `globalThis`. Prompting with explicit context, error traces, and architectural constraints proved essential for producing robust, production-grade solutions.