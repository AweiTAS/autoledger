import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  return (
    <div>
      <h1>Welcome, {session?.user?.name}</h1>
      <p>Role: {session?.user?.role}</p>
    </div>
  );
}