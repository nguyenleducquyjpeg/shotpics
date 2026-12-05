import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/db";

export default async function HomePage() {
  const authed = await isAdminAuthenticated();
  if (authed) {
    redirect("/dashboard");
  }
  redirect("/login");
}
