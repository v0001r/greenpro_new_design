import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function DashboardPage() {
  const store = await cookies();
  const isAuthed = store.get("gp_admin")?.value === "1";
  if (isAuthed) {
    redirect("/dashboard");
  }
  redirect("/login");
}
