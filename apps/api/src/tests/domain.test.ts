import { describe, it, expect } from 'vitest';
import { transaction, signature, address } from '@aquarium/shared';
import { createHash } from 'node:crypto';
import { config } from '../config/env.js';
import { Cache } from '../services/cache/cache.js';
import { History } from '../services/analytics/history.js';
import { parseJson } from '../services/solana/transport.js';
import {
  decode,
  wireTx,
  SYSTEM,
  TOKEN,
  TOKEN22,
  USDC,
  SOL,
  JUPITER,
} from '../services/transactions/decode.js';
const sig = '1'.repeat(64);
const native = {
  programId: SYSTEM,
  parsed: { type: 'transfer', info: { source: SYSTEM, destination: TOKEN, lamports: '1000000000' } },
};
const checked = {
  programId: TOKEN22,
  parsed: {
    type: 'transferChecked',
    info: {
      source: TOKEN,
      destination: TOKEN22,
      mint: USDC,
      tokenAmount: { amount: '9007199254740993123', decimals: 6 },
    },
  },
};
function make(instructions: unknown[], meta: Record<string, unknown> = {}) {
  return wireTx.parse({
    slot: 123,
    blockTime: 123456,
    transaction: {
      signatures: [sig],
      message: { accountKeys: [{ pubkey: TOKEN }, { pubkey: TOKEN22 }], instructions },
    },
    meta: { fee: 5000, err: null, ...meta },
  });
}
const quote = () => ({ price: 100, symbol: null, icon: null });
const get = (ix: unknown[], meta = {}) => decode(make(ix, meta), quote, 100)!;
describe('decoding', () => {
  it('reads a native SOL transfer and detects a threshold-valued whale', () => {
    const tx = get([native]);
    expect(transaction.parse(tx)).toMatchObject({
      type: 'SOL_TRANSFER',
      amount: '1',
      rawAmount: '1000000000',
      tokenMint: SOL,
      usdValue: 100,
      isWhale: true,
    });
  });
  it('preserves u64 JSON lexemes and SPL Token-2022 precision', () => {
    expect(parseJson('{"value":18446744073709551615}')).toEqual({ value: '18446744073709551615' });
    expect(get([checked])).toMatchObject({
      type: 'STABLECOIN_TRANSFER',
      amount: '9007199254740.993123',
      sender: null,
    });
  });
  it('resolves unchecked SPL transfers to owners using token-account indices', () => {
    const tx = get(
      [
        {
          programId: TOKEN,
          parsed: { type: 'transfer', info: { source: TOKEN, destination: TOKEN22, amount: '100' } },
        },
      ],
      {
        preTokenBalances: [
          { accountIndex: 0, mint: USDC, owner: SYSTEM, uiTokenAmount: { decimals: 6 } },
        ],
        postTokenBalances: [
          { accountIndex: 1, mint: USDC, owner: JUPITER, uiTokenAmount: { decimals: 6 } },
        ],
      },
    );
    expect(tx).toMatchObject({ amount: '0.0001', sender: SYSTEM, receiver: JUPITER });
  });
  it('retains all transfer legs without inventing a primary amount', () => {
    const tx = get([native, checked]);
    expect(tx.movements).toHaveLength(2);
    expect(tx.amount).toBeNull();
  });
  it.each(['route', 'route_v2'])('recognizes Jupiter %s and excludes swap legs from volume', (route) => {
    const bytes = createHash('sha256').update('global:' + route).digest().subarray(0, 8);
    const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    let n = BigInt('0x' + bytes.toString('hex')),
      data = '';
    while (n) {
      data = alphabet[Number(n % 58n)] + data;
      n /= 58n;
    }
    const tx = get([{ programId: JUPITER, data }], {
      innerInstructions: [{ index: 0, instructions: [checked, native] }],
    });
    expect(tx.type).toBe('TOKEN_SWAP');
    expect(tx.movements).toHaveLength(2);
    const store = new History();
    store.add(tx);
    expect(store.summarize('1H').volume).toMatchObject({ count: 1, usdVolume: null, solVolume: '0' });
    expect(get([{ programId: JUPITER, data: '11111111' }]).type).toBe('OTHER');
  });
  it('ignores votes, failed transfers and unknown-program CPI volume', () => {
    expect(
      decode(make([{ programId: 'Vote111111111111111111111111111111111111111' }]), quote, 1),
    ).toBeNull();
    expect(get([native], { err: { InstructionError: [0, 'Custom'] } })).toMatchObject({
      type: 'FAILED_TRANSACTION',
      movements: [],
      isWhale: false,
    });
    expect(
      get([{ programId: USDC }], { innerInstructions: [{ index: 0, instructions: [native] }] }).type,
    ).toBe('OTHER');
  });
  it('retains one verified CPI amount without adding it to plain-transfer volume', () => {
    const tx = get([{ programId: USDC }], {
      innerInstructions: [{ index: 0, instructions: [{ ...native, parsed: {
        ...native.parsed, info: { ...native.parsed.info, lamports: 1 },
      } }] }],
    });
    expect(tx).toMatchObject({ type: 'OTHER', amount: '0.000000001', feeLamports: 5000 });
    const history = new History();
    history.add(tx);
    expect(history.summarize('1H').volume.solVolume).toBe('0');
  });
  it('does not infer a transfer from fees, zero instructions, or self-transfers', () => {
    const zero = { ...native, parsed: { ...native.parsed, info: { ...native.parsed.info, lamports: 0 } } };
    const self = { ...native, parsed: { ...native.parsed, info: { ...native.parsed.info, destination: SYSTEM } } };
    expect(get([zero, self])).toMatchObject({ type: 'OTHER', movements: [], feeLamports: 5000, amount: null });
  });
  it('resolves unchecked transfers from temporary wrapped SOL accounts without counting the wrap twice', () => {
    const init = { programId: TOKEN, parsed: { type: 'initializeAccount3', info: { account: TOKEN, mint: SOL, owner: SYSTEM } } };
    const sync = { programId: TOKEN, parsed: { type: 'syncNative', info: { account: TOKEN } } };
    const unchecked = { programId: TOKEN, parsed: { type: 'transfer', info: { source: TOKEN, destination: TOKEN22, amount: '1000000000' } } };
    const tx = get([init, native, sync, unchecked]);
    expect(tx.movements).toHaveLength(1);
    expect(tx).toMatchObject({ type: 'TOKEN_TRANSFER', amount: '1', tokenSymbol: 'SOL',
      movements: [{ asset: 'spl', sender: SYSTEM, rawAmount: '1000000000' }] });
  });
  it('uses the gross Token-2022 instruction amount and keeps the token fee out of the movement list', () => {
    const withFee = { ...checked, parsed: { ...checked.parsed, type: 'transferCheckedWithFee',
      info: { ...checked.parsed.info, tokenAmount: { amount: '1000001', decimals: 6 }, feeAmount: { amount: '10000', decimals: 6 } } } };
    expect(get([withFee])).toMatchObject({ amount: '1.000001', movements: [{ rawAmount: '1000001' }] });
    expect(get([withFee]).movements).toHaveLength(1);
  });
  it('keeps USD unknown when prices are missing', () => {
    expect(decode(make([native]), () => ({ price: null, icon: null, symbol: null }), 1)).toMatchObject({
      amount: '1',
      usdValue: null,
      isWhale: false,
    });
  });
});
describe('rolling observations', () => {
  it('deduplicates, pages, evicts and reports unsupported history', () => {
    const store = new History(2, 0),
      tx = get([native]);
    expect(store.add(tx, 1000)).toBe(true);
    expect(store.add(tx, 1001)).toBe(false);
    const b = { ...tx, signature: 'B' },
      c = { ...tx, signature: 'C' };
    store.add(b, 2000);
    expect(store.page(1)).toEqual({ items: [b], nextCursor: 'B' });
    expect(store.page(1, 'B').items[0]).toBe(tx);
    store.add(c, 3000);
    expect(() => store.page(1, sig)).toThrow('CURSOR_EXPIRED');
    const s = store.summarize('1H', 4000);
    expect(s.volume).toMatchObject({
      count: 2,
      successful: 2,
      usdVolume: 200,
      solVolume: '2',
      coverage: { retentionTruncated: true },
    });
    expect(s.tokenFlow.tokens[0]).toMatchObject({ percentage: 100, nativeVolume: '2' });
    expect(s.wallets.uniqueAddresses).toBe(2);
    expect(store.summarize('7D', 4000).volume.coverage.supported).toBe(false);
  });
  it('expires and coalesces cached requests', async () => {
    let now = 0,
      calls = 0;
    const cache = new Cache<number>(1, () => now);
    const load = () => cache.load('a', 10, async () => ++calls);
    expect(await Promise.all([load(), load()])).toEqual([1, 1]);
    now = 10;
    expect(await load()).toBe(2);
    cache.set('b', 10, 30);
    expect(cache.get('a')).toBeUndefined();
  });
  it('rejects malformed addresses, signatures, origins and credentials-bearing invalid configuration without logging values', () => {
    expect(address.safeParse('1'.repeat(33)).success).toBe(false);
    expect(signature.safeParse(sig).success).toBe(true);
    expect(() => config({ PORT: '-1' })).toThrow('PORT');
    expect(() => config({ FRONTEND_URL: '*' })).toThrow('FRONTEND_URL');
    expect(() => config({ SOLANA_RPC_URL: 'private-value' })).toThrow(
      /^Invalid configuration fields: SOLANA_RPC_URL$/,
    );
  });
});
