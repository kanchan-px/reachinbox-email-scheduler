import type { Email } from "@prisma/client";
import elasticsearch from "../config/elasticsearch";

const INDEX = "emails";
let ready: Promise<void> | undefined;

// Always create the index with our mapping before writing. Without this,
// Elasticsearch would guess the types and filtering by userId would break.
export const ensureEmailIndex = () => {
  ready ??= (async () => {
    if (await elasticsearch.indices.exists({ index: INDEX })) return;
    await elasticsearch.indices.create({
      index: INDEX,
      mappings: {
        properties: {
          id: { type: "keyword" },
          userId: { type: "keyword" },
          senderId: { type: "keyword" },
          recipient: { type: "text" },
          subject: { type: "text" },
          body: { type: "text" },
          status: { type: "keyword" },
          scheduledAt: { type: "date" },
          sentAt: { type: "date" },
          createdAt: { type: "date" },
          updatedAt: { type: "date" },
        },
      },
    });
  })().catch((error) => {
    ready = undefined; // try again next time
    throw error;
  });
  return ready;
};

/** Copies database rows into the search index. A failure never affects sending. */
export const indexEmails = async (emails: Email[]) => {
  if (!emails.length) return;
  try {
    await ensureEmailIndex();
    for (let i = 0; i < emails.length; i += 500) {
      const result = await elasticsearch.bulk({
        operations: emails.slice(i, i + 500).flatMap((email) => [
          { index: { _index: INDEX, _id: email.id } },
          email,
        ]),
      });
      if (result.errors) console.error("Some emails could not be indexed");
    }
  } catch (error) {
    console.error("Elasticsearch indexing failed:", (error as Error).message);
  }
};

export const searchEmails = async (params: {
  userId: string;
  query: string;
  statuses?: string[];
  page: number;
  limit: number;
}) => {
  await ensureEmailIndex();
  const response = await elasticsearch.search<Email>({
    index: INDEX,
    from: (params.page - 1) * params.limit,
    size: params.limit,
    query: {
      bool: {
        must: [
          {
            multi_match: {
              query: params.query,
              type: "bool_prefix", // matches while the user is still typing
              fields: ["recipient", "subject", "body"],
            },
          },
        ],
        filter: [
          { term: { userId: params.userId } },
          ...(params.statuses ? [{ terms: { status: params.statuses } }] : []),
        ],
      },
    },
  });
  return response.hits.hits.map((hit) => hit._source!);
};
