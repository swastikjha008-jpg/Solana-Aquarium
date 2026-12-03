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
const USDT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';
const STABLE = new Set([USDC, USDT]);
const TRANSFER_PROGRAMS = new Set([
  SYSTEM, TOKEN, TOKEN22, 'ComputeBudget111111111111111111111111111111',
  'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
]);
const tokenProgram = (id: string) => id === TOKEN || id === TOKEN22;
const routes = new Set(
  [
    'route',
    'route_with_token_ledger',
    'shared_accounts_route',
    'shared_accounts_route_with_token_ledger',
    'exact_out_route',
    'shared_accounts_exact_out_route',
    'route_v2',
    'exact_out_route_v2',
    'shared_accounts_route_v2',
    'shared_accounts_exact_out_route_v2',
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
const initializedAccount = z.object({
  type: z.enum(['initializeAccount', 'initializeAccount2', 'initializeAccount3']),
  info: z.object({ account: address, mint: address, owner: address }),
});
const syncNative = z.object({ type: z.literal('syncNative'), info: z.object({ account: address }) });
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
  const outer = tx.transaction.message.instructions;
  const innerByIndex = new Map((meta.innerInstructions ?? []).map(group => [group.index, group.instructions]));
  const instructions = outer.flatMap((instruction, index) => [
    { instruction, programInvocation: false },
    ...(innerByIndex.get(index) ?? []).map(instruction => ({
      instruction, programInvocation: !TRANSFER_PROGRAMS.has(outer[index]!.programId),
    })),
  ]);
  if (instructions.some(({ instruction }) => instruction.programId === VOTE)) return null;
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
  const tokenDecimals = new Map<string, number>([[SOL, 9]]);
  const accountsByAddress = (balances: z.infer<typeof balance>[] | null | undefined) => {
    const accounts = new Map<string, { mint: string; owner?: string }>();
    for (const row of balances ?? []) {
      tokenDecimals.set(row.mint, row.uiTokenAmount.decimals);
      const account = tx.transaction.message.accountKeys[row.accountIndex];
      if (account) accounts.set(account.pubkey, row);
    }
    return accounts;
  };
  const pre = accountsByAddress(meta.preTokenBalances);
  const post = accountsByAddress(meta.postTokenBalances);
  const initialized = new Map<string, { mint: string; owner: string }>();
  const lastSyncByAccount = new Map<string, number>();
  for (const [index, { instruction }] of instructions.entries()) {
    if (!tokenProgram(instruction.programId)) continue;
    const init = initializedAccount.safeParse(instruction.parsed);
    if (init.success) initialized.set(init.data.info.account, init.data.info);
    const sync = syncNative.safeParse(instruction.parsed);
    if (sync.success) lastSyncByAccount.set(sync.data.info.account, index);
    const transfer = parsedTransfer.safeParse(instruction.parsed);
    if (transfer.success && transfer.data.info.mint && transfer.data.info.tokenAmount)
      tokenDecimals.set(transfer.data.info.mint, transfer.data.info.tokenAmount.decimals);
  }

  let swap = false, nft = false, hasProgramMovement = false;
  for (const [index, { instruction: i, programInvocation }] of instructions.entries()) {
    if (i.programId === JUPITER && routes.has(discriminator(i.data))) swap = true;
    if (i.programId === BUBBLEGUM && discriminator(i.data) === 'a334c8e78c0345ba') nft = true;
    const native = i.programId === SYSTEM;
    if (!native && !tokenProgram(i.programId)) continue;
    const parsed = parsedTransfer.safeParse(i.parsed);
    if (!parsed.success) continue;
    const { info, type } = parsed.data;
    if (native && type !== 'transfer' && type !== 'transferWithSeed') continue;
    if (info.source === info.destination) continue;
    const sources = [pre.get(info.source), initialized.get(info.source), post.get(info.source)];
    const destinations = [post.get(info.destination), initialized.get(info.destination), pre.get(info.destination)];
    const sourceAccount = sources.find(account => account && (!info.mint || account.mint === info.mint));
    const destinationAccount = destinations.find(account => account && (!info.mint || account.mint === info.mint));
    // Funding one's own wrapped SOL account ahead of syncNative is a conversion.
    if (native && destinationAccount?.mint === SOL && destinationAccount.owner === info.source &&
        (lastSyncByAccount.get(info.destination) ?? -1) > index) continue;
    if (!native && sourceAccount && destinationAccount && sourceAccount.mint !== destinationAccount.mint) continue;
    const mint = native ? SOL : (info.mint ?? sourceAccount?.mint ?? destinationAccount?.mint);
    const raw = native ? info.lamports : (info.tokenAmount?.amount ?? info.amount);
    if (!mint || raw === undefined || BigInt(raw) === 0n) continue;
    const d = native ? 9 : (info.tokenAmount?.decimals ?? tokenDecimals.get(mint));
    if (d === undefined) continue;
    const q = quote(mint),
      amount = exactAmount(raw, d),
      usd = q.price === null ? null : Number(amount) * q.price;
    const m: Movement = {
      asset: native ? 'native' : 'spl',
      tokenMint: mint,
      tokenSymbol: mint === SOL ? 'SOL' : mint === USDC ? 'USDC' : mint === USDT ? 'USDT' : q.symbol,
      icon: q.icon,
      rawAmount: raw,
      decimals: d,
      amount,
      usdValue: usd !== null && Number.isFinite(usd) ? usd : null,
      sourceAccount: info.source,
      destinationAccount: info.destination,
      sender: native ? info.source : (sourceAccount?.owner ?? null),
      receiver: native ? info.destination : (destinationAccount?.owner ?? null),
    };
    out.movements.push(m);
    hasProgramMovement ||= programInvocation;
  }
  if (swap) {
    out.type = 'TOKEN_SWAP';
    return out;
  }
  if (nft) {
    out.type = 'NFT_ACTIVITY';
    return out;
  }
  const first = out.movements[0];
  if (!first) return out;
  // Unknown CPI legs are inspectable, but still excluded from plain-transfer analytics.
  if (!hasProgramMovement) {
    out.type = out.movements.every((m) => m.asset === 'native')
      ? 'SOL_TRANSFER'
      : out.movements.every((m) => STABLE.has(m.tokenMint))
        ? 'STABLECOIN_TRANSFER'
        : 'TOKEN_TRANSFER';
  }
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
  out.isWhale = !hasProgramMovement && out.movements.some((m) => m.usdValue !== null && m.usdValue >= whaleThreshold);
  return out;
}
