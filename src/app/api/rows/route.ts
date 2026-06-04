import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const tableId = searchParams.get("tableId");

  if (!tableId) return NextResponse.json({ error: "tableId required" }, { status: 400 });

  const row = await prisma.tableRow.findUnique({
    where: { tableId_userId: { tableId, userId: session.user.id } },
  });

  return NextResponse.json(row);
}

export async function PUT(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { tableId, data } = await req.json();

  const row = await prisma.tableRow.upsert({
    where: { tableId_userId: { tableId, userId: session.user.id } },
    update: { data },
    create: { tableId, userId: session.user.id, data },
  });

  return NextResponse.json(row);
}