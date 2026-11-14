
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd(), true);

const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "ADMIN_EMAIL and ADMIN_PASSWORD must be defined in .env"
    );
  }

  if (password.length < 12) {
    throw new Error("Admin password must be at least 12 characters");
  }

  // Hash the password using the same library used by authentication.
  const hashedPassword = await bcrypt.hash(password, 12);

  // Create the admin if it does not exist.
  // Update its password if the account already exists.
  const admin = await prisma.adminUser.upsert({
    where: {
      email,
    },
    update: {
      password: hashedPassword,
    },
    create: {
      email,
      password: hashedPassword,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
    },
  });

  console.log("Admin account is ready!");
  console.log("Email:", admin.email);
  console.log("Admin ID:", admin.id);
  console.log("Created At:", admin.createdAt);
}

main()
  .catch((error) => {
    console.error("Failed to seed admin:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
