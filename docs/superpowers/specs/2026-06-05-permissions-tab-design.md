# Permissions Tab — Design Spec

## Date: 2026-06-05

## Context

AutoLedger allows managers to design spreadsheet-like tables with per-cell visibility/edit permissions. Currently, the `PermissionModal` component exists but is never triggered — there's no UI for managers to manage cell permissions. Employees can only see their own row data.

## Goal

Allow managers to grant cell-level access to employees entirely through the web UI — no SQL needed. A new "Permissions" tab on the table view page shows all employees and their cell permissions in a matrix, which managers can edit by clicking cells.

---

## 1. UI Layout

### Table View Page Tabs
The table view page (`src/app/(dashboard)/tables/[id]/page.tsx`) gains a tab switcher:

- **View Data** — existing single-row view (manager sees own data)
- **Permissions** — new matrix view showing all employee rows

### Permissions Matrix View
- Shows all table rows (one per employee) as a grid
- Columns = table columns (from `table.structure.columns`)
- Rows = employees (from `TableRow` records)
- Manager row is always first, locked, shown with "Full" on all cells
- Each cell shows permission status: Edit (amber), View (blue), or Hidden (dark)
- Clicking any employee cell opens the Permission Editor popup

### Permission Editor Popup
- Modal showing all employees with View/Edit checkboxes for the selected cell
- Manager row is locked (grayed out, no toggles)
- "Save" persists via API, "Cancel" discards changes

### Color Scheme (Dark Mode)
| Status | Background | Text |
|--------|-----------|------|
| Full (Manager) | #1b5e20 | #a5d6a7 |
| Edit | #f9a825 | #000000 |
| View | #1565c0 | #90caf9 |
| Hidden | #1a1a1a | #444444 |

---

## 2. Data Flow

### Fetching Permissions
- `GET /api/permissions?tableId=TABLE_ID` already returns `{ permissions, users }`
- Extend response to include all `TableRow` records with employee names
- Client builds a 2D map: `permissions[rowIndex][colIndex][userId] = {canView, canEdit}`

### Saving Permissions
- `POST /api/permissions` upserts per-cell permission (already exists)
- Batch update: loop through all users in the modal and POST each

### Permission Resolution
- No `CellPermission` record for a user/cell → defaults to hidden (unless it's the user's own row → readonly)
- Existing `getCellAccess()` in `lib/permissions.ts` handles this

---

## 3. API Changes

### `GET /api/permissions`
**Current:** Returns `{ permissions, users }`
**Updated:** Returns `{ permissions, users, rows }` where `rows` includes employee name and rowIndex

```typescript
// New response shape
{
  permissions: CellPermission[],
  users: User[],
  rows: { userId: string; userName: string; rowIndex: number; data: Json }[]
}
```

### `POST /api/permissions`
No changes needed — already upserts correctly.

---

## 4. Components

### `PermissionsTab` (new client component)
- Fetches all permissions, users, and rows on mount
- Renders matrix grid with color-coded cells
- Manages selected cell state
- Opens `PermissionModal` on cell click

### `PermissionModal` (existing, needs integration)
- Already implements user list with View/Edit checkboxes
- Needs to filter checkboxes to only show relevant users (not self)
- Manager row always locked

### `Grid` (existing, no changes for Permissions tab)
- The Permissions tab has its own rendering — `Grid.tsx` is only for the View Data tab

---

## 5. Files to Change

| File | Change |
|------|--------|
| `src/app/(dashboard)/tables/[id]/page.tsx` | Add tabs, conditionally render `Grid` or `PermissionsTab` |
| `src/app/api/permissions/route.ts` | Update GET to include rows with employee data |
| `src/components/table/PermissionsTab.tsx` | **New** — matrix grid UI |
| `src/components/permissions/PermissionModal.tsx` | Minor updates for integration |

---

## 6. Out of Scope

- Editing table structure (columns, merged cells)
- Creating/deleting tables or rows
- Bulk permission operations (copy permissions from one cell to others)
- Light mode styling (dark mode only for now)

---

## 7. Success Criteria

1. Manager can switch to "Permissions" tab and see all employees' rows
2. Manager can click any employee cell and see/edit View/Edit permissions
3. Manager's own row is always locked — cannot be changed
4. Changes persist via the existing POST API
5. Colors match the Warm Accent theme specified above