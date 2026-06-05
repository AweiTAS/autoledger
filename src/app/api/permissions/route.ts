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