# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AutoLedger is an internal table-based data collection tool where managers design spreadsheet-like tables with per-cell visibility/edit permissions. Employees see only their own row, with auto-save.

## Tech Stack

- Next.js 14 (App Router)
- PostgreSQL with Prisma ORM
- NextAuth.js (credentials-based auth)
- react-data-grid (beta version for table UI)

## Setup

```bash
# Install dependencies
npm install --legacy-peer-deps

# Set up environment variables
cp .env.example .env
# Edit .env with your DATABASE_URL and NEXTAUTH_SECRET

# Generate Prisma client
npm run db:generate

# Push schema to database
npm run db:push

# Run dev server
npm run dev
```

## Key Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema changes to database |
| `npm run db:studio` | Open Prisma Studio |
| `npm run lint` | Run ESLint |

## Architecture

- Managers design tables and set per-cell permissions
- Employees access only their own row data
- Permissions default to visible but not editable (unless a CellPermission entry exists)
- Auto-save triggers on cell change (500ms debounce)

## File Structure

```
src/
├── app/(auth)/           # Login/register pages
├── app/(dashboard)/      # Protected dashboard pages
├── app/api/             # API routes
├── components/table/    # Grid component and cell editors
├── components/permissions/  # Permission modal
├── lib/                 # Prisma client, auth config, permissions logic
└── prisma/schema.prisma # Database schema
```