import { NextResponse } from "next/server";
import { cartCookie, mutateCart, readPublicCart } from "@/lib/cart";
import { guardWrite } from "@/lib/requestGuard";

function withCookie(body: unknown, token: string, setCookie: boolean) {
  const response = NextResponse.json(body);
  if (setCookie) {
    const cookie = cartCookie(token);
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
  return response;
}

export async function GET() {
  const { cart, token, setCookie } = await readPublicCart();
  return withCookie({ ok: true, cart }, token, setCookie);
}

export async function POST(request: Request) {
  const blocked = await guardWrite(request, "cart");
  if (blocked) return blocked;
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  try {
    const result = await mutateCart({
      slug: typeof body.slug === "string" ? body.slug : undefined,
      qty: typeof body.qty === "number" ? body.qty : undefined,
      increment: body.increment === true,
      ensure: body.ensure === true,
      remove: body.remove === true,
      clear: body.clear === true,
      phone: typeof body.phone === "string" ? body.phone : undefined,
      email: typeof body.email === "string" ? body.email : undefined,
    });
    return withCookie({ ok: true, cart: result.cart }, result.token, result.fresh);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update the cart";
    return NextResponse.json({ ok: false, error: message }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const blocked = await guardWrite(request, "cart");
  if (blocked) return blocked;
  let body: Record<string, unknown> = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const result = await mutateCart({
    slug: typeof body.slug === "string" ? body.slug : undefined,
    remove: typeof body.slug === "string",
    clear: body.slug === undefined,
  });
  return withCookie({ ok: true, cart: result.cart }, result.token, result.fresh);
}
