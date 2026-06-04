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