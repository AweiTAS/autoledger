"use client";

import { useState } from "react";
import { Grid } from "@/components/table/Grid";
import { PermissionsTab } from "@/components/table/PermissionsTab";
import { parseTableStructure } from "@/lib/permissions";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Table } from "@prisma/client";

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