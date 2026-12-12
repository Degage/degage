const ALLOWED_RETURN_PATHS = new Set(['/app/car-sharing', '/app/dashboard']);

export const playConnectorReturnPath = (value: string | null | undefined): string | null =>
  value && ALLOWED_RETURN_PATHS.has(value) ? value : null;
