import { headers } from "next/headers";
import { AdminNotFound } from "@/components/admin/AdminNotFound";

/** Login/setup segment 404 — keep desk styling without the full sidebar shell. */
export default async function AdminRootNotFound() {
  const pathname = (await headers()).get("x-thruxta-pathname") || "/admin";
  return (
    <div data-admin-shell className="min-h-dvh bg-zinc-100 text-zinc-950">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-8 sm:py-14">
        <AdminNotFound pathname={pathname} />
      </div>
    </div>
  );
}
