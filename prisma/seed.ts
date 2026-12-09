import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { PRODUCTS } from "../lib/products";
import { REVIEWS } from "../lib/reviews";
import { SITE_COPY_DEFAULTS } from "../lib/siteCopy";
import { unitPriceNgn } from "../lib/orderPricing";

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding");
  }

  const passwordHash = await hash(password, 12);
  // Production must force password change + 2FA. Local can skip the wizard.
  const forceFirstLoginSetup =
    process.env.APP_ENV === "production" ||
    (process.env.NODE_ENV === "production" && process.env.APP_ENV !== "local");

  const existing = await prisma.admin.findUnique({ where: { email } });
  if (existing) {
    // Repair prod admins that were seeded as "already onboarded" without 2FA.
    if (forceFirstLoginSetup && !existing.totpEnabled && existing.onboardingComplete) {
      await prisma.admin.update({
        where: { email },
        data: {
          onboardingComplete: false,
          mustChangePassword: true,
        },
      });
    }
  } else {
    await prisma.admin.create({
      data: {
        email,
        passwordHash,
        mustChangePassword: forceFirstLoginSetup,
        onboardingComplete: !forceFirstLoginSetup,
        totpEnabled: false,
        totpSecret: "",
      },
    });
  }

  const defaultCategories = [
    {
      id: "heart",
      label: "Heart & energy",
      description: "CoQ10",
      icon: "heart",
      sortOrder: 1,
    },
    {
      id: "vitality",
      label: "Men's vitality",
      description: "Herbal blend",
      icon: "leaf",
      sortOrder: 2,
    },
    {
      id: "mens-sexual",
      label: "Men's wellness",
      description: "Drive & stamina",
      icon: "power",
      sortOrder: 3,
    },
  ] as const;

  for (const category of defaultCategories) {
    await prisma.category.upsert({
      where: { id: category.id },
      update: {},
      create: { ...category },
    });
  }

  const productCategory: Record<string, string> = {
    coq10: "heart",
    "testosterone-booster-plus": "vitality",
  };

  for (const product of PRODUCTS) {
    await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        categoryId: productCategory[product.slug] ?? undefined,
      },
      create: {
        slug: product.slug,
        name: product.name,
        subtitle: product.subtitle,
        brand: product.brand ?? "",
        image: product.image,
        imageAlt: product.imageAlt,
        lifestyleImage: product.lifestyleImage ?? "",
        specsJson: JSON.stringify(product.specs),
        benefitsJson: JSON.stringify(product.benefits),
        tagline: product.tagline,
        detailIntro: product.detailIntro,
        priceNgn: unitPriceNgn(product.slug),
        stockQty: product.stockQty ?? 1,
        available: true,
        stockNote: "",
        status: "published",
        showOnHome: true,
        variantsJson: "[]",
        categoryId: productCategory[product.slug] ?? null,
      },
    });
  }

  for (const [key, value] of Object.entries(SITE_COPY_DEFAULTS)) {
    await prisma.siteCopy.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  for (const review of REVIEWS) {
    await prisma.review.upsert({
      where: { id: review.id },
      update: {},
      create: {
        id: review.id,
        productSlug: review.productSlug,
        author: review.author,
        initials: review.initials,
        rating: review.rating,
        relativeTime: review.relativeTime,
        body: review.body,
        helpful: review.helpful,
        status: "published",
      },
    });
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
