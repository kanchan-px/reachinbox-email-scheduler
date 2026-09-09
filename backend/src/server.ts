import "dotenv/config";

import app from "./app";
import "./queues/email.worker";

import { createEmailIndex } from "./services/elasticsearch.service";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await createEmailIndex();

    app.listen(PORT, () => {
      console.log(
        `Server running on http://localhost:${PORT}`
      );
    });
  } catch (error) {
    console.error(
      "Failed to start server:",
      error
    );

    process.exit(1);
  }
};

startServer();