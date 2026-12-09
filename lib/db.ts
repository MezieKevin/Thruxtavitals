import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient & { __schemaStamp?: string };
};

/** Bump when Prisma schema fields change so HMR drops a stale client. */
const SCHEMA_STAMP = "product.categoryId";

function createClient() {
  const client = new PrismaClient() as PrismaClient & { __schemaStamp?: string };
  client.__schemaStamp = SCHEMA_STAMP;
  return client;
}

const cached = globalForPrisma.prisma;
const prismaClient =
  cached && cached.__schemaStamp === SCHEMA_STAMP ? cached : createClient();

export const prisma = prismaClient;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
