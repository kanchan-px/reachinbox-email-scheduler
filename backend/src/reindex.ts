// Rebuilds the search index from PostgreSQL: `npm run reindex`.
import prisma from "./config/prisma";
import { indexEmails } from "./services/elasticsearch.service";

const run = async () => {
  let cursor: string | undefined;
  while (true) {
    const emails = await prisma.email.findMany({
      orderBy: { id: "asc" },
      take: 500,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });
    if (!emails.length) break;
    cursor = emails[emails.length - 1].id;
    await indexEmails(emails);
  }
  await prisma.$disconnect();
};

run();
