import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const OZ_TO_G = 31.1034768;

export interface MarketRates {
  usdEgp: number;
  goldUsdPerOz: number;
  goldEgpPerGram: number;
  updatedAt: string;
}

export interface HoldingUpdate {
  id: string;
  name: string;
  currentValue: number;
  priceNative: number;
  currency: string;
  ok: boolean;
  message?: string;
}

export interface RefreshResult {
  rates: MarketRates;
  updates: HoldingUpdate[];
}

async function fetchJson(url: string): Promise<any> {
  const res = await fetch(url, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (compatible; WealthPlaybook/1.0; +https://lovable.dev)",
      accept: "application/json,text/plain,*/*",
    },
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

async function fetchUsdEgp(): Promise<number> {
  const j = await fetchJson("https://open.er-api.com/v6/latest/USD");
  const rate = Number(j?.rates?.EGP);
  if (!rate || !isFinite(rate)) throw new Error("USD/EGP rate unavailable");
  return rate;
}

async function fetchGoldUsdPerOz(): Promise<number> {
  const j = await fetchJson("https://api.gold-api.com/price/XAU");
  const price = Number(j?.price);
  if (!price || !isFinite(price)) throw new Error("Gold price unavailable");
  return price;
}

async function fetchYahooPrice(
  ticker: string,
): Promise<{ price: number; currency: string }> {
  const t = encodeURIComponent(ticker.trim());
  const j = await fetchJson(
    `https://query1.finance.yahoo.com/v8/finance/chart/${t}?interval=1d&range=1d`,
  );
  const meta = j?.chart?.result?.[0]?.meta;
  const price = Number(meta?.regularMarketPrice);
  const currency = String(meta?.currency ?? "USD").toUpperCase();
  if (!price || !isFinite(price)) throw new Error(`No price for ${ticker}`);
  return { price, currency };
}

export const getMarketRates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async (): Promise<MarketRates> => {
    const [usdEgp, goldUsdPerOz] = await Promise.all([
      fetchUsdEgp(),
      fetchGoldUsdPerOz(),
    ]);
    return {
      usdEgp,
      goldUsdPerOz,
      goldEgpPerGram: (goldUsdPerOz / OZ_TO_G) * usdEgp,
      updatedAt: new Date().toISOString(),
    };
  });

export const refreshHoldingPrices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<RefreshResult> => {
    const { supabase, userId } = context;
    const [usdEgp, goldUsdPerOz] = await Promise.all([
      fetchUsdEgp(),
      fetchGoldUsdPerOz(),
    ]);
    const goldEgpPerGram = (goldUsdPerOz / OZ_TO_G) * usdEgp;
    const rates: MarketRates = {
      usdEgp,
      goldUsdPerOz,
      goldEgpPerGram,
      updatedAt: new Date().toISOString(),
    };

    const { data: holdings, error } = await supabase
      .from("holdings")
      .select("id, name, type, ticker, quantity, current_value")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);

    const updates: HoldingUpdate[] = [];

    for (const h of holdings ?? []) {
      const qty = h.quantity == null ? null : Number(h.quantity);
      if (qty == null || !isFinite(qty)) continue;

      try {
        let currentValue: number | null = null;
        let priceNative = 0;
        let currency = "EGP";

        if (h.type === "usd") {
          priceNative = 1;
          currency = "USD";
          currentValue = qty * usdEgp;
        } else if (h.type === "gold") {
          priceNative = goldEgpPerGram;
          currency = "EGP";
          currentValue = qty * goldEgpPerGram;
        } else if (h.ticker) {
          const { price, currency: cur } = await fetchYahooPrice(h.ticker);
          priceNative = price;
          currency = cur;
          const priceEgp = cur === "EGP" ? price : cur === "USD" ? price * usdEgp : price;
          currentValue = qty * priceEgp;
          if (cur !== "USD" && cur !== "EGP") {
            updates.push({
              id: h.id,
              name: h.name,
              currentValue: Number(h.current_value) || 0,
              priceNative: price,
              currency: cur,
              ok: false,
              message: `Unsupported currency ${cur}`,
            });
            continue;
          }
        } else {
          continue;
        }

        const rounded = Math.round(currentValue * 100) / 100;
        const { error: upErr } = await supabase
          .from("holdings")
          .update({ current_value: rounded })
          .eq("id", h.id);
        if (upErr) throw new Error(upErr.message);

        updates.push({
          id: h.id,
          name: h.name,
          currentValue: rounded,
          priceNative,
          currency,
          ok: true,
        });
      } catch (err: any) {
        updates.push({
          id: h.id,
          name: h.name,
          currentValue: Number(h.current_value) || 0,
          priceNative: 0,
          currency: "",
          ok: false,
          message: err?.message ?? "Fetch failed",
        });
      }
    }

    return { rates, updates };
  });