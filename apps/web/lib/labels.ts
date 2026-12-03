import type { TokenSymbol, TransactionEvent, TxType } from "@/types";

export const TYPE_LABEL: Record<TxType, string> = {
  token_transfer: "Token transfer",
  other: "Other activity",
  sol_transfer: "SOL transfer",
  swap: "Token swap",
  stablecoin: "Stablecoin transfer",
  large_transfer: "Large transfer",
  failed: "Failed",
};

export const TYPE_ORDER: TxType[] = ["sol_transfer", "swap", "stablecoin", "large_transfer", "failed", "token_transfer", "other"];
export const TOKEN_ORDER: TokenSymbol[] = ["SOL", "USDC", "USDT", "JUP", "BONK", "OTHER"];
export const TOKEN_LABEL: Record<TokenSymbol, string> = {
  SOL: "SOL", USDC: "USDC", USDT: "USDT", JUP: "JUP", BONK: "BONK", OTHER: "Others",
};

/** Category accents (used on dots/chips): toys' own colours. */
export const TYPE_DOT: Record<TxType, string> = {
  token_transfer: "#7FC6E6",
  other: "#45647D",
  sol_transfer: "#F8D34F",
  swap: "#2E7CC0",
  stablecoin: "#7FC6E6",
  large_transfer: "#F59B7C",
  failed: "#D9534F",
};

export const TOKEN_COLOR: Record<string, string> = {
  SOL: "#2E7CC0",
  USDC: "#7FC6E6",
  JUP: "#F8D34F",
  BONK: "#F59B7C",
  Others: "#123A6B",
};

/** Text colour that stays readable on each token colour. */
export const TOKEN_INK: Record<string, string> = {
  SOL: "#FFFFFF",
  USDC: "#102A43",
  USDT: "#102A43",
  JUP: "#102A43",
  BONK: "#102A43",
  Others: "#FFFFFF",
  OTHER: "#FFFFFF",
};

const exactIntegerFormatter = new Intl.NumberFormat("en");

export function formatAmount(amount: string, token: string | null): string {
  const [integer, fraction] = amount.split(".");
  const whole = exactIntegerFormatter.format(BigInt(integer));
  return whole + (fraction ? "." + fraction : "") + (token ? " " + token : "");
}

export function transactionAmount(tx: TransactionEvent) {
  if (tx.status === "failed") return "No transfer";
  if (tx.exactAmount !== null) return formatAmount(tx.exactAmount, tx.tokenSymbol);
  const count = tx.movements?.length ?? 0;
  return count ? `${count} ${count === 1 ? "movement" : "movements"}` : "Amount unavailable";
}

export function solscanTx(sig: string) {
  return `https://solscan.io/tx/${sig}`;
}
export function solscanAccount(addr: string) {
  return `https://solscan.io/account/${addr}`;
}
