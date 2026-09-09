# ReachInbox Email Scheduler

A full-stack email scheduling system built for the ReachInbox
Software Development Intern assignment.

## Tech Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios

### Backend
- Node.js
- Express
- TypeScript
- Prisma
- PostgreSQL
- BullMQ
- Redis
- Nodemailer
- Elasticsearch
- Slack OAuth
- Google OAuth

## Architecture

React frontend
      |
      v
Express API
      |
      +---- PostgreSQL
      |
      +---- Redis / BullMQ
      |        |
      |        v
      |     Email Worker
      |        |
      |        v
      |     Ethereal SMTP
      |
      +---- Elasticsearch
      |
      +---- Slack

## Features

- Google OAuth authentication
- Email scheduling
- Immediate email sending
- CSV/TXT recipient upload
- Recipient parsing and validation
- Minimum delay between emails
- Configurable hourly email limit
- Redis-backed rate limiting
- Automatic rescheduling when rate limit is reached
- Slack notification on hourly limit
- BullMQ persistent delayed jobs
- Configurable worker concurrency
- Idempotent email processing
- Scheduled and sent email views
- Email detail view
- Elasticsearch email search
- Bull Board queue monitoring
- Logout

## Running Locally

### 1. Start infrastructure

```bash
docker compose up -d