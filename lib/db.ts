import path from "node:path";
import { PrismaClient } from "@prisma/client";

/** 统一用绝对路径，避免 CLI（相对 schema）与运行时（相对 cwd）解析不一致 */
export const DB_PATH = path.join(process.cwd(), "prisma", "model-compass.db");
export const DATABASE_URL = `file:${DB_PATH}`;

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ datasources: { db: { url: DATABASE_URL } } });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
