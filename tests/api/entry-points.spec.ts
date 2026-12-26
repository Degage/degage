// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const apiRoot = join(process.cwd(), 'app/api');

const routeFiles = (folder: string): string[] =>
  readdirSync(join(apiRoot, folder), { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('route.ts'))
    .map((file) => join(apiRoot, folder, file));

const exportedHandlers = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/export const (GET|POST|PUT|PATCH|DELETE)\s*=\s*(\w+)\(/g)].map(([, method, wrapper]) => ({
    method,
    wrapper,
  }));

describe.each([
  ['cron', 'withCron'],
  ['webhooks', 'withWebhook'],
])('app/api/%s routes', (folder, wrapper) => {
  const files = routeFiles(folder);

  it('has routes to check', () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((file) => [relative(process.cwd(), file), file]))(`%s exports every handler through ${wrapper}`, (_name, file) => {
    const handlers = exportedHandlers(file);
    expect(handlers.length).toBeGreaterThan(0);
    for (const handler of handlers) expect(handler).toEqual({ method: handler.method, wrapper });
  });
});
