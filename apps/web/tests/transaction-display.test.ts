import { describe, expect, it } from "vitest";
import type { Transaction } from "@aquarium/shared";
import { toEvent } from "../lib/data/live-provider";
import { transactionAmount } from "../lib/labels";
import { toyFor } from "../components/aquarium/pool-toy-engine";

const SOL = "So11111111111111111111111111111111111111112";
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const sender = "11111111111111111111111111111111";
const receiver = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";

function nativeTransfer(rawAmount: string, amount: string): Transaction {
  const signature = "1".repeat(64);
  const transfer = { tokenMint: SOL, tokenSymbol: "SOL", rawAmount, amount, decimals: 9, usdValue: null, sender, receiver };
  return {
    ...transfer, signature, slot: 123, timestamp: 123456,
    type: "SOL_TRANSFER", status: "success", confirmationStatus: "confirmed",
    feeLamports: 5000, isWhale: false, explorerUrl: "https://solscan.io/tx/" + signature,
    movements: [{ ...transfer, asset: "native", icon: null, sourceAccount: sender, destinationAccount: receiver }],
  };
}

describe("dashboard transaction amounts", () => {
  it("displays one lamport exactly and uses the smallest native-SOL toy", () => {
    const event = toEvent(nativeTransfer("1", "0.000000001"));
    expect(event.exactAmount).toBe("0.000000001");
    expect(transactionAmount(event)).toBe("0.000000001 SOL");
    expect(toyFor(event)).toEqual({ kind: "ball", size: 18 });
  });

  it("preserves large SOL and long SPL decimals without number rounding or abbreviation", () => {
    const sol = nativeTransfer("18446744073709551615", "18446744073.709551615");
    const event = toEvent(sol);
    expect(transactionAmount(event)).toBe("18,446,744,073.709551615 SOL");
    expect(toyFor(event)).toEqual({ kind: "large", size: 78 });
    const leg = {
      ...sol.movements[0], asset: "spl" as const, tokenMint: USDC, tokenSymbol: "USDC",
      amount: "9007199254740.993123", rawAmount: "9007199254740993123", decimals: 6,
    };
    const spl = { ...sol, ...leg, type: "TOKEN_TRANSFER" as const, movements: [leg] };
    expect(transactionAmount(toEvent(spl))).toBe("9,007,199,254,740.993123 USDC");
    const wrapped = { ...sol, type: "TOKEN_TRANSFER" as const,
      movements: [{ ...sol.movements[0], asset: "spl" as const }] };
    expect(toyFor(toEvent(wrapped))).toEqual({ kind: "float", size: 36 });
  });

  it("summarizes a swap by its movement count and preserves the individual legs", () => {
    const sol = nativeTransfer("1", "0.000000001");
    const movements = [sol.movements[0], { ...sol.movements[0], asset: "spl" as const, tokenMint: USDC,
      tokenSymbol: "USDC", amount: "2.5", rawAmount: "2500000", decimals: 6 }];
    const event = toEvent({ ...sol, type: "TOKEN_SWAP", amount: null, movements });
    expect(event.exactAmount).toBeNull();
    expect(event.movements?.map(leg => leg.amount)).toEqual(["0.000000001", "2.5"]);
    expect(transactionAmount(event)).toBe("2 movements");
    expect(toyFor(event)).toEqual({ kind: "float", size: 36 });
  });

  it("preserves verified CPI and distinguishes unknown amounts from failed transfers", () => {
    const sol = nativeTransfer("1", "0.000000001");
    const legacy = toEvent({ ...sol, type: "OTHER", tokenSymbol: null, amount: null });
    expect(transactionAmount(legacy)).toBe("0.000000001 SOL");

    const unknown = toEvent({ ...sol, type: "OTHER", amount: null, movements: [] });
    expect(unknown.exactAmount).toBeNull();
    expect(transactionAmount(unknown)).toBe("Amount unavailable");
    expect(toyFor(unknown)).toEqual({ kind: "float", size: 36 });
    const failed = toEvent({ ...sol, type: "FAILED_TRANSACTION", status: "failed" });
    expect(failed.exactAmount).toBeNull();
    expect(failed.movements).toEqual([]);
    expect(transactionAmount(failed)).toBe("No transfer");
    expect(toyFor(failed)).toEqual({ kind: "bubbles", size: 26 });
  });
});
