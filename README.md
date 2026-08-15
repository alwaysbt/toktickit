# TokTickIT

TokTickIT is a full-stack web application built for event and ticket management.

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Bootstrap
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, SQLite
- **Database**: PostgreSQL, Prisma ORM
- **Testing:** Vitest, Testing Library, Supertest

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- npm
- PostgreSQL

### Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <YOUR_REPOSITORY_URL>
   cd toktickit
   ```

2. **Setup Server:**
   ```bash
   cd server
   npm install
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```

3. **Setup Client:**
   ```bash
   cd ../client
   npm install
   npm run dev
   ```

### Running Tests

- **Server Tests:**
  ```bash
  cd server
  npm test
  ```

- **Client Tests:**
  ```bash
  cd client
  npm test
  ```

## Documentation
Lab reports and project documentation are located under the [`docs/`](./docs) directory:
- [Lab 1 — AI Use and Reflection](./docs/lab-01/ai_use.md)
- [Lab 1 — Peer Review Record](./docs/lab-01/reviewer.md)
- [Lab 1 — Test Plan and Evidence](./docs/lab-01/tests.md)