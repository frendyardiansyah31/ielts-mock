# IELTS Mock Platform

A modern, web-based computer-delivered **IELTS Reading Mock Test System** built with **Next.js 16 (App Router)**, **React 19**, **Prisma ORM**, **PostgreSQL**, and **Tailwind CSS**.

---

## 📁 Project Structure & File Overview

Below is the complete file and directory layout of `ielts-mock`:

```text
ielts-mock/
├── prisma/                          # Database configuration and schema
│   ├── migrations/                  # Database migration history files
│   ├── schema.prisma                # Database schema (Books, Tests, Passages, Questions, Attempts)
│   └── seed.ts                      # Seeder script for initial IELTS practice data
│
├── public/                          # Static public assets (images, icons, etc.)
│
├── src/                             # Source code root
│   ├── app/                         # Next.js App Router (Pages, Layouts, Server Actions)
│   │   ├── admin/                   # Admin Panel for Content Management
│   │   │   ├── books/               # Cambridge IELTS Book Management
│   │   │   │   ├── [id]/            # Individual Book Details Page
│   │   │   │   │   └── page.tsx     # Book view & associated test listing
│   │   │   │   ├── BookForm.tsx     # Form component for creating/editing Books
│   │   │   │   ├── DeleteBookButton.tsx # Action button to delete a book
│   │   │   │   ├── actions.ts       # Server Actions for Book CRUD
│   │   │   │   └── page.tsx         # Books overview listing page
│   │   │   │
│   │   │   ├── passages/            # Reading Passage & Question Group Manager
│   │   │   │   ├── [id]/            # Passage details & question builder
│   │   │   │   │   ├── edit/        # Edit passage metadata/content page
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── groups/      # Group-level editing route
│   │   │   │   │   │   └── [groupId]/edit/page.tsx
│   │   │   │   │   ├── AddQuestionGroup.tsx        # Attach Question Group component
│   │   │   │   │   ├── DeleteQuestionGroupButton.tsx # Delete group action
│   │   │   │   │   ├── EditQuestionGroupButton.tsx   # Edit group action trigger
│   │   │   │   │   ├── MultipleChoiceEditor.tsx    # Multiple Choice question builder
│   │   │   │   │   ├── QuestionEditor.tsx          # General Question builder interface
│   │   │   │   │   ├── QuestionGroupEditor.tsx     # Question group layout manager
│   │   │   │   │   ├── QuestionGroupForm.tsx       # Question group settings form
│   │   │   │   │   ├── TFNGEditor.tsx              # True/False/Not Given builder
│   │   │   │   │   └── page.tsx                    # Passage detailed editor page
│   │   │   │   ├── DeletePassageButton.tsx  # Delete passage action button
│   │   │   │   ├── PassageContentEditor.tsx # Rich text/paragraph editor for passages
│   │   │   │   ├── PassageForm.tsx          # Form for passage title & test assignment
│   │   │   │   ├── actions.ts               # Server Actions for Passages & Questions
│   │   │   │   └── page.tsx                 # Passages listing page
│   │   │   │
│   │   │   ├── questions/           # Direct Question Management
│   │   │   │   ├── DeleteQuestionButton.tsx # Question deletion action
│   │   │   │   ├── QuestionForm.tsx         # General question creation form
│   │   │   │   ├── actions.ts               # Question Server Actions
│   │   │   │   └── page.tsx                 # Questions index listing
│   │   │   │
│   │   │   ├── tests/               # IELTS Test Management
│   │   │   │   ├── [id]/            # Test details page
│   │   │   │   │   └── page.tsx     # Test view with passages breakdown
│   │   │   │   ├── DeleteTestButton.tsx # Delete test action button
│   │   │   │   ├── TestForm.tsx         # Create & edit Test form
│   │   │   │   ├── actions.ts           # Server Actions for Tests CRUD
│   │   │   │   └── page.tsx             # Test list page
│   │   │   │
│   │   │   ├── layout.tsx           # Admin Panel Layout (Sidebar + Top Bar)
│   │   │   └── page.tsx             # Admin Overview / Redirect page
│   │   │
│   │   ├── test/                    # Student Test Taking Interface
│   │   │   ├── [id]/                # Test starter & session handler
│   │   │   │   ├── attempt/         # Interactive Test Attempt session
│   │   │   │   │   └── [attemptId]/ # Specific attempt view
│   │   │   │   │       ├── result/  # Test Result & Score Breakdown
│   │   │   │   │       │   └── page.tsx # Detailed score, band calculation, review
│   │   │   │   │       ├── ExamClient.tsx       # Main Split-screen Exam UI
│   │   │   │   │       ├── ExamQuestionNav.tsx  # Bottom IELTS Question Navigation Bar
│   │   │   │   │       ├── ExamTimer.tsx        # 60-minute countdown timer
│   │   │   │   │       └── page.tsx             # Attempt initializer page
│   │   │   │   └── page.tsx         # Test preview & start confirmation page
│   │   │   ├── actions.ts           # Test attempt start & submission Server Actions
│   │   │   └── page.tsx             # Student dashboard / available test list
│   │   │
│   │   ├── favicon.ico              # App favicon icon
│   │   ├── globals.css              # Global styles & Tailwind CSS imports
│   │   ├── layout.tsx               # Root App HTML Layout wrapper
│   │   └── page.tsx                 # Homepage / Student Landing page
│   │
│   ├── lib/                         # Shared libraries and configuration
│   │   └── ielts.ts                 # Prisma Database Client instance & configuration
│   │
│   └── types/                       # TypeScript definitions and interface schemas
│       └── passage.ts               # Passage data models & form types
│
├── .env                             # Environment variables (Database URL, credentials)
├── .gitignore                       # Git ignore list
├── AGENTS.md                        # AI agent instruction guidelines
├── ERD.md                           # Entity Relationship Diagram documentation
├── OVERVIEW-HASIL-M1.md             # Milestone 1 completion & overview notes
├── PANDUAN-PENGEMBANGAN.md          # Developer setup & contribution guide (Indonesian)
├── PRD.md                           # Product Requirements Document
├── README.md                        # Primary Project documentation & structure guide
├── README.me                        # Mirror documentation file
├── eslint.config.mjs                # ESLint code linting rules configuration
├── next.config.ts                   # Next.js framework configuration
├── package.json                     # NPM packages, dependencies, and build scripts
├── postcss.config.mjs               # PostCSS styling setup
├── prisma.config.ts                 # Custom Prisma runner config
└── tsconfig.json                    # TypeScript compiler configuration
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher
- **PostgreSQL**: Running instance or database connection URL

### 2. Environment Setup
Configure your database URL in `.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/ielts_mock?schema=public"
```

### 3. Database Initialization & Seeding
```bash
# Generate Prisma Client
npx prisma generate

# Run Database Migrations
npx prisma migrate dev

# Seed Sample IELTS Test Data
npx tsx prisma/seed.ts
```

### 4. Running the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to launch the application.

---

## 🛠️ Features & Stack

- **Framework**: Next.js 16 App Router (React Server Components + Server Actions)
- **Database**: PostgreSQL with Prisma ORM
- **UI & Styling**: Tailwind CSS v4 & custom components
- **Student Exam Engine**:
  - Split-pane layout (Passage text on left, questions on right)
  - Interactive timer with auto-submit
  - Question Navigator bar matching official computer-delivered IELTS layout
  - Automatic grading & band score calculation upon completion
- **Admin Management Panel**:
  - Full CRUD for Cambridge Books, Practice Tests, Passages, Question Groups, and Questions
  - Supports multiple IELTS question types: True/False/Not Given, Multiple Choice, Short Answer, Matching, Notes Completion.
