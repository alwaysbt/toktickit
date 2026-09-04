# Lab 2 AI Use and Reflection

## 1. LLM and Agent Configuration
- **AI Agent Tool:** Antigravity (Google Cloud Platform)
- **Primary LLM:** Gemini 3.7 Flash / Claude Sonnet
- **Thinking Mode:** Enabled / High

---

## 2. Selected Key Prompts Log

| Prompt Name | Actual Prompt Text | Reflection & Outcome |
|---|---|---|
| **P1: Evidence Gate & Baseline Check** | *"Inspect the cloned repository, run existing tests, check database connectivity, and report any blockers before starting Lab 2."* | The agent identified the missing `DATABASE_URL` environment variable, inspected the Docker container, configured the database, and verified that all 5 tests passed. |
| **P2: Spec DD Drafting** | *"Draft specification.md, ui-spec.md, api-spec.md, and tests.md for Lab 2 based on the stakeholder requirements and Zen Green design rules."* | Generated comprehensive engineering contract documents with Given-When-Then acceptance criteria and traceability matrix in one pass. |
| **P3: Database & Seed Implementation** | *[To be executed in feature branch]* | |
| **P4: REST API Implementation** | *[To be executed in feature branch]* | |
| **P5: Zen Green UI Implementation** | *[To be executed in feature branch]* | |
| **P6: Automated Testing & Verification** | *[To be executed in feature branch]* | |

---

## 3. Reflection on AI Usage
Using Spec-Driven Development (Spec DD) with the AI assistant allowed us to thoroughly define all business rules, boundaries (such as 5MB attachment limits and cross-requester data isolation), and acceptance criteria before writing code. This reduces misunderstandings and prevents rework during subsequent feature implementation phases.
