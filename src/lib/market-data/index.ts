import { twelveDataProvider } from "./twelvedata";
import type { MarketDataProvider, ProviderName } from "./types";
import { yahooProvider } from "./yahoo";

export function providerName(): ProviderName {
  return process.env.MARKET_DATA_PROVIDER?.trim().toLowerCase() === "twelvedata" ? "twelvedata" : "yahoo";
}

export function getProvider(): MarketDataProvider {
  return providerName() === "twelvedata" ? twelveDataProvider : yahooProvider;
}
