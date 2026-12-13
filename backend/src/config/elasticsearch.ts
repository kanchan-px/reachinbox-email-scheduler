import { Client } from "@elastic/elasticsearch";
import { env } from "./env";

const elasticsearch = new Client({
  node: env.elasticsearch.url,
  ...(env.elasticsearch.apiKey ? { auth: { apiKey: env.elasticsearch.apiKey } } : {}),
  // Search is secondary: fail fast so a slow cluster never stalls sending.
  requestTimeout: 3000,
  maxRetries: 1,
});

export default elasticsearch;
