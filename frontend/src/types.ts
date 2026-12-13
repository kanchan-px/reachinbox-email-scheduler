export interface User {
  id: string;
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
  updatedAt: string;
  status: "SCHEDULED" | "PROCESSING" | "SENT" | "FAILED";
  error: string | null;
  previewUrl: string | null;
}

export interface Sender {
  id: string;
  email: string;
}

export interface Counts {
  scheduled: number;
  sent: number;
}

export interface SlackStatus {
  connected: boolean;
  teamName: string | null;
}

export type View = "scheduled" | "sent";
