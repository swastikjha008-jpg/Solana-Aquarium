import { createHash } from 'node:crypto';
import { z } from 'zod';
import { address, signature, decodeBase58, type Transaction, type Movement } from '@aquarium/shared';

export const SYSTEM = '11111111111111111111111111111111',
  SOL = 'So11111111111111111111111111111111111111112';
export const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  TOKEN22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
export const JUPITER = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4',
  USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const VOTE = 'Vote111111111111111111111111111111111111111';
const BUBBLEGUM = 'BGUMAp9Gq7iTEuizy4pqaxsTyUCBK68MDfK752saRPUY';
const STABLE = new Set([USDC, 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB']);
const routes = new Set(
  [
    'route',
    'route_with_token_ledger',
    'shared_accounts_route',
    'shared_accounts_route_with_token_ledger',
    'exact_out_route',
    'shared_accounts_exact_out_route',
  ].map((name) =>
    createHash('sha256')
      .update('global:' + name)
      .digest('hex')
      .slice(0, 16),
  ),
);
export const uint = z.union([z.int().nonnegative(), z.string().regex(/^\d{1,20}$/)]).transform(String);
const decimals = z.int().min(0).max(255);
const ix = z.object({ programId: address, data: z.string().optional(), parsed: z.unknown().optional() });
const balance = z.object({
  accountIndex: z.int().nonnegative(),
  mint: address,
  owner: address.optional(),
  uiTokenAmount: z.object({ decimals }),
});
export const wireTx = z.object({
  slot: z.int(),
  blockTime: z.int().nullable(),
  transaction: z.object({
    signatures: z.array(signature).min(1),
    message: z.object({
      accountKeys: z.array(z.object({ pubkey: address })),
      instructions: z.array(ix),
    }),
  }),
  meta: z
    .object({
      err: z.json().nullable(),
      fee: z.int().nonnegative(),
      innerInstructions: z.array(z.object({ index: z.int(), instructions: z.array(ix) })).nullish(),
      preTokenBalances: z.array(balance).nullish(),
      postTokenBalances: z.array(balance).nullish(),
    })
    .nullable(),
});
type Wire = z.infer<typeof wireTx>;
export function exactAmount(raw: string, d: number) {
  const digits = BigInt(raw)
    .toString()
    .padStart(d + 1, '0');
  if (!d) return digits;
  const fraction = digits.slice(-d).replace(/0+$/, '');
  return digits.slice(0, -d) + (fraction ? '.' + fraction : '');
}
const parsedTransfer = z.object({
  type: z.enum(['transfer', 'transferWithSeed', 'transferChecked', 'transferCheckedWithFee']),
  info: z.object({
    source: address,
    destination: address,
    mint: address.optional(),
    lamports: uint.optional(),
    amount: uint.optional(),
    tokenAmount: z.object({ amount: uint, decimals }).optional(),
  }),
});
export type Quote = { symbol: string | null; icon: string | null; price: number | null };
function discriminator(data: string | undefined) {
  if (!data) return '';
  try {
    return Buffer.from(decodeBase58(data).subarray(0, 8)).toString('hex');
  } catch {
    return '';
  }
}
export function decode(
  tx: Wire,
  quote: (mint: string) => Quote,
  whaleThreshold: number,
): Transaction | null {
  const meta = tx.meta;
  if (!meta) return null;
  const instructions = [
    ...tx.transaction.message.instructions,
    ...(meta.innerInstructions ?? []).flatMap((g) => g.instructions),
  ];
  if (instructions.some((i) => i.programId === VOTE)) return null;
  const sig = tx.transaction.signatures[0]!,
    failed = meta.err !== null;
  const out: Transaction = {
    signature: sig,
    slot: tx.slot,
    timestamp: tx.blockTime,
    type: failed ? 'FAILED_TRANSACTION' : 'OTHER',
    status: failed ? 'failed' : 'success',
    confirmationStatus: 'confirmed',
    tokenMint: null,
    tokenSymbol: null,
    rawAmount: null,
    decimals: null,
    amount: null,
    usdValue: null,
    sender: null,
    receiver: null,
    feeLamports: meta.fee,
    isWhale: false,
    explorerUrl: 'https://solscan.io/tx/' + sig,
    movements: [],
  };
  if (failed) return out;
  const owners = new Map<string, z.infer<typeof balance>>();
  for (const b of [...(meta.preTokenBalances ?? []), ...(meta.postTokenBalances ?? [])]) {
    const account = tx.transaction.message.accountKeys[b.accountIndex];
    if (account) owners.set(account.pubkey, b);
  }
  let swap = false,
    nft = false;
  for (const i of instructions) {
    if (i.programId === JUPITER && routes.has(discriminator(i.data))) swap = true;
    if (i.programId === BUBBLEGUM && discriminator(i.data) === 'a334c8e78c0345ba') nft = true;
    const native = i.programId === SYSTEM;
    if (!native && i.programId !== TOKEN && i.programId !== TOKEN22) continue;
    const parsed = parsedTransfer.safeParse(i.parsed);
    if (!parsed.success) continue;
    const { info, type } = parsed.data;
    if (native && type !== 'transfer' && type !== 'transferWithSeed') continue;
    const from = owners.get(info.source),
      to = owners.get(info.destination);
    const mint = native ? SOL : (info.mint ?? from?.mint ?? to?.mint);
    const raw = native ? info.lamports : (info.tokenAmount?.amount ?? info.amount);
    const d = native
      ? 9
      : (info.tokenAmount?.decimals ?? from?.uiTokenAmount.decimals ?? to?.uiTokenAmount.decimals);
    if (!mint || raw === undefined || d === undefined) continue;
    const q = quote(mint),
      amount = exactAmount(raw, d),
      usd = q.price === null ? null : Number(amount) * q.price;
    const m: Movement = {
      asset: native ? 'native' : 'spl',
      tokenMint: mint,
      tokenSymbol: native ? 'SOL' : mint === USDC ? 'USDC' : q.symbol,
      icon: q.icon,
      rawAmount: raw,
      decimals: d,
      amount,
      usdValue: usd !== null && Number.isFinite(usd) ? usd : null,
      sourceAccount: info.source,
      destinationAccount: info.destination,
      sender: native ? info.source : (from?.owner ?? null),
      receiver: native ? info.destination : (to?.owner ?? null),
    };
    out.movements.push(m);
  }
  if (swap) {
    out.type = 'TOKEN_SWAP';
    return out;
  }
  if (nft) {
    out.type = 'NFT_ACTIVITY';
    return out;
  }
  // Unknown programs can perform swaps, liquidations or fee transfers through CPI.
  // Keep their legs inspectable but exclude them from plain-transfer totals.
  if (
    meta.innerInstructions?.some((g) =>
      g.instructions.some(
        (i) => i.programId === SYSTEM || i.programId === TOKEN || i.programId === TOKEN22,
      ),
    ) &&
    tx.transaction.message.instructions.some(
      (i) =>
        ![
          SYSTEM,
          TOKEN,
          TOKEN22,
          'ComputeBudget111111111111111111111111111111',
          'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
        ].includes(i.programId),
    )
  )
    return out;
  const first = out.movements[0];
  if (!first) return out;
  out.type = out.movements.every((m) => m.asset === 'native')
    ? 'SOL_TRANSFER'
    : out.movements.every((m) => STABLE.has(m.tokenMint))
      ? 'STABLECOIN_TRANSFER'
      : 'TOKEN_TRANSFER';
  if (out.movements.length === 1) {
    const { tokenMint, tokenSymbol, rawAmount, decimals, amount, usdValue, sender, receiver } = first;
    Object.assign(out, {
      tokenMint,
      tokenSymbol,
      rawAmount,
      decimals,
      amount,
      usdValue,
      sender,
      receiver,
    });
  }
  out.isWhale = out.movements.some((m) => m.usdValue !== null && m.usdValue >= whaleThreshold);
  return out;
}
