"use client";

import { useState, useCallback } from "react";
import { getCellAccess } from "@/lib/permissions";

interface Column {
  key: string;
  name: string;
}

interface MergedCell {
  rowStart: number;
  rowEnd: number;
  colStart: number;
  colEnd: number;
  label?: string;
}

interface Permission {
  rowIndex: number;
  colIndex: number;
  userId: string;
  canView: boolean;
  canEdit: boolean;
}

interface GridProps {
  tableId: string;
  columns: Column[];
  mergedCells: MergedCell[];
  rowData: Record<string, string>;
  permissions: Permission[];
  isManager: boolean;
  isOwnRow: boolean;
  userId: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function debounce<T extends (...args: any[]) => any>(fn: T, ms: number) {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}

export function Grid({
  tableId,
  columns,
  mergedCells,
  rowData,
  permissions,
  isManager,
  isOwnRow,
  userId,
}: GridProps) {
  const [data, setData] = useState<Record<string, string>>(rowData);

  const getPermission = useCallback((rowIndex: number, colIndex: number) => {
    return permissions.find(
      (p) => p.rowIndex === rowIndex && p.colIndex === colIndex && p.userId === userId
    ) || null;
  }, [permissions, userId]);

  const saveData = useCallback(
    debounce(async (newData: Record<string, string>) => {
      await fetch("/api/rows", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId, data: newData }),
      });
    }, 500),
    [tableId]
  );

  const handleCellChange = (key: string, value: string) => {
    const newData = { ...data, [key]: value };
    setData(newData);
    saveData(newData);
  };

  return (
    <table style={{ borderCollapse: "collapse", width: "100%" }}>
      <thead>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              style={{
                border: "1px solid #ddd",
                padding: "0.75rem",
                textAlign: "left",
                background: "#f5f5f5",
              }}
            >
              {col.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {columns.map((col, colIndex) => {
            const permission = getPermission(0, colIndex);
            const access = getCellAccess(permission, isOwnRow);

            if (access === "hidden") {
              return <td key={col.key} style={{ border: "1px solid #ddd", padding: "0.75rem" }}></td>;
            }

            if (access === "editable") {
              return (
                <td key={col.key} style={{ border: "1px solid #ddd", padding: "0" }}>
                  <input
                    type="text"
                    value={data[col.key] || ""}
                    onChange={(e) => handleCellChange(col.key, e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.75rem",
                      border: "none",
                      outline: "2px solid #0070f3",
                    }}
                  />
                </td>
              );
            }

            return (
              <td
                key={col.key}
                style={{ border: "1px solid #ddd", padding: "0.75rem" }}
              >
                {data[col.key] || ""}
              </td>
            );
          })}
        </tr>
      </tbody>
    </table>
  );
}