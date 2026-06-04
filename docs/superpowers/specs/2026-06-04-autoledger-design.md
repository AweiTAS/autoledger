# AutoLedger — Internal Table Data Collection Tool

**Date:** 2026-06-04
**Status:** Approved

## Overview

A table-based internal data collection tool where managers design spreadsheet-like tables with merged cells, and assign per-cell visibility/edit permissions per employee. Employees see only their own row, auto-save edits, with built-in auth and PostgreSQL storage.

## Tech Stack

- **Next.js** (App Router) — full-stack React framework
- **PostgreSQL** — relational data with Prisma ORM
- **NextAuth.js** — built-in authentication (email/password)
- **Self-hosted** — deploy on your own server

## Data Model

### User
| Field | Type | Notes |
|-------|------|-------|
| id | UUID | Primary key |
| email | String | Unique |
| hashed_password | String | |
| name | String | |
| role | Enum | MANAGER or EMPLOYEE |
| created_at | DateTime | |

### Table
| Field | Type | Notes |
|-------|------|-------|
| id | UUID | Primary key |
| name | String | |
| created_by | User.id | Foreign key |
| structure | JSON | Merged cells config, column definitions |
| created_at | DateTime | |

### TableRow
| Field | Type | Notes |
|-------|------|-------|
| id | UUID | Primary key |
| table_id | Table.id | Foreign key |
| user_id | User.id | Foreign key, unique with table_id |
| data | JSON | Key-value pairs: { "col_1": "value", "col_2": "value" } |
| updated_at | DateTime | |

### CellPermission
| Field | Type | Notes |
|-------|------|-------|
| id | UUID | Primary key |
| table_id | Table.id | Foreign key |
| row_index | Int | 0-based row index within the table |
| col_index | Int | 0-based column index |
| user_id | User.id | Foreign key |
| can_view | Boolean | |
| can_edit | Boolean | |

**Default behavior:** When no CellPermission entry exists for a cell+user combination, the default is `can_view=true, can_edit=false`.

This means managers only need to create permission entries for cells that differ from the default (hidden cells or editable cells).

## Key Flows

### Manager Creates a Table

1. Manager navigates to "New Table"
2. Enters table name
3. Adds columns (each column has a `col_key` like `col_0`, `col_1` and a display name)
4. Optionally creates merged cell regions by selecting a range and defining the merge
5. Clicks cells to set permissions — a modal appears where they assign which employees can view/edit that cell
6. Table is now "live" and employees can access it

### Employee Uses a Table

1. Employee opens a table
2. System returns only their TableRow (enforced at query level)
3. Cell rendering rules:
   - **No permission entry + not user's row:** Cell is hidden (not rendered)
   - **No permission entry + is user's row:** Cell is visible but not editable (read-only text)
   - **Permission entry with can_edit=true:** Cell is an editable input
   - **Permission entry with can_view=false:** Cell is hidden entirely
4. Employee types in editable cells
5. Auto-save triggers on every keystroke (debounced 500ms) via API call to update their TableRow

### Table Structure JSON Format

```json
{
  "columns": [
    { "key": "col_0", "name": "Employee Name" },
    { "key": "col_1", "name": "Department" },
    { "key": "col_2", "name": "Weekly Report" }
  ],
  "mergedCells": [
    { "rowStart": 0, "rowEnd": 0, "colStart": 0, "colEnd": 2, "label": "Header Row" }
  ]
}
```

### Permission Checking Logic

```typescript
function getCellAccess(cellPermission, isOwnRow, userId, tableId): 'hidden' | 'readonly' | 'editable' {
  if (!cellPermission) {
    // No explicit permission set
    return isOwnRow ? 'readonly' : 'hidden';
  }

  if (!cellPermission.can_view) {
    return 'hidden';
  }

  if (cellPermission.can_edit && isOwnRow) {
    return 'editable';
  }

  return 'readonly';
}
```

## Security

- All routes protected by NextAuth session middleware
- Manager-only routes: create/edit tables, manage permissions (role check)
- Employees can only access their own TableRow data (Prisma where clause filter on user_id)
- Prisma middleware enforces row-level security on all queries

## File Structure

```
src/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/
│   │   ├── layout.tsx       # Protected layout with sidebar
│   │   ├── page.tsx         # Dashboard home
│   │   └── tables/
│   │       ├── page.tsx     # Table list
│   │       ├── new/
│   │       │   └── page.tsx # Create table
│   │       └── [id]/
│   │           ├── page.tsx # View/edit table
│   │           └── permissions/
│   │               └── page.tsx # Manage permissions (manager only)
│   └── api/
│       ├── auth/[...nextauth]/
│       ├── tables/
│       ├── rows/
│       └── permissions/
├── components/
│   ├── table/
│   │   ├── Grid.tsx         # Main spreadsheet grid component
│   │   ├── Cell.tsx         # Individual cell renderer
│   │   └── MergeOverlay.tsx # Visual overlay for merged cells
│   ├── permissions/
│   │   └── PermissionModal.tsx
│   └── ui/                  # shadcn/ui components
├── lib/
│   ├── prisma.ts
│   ├── auth.ts
│   └── permissions.ts       # getCellAccess() and helpers
└── prisma/
    └── schema.prisma
```

## API Design

### Tables

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/tables | List all tables (managers see all, employees see accessible) |
| POST | /api/tables | Create table (manager only) |
| GET | /api/tables/[id] | Get table structure |
| PUT | /api/tables/[id] | Update table structure (manager only) |
| DELETE | /api/tables/[id] | Delete table (manager only) |

### Rows

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/rows?tableId=X | Get employee's own row for table X |
| PUT | /api/rows | Update employee's own row (auto-save) |

### Permissions

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/permissions?tableId=X | Get all permissions for table X (manager only) |
| POST | /api/permissions | Create/update cell permission (manager only) |
| DELETE | /api/permissions/[id] | Remove permission override (reverts to default) |

## Implementation Notes

- Use `react-data-grid` or `@handsontable/react` for the spreadsheet component
- Merged cells handled via colspan/rowspan attributes in the grid
- Prisma transactions for creating table + default row for each employee
- Debounce auto-save with 500ms delay
- Optimistic UI updates for auto-save (update local state immediately, revert on error)