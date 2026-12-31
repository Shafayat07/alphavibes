import { seedDatabase } from "../src/lib/seed-core";
import { prisma } from "../src/lib/prisma";

console.log("Seeding ALPHA VIBES store…");
seedDatabase()
  .then(() => {
    console.log("✔ Seed complete.");
    console.log("  Admin:    admin@alphavibes.com / admin123");
    console.log("  Customer: customer@alphavibes.com / password123");
  })
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
