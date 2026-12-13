const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Pulls unique email addresses out of CSV, TXT or typed text. */
export const parseRecipients = (text: string): string[] => [
  ...new Set(
    text
      .split(/[\s,;<>"']+/)
      .filter((token) => EMAIL.test(token))
      .map((token) => token.toLowerCase())
  ),
];
