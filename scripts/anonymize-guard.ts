export const anonymizeRefusedReason = (vercelEnv: string | undefined, force: boolean): string | null => {
  if (force || vercelEnv === 'preview') {
    return null;
  }

  return 'Refusing to anonymize: VERCEL_ENV must be preview. Pass --force to run anyway.';
};

export const anonymizeKeepEmails = (value: string | undefined): string[] => [
  ...new Set(
    (value ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  ),
];
