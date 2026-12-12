import { type PlayLoginResult, loginToPlay } from '@/play-connector/login';
import { PlayConnectorError } from '@/play-connector/errors';

export const validatePlayCredentials = async (email: string, password: string): Promise<PlayLoginResult | null> => {
  try {
    return await loginToPlay(email, password);
  } catch (error) {
    if (error instanceof PlayConnectorError) return null;
    throw error;
  }
};
