import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { logError, logFailure } from "@/lib/logError";
import { isMarketingOptedOut, marketingUnsubscribeUrl } from "@/lib/marketing";
import { cartReminderEmail, queueEmailMessage } from "@/lib/mailer";
import { guardWrite } from "@/lib/requestGuard";
import { cartReminderWhatsAppMessage, waMeUrl } from "@/lib/orders";
import { sendWhatsAppCloud } from "@/lib/whatsappCloud";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const blocked = await guardWrite(request, "admin");
  if (blocked) return blocked;
  const { id } = await params;

  try {
    const cart = await prisma.cart.findUnique({ where: { id }, include: { lines: true } });
    if (!cart || cart.status !== "open" || cart.lines.length === 0) {
      return NextResponse.json({ ok: false, error: "Cart not found" }, { status: 404 });
    }
    if (!cart.phone && !cart.email) {
      return NextResponse.json({ ok: false, error: "This cart has no phone or email" }, { status: 400 });
    }

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "localhost:3000";
    const proto = request.headers.get("x-forwarded-proto") || "http";
    const shopUrl = `${proto}://${host}/shop`;
    const products = await prisma.product.findMany({
      where: { slug: { in: cart.lines.map((line) => line.productSlug) } },
      select: { slug: true, name: true },
    });
    const names = new Map(products.map((product) => [product.slug, product.name]));
    const lines = cart.lines.map((line) => `${names.get(line.productSlug) || line.productSlug} × ${line.qty}`).join(", ");
    const message = cartReminderWhatsAppMessage({
      linesLabel: lines,
      shopUrl,
    });

    let emailStatus = "";
    let emailError = "";
    if (cart.email) {
      if (await isMarketingOptedOut(cart.email)) {
        emailStatus = "skipped";
      } else {
        const unsubscribeUrl = await marketingUnsubscribeUrl(cart.email);
        const after = await queueEmailMessage({
          to: cart.email,
          kind: "cart_remind",
          listUnsubscribeUrl: unsubscribeUrl,
          content: cartReminderEmail({
            linesLabel: lines,
            shopUrl,
            unsubscribeUrl,
          }),
        });
        emailStatus = after?.status ?? "queued";
        emailError = after?.error || "";
        if (emailStatus === "failed") {
          logFailure("admin.cart.remind.email", emailError || "Cart reminder email failed", {
            cartId: id,
            to: cart.email,
          });
        }
      }
    }

    let whatsappSent = false;
    let waUrl = "";
    let whatsappError = "";
    if (cart.phone) {
      waUrl = waMeUrl(cart.phone, message);
      const cloud = await sendWhatsAppCloud(cart.phone, message);
      whatsappSent = cloud.sent;
      whatsappError = cloud.error || "";
      if (!whatsappSent && whatsappError) {
        logFailure("admin.cart.remind.whatsapp", whatsappError, {
          cartId: id,
          to: cart.phone,
        });
      }
    }

    await prisma.cart.update({ where: { id: cart.id }, data: { remindedAt: new Date() } });
    return NextResponse.json({
      ok: true,
      emailStatus,
      emailError: emailError || undefined,
      whatsappSent,
      whatsappError: whatsappError || undefined,
      waUrl,
    });
  } catch (error) {
    const detail = logError("admin.cart.remind", error, { cartId: id });
    return NextResponse.json({ ok: false, error: detail }, { status: 500 });
  }
}
