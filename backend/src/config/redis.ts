import IORedis from "ioredis";
import { env } from "./env";

// BullMQ requires maxRetriesPerRequest: null on worker connections.
const redis = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });

export default redis;
