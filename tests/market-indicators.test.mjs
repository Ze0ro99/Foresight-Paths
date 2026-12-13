import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MARKET_INDICATOR_SYMBOLS, normalizeMarketTickers } from '../lib/market-indicators.mjs';
const route = readFileSync(new URL('../app/api/market-indicators/route.ts', import.meta.url), 'utf8');
const panel = readFileSync(new URL('../components/MarketIndicatorsPanel.tsx', import.meta.url), 'utf8');
const workspace = readFileSync(new URL('../components/ResearchWorkspace.tsx', import.meta.url), 'utf8');
test('allowlist excludes Pi and internal PFO denominations', () => {
  assert.deepEqual(MARKET_INDICATOR_SYMBOLS, ['BTCUSDT','ETHUSDT','BNBUSDT','SOLUSDT','XRPUSDT','ADAUSDT','DOGEUSDT']);
  assert.equal(MARKET_INDICATOR_SYMBOLS.some((symbol) => /^(PI|PFO)/.test(symbol)), false);
});
test('normalizer keeps only valid allowlisted 24-hour percentage changes and timestamps', () => {
  const result = normalizeMarketTickers([
    {symbol:'ETHUSDT',priceChangePercent:'-1.25',closeTime:1797120000000},
    {symbol:'BTCUSDT',priceChangePercent:'2.5',closeTime:1797120000000},
    {symbol:'PIUSDT',priceChangePercent:'7.0',closeTime:1797120000000},
    {symbol:'DOGEUSDT',priceChangePercent:'NaN',closeTime:1797120000000},
    {symbol:'ADAUSDT',priceChangePercent:'5',closeTime:0},
    {symbol:'XRPUSDT',priceChangePercent:'1001',closeTime:1797120000000},
  ]);
  assert.deepEqual(result.map((item) => item.symbol), ['BTC','ETH']);
  assert.equal(result[0].changePercent, 2.5);
  assert.equal(result[1].changePercent, -1.25);
  assert.equal(result[0].closeTimeUtc, '2026-12-13T00:00:00.000Z');
  assert.equal('lastPrice' in result[0], false);
  assert.equal('pair' in result[0], false);
});
test('malformed payloads fail closed', () => {
  assert.deepEqual(normalizeMarketTickers(null), []);
  assert.deepEqual(normalizeMarketTickers({}), []);
  assert.deepEqual(normalizeMarketTickers([null, [], {symbol:'BTCUSDT',closeTime:0}]), []);
});
test('route uses a fixed source, cache, bounded timeout and explicit unavailable states', () => {
  assert.match(route, /https:\/\/data-api\.binance\.vision\/api\/v3\/ticker\/24hr/);
  assert.match(route, /revalidate:\s*300/);
  assert.match(route, /AbortSignal\.timeout\(7000\)/);
  assert.match(route, /status:\s*'unavailable'/);
  assert.match(route, /24-hour percentage movement only/);
});
test('panel is mounted in Testnet and clearly disclaims forecast calibration and Pi/PFO pricing', () => {
  assert.match(workspace, /<MarketIndicatorsPanel locale=\{locale\} \/>/);
  assert.match(panel, /Binance Spot public 24-hour ticker/);
  assert.match(panel, /not calibrated forecasts or PI\/PFO prices, PFOs balances/);
  assert.match(panel, /border-cyan-400\/15 bg-\[#0B1018\]\/90/);
});
