import { getSiteCopy } from "@/lib/catalog";
import { isCmsPreview } from "@/lib/cms";
import type { SiteCopyKey } from "@/lib/siteCopy";

type Tag = "span" | "p" | "h1" | "h2" | "h3" | "li";

export async function CmsText({
  id,
  as: TagName = "span",
  className,
  group = "page",
}: {
  id: SiteCopyKey;
  as?: Tag;
  className?: string;
  group?: "page" | "settings";
}) {
  const [copy, cms] = await Promise.all([getSiteCopy(), isCmsPreview()]);
  return (
    <TagName
      className={className}
      data-cms={cms ? id : undefined}
      data-cms-group={cms ? group : undefined}
    >
      {copy[id]}
    </TagName>
  );
}
