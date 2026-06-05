"use client";

import { useState } from "react";
import { Grid } from "@/components/table/Grid";
import { PermissionsTab } from "@/components/table/PermissionsTab";

interface Props {
  tableId: string;
  tableName: string;
  columns: Array<{ key: string; name: string }>;
  mergedCells: Array<{ rowStart: number; rowEnd: number; colStart: number; colEnd: number; label?: string }>;
  rowData: Record<string, string>;
  permissions: Array<{ rowIndex: number; colIndex: number; userId: string; canView: boolean; canEdit: boolean }>;
  isManager: boolean;
  userId: string;
  userName: string;
}

export function TableViewClient({
  tableId,
  tableName,
  columns,
  mergedCells,
  rowData,
  permissions,
  isManager,
  userId,
  userName,
}: Props) {
  const [activeTab, setActiveTab] = useState<"view" | "permissions">("view");

  return (
    <div>
      <h1 style={{ marginBottom: "1rem" }}>{tableName}</h1>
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
          tableId={tableId}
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
          tableId={tableId}
          columns={columns}
          managerId={userId}
          managerName={userName}
        />
      )}
    </div>
  );
}
