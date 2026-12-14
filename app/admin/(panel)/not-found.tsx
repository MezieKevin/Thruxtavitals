import { headers } from "next/headers";
import { AdminNotFound } from "@/components/admin/AdminNotFound";

export default async function AdminPanelNotFound() {
  const pathname = (await headers()).get("x-thruxta-pathname") || "/admin";
  return <AdminNotFound pathname={pathname} />;
}
