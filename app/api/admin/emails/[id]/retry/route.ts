import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError } from "@/lib/logError";
import { deliverEmail } from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const blocked = await guardWrite(request, "email", id);
  if (blocked) return blocked;

  try {
    const message = await prisma.emailMessage.findUnique({ where: { id } });
    if (!message) {
      return NextResponse.json({ ok: false, error: "Email not found" }, { status: 404 });
    }
    if (message.status === "sent") {
      return NextResponse.json({ ok: false, error: "This email was already sent" }, { status: 400 });
    }

    await prisma.emailMessage.update({
      where: { id },
      data: { status: "queued", error: "" },
    });
    const result = await deliverEmail(id);

    if (result.status === "failed") {
      return NextResponse.json(
        {
          ok: false,
          error: result.error || "Email send failed",
          email: {
            id,
            status: result.status,
            error: result.error,
            sentAt: null,
          },
        },
        { status: 502 },
      );
    }

    const updated = await prisma.emailMessage.findUnique({ where: { id } });
    return NextResponse.json({
      ok: true,
      email: updated
        ? {
            id: updated.id,
            status: updated.status,
            error: updated.error,
            sentAt: updated.sentAt,
          }
        : { id, status: result.status, error: result.error, sentAt: null },
    });
  } catch (error) {
    const detail = logError("admin.email.retry", error, { emailId: id });
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}
