import { io, type Socket } from 'socket.io-client';
import { z } from 'zod';
import {
  network,
  networkHealth,
  volume,
  tokenFlow,
  wallets,
  feed,
  transaction,
  walletPage,
  type ServerEvents,
  type Transaction,
} from '@aquarium/shared';
export function aquariumClient(apiUrl: string, wsUrl = apiUrl) {
  const base = new URL('/api/v1/', apiUrl);
  async function get<T>(
    schema: z.ZodType<T>,
    path: string,
    query: Record<string, string | number | undefined> = {},
  ) {
    const url = new URL(path, base);
    for (const [key, value] of Object.entries(query))
      if (value !== undefined) url.searchParams.set(key, String(value));
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Aquarium request failed (' + response.status + ')');
    return schema.parse(await response.json());
  }
  type Range = '1H' | '24H' | '7D';
  return {
    network: () => get(network, 'network'),
    health: () => get(networkHealth, 'network/health'),
    volume: (range: Range = '1H') => get(volume, 'analytics/volume', { range }),
    tokenFlow: (range: Range = '1H') => get(tokenFlow, 'analytics/token-flow', { range }),
    wallets: (range: Range = '1H') => get(wallets, 'analytics/wallets', { range }),
    transactions: (
      query: { limit?: number; cursor?: string; type?: Transaction['type']; token?: string } = {},
    ) => get(feed, 'transactions', query),
    detail: (signature: string) => get(transaction, 'transactions/' + encodeURIComponent(signature)),
    wallet: (address: string, limit = 25, before?: string) =>
      get(walletPage, 'wallet/' + encodeURIComponent(address), { limit, before }),
    socket: (delivery: 'batch' | 'single' = 'batch'): Socket<ServerEvents> =>
      io(wsUrl, { autoConnect: false, transports: ['websocket'], auth: { delivery } }),
  };
}
