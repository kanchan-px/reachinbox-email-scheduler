const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Same rule as the backend, so the count shown matches what gets scheduled.
export const parseRecipients = (text: string): string[] => [
  ...new Set(
    text
      .split(/[\s,;<>"']+/)
      .filter((token) => EMAIL.test(token))
      .map((token) => token.toLowerCase())
  ),
];
