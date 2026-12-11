// Module for debug-harvest.mjs and its adapters (no command of its own): the list prices of prices.json and the
// price of one API response. Kept apart from debug-harvest.mjs so an adapter can import it without a cycle.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const prices = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "prices.json"), "utf8"));

// List price in USD of one API response (per-million-token prices from prices.json; unknown model → _default).
export function priceOf({ input = 0, cache_write_1h = 0, cache_write_5m = 0, cache_read = 0, output = 0 }, model, table = prices) {
  const price = table[model] ?? table[table._default];
  return (input * price.input + cache_write_1h * price.cache_write_1h + cache_write_5m * price.cache_write_5m + cache_read * price.cache_read + output * price.output) / 1e6;
}
