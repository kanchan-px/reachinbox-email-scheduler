export interface User {
  id: string;
  googleId: string;
  name: string;
  email: string;
  avatar: string | null;
}

export interface Email {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  scheduledAt: string;
  sentAt: string | null;
  status: "SCHEDULED" | "PROCESSING" | "SENT" | "FAILED";
  attempts: number;
  messageId: string | null;
  error: string | null;
  minimumDelaySeconds: number;
  hourlyLimit: number;
  createdAt: string;
  updatedAt: string;
  userId: string;
  senderId: string;
}