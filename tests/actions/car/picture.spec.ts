import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/actions/play-connector/get-session-cookie', () => ({
  getPlaySessionCookie: vi.fn(),
}));
vi.mock('@/play-connector/client', () => ({
  fetchPlayBinary: vi.fn(),
}));

import { getCarPicture } from '@/actions/car/picture';
import { getPlaySessionCookie } from '@/actions/play-connector/get-session-cookie';
import { fetchPlayBinary } from '@/play-connector/client';
import { PlayConnectorError } from '@/play-connector/errors';

describe('getCarPicture', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getPlaySessionCookie).mockResolvedValue({ cookieHeader: 'PLAY_SESSION=1' });
  });

  it('fetches the car thumbnail from Play using the user session', async () => {
    const body = new Uint8Array([1, 2, 3]).buffer;
    vi.mocked(fetchPlayBinary).mockResolvedValueOnce({ body, contentType: 'image/jpeg; charset=binary', status: 200 });

    const result = await getCarPicture('user-1', 2670);

    expect(fetchPlayBinary).toHaveBeenCalledWith('/api/cars/thumbnails/2670', 'PLAY_SESSION=1');
    expect(result).toEqual({ body, contentType: 'image/jpeg' });
  });

  it.each(['text/html', 'image/svg+xml', 'application/octet-stream'])('rejects unexpected content type %s', async (contentType) => {
    const body = new Uint8Array([1, 2, 3]).buffer;
    vi.mocked(fetchPlayBinary).mockResolvedValueOnce({ body, contentType, status: 200 });

    await expect(getCarPicture('user-1', 2670)).rejects.toBeInstanceOf(PlayConnectorError);
  });

  it('rejects non-positive pcIds', async () => {
    await expect(getCarPicture('user-1', 0)).rejects.toThrow();
    expect(fetchPlayBinary).not.toHaveBeenCalled();
  });
});
