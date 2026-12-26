/** Runs `callback` as if the process lived in `timeZone`. Node applies every change to `process.env.TZ` at once. */
export const inTimeZone = async <T>(timeZone: string, callback: () => T | Promise<T>): Promise<T> => {
  const previous = process.env.TZ;
  process.env.TZ = timeZone;
  try {
    return await callback();
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
};

/** An admin at their desk in Belgium. */
export const inBrowser = <T>(callback: () => T | Promise<T>): Promise<T> => inTimeZone('Europe/Brussels', callback);

/** The deployed server, which runs in UTC. */
export const onServer = <T>(callback: () => T | Promise<T>): Promise<T> => inTimeZone('UTC', callback);

/** What the other side receives after a value has been sent as JSON. */
export const overHttp = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
