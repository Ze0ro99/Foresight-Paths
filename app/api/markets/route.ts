import { NextRequest, NextResponse } from 'next/server';
import {
  computeBusinessAndProjectScenario,
  computeDifferentialMarketScenario,
} from '@/lib/market-differential.mjs';
import { getV1RuntimeStore } from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';

const MARKET_CACHE_TTL_MS = 2 * 60 * 1000;

interface MarketQuoteItem {
  id: 'gold' | 'oil' | 'btc' | 'eth';
  symbol: string;
  spotUsd: number | null;
  change24hPct: number | null;
  status: 'connected' | 'source_unavailable';
  sourceName: string;
}

async function fetchLiveMarketQuotes(): Promise<{
  fetchedAtUtc: string;
  overallStatus: 'connected' | 'partial' | 'source_unavailable';
  quotes: MarketQuoteItem[];
}> {
  const store = getV1RuntimeStore();
  const now = Date.now();
  if (store.marketCache && now - store.marketCache.fetchedAtMs < MARKET_CACHE_TTL_MS) {
    return store.marketCache.payload as {
      fetchedAtUtc: string;
      overallStatus: 'connected' | 'partial' | 'source_unavailable';
      quotes: MarketQuoteItem[];
    };
  }

  const quotes: MarketQuoteItem[] = [
    {
      id: 'gold',
      symbol: 'XAU / PAXG',
      spotUsd: null,
      change24hPct: null,
      status: 'source_unavailable',
      sourceName: 'CoinGecko PAX Gold Index',
    },
    {
      id: 'oil',
      symbol: 'WTI Crude',
      spotUsd: null,
      change24hPct: null,
      status: 'source_unavailable',
      sourceName: 'Public Commodity Quote',
    },
    {
      id: 'btc',
      symbol: 'BTC / USD',
      spotUsd: null,
      change24hPct: null,
      status: 'source_unavailable',
      sourceName: 'CoinGecko Spot API',
    },
    {
      id: 'eth',
      symbol: 'ETH / USD',
      spotUsd: null,
      change24hPct: null,
      status: 'source_unavailable',
      sourceName: 'CoinGecko Spot API',
    },
  ];

  try {
    const cgRes = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,pax-gold&vs_currencies=usd&include_24hr_change=true',
      {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (cgRes.ok) {
      const cg = (await cgRes.json()) as Record<
        string,
        { usd?: number; usd_24h_change?: number }
      >;
      if (typeof cg['pax-gold']?.usd === 'number') {
        quotes[0].spotUsd = Number(cg['pax-gold'].usd.toFixed(2));
        quotes[0].change24hPct =
          typeof cg['pax-gold'].usd_24h_change === 'number'
            ? Number(cg['pax-gold'].usd_24h_change.toFixed(2))
            : null;
        quotes[0].status = 'connected';
      }
      if (typeof cg.bitcoin?.usd === 'number') {
        quotes[2].spotUsd = Number(cg.bitcoin.usd.toFixed(2));
        quotes[2].change24hPct =
          typeof cg.bitcoin.usd_24h_change === 'number'
            ? Number(cg.bitcoin.usd_24h_change.toFixed(2))
            : null;
        quotes[2].status = 'connected';
      }
      if (typeof cg.ethereum?.usd === 'number') {
        quotes[3].spotUsd = Number(cg.ethereum.usd.toFixed(2));
        quotes[3].change24hPct =
          typeof cg.ethereum.usd_24h_change === 'number'
            ? Number(cg.ethereum.usd_24h_change.toFixed(2))
            : null;
        quotes[3].status = 'connected';
      }
    }
  } catch {
    // Keep source_unavailable status transparently rather than fabricating quotes.
  }

  // Attempt read-only public WTI Crude reference (Yahoo Finance v8 chart JSON)
  try {
    const wtiRes = await fetch(
      'https://query1.finance.yahoo.com/v8/finance/chart/CL=F?range=2d&interval=1d',
      {
        cache: 'no-store',
        headers: { Accept: 'application/json', 'User-Agent': 'Foresight-Paths-Monitor/1.0' },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (wtiRes.ok) {
      const y = (await wtiRes.json()) as {
        chart?: { result?: Array<{ meta?: { regularMarketPrice?: number; chartPreviousClose?: number } }> };
      };
      const meta = y.chart?.result?.[0]?.meta;
      if (typeof meta?.regularMarketPrice === 'number' && Number.isFinite(meta.regularMarketPrice)) {
        quotes[1].spotUsd = Number(meta.regularMarketPrice.toFixed(2));
        if (typeof meta.chartPreviousClose === 'number' && meta.chartPreviousClose > 0) {
          quotes[1].change24hPct = Number(
            (((meta.regularMarketPrice - meta.chartPreviousClose) / meta.chartPreviousClose) * 100).toFixed(2)
          );
        }
        quotes[1].status = 'connected';
        quotes[1].sourceName = 'Yahoo Finance WTI Futures (CL=F)';
      }
    }
  } catch {
    // Keep oil feed explicitly marked source_unavailable when upstream is unreachable.
  }

  const connectedCount = quotes.filter((q) => q.status === 'connected').length;
  const overallStatus: 'connected' | 'partial' | 'source_unavailable' =
    connectedCount === quotes.length
      ? 'connected'
      : connectedCount > 0
        ? 'partial'
        : 'source_unavailable';

  const payload = {
    fetchedAtUtc: new Date().toISOString(),
    overallStatus,
    quotes,
  };
  store.marketCache = { fetchedAtMs: now, payload };
  return payload;
}

export async function GET() {
  const data = await fetchLiveMarketQuotes();
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: NextRequest) {
  let body: {
    mode?: 'market_differential' | 'business_project';
    assetId?: 'gold' | 'oil' | 'btc' | 'eth';
    testBaselinePrice?: number;
    shockMagnitudePct?: number;
    horizonHours?: number;
    specialization?: string;
    monthlyRevenue?: number;
    payrollGross?: number;
    deductionRatePct?: number;
    taxRatePct?: number;
    inventoryCost?: number;
    operatingExpenses?: number;
    globalShockPct?: number;
    ideaTitle?: string;
    locale?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const locale = body.locale || 'ar';

  if (body.mode === 'business_project') {
    const result = computeBusinessAndProjectScenario({
      specialization: body.specialization || 'business_accounting',
      monthlyRevenue: Number(body.monthlyRevenue ?? 50000),
      payrollGross: Number(body.payrollGross ?? 15000),
      deductionRatePct: Number(body.deductionRatePct ?? 8),
      taxRatePct: Number(body.taxRatePct ?? 15),
      inventoryCost: Number(body.inventoryCost ?? 12000),
      operatingExpenses: Number(body.operatingExpenses ?? 6000),
      globalShockPct: Number(body.globalShockPct ?? 18),
      ideaTitle: body.ideaTitle || '',
      locale,
    });
    return NextResponse.json({ mode: 'business_project', result });
  }

  const live = await fetchLiveMarketQuotes();
  const assetId = body.assetId || 'gold';
  const liveItem = live.quotes.find((q) => q.id === assetId);
  const usingLive = Boolean(liveItem?.status === 'connected' && liveItem.spotUsd);
  const spotPrice = usingLive
    ? liveItem!.spotUsd!
    : typeof body.testBaselinePrice === 'number' && body.testBaselinePrice > 0
      ? body.testBaselinePrice
      : null;

  const scenario = computeDifferentialMarketScenario({
    assetId,
    spotPrice,
    priceSourceStatus: usingLive
      ? 'live_observed_feed'
      : spotPrice
        ? 'sandbox_test_baseline'
        : 'source_unavailable',
    change24hPct: liveItem?.change24hPct ?? 0,
    shockMagnitudePct: Number(body.shockMagnitudePct ?? 15),
    horizonHours: Number(body.horizonHours ?? 72),
    locale,
  });

  return NextResponse.json({
    mode: 'market_differential',
    quotesStatus: live.overallStatus,
    scenario,
  });
}
