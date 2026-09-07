import express from "express";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "ReachInbox Email Scheduler API",
  });
});

export default app;
