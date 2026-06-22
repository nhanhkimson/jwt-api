import bcrypt from "bcrypt";
import { prisma } from "@/lib/db/prisma";

async function main() {
  const username = "sokha.dev";
  const password = "yourSecurePassword123";
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { username },
    update: { passwordHash, role: "customer" },
    create: {
      username,
      passwordHash,
      role: "customer",
    },
  });

  console.log(`Seeded user: ${username}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
