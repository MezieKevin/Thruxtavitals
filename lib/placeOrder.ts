import { randomBytes } from "crypto";
import { getAppSetting } from "@/lib/appSettings";
import { prisma } from "@/lib/db";
import { customerOrderEmail, queueEmailMessage, shopOrderEmail } from "@/lib/mailer";
import { getSiteCopy } from "@/lib/catalog";
import { WHATSAPP_WA } from "@/lib/contact";
import { logError, logFailure } from "@/lib/logError";
import { isLagosState, paymentTermsCopy } from "@/lib/deliveryPayment";
import { formatNgn } from "@/lib/orderPricing";
import { shopNotifyMessage, toWaNumber } from "@/lib/orders";
import { notifyShopWhatsApp } from "@/lib/whatsappCloud";

type IncomingLine = { slug?: unknown; qty?: unknown; variantLabel?: unknown };
type IncomingForm = Record<string, unknown>;

export class OrderError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function qtyOf(value: unknown): number {
  const qty = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(qty)) return 0;
  return Math.floor(qty);
}

/** No 0/O/1/I — easier to read aloud, hard to guess (~32^8 per day). */
const ORDER_CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

function randomOrderCode(length = 8): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += ORDER_CODE_ALPHABET[bytes[i]! % ORDER_CODE_ALPHABET.length];
  }
  return out;
}

async function nextOrderNumber(): Promise<string> {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = `TV-${stamp}-${randomOrderCode(8)}`;
    const exists = await prisma.order.findUnique({
      where: { orderNumber: candidate },
      select: { id: true },
    });
    if (!exists) return candidate;
  }
  return `TV-${stamp}-${randomBytes(6).toString("hex").toUpperCase()}`;
}

async function resolveAdminEmail(siteEmail: string): Promise<string> {
  const fromSettings = await getAppSetting("admin_notify_email");
  if (fromSettings) return fromSettings;
  const admin = await prisma.admin.findFirst({ orderBy: { createdAt: "asc" } });
  if (admin?.email) return admin.email;
  return siteEmail.trim();
}

export async function placeOrder(body: unknown) {
  if (!body || typeof body !== "object") {
    throw new OrderError(400, "Invalid order");
  }
  const raw = body as { lines?: unknown; form?: unknown };
  if (!Array.isArray(raw.lines) || !raw.form || typeof raw.form !== "object") {
    throw new OrderError(400, "Invalid order");
  }

  const form = raw.form as IncomingForm;
  const firstName = text(form.firstName);
  const lastName = text(form.lastName);
  const phone = text(form.phone);
  const email = text(form.email);
  const state = text(form.state);
  const lga = "";
  const town = text(form.town);
  const busStop = text(form.busStop);
  const street = text(form.street);
  const shipDifferent = Boolean(form.shipDifferent);
  const altAddress = text(form.altAddress);
  const orderNotesRaw = text(form.orderNotes);
  const payOnDelivery = isLagosState(state);
  const paymentTerms = paymentTermsCopy(state);
  const acceptedOutOfState =
    form.acceptedOutOfStatePayment === true ||
    form.acceptedOutOfStatePayment === "true";

  if (!firstName || !lastName || !phone || !state || !town || !busStop || !street) {
    throw new OrderError(400, "Shipping details are incomplete");
  }
  if (shipDifferent && !altAddress) {
    throw new OrderError(400, "Alternate address is required");
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new OrderError(400, "Enter a valid email");
  }
  if (!payOnDelivery && !acceptedOutOfState) {
    throw new OrderError(
      400,
      "Confirm that pay on delivery is not available outside Lagos",
    );
  }

  const orderNotes = !payOnDelivery
    ? [orderNotesRaw, `[Payment: ${paymentTerms.shopNote}. Customer agreed.]`]
        .filter(Boolean)
        .join("\n")
    : orderNotesRaw;

  const requested = new Map<string, { qty: number; variantLabel: string }>();
  for (const line of raw.lines as IncomingLine[]) {
    const slug = text(line.slug);
    const qty = qtyOf(line.qty);
    const variantLabel = text(line.variantLabel).slice(0, 120);
    if (!slug || qty < 1 || qty > 99) continue;
    const existing = requested.get(slug);
    requested.set(slug, {
      qty: (existing?.qty ?? 0) + qty,
      variantLabel: existing?.variantLabel || variantLabel,
    });
  }
  if (requested.size === 0) {
    throw new OrderError(400, "Choose at least one product");
  }

  const address = [street, busStop, town, lga, state].filter(Boolean).join(", ");
  const deliveryAddress = shipDifferent && altAddress ? altAddress : address;

  let orderNumber = await nextOrderNumber();
  let order: Awaited<ReturnType<typeof prisma.order.create>> | null = null;
  let lines: {
    productSlug: string;
    name: string;
    qty: number;
    lineTotalNgn: number;
  }[] = [];
  let totalNgn = 0;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const products = await tx.product.findMany({
          where: { slug: { in: [...requested.keys()] } },
        });
        const bySlug = new Map(products.map((product) => [product.slug, product]));
        const nextLines: typeof lines = [];

        for (const [slug, line] of requested) {
          const product = bySlug.get(slug);
          if (!product) throw new OrderError(400, "Unknown product");
          if (product.status === "draft" || !product.available || product.stockQty < 1) {
            throw new OrderError(409, `${product.name} is not available right now`);
          }
          if (line.qty > product.stockQty) {
            throw new OrderError(
              409,
              `${product.name} only has ${product.stockQty} left in stock`,
            );
          }
          nextLines.push({
            productSlug: slug,
            name: line.variantLabel ? `${product.name} (${line.variantLabel})` : product.name,
            qty: line.qty,
            lineTotalNgn: product.priceNgn * line.qty,
          });
        }

        const nextTotal = nextLines.reduce((sum, line) => sum + line.lineTotalNgn, 0);
        const saved = await tx.order.create({
          data: {
            orderNumber,
            firstName,
            lastName,
            phone,
            email,
            state,
            lga,
            town,
            busStop,
            street,
            shipDifferent,
            altAddress,
            orderNotes,
            totalNgn: nextTotal,
            lines: { create: nextLines },
          },
        });

        for (const line of nextLines) {
          const decremented = await tx.product.updateMany({
            where: {
              slug: line.productSlug,
              available: true,
              stockQty: { gte: line.qty },
            },
            data: {
              stockQty: { decrement: line.qty },
            },
          });
          if (decremented.count !== 1) {
            throw new OrderError(409, `${line.name} stock changed — try a lower quantity`);
          }
          const after = await tx.product.findUnique({ where: { slug: line.productSlug } });
          if (after && after.stockQty < 1 && after.available) {
            await tx.product.update({
              where: { slug: line.productSlug },
              data: { available: false, stockQty: 0 },
            });
          }
        }

        return { saved, nextLines, nextTotal };
      });
      order = created.saved;
      lines = created.nextLines;
      totalNgn = created.nextTotal;
      break;
    } catch (error) {
      if (error instanceof OrderError) throw error;
      // Prisma may wrap thrown OrderError; never retry stock conflicts as new order numbers.
      const message = error instanceof Error ? error.message : "";
      if (message.includes("stock changed") || message.includes("not available") || message.includes("left in stock")) {
        throw error instanceof OrderError
          ? error
          : new OrderError(409, message || "Stock changed — try again");
      }
      orderNumber = await nextOrderNumber();
    }
  }
  if (!order) throw new OrderError(500, "Could not save the order");

  const copy = await getSiteCopy();
  const shopNote = shopNotifyMessage({
    orderNumber: order.orderNumber,
    lines,
    totalNgn,
    firstName,
    lastName,
    phone,
    email,
    address: deliveryAddress,
    payOnDelivery,
    paymentNote: paymentTerms.shopNote,
  });
  await prisma.order.update({
    where: { id: order.id },
    data: { whatsappText: shopNote },
  });

  const notifyOverride = (await getAppSetting("whatsapp_notify_to")).replace(/\D/g, "");
  const notifyTo = notifyOverride || toWaNumber(copy.phone || WHATSAPP_WA);
  const adminTo = await resolveAdminEmail(copy.email);

  // Order is already saved. Never block the customer on WhatsApp/SMTP — queue and return.
  let customerEmailStatus: string | null = null;
  let customerEmailError: string | null = null;
  if (email) {
    try {
      await queueEmailMessage({
        orderId: order.id,
        kind: "order_customer",
        to: email,
        waitForDelivery: false,
        content: customerOrderEmail({
          firstName,
          orderNumber: order.orderNumber,
          lines,
          totalNgn,
          phone,
          payOnDelivery,
          paymentNote: paymentTerms.customerNote,
        }),
      });
      customerEmailStatus = "queued";
    } catch (error) {
      customerEmailStatus = "failed";
      customerEmailError = logError("order.email.customer", error, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        to: email,
      });
    }
  }

  let adminEmailStatus = "skipped";
  let adminEmailError: string | null = null;
  if (adminTo) {
    try {
      await queueEmailMessage({
        orderId: order.id,
        kind: "order_admin",
        to: adminTo,
        waitForDelivery: false,
        content: shopOrderEmail({
          orderNumber: order.orderNumber,
          firstName,
          lastName,
          phone,
          email,
          address: deliveryAddress,
          lines,
          totalNgn,
          payOnDelivery,
          paymentNote: paymentTerms.shopNote,
          whatsappNote: "WhatsApp shop notify: queued after order save.",
        }),
      });
      adminEmailStatus = "queued";
    } catch (error) {
      adminEmailStatus = "failed";
      adminEmailError = logError("order.email.admin", error, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        to: adminTo,
      });
    }
  } else {
    logFailure("order.email.admin", "No admin notify email configured — shop alert skipped", {
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
  }

  void notifyShopWhatsApp(notifyTo, shopNote, [
    order.orderNumber,
    `${firstName} ${lastName}`,
    phone,
    formatNgn(totalNgn),
  ])
    .then((result) => {
      if (!result.sent) {
        logFailure("order.whatsapp", result.error || "WhatsApp shop notify was not sent", {
          orderId: order.id,
          orderNumber: order.orderNumber,
          to: notifyTo,
        });
      }
    })
    .catch((error) => {
      logError("order.whatsapp", error, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        to: notifyTo,
      });
    });

  return {
    orderNumber: order.orderNumber,
    notified: {
      whatsapp: false,
      adminEmail: adminEmailStatus,
      customerEmail: customerEmailStatus,
      adminEmailError,
      customerEmailError,
    },
  };
}
