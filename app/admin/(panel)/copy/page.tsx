import { SiteEditor } from "@/components/admin/SiteEditor";
import { getSiteCopy } from "@/lib/catalog";

export default async function AdminCopyPage() {
  const copy = await getSiteCopy();
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Site editor</h1>
      <p className="mt-1 mb-6 text-sm text-zinc-500">
        Change the live site from the preview. Logo, phone, and email live in site settings.
      </p>
      <SiteEditor initial={copy} />
    </div>
  );
}
