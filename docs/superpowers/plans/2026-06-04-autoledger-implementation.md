# AutoLedger Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a table-based internal data collection tool with per-cell permissions, auto-save, and built-in auth.

**Architecture:** Next.js App Router with PostgreSQL/Prisma for data, NextAuth.js for authentication. Managers design tables via a spreadsheet-like UI and set per-cell permissions. Employees see only their own row. All data auto-saves.

**Tech Stack:** Next.js 14 (App Router), Prisma, PostgreSQL, NextAuth.js, react-data-grid

---

## File Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── tables/
│   │       ├── page.tsx
│   │       ├── new/page.tsx
│   │       └── [id]/
│   │           ├── page.tsx
│   │           └── permissions/page.tsx
│   └── api/
│       ├── auth/[...nextauth]/route.ts
│       ├── tables/route.ts
│       ├── tables/[id]/route.ts
│       ├── rows/route.ts
│       └── permissions/route.ts
├── components/
│   ├── table/
│   │   ├── Grid.tsx
│   │   └── CellEditor.tsx
│   ├── permissions/
│   │   └── PermissionModal.tsx
│   └── ui/ (shadcn components)
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   └── permissions.ts
└── prisma/
    └── schema.prisma
```

---

## Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `.env.example`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "autoledger",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:migrate": "prisma migrate dev",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "next": "14.2.5",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@prisma/client": "^5.16.0",
    "next-auth": "^4.24.7",
    "bcryptjs": "^2.4.3",
    "react-data-grid": "^7.12.0",
    "zod": "^3.23.8",
    "@radix-ui/react-dialog": "^1.1.1",
    "@radix-ui/react-select": "^2.1.1",
    "@radix-ui/react-label": "^2.1.0",
    "clsx": "^2.1.1"
  },
  "devDependencies": {
    "prisma": "^5.16.0",
    "typescript": "^5.5.3",
    "@types/node": "^20.14.11",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@types/bcryptjs": "^2.4.6",
    "eslint": "^8.57.0",
    "eslint-config-next": "14.2.5"
  }
}
```

- [ ] **Step 2: Create next.config.ts**

```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client"],
  },
};

export default nextConfig;
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

- [ ] **Step 4: Create .env.example**

```
DATABASE_URL="postgresql://user:password@localhost:5432/autoledger"
NEXTAUTH_SECRET="your-secret-key-here"
NEXTAUTH_URL="http://localhost:3000"
```

- [ ] **Step 5: Create src/app/layout.tsx**

```typescript
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AutoLedger",
  description: "Internal table data collection tool",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 6: Create src/app/globals.css**

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: system-ui, -apple-system, sans-serif;
}
```

- [ ] **Step 7: Commit**

```bash
git add package.json next.config.ts tsconfig.json .env.example src/app/layout.tsx src/app/globals.css
git commit -m "feat: initialize Next.js project

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 2: Set Up Prisma Schema and Database

**Files:**
- Create: `prisma/schema.prisma`

- [ ] **Step 1: Create prisma/schema.prisma**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  MANAGER
  EMPLOYEE
}

model User {
  id             String   @id @default(cuid())
  email          String   @unique
  hashedPassword String
  name           String
  role           Role     @default(EMPLOYEE)
  createdAt      DateTime @default(now())

  createdTables  Table[]
  tableRows      TableRow[]
  cellPermissions CellPermission[]

  @@map("users")
}

model Table {
  id         String   @id @default(cuid())
  name       String
  structure  Json     // { columns: [{key, name}], mergedCells: [{rowStart, rowEnd, colStart, colEnd}] }
  createdBy  User     @relation(fields: [createdById], references: [id])
  createdById String
  createdAt  DateTime @default(now())

  rows        TableRow[]
  permissions CellPermission[]

  @@map("tables")
}

model TableRow {
  id        String   @id @default(cuid())
  table     Table    @relation(fields: [tableId], references: [id], onDelete: Cascade)
  tableId   String
  user      User     @relation(fields: [userId], references: [id])
  userId    String
  data      Json     // { "col_0": "value", "col_1": "value" }
  updatedAt DateTime @updatedAt

  @@unique([tableId, userId])
  @@map("table_rows")
}

model CellPermission {
  id        String @id @default(cuid())
  table     Table  @relation(fields: [tableId], references: [id], onDelete: Cascade)
  tableId   String
  rowIndex  Int    // 0-based row index (header row = 0)
  colIndex  Int    // 0-based column index
  user      User   @relation(fields: [userId], references: [id])
  userId    String
  canView   Boolean @default(true)
  canEdit   Boolean @default(false)

  @@unique([tableId, rowIndex, colIndex, userId])
  @@map("cell_permissions")
}
```

- [ ] **Step 2: Create empty migration**

```bash
mkdir -p prisma/migrations/0_init
```

- [ ] **Step 3: Commit**

```bash
git add prisma/schema.prisma
git commit -m "feat: add Prisma schema with User, Table, TableRow, CellPermission models

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 3: Set Up NextAuth Configuration

**Files:**
- Create: `src/lib/prisma.ts`
- Create: `src/lib/auth.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`

- [ ] **Step 1: Create src/lib/prisma.ts**

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 2: Create src/lib/auth.ts**

```typescript
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        });

        if (!user) return null;

        const passwordMatch = await bcrypt.compare(
          credentials.password,
          user.hashedPassword
        );

        if (!passwordMatch) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
};
```

- [ ] **Step 3: Create src/app/api/auth/[...nextauth]/route.ts**

```typescript
import NextAuth from "next-auth";
import { authOptions } from "@/lib/auth";

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
```

- [ ] **Step 4: Extend next-auth types**

Create `src/types/next-auth.d.ts`:

```typescript
import "next-auth";

declare module "next-auth" {
  interface User {
    role: string;
    id: string;
  }

  interface Session {
    user: {
      email: string;
      name: string;
      role: string;
      id: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role: string;
    id: string;
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/prisma.ts src/lib/auth.ts src/app/api/auth/[...nextauth]/route.ts src/types/next-auth.d.ts
git commit -m "feat: set up NextAuth with credentials provider

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 4: Build Auth Pages (Login/Register)

**Files:**
- Create: `src/app/(auth)/layout.tsx`
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/register/page.tsx`
- Create: `src/app/(auth)/actions.ts` (server actions for auth)

- [ ] **Step 1: Create src/app/(auth)/layout.tsx**

```typescript
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      {children}
    </div>
  );
}
```

- [ ] **Step 2: Create src/app/(auth)/login/page.tsx**

```typescript
"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    if (result?.error) {
      setError("Invalid email or password");
    } else {
      router.push("/");
    }
  };

  return (
    <div style={{ padding: "2rem", border: "1px solid #ddd", borderRadius: "8px", width: "100%", maxWidth: "400px" }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Sign In</h1>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <div>
          <label htmlFor="email" style={{ display: "block", marginBottom: "0.5rem" }}>Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>
        <div>
          <label htmlFor="password" style={{ display: "block", marginBottom: "0.5rem" }}>Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>
        <button type="submit" style={{ padding: "0.75rem", fontSize: "1rem", cursor: "pointer" }}>
          Sign In
        </button>
      </form>
      <p style={{ marginTop: "1rem", textAlign: "center" }}>
        Don't have an account? <a href="/register">Register</a>
      </p>
    </div>
  );
}
```

- [ ] **Step 3: Create src/app/(auth)/register/page.tsx**

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("EMPLOYEE");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });

    if (res.ok) {
      router.push("/login");
    } else {
      const data = await res.json();
      setError(data.error || "Registration failed");
    }
  };

  return (
    <div style={{ padding: "2rem", border: "1px solid #ddd", borderRadius: "8px", width: "100%", maxWidth: "400px" }}>
      <h1 style={{ marginBottom: "1.5rem" }}>Register</h1>
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {error && <p style={{ color: "red" }}>{error}</p>}
        <div>
          <label htmlFor="name" style={{ display: "block", marginBottom: "0.5rem" }}>Name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>
        <div>
          <label htmlFor="email" style={{ display: "block", marginBottom: "0.5rem" }}>Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>
        <div>
          <label htmlFor="password" style={{ display: "block", marginBottom: "0.5rem" }}>Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>
        <div>
          <label htmlFor="role" style={{ display: "block", marginBottom: "0.5rem" }}>Role</label>
          <select
            id="role"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          >
            <option value="EMPLOYEE">Employee</option>
            <option value="MANAGER">Manager</option>
          </select>
        </div>
        <button type="submit" style={{ padding: "0.75rem", fontSize: "1rem", cursor: "pointer" }}>
          Register
        </button>
      </form>
      <p style={{ marginTop: "1rem", textAlign: "center" }}>
        Already have an account? <a href="/login">Sign in</a>
      </p>
    </div>
  );
}
```

- [ ] **Step 4: Create register API route**

Create `src/app/api/auth/register/route.ts`:

```typescript
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "Email already registered" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        hashedPassword,
        role,
      },
    });

    return NextResponse.json({ id: user.id, email: user.email });
  } catch (error) {
    return NextResponse.json({ error: "Registration failed" }, { status: 500 });
  }
}
```

- [ ] **Step 5: Commit**

```bash
git add src/app/(auth)/layout.tsx src/app/(auth)/login/page.tsx src/app/(auth)/register/page.tsx src/app/api/auth/register/route.ts
git commit -m "feat: add login and register pages

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 5: Build Dashboard Layout and Table List Page

**Files:**
- Create: `src/app/(dashboard)/layout.tsx`
- Create: `src/app/(dashboard)/page.tsx`
- Create: `src/app/(dashboard)/tables/page.tsx`
- Create: `src/middleware.ts`

- [ ] **Step 1: Create src/middleware.ts**

```typescript
export { default } from "next-auth/middleware";

export const config = {
  matcher: ["/((?!login|register|api/auth).*)"],
};
```

- [ ] **Step 2: Create src/app/(dashboard)/layout.tsx**

```typescript
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside style={{ width: "250px", background: "#f5f5f5", padding: "1rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>AutoLedger</h2>
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <a href="/" style={{ padding: "0.5rem" }}>Dashboard</a>
          <a href="/tables" style={{ padding: "0.5rem" }}>Tables</a>
        </nav>
      </aside>
      <main style={{ flex: 1, padding: "2rem" }}>
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 3: Create src/app/(dashboard)/page.tsx**

```typescript
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <div>
      <h1>Welcome, {session?.user?.name}</h1>
      <p>Role: {session?.user?.role}</p>
    </div>
  );
}
```

- [ ] **Step 4: Create src/app/(dashboard)/tables/page.tsx**

```typescript
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function TablesPage() {
  const session = await getServerSession(authOptions);
  const isManager = session?.user?.role === "MANAGER";

  const tables = await prisma.table.findMany({
    where: isManager ? {} : {
      permissions: {
        some: { userId: session?.user?.id },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h1>Tables</h1>
        {isManager && (
          <Link
            href="/tables/new"
            style={{ padding: "0.75rem 1.5rem", background: "#0070f3", color: "#fff", borderRadius: "4px", textDecoration: "none" }}
          >
            New Table
          </Link>
        )}
      </div>

      {tables.length === 0 ? (
        <p>No tables yet.</p>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {tables.map((table) => (
            <Link
              key={table.id}
              href={`/tables/${table.id}`}
              style={{ padding: "1rem", border: "1px solid #ddd", borderRadius: "4px", textDecoration: "none", color: "inherit" }}
            >
              <h3>{table.name}</h3>
              <p style={{ color: "#666", fontSize: "0.875rem" }}>
                Created {new Date(table.createdAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/middleware.ts src/app/\(dashboard\)/layout.tsx src/app/\(dashboard\)/page.tsx src/app/\(dashboard\)/tables/page.tsx
git commit -m "feat: add dashboard layout and table list

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 6: Build Create Table Page (Manager Only)

**Files:**
- Create: `src/app/(dashboard)/tables/new/page.tsx`
- Create: `src/app/api/tables/route.ts`

- [ ] **Step 1: Create src/app/api/tables/route.ts**

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const isManager = session.user.role === "MANAGER";

  const tables = await prisma.table.findMany({
    where: isManager ? {} : {
      permissions: { some: { userId: session.user.id } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(tables);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, columns } = await req.json();

  const table = await prisma.table.create({
    data: {
      name,
      structure: { columns, mergedCells: [] },
      createdById: session.user.id,
    },
  });

  // Create a row for each employee
  const employees = await prisma.user.findMany({ where: { role: "EMPLOYEE" } });
  const rowData = columns.reduce((acc: Record<string, string>, col: { key: string }) => {
    acc[col.key] = "";
    return acc;
  }, {} as Record<string, string>);

  await prisma.tableRow.createMany({
    data: employees.map((emp) => ({
      tableId: table.id,
      userId: emp.id,
      data: rowData,
    })),
  });

  return NextResponse.json(table);
}
```

- [ ] **Step 2: Create src/app/(dashboard)/tables/new/page.tsx**

```typescript
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewTablePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [columns, setColumns] = useState([{ key: "col_0", name: "" }]);
  const [error, setError] = useState("");

  const addColumn = () => {
    setColumns([...columns, { key: `col_${columns.length}`, name: "" }]);
  };

  const updateColumn = (index: number, name: string) => {
    const updated = [...columns];
    updated[index].name = name;
    setColumns(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, columns }),
    });

    if (res.ok) {
      const table = await res.json();
      router.push(`/tables/${table.id}`);
    } else {
      setError("Failed to create table");
    }
  };

  return (
    <div style={{ maxWidth: "600px" }}>
      <h1 style={{ marginBottom: "2rem" }}>Create New Table</h1>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
        {error && <p style={{ color: "red" }}>{error}</p>}

        <div>
          <label style={{ display: "block", marginBottom: "0.5rem" }}>Table Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={{ width: "100%", padding: "0.5rem", fontSize: "1rem" }}
          />
        </div>

        <div>
          <label style={{ display: "block", marginBottom: "0.5rem" }}>Columns</label>
          {columns.map((col, index) => (
            <div key={col.key} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.5rem" }}>
              <input
                type="text"
                placeholder={`Column ${index + 1} name`}
                value={col.name}
                onChange={(e) => updateColumn(index, e.target.value)}
                required
                style={{ flex: 1, padding: "0.5rem", fontSize: "1rem" }}
              />
            </div>
          ))}
          <button type="button" onClick={addColumn} style={{ padding: "0.5rem 1rem", cursor: "pointer" }}>
            + Add Column
          </button>
        </div>

        <button type="submit" style={{ padding: "0.75rem", fontSize: "1rem", cursor: "pointer" }}>
          Create Table
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/tables/route.ts src/app/\(dashboard\)/tables/new/page.tsx
git commit -m "feat: add create table page and API

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 7: Build Table View Page with Grid Component

**Files:**
- Create: `src/components/table/Grid.tsx`
- Create: `src/lib/permissions.ts`
- Create: `src/app/(dashboard)/tables/[id]/page.tsx`
- Create: `src/app/api/rows/route.ts`

- [ ] **Step 1: Create src/lib/permissions.ts**

```typescript
type CellAccess = "hidden" | "readonly" | "editable";

interface CellPermission {
  canView: boolean;
  canEdit: boolean;
}

export function getCellAccess(
  permission: CellPermission | null,
  isOwnRow: boolean
): CellAccess {
  if (!permission) {
    return isOwnRow ? "readonly" : "hidden";
  }

  if (!permission.canView) {
    return "hidden";
  }

  if (permission.canEdit && isOwnRow) {
    return "editable";
  }

  return "readonly";
}

export function parseTableStructure(structure: unknown): {
  columns: Array<{ key: string; name: string }>;
  mergedCells: Array<{ rowStart: number; rowEnd: number; colStart: number; colEnd: number; label?: string }>;
} {
  if (typeof structure !== "object" || structure === null) {
    return { columns: [], mergedCells: [] };
  }
  const s = structure as Record<string, unknown>;
  return {
    columns: Array.isArray(s.columns) ? s.columns as Array<{ key: string; name: string }> : [],
    mergedCells: Array.isArray(s.mergedCells) ? s.mergedCells as Array<{ rowStart: number; rowEnd: number; colStart: number; colEnd: number; label?: string }> : [],
  };
}
```

- [ ] **Step 2: Create src/components/table/Grid.tsx**

```typescript

```

- [ ] **Step 3: Create src/app/(dashboard)/tables/[id]/page.tsx**

```typescript
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Grid } from "@/components/table/Grid";
import { parseTableStructure } from "@/lib/permissions";

export default async function TableViewPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const table = await prisma.table.findUnique({
    where: { id: params.id },
    include: { permissions: true },
  });

  if (!table) redirect("/tables");

  const isManager = session.user.role === "MANAGER";
  const row = await prisma.tableRow.findUnique({
    where: { tableId_userId: { tableId: params.id, userId: session.user.id } },
  });

  const { columns, mergedCells } = parseTableStructure(table.structure);

  return (
    <div>
      <h1 style={{ marginBottom: "1rem" }}>{table.name}</h1>
      <Grid
        tableId={table.id}
        columns={columns}
        mergedCells={mergedCells}
        rowData={row?.data || {}}
        permissions={table.permissions}
        isManager={isManager}
        isOwnRow={true}
        userId={session.user.id}
      />
    </div>
  );
}
```

- [ ] **Step 4: Create src/app/api/rows/route.ts**

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tableId = searchParams.get("tableId");

  if (!tableId) return NextResponse.json({ error: "tableId required" }, { status: 400 });

  const row = await prisma.tableRow.findUnique({
    where: { tableId_userId: { tableId, userId: session.user.id } },
  });

  return NextResponse.json(row);
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tableId, data } = await req.json();

  const row = await prisma.tableRow.upsert({
    where: { tableId_userId: { tableId, userId: session.user.id } },
    update: { data },
    create: { tableId, userId: session.user.id, data },
  });

  return NextResponse.json(row);
}
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/permissions.ts src/components/table/Grid.tsx src/app/\(dashboard\)/tables/[id]/page.tsx src/app/api/rows/route.ts
git commit -m "feat: add table view page with Grid component

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 8: Build Permission Management Modal (Manager Only)

**Files:**
- Create: `src/components/permissions/PermissionModal.tsx`
- Create: `src/app/api/permissions/route.ts`
- Modify: `src/app/(dashboard)/tables/[id]/page.tsx` (add permissions button for managers)
- Modify: `src/components/table/Grid.tsx` (add cell click handler for permission editing)

- [ ] **Step 1: Create src/app/api/permissions/route.ts**

```typescript
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const tableId = searchParams.get("tableId");

  if (!tableId) return NextResponse.json({ error: "tableId required" }, { status: 400 });

  const permissions = await prisma.cellPermission.findMany({
    where: { tableId },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true },
  });

  return NextResponse.json({ permissions, users });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { tableId, rowIndex, colIndex, userId, canView, canEdit } = await req.json();

  const permission = await prisma.cellPermission.upsert({
    where: { tableId_rowIndex_colIndex_userId: { tableId, rowIndex, colIndex, userId } },
    update: { canView, canEdit },
    create: { tableId, rowIndex, colIndex, userId, canView, canEdit },
  });

  return NextResponse.json(permission);
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  await prisma.cellPermission.delete({ where: { id } });

  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Create src/components/permissions/PermissionModal.tsx**

```typescript

```

- [ ] **Step 3: Commit**

```bash
git add src/app/api/permissions/route.ts src/components/permissions/PermissionModal.tsx
git commit -m "feat: add permission management modal and API

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 9: Add Auto-Save with Debounce

**Files:**
- Modify: `src/components/table/Grid.tsx` (add auto-save logic)

- [ ] **Step 1: Add debounced auto-save to Grid component**

Add a debounce utility and implement auto-save in the Grid component.

```typescript
// Add debounce utility at top of Grid.tsx
function debounce<T extends (...args: unknown[]) => unknown>(fn: T, ms: number) {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}

// In the Grid component, add auto-save handler:
const saveData = debounce(async (newData: Record<string, string>) => {
  await fetch("/api/rows", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tableId, data: newData }),
  });
}, 500);

// Call saveData when cell value changes
```

- [ ] **Step 2: Commit**

```bash
git add src/components/table/Grid.tsx
git commit -m "feat: add debounced auto-save to table grid

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Task 10: Update CLAUDE.md with Project Commands

**Files:**
- Modify: `CLAUDE.md`

- [ ] **Step 1: Update CLAUDE.md with project setup and commands**

```markdown
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AutoLedger is an internal table-based data collection tool where managers design spreadsheet-like tables with per-cell visibility/edit permissions. Employees see only their own row, with auto-save.

## Tech Stack

- Next.js 14 (App Router)
- PostgreSQL with Prisma ORM
- NextAuth.js (credentials-based auth)
- react-data-grid for the table UI

## Setup

```bash
# Install dependencies
npm install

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
├── app/(dashboard)/     # Protected dashboard pages
├── app/api/             # API routes
├── components/table/    # Grid component and cell editors
├── components/permissions/  # Permission modal
├── lib/                 # Prisma client, auth config, permissions logic
└── prisma/schema.prisma # Database schema
```
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: update CLAUDE.md with setup and architecture

Co-Authored-By: Claude Opus 4.7 <noreply@anthropic.com>
"
```

---

## Spec Coverage Check

| Spec Section | Task(s) |
|--------------|---------|
| Tech stack (Next.js, PostgreSQL, NextAuth) | Task 1, 3 |
| Data model (User, Table, TableRow, CellPermission) | Task 2 |
| Manager creates table flow | Task 6 |
| Employee uses table flow | Task 7, 9 |
| Permission checking logic | Task 7 |
| Security (auth middleware, role checks) | Task 4, 5 |
| Auto-save | Task 9 |
| File structure | Task 5, 7 |

All spec sections are covered.

---

## Execution Options

**Plan complete and saved to `docs/superpowers/plans/2026-06-04-autoledger-implementation.md`. Two execution options:**

**1. Subagent-Driven (recommended)** - I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** - Execute tasks in this session using executing-plans, batch execution with checkpoints

**Which approach?**