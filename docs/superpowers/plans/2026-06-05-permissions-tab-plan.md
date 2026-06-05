# Permissions Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow managers to view and edit per-cell permissions for all employees through a new "Permissions" tab on the table view page.

**Architecture:** A new client-side `PermissionsTab` component renders a matrix of all employee rows and columns. Managers click any cell to open a `PermissionModal` popup, which persists via the existing POST API. The existing `Grid` component is unchanged and handles the "View Data" tab. The GET `/api/permissions` endpoint is extended to return all table rows with employee names.

**Tech Stack:** Next.js 14 (App Router), React, Prisma, NextAuth, dark-mode styling with inline CSS.

---

## File Inventory

| File | Responsibility |
|------|---------------|
| `src/app/api/permissions/route.ts` | GET extended to return rows; POST unchanged |
| `src/components/permissions/PermissionModal.tsx` | Minor props update to accept initial permissions |
| `src/components/table/PermissionsTab.tsx` | **New** — matrix grid, cell click handler, opens modal |
| `src/app/(dashboard)/tables/[id]/page.tsx` | Add tab switcher, render PermissionsTab or Grid based on tab |

---

## Task 1: Extend GET /api/permissions to Return Rows

**Files:**
- Modify: `src/app/api/permissions/route.ts:1-27`

**Steps:**

- [ ] **Step 1: Review current GET handler**

Read `src/app/api/permissions/route.ts` lines 1-27 to understand current return shape.

- [ ] **Step 2: Modify GET to include TableRow records**

Replace the GET handler body (lines 6-19) with:

```typescript
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "MANAGER") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const tableId = searchParams.get("tableId");

  if (!tableId) return NextResponse.json({ error: "tableId required" }, { status: 400 });

  const [permissions, users, rows] = await Promise.all([
    prisma.cellPermission.findMany({
      where: { tableId },
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    prisma.user.findMany({ select: { id: true, name: true, email: true } }),
    prisma.tableRow.findMany({
      where: { tableId },
      include: { user: { select: { id: true, name: true } } },
    }),
  ]);

  return NextResponse.json({ permissions, users, rows });
}
```

- [ ] **Step 3: Run dev server and test the endpoint**

Run: `npm run dev`
Open: `http://localhost:3000/api/permissions?tableId=TEST_ID` (as a logged-in manager)
Expected: JSON response includes `permissions`, `users`, and `rows` arrays

- [ ] **Step 4: Commit**

```bash
git add src/app/api/permissions/route.ts
git commit -m "feat(api): extend GET /permissions to return table rows"
```

---

## Task 2: Create PermissionsTab Component

**Files:**
- Create: `src/components/table/PermissionsTab.tsx`
- Modify: `src/app/(dashboard)/tables/[id]/page.tsx` (Task 4)

**Steps:**

- [ ] **Step 1: Write the component**

Create `src/components/table/PermissionsTab.tsx` with the following content:

```tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { PermissionModal } from "@/components/permissions/PermissionModal";

interface User { id: string; name: string; email: string; }
interface Permission { id: string; userId: string; rowIndex: number; colIndex: number; canView: boolean; canEdit: boolean; }
interface TableRow { userId: string; user: { id: string; name: string }; rowIndex: number; data: Record<string, string>; }

interface Props {
  tableId: string;
  columns: Array<{ key: string; name: string }>;
  managerId: string;
  managerName: string;
}

const COLORS = {
  full: { bg: "#1b5e20", text: "#a5d6a7" },
  edit: { bg: "#f9a825", text: "#000000" },
  view: { bg: "#1565c0", text: "#90caf9" },
  hidden: { bg: "#1a1a1a", text: "#444444" },
};

export function PermissionsTab({ tableId, columns, managerId, managerName }: Props) {
  const [users, setUsers] = useState<User[]>([]);
  const [rows, setRows] = useState<TableRow[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ rowIndex: number; colIndex: number } | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    fetch(`/api/permissions?tableId=${tableId}`)
      .then((r) => r.json())
      .then((data) => {
        setUsers(data.users);
        setRows(data.rows);
        setPermissions(data.permissions);
      });
  }, [tableId]);

  const getPermissionStatus = useCallback(
    (rowIndex: number, colIndex: number, userId: string) => {
      if (userId === managerId) return "full";
      const p = permissions.find(
        (x) => x.rowIndex === rowIndex && x.colIndex === colIndex && x.userId === userId
      );
      if (!p) return "hidden";
      if (p.canEdit) return "edit";
      if (p.canView) return "view";
      return "hidden";
    },
    [permissions, managerId]
  );

  const handleCellClick = (rowIndex: number, colIndex: number, userId: string) => {
    if (userId === managerId) return;
    setSelectedCell({ rowIndex, colIndex });
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedCell(null);
  };

  const handlePermissionChange = () => {
    fetch(`/api/permissions?tableId=${tableId}`)
      .then((r) => r.json())
      .then((data) => setPermissions(data.permissions));
  };

  if (rows.length === 0) return <p>No employee rows yet.</p>;

  return (
    <div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ borderCollapse: "collapse", width: "100%", fontSize: "13px" }}>
          <thead>
            <tr style={{ background: "#2a2a2a" }}>
              <th style={thStyle}>Employee</th>
              {columns.map((col) => (
                <th key={col.key} style={thStyle}>{col.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Manager row */}
            <tr style={{ background: "#1a1a1a" }}>
              <td style={{ ...tdStyle, color: "#ffd700", fontWeight: "bold" }}>{managerName} (You)</td>
              {columns.map((col) => (
                <td key={col.key} style={{ ...tdStyle, background: COLORS.full.bg, color: COLORS.full.text }}>
                  Full
                </td>
              ))}
            </tr>
            {/* Employee rows */}
            {rows.map((row) => (
              <tr key={row.userId} style={{ background: "#252525" }}>
                <td style={{ ...tdStyle, color: "#e0e0e0" }}>{row.user.name}</td>
                {columns.map((col, colIdx) => {
                  const status = getPermissionStatus(row.rowIndex, colIdx, row.userId);
                  const color = COLORS[status as keyof typeof COLORS];
                  return (
                    <td
                      key={col.key}
                      style={{
                        ...tdStyle,
                        background: color.bg,
                        color: color.text,
                        cursor: row.userId === managerId ? "default" : "pointer",
                      }}
                      onClick={() => handleCellClick(row.rowIndex, colIdx, row.userId)}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: "1rem", marginTop: "8px", fontSize: "11px", color: "#e0e0e0" }}>
        <span><span style={{ background: COLORS.full.bg, color: COLORS.full.text, padding: "2px 6px" }}>Full</span> = all permissions</span>
        <span><span style={{ background: COLORS.edit.bg, color: COLORS.edit.text, padding: "2px 6px" }}>Edit</span> = can edit</span>
        <span><span style={{ background: COLORS.view.bg, color: COLORS.view.text, padding: "2px 6px" }}>View</span> = view only</span>
        <span><span style={{ background: COLORS.hidden.bg, color: COLORS.hidden.text, padding: "2px 6px", border: "1px solid #333" }}>Hidden</span> = hidden</span>
      </div>
      {selectedCell && (
        <PermissionModal
          isOpen={modalOpen}
          onClose={handleModalClose}
          tableId={tableId}
          rowIndex={selectedCell.rowIndex}
          colIndex={selectedCell.colIndex}
          onSave={handlePermissionChange}
        />
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = {
  border: "1px solid #444",
  padding: "6px",
  textAlign: "left",
  color: "#e0e0e0",
};

const tdStyle: React.CSSProperties = {
  border: "1px solid #444",
  padding: "6px",
};
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit src/components/table/PermissionsTab.tsx`
Expected: No errors (may show "cannot find module" for Next.js imports — that's fine, full check runs at build)

- [ ] **Step 3: Commit**

```bash
git add src/components/table/PermissionsTab.tsx
git commit -m "feat: create PermissionsTab matrix component"
```

---

## Task 3: Update PermissionModal for Row Index Filtering

**Files:**
- Modify: `src/components/permissions/PermissionModal.tsx`

**Steps:**

- [ ] **Step 1: Read current PermissionModal**

Read `src/components/permissions/PermissionModal.tsx` to understand current checkbox rendering.

- [ ] **Step 2: Update to exclude manager from checkbox list**

The modal currently shows all users including the manager. Find the `users.map` section and add a filter to skip the manager:

In the `handleSave` function, when building the permissions payload, the manager userId should be skipped or set with full access.

Update the `fetchPermissions` function to skip the logged-in manager when building the checkbox list:

In `src/components/permissions/PermissionModal.tsx`, after fetching permissions, add filtering. The simplest change is to filter out the manager in the render:

Find this section around line 122:
```tsx
{users.map((user) => (
```

Change to:
```tsx
{users.filter((user) => user.id !== session?.user?.id).map((user) => (
```

Note: You'll need to access the session. Since `PermissionModal` is already `"use client"`, you can use `useSession` from `next-auth/react`. Add this import and hook if not present:
```tsx
import { useSession } from "next-auth/react";
// ... inside component:
const { data: session } = useSession();
```

- [ ] **Step 3: Commit**

```bash
git add src/components/permissions/PermissionModal.tsx
git commit -m "feat(permissions): exclude manager from permission checkboxes"
```

---

## Task 4: Add Tabs to Table View Page

**Files:**
- Modify: `src/app/(dashboard)/tables/[id]/page.tsx`

**Steps:**

- [ ] **Step 1: Read current table view page**

Read `src/app/(dashboard)/tables/[id]/page.tsx` in full.

- [ ] **Step 2: Convert to client component with tabs**

The current page is a Server Component. Replace its content with a client component wrapper that manages tab state:

```tsx
"use client";

import { useState } from "react";
import { Grid } from "@/components/table/Grid";
import { PermissionsTab } from "@/components/table/PermissionsTab";
import { parseTableStructure } from "@/lib/permissions";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";

export default async function TableViewPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");

  const table = await prisma.table.findUnique({
    where: { id: params.id },
    include: { permissions: true },
  });

  if (!table) redirect("/tables");

  const { columns, mergedCells } = parseTableStructure(table.structure);
  const isManager = session.user.role === "MANAGER";
  const row = await prisma.tableRow.findUnique({
    where: { tableId_userId: { tableId: params.id, userId: session.user.id } },
  });

  return (
    <TableViewClient
      table={table}
      columns={columns}
      mergedCells={mergedCells}
      rowData={row?.data as Record<string, string> || {}}
      permissions={table.permissions.map((p) => ({
        rowIndex: p.rowIndex,
        colIndex: p.colIndex,
        userId: p.userId,
        canView: p.canView,
        canEdit: p.canEdit,
      }))}
      isManager={isManager}
      userId={session.user.id}
      userName={session.user.name || ""}
    />
  );
}

import { Table } from "@prisma/client";

function TableViewClient({
  table,
  columns,
  mergedCells,
  rowData,
  permissions,
  isManager,
  userId,
  userName,
}: {
  table: Table;
  columns: Array<{ key: string; name: string }>;
  mergedCells: Array<{ rowStart: number; rowEnd: number; colStart: number; colEnd: number; label?: string }>;
  rowData: Record<string, string>;
  permissions: Array<{ rowIndex: number; colIndex: number; userId: string; canView: boolean; canEdit: boolean }>;
  isManager: boolean;
  userId: string;
  userName: string;
}) {
  const [activeTab, setActiveTab] = useState<"view" | "permissions">("view");

  return (
    <div>
      <h1 style={{ marginBottom: "1rem" }}>{table.name}</h1>
      {isManager && (
        <div style={{ display: "flex", gap: "0", marginBottom: "1rem" }}>
          <button
            onClick={() => setActiveTab("view")}
            style={{
              padding: "8px 16px",
              background: activeTab === "view" ? "#0070f3" : "#333",
              color: "white",
              border: "1px solid #555",
              cursor: "pointer",
            }}
          >
            View Data
          </button>
          <button
            onClick={() => setActiveTab("permissions")}
            style={{
              padding: "8px 16px",
              background: activeTab === "permissions" ? "#0070f3" : "#333",
              color: "white",
              border: "1px solid #555",
              borderLeft: "none",
              cursor: "pointer",
            }}
          >
            Permissions
          </button>
        </div>
      )}
      {activeTab === "view" ? (
        <Grid
          tableId={table.id}
          columns={columns}
          mergedCells={mergedCells}
          rowData={rowData}
          permissions={permissions}
          isManager={isManager}
          isOwnRow={true}
          userId={userId}
        />
      ) : (
        <PermissionsTab
          tableId={table.id}
          columns={columns}
          managerId={userId}
          managerName={userName}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify the page renders**

Run: `npm run dev`
Navigate to a table page. Manager should see "View Data" and "Permissions" tabs. Clicking Permissions should show the matrix.

- [ ] **Step 4: Commit**

```bash
git add "src/app/(dashboard)/tables/[id]/page.tsx"
git commit -m "feat: add View Data / Permissions tabs to table view"
```

---

## Self-Review Checklist

- [ ] Spec coverage: All 5 success criteria have tasks
  1. Tab switching → Task 4
  2. Click cell + edit permissions → Tasks 2, 3
  3. Manager row locked → Tasks 2 (managerId check), 3 (filter in modal)
  4. Changes persist via POST API → Tasks 2, 3 (handlePermissionChange refetch)
  5. Colors match Warm Accent → Task 2 (COLORS constant)
- [ ] No placeholders: All code blocks are complete, no TBD/TODO
- [ ] Type consistency: `TableRow` interface in Task 2 matches `prisma.tableRow.findMany` return shape (user include)
- [ ] API: GET /api/permissions returns `rows` array (Task 1), used by PermissionsTab (Task 2)
- [ ] Modal: PermissionModal already has all needed props, only filter change (Task 3)

---

**Plan complete and saved to `docs/superpowers/plans/2026-06-05-permissions-tab-plan.md`.**

Two execution options:

**1. Subagent-Driven (recommended)** — I dispatch a fresh subagent per task, review between tasks, fast iteration

**2. Inline Execution** — Execute tasks in this session using executing-plans, batch execution with checkpoints

Which approach?