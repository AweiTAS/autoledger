import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside style={{ width: "250px", background: "#f5f5f5", padding: "1rem" }}>
        <h2 style={{ marginBottom: "1rem" }}>AutoLedger</h2>
        <nav style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <a href="/" style={{ padding: "0.5rem" }}>Dashboard</a>
          <a href="/tables" style={{ padding: "0.5rem" }}>Tables</a>
        </nav>
      </aside>
      <main style={{ flex: 1, padding: "2rem" }}>
        {children}
      </main>
    </div>
  );
}