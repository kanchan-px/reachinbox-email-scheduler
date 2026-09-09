import elasticsearch from "../config/elasticsearch";

const INDEX_NAME = "emails";

export const createEmailIndex = async () => {
  const exists = await elasticsearch.indices.exists({
    index: INDEX_NAME,
  });

  if (!exists) {
    await elasticsearch.indices.create({
      index: INDEX_NAME,
      mappings: {
        properties: {
          id: {
            type: "keyword",
          },
          userId: {
            type: "keyword",
          },
          senderId: {
            type: "keyword",
          },
          recipient: {
            type: "text",
          },
          subject: {
            type: "text",
          },
          body: {
            type: "text",
          },
          status: {
            type: "keyword",
          },
          scheduledAt: {
            type: "date",
          },
          sentAt: {
            type: "date",
          },
          createdAt: {
            type: "date",
          },
        },
      },
    });

    console.log(`Elasticsearch index "${INDEX_NAME}" created`);
  }
};

export const indexEmail = async (email: {
  id: string;
  userId: string;
  senderId: string;
  recipient: string;
  subject: string;
  body: string;
  status: string;
  scheduledAt: Date;
  sentAt?: Date | null;
  createdAt: Date;
}) => {
  await elasticsearch.index({
    index: INDEX_NAME,
    id: email.id,
    document: {
      id: email.id,
      userId: email.userId,
      senderId: email.senderId,
      recipient: email.recipient,
      subject: email.subject,
      body: email.body,
      status: email.status,
      scheduledAt: email.scheduledAt,
      sentAt: email.sentAt,
      createdAt: email.createdAt,
    },
  });
};

export const searchEmails = async (
  userId: string,
  query: string
) => {
  const response = await elasticsearch.search({
    index: INDEX_NAME,
    query: {
      bool: {
        must: [
          {
            multi_match: {
              query,
              fields: [
                "recipient",
                "subject",
                "body",
              ],
            },
          },
        ],
        filter: [
          {
            term: {
              userId,
            },
          },
        ],
      },
    },
  });

  return response.hits.hits.map((hit) => hit._source);
};

export const updateIndexedEmail = async (
  emailId: string,
  data: {
    status?: string;
    sentAt?: Date | null;
    error?: string | null;
  }
) => {
  await elasticsearch.update({
    index: INDEX_NAME,
    id: emailId,
    doc: data,
  });
};