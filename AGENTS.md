<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ielts-mock Repository Instructions

This document provides high-signal information for OpenCode sessions to quickly onboard and avoid common mistakes.

## Key Technologies and Frameworks
- **Framework**: Next.js 16.3.5 (App Router)
- **Package Manager**: npm (preferred)
- **Database**: Prisma with PostgreSQL (`@prisma/client`, `@prisma/adapter-pg`, `pg`)
- **Styling**: Tailwind CSS
- **Language**: TypeScript
- **React Compiler**: `babel-plugin-react-compiler` is in use.

## Developer Commands
- **Install Dependencies**: `npm install`
- **Start Development Server**: `npm run dev` (Access at `http://localhost:3000`)
- **Build Production Bundle**: `npm run build`
- **Start Production Server**: `npm run start`
- **Lint Code**: `npm run lint`
- **Prisma Skills Sync**: `npm run postinstall` (runs `prisma skills sync`, important for Prisma setup)

## Conventions and Quirks
- **Next.js Version**: Pay close attention to the Next.js version (16.3.5) and consult its specific documentation, as APIs and conventions may differ from older versions.
- **Prisma Setup**: After `npm install`, ensure `prisma skills sync` is run (handled by `postinstall` script). This is crucial for Prisma to function correctly.
- **Entry Point**: The primary application entry point for editing pages is `app/page.tsx`.
