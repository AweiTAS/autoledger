import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function TablesPage() {
  const session = await getServerSession(authOptions);
  const isManager = session?.user?.role === "MANAGER";

  const tables = await prisma.table.findMany({
    where: isManager ? {} : {
      permissions: {
        some: { userId: session?.user?.id },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h1>Tables</h1>
        {isManager && (
          <Link
            href="/tables/new"
            style={{ padding: "0.75rem 1.5rem", background: "#0070f3", color: "#fff", borderRadius: "4px", textDecoration: "none" }}
          >
            New Table
          </Link>
        )}
      </div>

      {tables.length === 0 ? (
        <p>No tables yet.</p>
      ) : (
        <div style={{ display: "grid", gap: "1rem" }}>
          {tables.map((table) => (
            <Link
              key={table.id}
              href={`/tables/${table.id}`}
              style={{ padding: "1rem", border: "1px solid #ddd", borderRadius: "4px", textDecoration: "none", color: "inherit" }}
            >
              <h3>{table.name}</h3>
              <p style={{ color: "#666", fontSize: "0.875rem" }}>
                Created {new Date(table.createdAt).toLocaleDateString()}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}