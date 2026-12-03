import { z } from 'zod';
const integer = (min: number, max: number, fallback: number) =>
  z.coerce.number().int().min(min).max(max).default(fallback);
const endpoint = (protocols: string[]) =>
  z
    .string()
    .refine((s) => URL.canParse(s) && protocols.includes(new URL(s).protocol))
    .optional();
const schema = z.object({
  PORT: integer(1, 65535, 4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HELIUS_API_KEY: z.string().max(256).optional(),
  JUPITER_API_KEY: z.string().max(256).optional(),
  SOLANA_RPC_URL: endpoint(['http:', 'https:']),
  SOLANA_WS_URL: endpoint(['ws:', 'wss:']),
  SOLANA_CLUSTER: z.literal('mainnet-beta').default('mainnet-beta'),
  DATA_MODE: z.literal('live').default('live'),
  FRONTEND_URL: z
    .string()
    .default('http://localhost:3000')
    .transform((s) => s.split(',').map((v) => v.trim()))
    .pipe(
      z
        .array(
          z.string().refine((s) => {
            if (!URL.canParse(s)) return false;
            const u = new URL(s);
            return ['https:', 'http:'].includes(u.protocol) && u.origin === s;
          }),
        )
        .min(1),
    ),
  LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
  WHALE_THRESHOLD_USD: z.coerce.number().positive().default(10000),
  MAX_EVENTS_PER_SECOND: integer(1, 30, 10),
  SAMPLE_INTERVAL_MS: integer(1000, 300000, 15000),
  NETWORK_INTERVAL_MS: integer(15000, 300000, 60000),
  PRICE_TTL_MS: integer(30000, 300000, 60000),
  RPC_TIMEOUT_MS: integer(500, 20000, 5000),
  RPC_DAILY_REQUESTS: integer(1, 1000000, 23000),
  JUPITER_DAILY_REQUESTS: integer(1, 100000, 5000),
  TRUST_PROXY_HOPS: integer(0, 3, 0),
  REST_PER_MINUTE: integer(1, 2000, 120),
});
export function config(env: Record<string, string | undefined> = process.env) {
  const result = schema.safeParse(Object.fromEntries(Object.entries(env).filter(([, v]) => v !== '')));
  if (!result.success)
    throw new Error(
      'Invalid configuration fields: ' + result.error.issues.map((i) => i.path.join('.')).join(', '),
    );
  const c = result.data;
  const rpc =
    c.SOLANA_RPC_URL ??
    (c.HELIUS_API_KEY
      ? 'https://mainnet.helius-rpc.com/?api-key=' + encodeURIComponent(c.HELIUS_API_KEY)
      : 'https://api.mainnet-beta.solana.com');
  return { ...c, rpc, ws: c.SOLANA_WS_URL ?? rpc.replace(/^http/, 'ws') };
}
export type Config = ReturnType<typeof config>;
