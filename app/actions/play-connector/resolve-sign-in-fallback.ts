import { playUserMatchesPcId } from '@/actions/play-connector/assert-play-user-matches-pc-id';
import { readPlayProfileName } from '@/actions/play-connector/read-profile-name';
import { validatePlayCredentials } from '@/actions/play-connector/validate-credentials';
import type { PlayLoginResult } from '@/play-connector/login';
import { dbPlayConnectorReadByUserId } from '@/storage/play-connector/play-connector.read';
import { dbPlayConnectorReadByEmail } from '@/storage/play-connector/play-connector.read-by-email';
import { dbUserReadIdByEmail } from '@/storage/user/user.read';

export type PlaySignInFallback =
  // A user already linked this Play account: sign in as that user and refresh the stored credentials.
  | { kind: 'existing'; userId: string; login: PlayLoginResult }
  // A user with this email exists without a Play link: link it and verify the email.
  | { kind: 'link'; userId: string; login: PlayLoginResult }
  // A user with this email exists but is linked to another Play account: keep that link, only verify the email.
  | { kind: 'verify'; userId: string; login: PlayLoginResult }
  | { kind: 'create'; name: string; login: PlayLoginResult };

export const resolvePlaySignInFallback = async (email: string, password: string): Promise<PlaySignInFallback | null> => {
  const login = await validatePlayCredentials(email, password);
  if (!login) return null;

  const connector = await dbPlayConnectorReadByEmail(email);
  if (connector) {
    if (!(await playUserMatchesPcId(connector.userId, login.cookieHeader))) return null;
    return { kind: 'existing', userId: connector.userId, login };
  }

  const userId = await dbUserReadIdByEmail(email);
  if (userId) {
    const ownConnector = await dbPlayConnectorReadByUserId(userId);
    if (ownConnector) return { kind: 'verify', userId, login };
    if (!(await playUserMatchesPcId(userId, login.cookieHeader))) return null;
    return { kind: 'link', userId, login };
  }

  if (!(await playUserMatchesPcId(null, login.cookieHeader))) return null;
  const name = await readPlayProfileName(login.cookieHeader, email);
  return { kind: 'create', name, login };
};
