# Lab 1 — AI Use and Reflection

I used the Antigravity coding agent. I mainly used Gemini 3.5 Flash as the LLM with a thinking level of Medium.

## Selected key prompts

| # | Prompt | Actual Prompt Text |
|---|---------------------|----------------------------|
| 1 | Plan Lab1 Implementation | Read Lab 1 Requirement about Toktickit. Summarize all four issues, their dependencies, require outputs and required automate test. Propose an implementation plan only, do nothing with the code
*my reflection:* It implement the work plan and give me better understanding of all the task|
| 2 | Set Up Full-Stack Project| Setup the TokTickIT project tech stack as given in Lab 1 using React, TypeScript, Vite, and Bootstrap for the frontend, and Node.js, Express, and TypeScript for the backend. Configure PostgreSQL and Prisma. Use the required folder structure. Do not add functionality beyond the Lab 1 scope.
*my reflection:* I had to recheck and follow up the prompt because it have more details that's new to me|
| 3 | Implement Health Check | Add GET /api/health to the existing Express backend. It must pass both backend and frontend test 
*my reflection:* It works perfectly in a first try, I'm just rechecking where it edit again to make sure I got it all |
| 4 | Implement Category Feature | Create the Prisma Category model with the required fields and write a seed script with the 4 initial categories. Ensure the seed script is idempotent so running it multiple times does not produce duplicate errors.
my reflection: The initial response used basic insert operations, so I had to prompt again to refine it with upsert to ensure idempotency.|
| 5 | Build and Test Check System UI | Create a Bootstrap-based page with a "Check System" button. When clicked, show a loading state, call the health check and categories endpoints, display "System Status: Online" with the category list on success, and show "System Status: Offline" with an error message on failure. Include Vitest tests for all states. *my reflection:* It provided the component structure well, but I had to fix the UI a little more. |
| 6 | Review Final Lab 1 Work | Review the completed TokTickIT Lab 1 implementation against all acceptance criteria. Check that the Git branch workflow (feature branches $\rightarrow$ lab1-staging $\rightarrow$ main), test suites (Supertest and Vitest), and documentation files (reviewer.md, tests.md, ai_use.md) meet all submission requirements. *my reflection:* This helped me double-check all verification steps and ensure no required files or acceptance criteria were missed before final submission.|


## Reflection

Using AI effectively required continuous critical thinking and domain verification rather than blindly accepting generated boilerplate. While the model provided fast structural recommendations, every code snippet had to be evaluated against project requirements, security constraints, and spec standards. For example, when the model suggested using the Node.js legacy `global` keyword in a Vitest test environment, I rejected the suggestion after diagnosing the browser-like DOM context and replaced it with `globalThis`. Prompting with explicit context, error traces, and architectural constraints proved essential for producing robust, production-grade solutions.
