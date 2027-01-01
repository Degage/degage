export type PlayConnectorErrorCode = 'login_failed' | 'fetch_failed';

export class PlayConnectorError extends Error {
  readonly code: PlayConnectorErrorCode;

  constructor(
    code: PlayConnectorErrorCode,
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = 'PlayConnectorError';
    this.code = code;
  }
}

export const isPlaySessionExpired = (error: unknown) => error instanceof PlayConnectorError && error.status === 401;
