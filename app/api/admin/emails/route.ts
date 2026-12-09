import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const emails = await prisma.emailMessage.findMany({
    orderBy: { createdAt: "desc" },
    include: { order: { select: { orderNumber: true } } },
    take: 200,
  });
  return NextResponse.json({ ok: true, emails });
}
