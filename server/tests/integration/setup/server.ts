import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { app } from '../../../src/app.ts';

let server: Server | null = null;
let baseUrl = '';

export async function startServer(): Promise<void> {
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });

  baseUrl = `http://127.0.0.1:${(server!.address() as AddressInfo).port}`;
}

export async function stopServer(): Promise<void> {
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = null;
}

export function getBaseUrl(): string {
  return baseUrl;
}
