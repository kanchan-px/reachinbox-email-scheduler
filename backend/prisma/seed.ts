import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
});

const prisma = new PrismaClient({
  adapter,
});

async function main() {
  const user = await prisma.user.upsert({
    where: {
      email: "test@reachinbox.local",
    },
    update: {},
    create: {
      googleId: "test-google-id",
      name: "Test User",
      email: "test@reachinbox.local",
      avatar: null,
    },
  });

  const sender = await prisma.sender.upsert({
    where: {
      userId_email: {
        userId: user.id,
        email: "sender@reachinbox.local",
      },
    },
    update: {},
    create: {
      email: "sender@reachinbox.local",
      smtpUser: "test-smtp-user",
      smtpPass: "test-smtp-password",
      userId: user.id,
    },
  });

  console.log("Seed completed");
  console.log("User ID:", user.id);
  console.log("Sender ID:", sender.id);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });