import { parse } from "csv-parse/sync";

export const parseRecipients = (content: string): string[] => {
  const records = parse(content, {
    skip_empty_lines: true,
    trim: true,
  });

  const emails: string[] = [];

  for (const record of records) {
    for (const value of record) {
      const email = String(value).trim();

      if (isValidEmail(email)) {
        emails.push(email.toLowerCase());
      }
    }
  }

  return [...new Set(emails)];
};

const isValidEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};