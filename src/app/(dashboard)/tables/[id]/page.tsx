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
        rowData={row?.data as Record<string, string> || {}}
        permissions={table.permissions.map((p) => ({
          rowIndex: p.rowIndex,
          colIndex: p.colIndex,
          userId: p.userId,
          canView: p.canView,
          canEdit: p.canEdit,
        }))}
        isManager={isManager}
        isOwnRow={true}
        userId={session.user.id}
      />
    </div>
  );
}