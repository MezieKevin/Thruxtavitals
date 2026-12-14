import { headers } from "next/headers";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminNotFound } from "@/components/admin/AdminNotFound";
import { NotFoundExperience } from "@/components/NotFoundExperience";

export default async function NotFound() {
  const pathname = (await headers()).get("x-thruxta-pathname") || "/";

  if (pathname.startsWith("/admin")) {
    return (
      <AdminShell>
        <AdminNotFound pathname={pathname} />
      </AdminShell>
    );
  }

  return <NotFoundExperience pathname={pathname} />;
}
