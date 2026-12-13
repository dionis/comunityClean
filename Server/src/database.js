import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  log: ["query", "info", "warn", "error"],
});

async function connectDB() {
  try {
    await prisma.$connect();
    console.log("✅ PostgreSQL connected via Prisma".green);
  } catch (error) {
    console.error("❌ Database connection error:", error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on("beforeExit", async () => {
  await prisma.$disconnect();
});

export { prisma, connectDB };