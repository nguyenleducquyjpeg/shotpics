import { redirect } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LoginRedirectPage() {
  if (await isAdminAuthenticated()) {
    redirect("/dashboard");
  }
  redirect("/");
}
