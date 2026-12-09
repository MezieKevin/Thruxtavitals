import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { copyFieldMax } from "@/lib/fieldLimits";
import { guardWrite } from "@/lib/requestGuard";
import { OPTIONAL_COPY_KEYS, SITE_COPY_KEYS, type SiteCopyKey } from "@/lib/siteCopy";

export async function GET() {
  const rows = await prisma.siteCopy.findMany();
  return NextResponse.json({ ok: true, copy: rows });
}

export async function PATCH(request: Request) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const updates: { key: SiteCopyKey; value: string }[] = [];
  for (const key of SITE_COPY_KEYS) {
    const value = body[key];
    if (typeof value !== "string") continue;
    const max = copyFieldMax(key);
    const trimmed = value.trim().slice(0, max);
    if (!trimmed && !OPTIONAL_COPY_KEYS.has(key)) {
      return NextResponse.json({ ok: false, error: `${key} cannot be empty` }, { status: 400 });
    }
    updates.push({ key, value: trimmed });
  }
  if (updates.length === 0) {
    return NextResponse.json({ ok: false, error: "Nothing to update" }, { status: 400 });
  }

  await prisma.$transaction(
    updates.map((item) =>
      prisma.siteCopy.upsert({
        where: { key: item.key },
        update: { value: item.value },
        create: item,
      }),
    ),
  );
  revalidatePath("/", "layout");
  revalidatePath("/shop");
  revalidatePath("/order", "layout");
  const copy = await prisma.siteCopy.findMany();
  return NextResponse.json({ ok: true, copy });
}
