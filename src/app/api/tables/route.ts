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
