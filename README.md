# ReachInbox Email Scheduler

A full-stack email scheduling application built for the ReachInbox Software Development Intern assignment.

The application supports scheduling and sending emails, CSV/TXT recipient uploads, configurable sending delays and hourly limits, persistent BullMQ jobs, Google authentication, Slack notifications, Elasticsearch search, and Bull Board queue monitoring.

---

## Tech Stack

### Frontend

- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Backend

- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- BullMQ
- Redis
- Nodemailer
- Ethereal Email
- Elasticsearch
- Slack OAuth
- Google OAuth
- Bull Board

### Infrastructure

- Docker
- PostgreSQL
- Redis
- Elasticsearch

---

# Features

## Backend

- Email scheduling using BullMQ delayed jobs
- Persistent scheduled jobs using Redis
- PostgreSQL database for email and user state
- Configurable worker concurrency
- Minimum delay between emails
- Configurable hourly sender limit
- Redis-backed atomic rate limiting
- Automatic job rescheduling when hourly limit is reached
- Slack notification when the hourly limit is reached
- Idempotent email processing
- Ethereal Email SMTP delivery
- CSV/TXT recipient parsing and validation
- Elasticsearch email indexing and search
- Bull Board queue monitoring
- Google OAuth authentication
- Session-based authentication
- Logout support

## Frontend

- Google login
- Dashboard
- Scheduled email list
- Sent/failed email list
- Dynamic Scheduled and Sent counts
- Email search
- Email detail page
- Compose email interface
- Manual recipient input
- CSV/TXT recipient upload
- Recipient count
- Send now
- Schedule for later
- Minimum delay configuration
- Hourly rate limit configuration
- Slack Connect
- Logout
- Loading and empty states
- Basic error handling

---

# Architecture Overview

```text
                         React Frontend
                              |
                              v
                       Express REST API
                              |
              +---------------+---------------+
              |               |               |
              v               v               v
         PostgreSQL         Redis        Elasticsearch
              |               |
              |            BullMQ
              |               |
              |               v
              |         Email Worker
              |               |
              |               v
              |        Ethereal SMTP
              |
              +----------------------------+
                                           |
                                           v
                                      Slack OAuth
                                      / Webhook