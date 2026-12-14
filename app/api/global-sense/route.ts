import { NextResponse } from 'next/server';
import { getSupabaseServerHeaders, getSupabaseServerKey, getSupabaseServerKeyKind, getSupabaseServerUrl } from '@/lib/supabase-server-headers.mjs';
import { enrichGlobalSignal } from '@/lib/world-monitor-engine';
import { GlobalSensedSignal } from '@/lib/types';
import {
  normalizeUsgsFeatures,
  normalizeEonetEvents,
  normalizeGdacsFeatures,
  toUsgsHazardPersistenceRows,
  toEonetHazardPersistenceRows,
} from '@/lib/global-sense-normalization.mjs';

const GDACS_APP_FEED_URL = 'https://www.gdacs.org/contentdata/xml/gdacs_app_feed.json';

function isGdacsFeatureCollection(value: unknown): value is { type: 'FeatureCollection'; features: unknown[] } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const collection = value as { type?: unknown; features?: unknown };
  return collection.type === 'FeatureCollection' && Array.isArray(collection.features);
}

async function fetchBoundedJson(url: string, timeoutMs: number, maxResponseBytes = 1_000_000) {
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return { ok: false as const, data: null, reason: 'http_' + response.status };
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      return { ok: false as const, data: null, reason: 'response_too_large' };
    }
    try {
      return { ok: true as const, data: JSON.parse(body) as unknown, reason: null };
    } catch {
      return { ok: false as const, data: null, reason: 'invalid_json' };
    }
  } catch (error) {
    const name = error instanceof Error ? error.name : 'unknown';
    return { ok: false as const, data: null, reason: name === 'TimeoutError' ? 'timeout' : 'network_error' };
  }
}

async function fetchGdacsFeed() {
  const appFeed = await fetchBoundedJson(GDACS_APP_FEED_URL, 2500, 3_000_000);
  if (appFeed.ok && isGdacsFeatureCollection(appFeed.data)) {
    return { ...appFeed, provider: 'gdacs_app_feed' as const };
  }

  const now = Date.now();
  const params = new URLSearchParams({
    eventlist: 'EQ;TC;FL;WF;VO;DR',
    fromdate: new Date(now - 7 * 86400000).toISOString().slice(0, 10),
    todate: new Date(now).toISOString().slice(0, 10),
    alertlevel: 'red;orange;green',
    pagesize: '20',
    pagenumber: '1',
  });
  const fallback = await fetchBoundedJson(
    'https://www.gdacs.org/gdacsapi/api/Events/geteventlist/SEARCH?' + params.toString(),
    2000,
    3_000_000,
  );
  if (fallback.ok && isGdacsFeatureCollection(fallback.data)) {
    return { ...fallback, provider: 'gdacs_search_fallback' as const };
  }

  return {
    ok: false as const,
    data: null,
    reason: 'app_feed_' + (appFeed.ok ? 'invalid_feature_collection' : appFeed.reason)
      + ';search_' + (fallback.ok ? 'invalid_feature_collection' : fallback.reason),
    provider: 'unavailable' as const,
  };
}

async function persistHazards(
  sourceKey: 'usgs-earthquakes' | 'nasa-eonet',
  rows: Array<Record<string, unknown>>,
): Promise<string> {
  const base = getSupabaseServerUrl();
  const key = getSupabaseServerKey();
  if (!base || !key) return 'not_configured';
  const keyKind = getSupabaseServerKeyKind(key);
  if (keyKind !== 'secret_key' && keyKind !== 'legacy_service_role_jwt') return 'server_key_misconfigured';
  if (rows.length === 0) return 'no_new_rows';

  const headers = {
    ...getSupabaseServerHeaders(key),
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  try {
    const claim = await fetch(base + '/rest/v1/rpc/claim_source_refresh', {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_source_key: sourceKey, p_min_interval_seconds: 90 }),
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    if (!claim.ok) return 'unavailable';
    if (!(await claim.json())) return 'rate_limited';

    const response = await fetch(base + '/rest/v1/rpc/ingest_hazard_batch', {
      method: 'POST',
      headers,
      body: JSON.stringify({ p_source_key: sourceKey, p_rows: rows }),
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (!response.ok) return 'write_failed';
    return 'persisted:' + String(await response.json());
  } catch {
    return 'unavailable';
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 12;

export async function GET() {
  const [usgsResult, eonetResult, gdacsResult] = await Promise.all([
    fetchBoundedJson(
      'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson',
      2500,
    ),
    fetchBoundedJson(
      'https://eonet.gsfc.nasa.gov/api/v3/events?limit=6&status=open',
      2500,
    ),
    fetchGdacsFeed(),
  ]);

  const sourceClockMs = Date.now();
  const observedAt = new Date(sourceClockMs).toISOString();
  const signals: GlobalSensedSignal[] = [];
  let usgsCount = 0;
  let eonetCount = 0;
  let gdacsCount = 0;

  const usgsAvailable = usgsResult.ok && usgsResult.data !== null
    && typeof usgsResult.data === 'object' && !Array.isArray(usgsResult.data)
    && Array.isArray((usgsResult.data as { features?: unknown }).features);
  if (usgsAvailable) {
    const features = normalizeUsgsFeatures(
      (usgsResult.data as { features: unknown[] }).features,
      sourceClockMs,
      8,
    );
    for (const feature of features) {
      const magnitude = Number(feature.magnitude.toFixed(1));
      signals.push(enrichGlobalSignal({
        id: 'usgs-' + feature.id,
        source: 'USGS_Seismic',
        category: 'seismic',
        title: feature.title || 'M ' + magnitude + ' Earthquake',
        locationName: feature.place,
        lat: feature.lat,
        lng: feature.lng,
        magnitudeOrSeverity: magnitude,
        severityLabel: 'M' + magnitude,
        publishedAtIso: feature.observedAt,
        occurredAtIso: feature.observedAt,
        observedAtIso: observedAt,
        url: feature.url,
      }));
    }
    usgsCount = features.length;
  }

  const eonetAvailable = eonetResult.ok && eonetResult.data !== null
    && typeof eonetResult.data === 'object' && !Array.isArray(eonetResult.data)
    && Array.isArray((eonetResult.data as { events?: unknown }).events);
  if (eonetAvailable) {
    const events = normalizeEonetEvents(
      (eonetResult.data as { events: unknown[] }).events,
      sourceClockMs,
      6,
    );
    for (const event of events) {
      signals.push(enrichGlobalSignal({
        id: 'eonet-' + event.id,
        source: 'NASA_EONET',
        category: 'natural_hazard',
        title: event.title,
        locationName: event.categoryTitle + ' event geometry',
        lat: event.lat,
        lng: event.lng,
        magnitudeOrSeverity: 0,
        severityLabel: 'Unrated (NASA EONET)',
        publishedAtIso: event.observedAt,
        occurredAtIso: event.observedAt,
        observedAtIso: observedAt,
        url: event.url,
      }));
    }
    eonetCount = events.length;
  }

  const gdacsAvailable = gdacsResult.ok && isGdacsFeatureCollection(gdacsResult.data);
  if (gdacsAvailable) {
    const events = normalizeGdacsFeatures(
      (gdacsResult.data as { features: unknown[] }).features,
      sourceClockMs,
      12,
    );
    for (const event of events) {
      signals.push(enrichGlobalSignal({
        id: event.id,
        source: 'GDACS',
        category: 'natural_hazard',
        title: event.title,
        locationName: event.country || 'Global event area',
        lat: event.lat,
        lng: event.lng,
        magnitudeOrSeverity: 0,
        severityLabel: event.alertLevel === 'unknown'
          ? 'GDACS alert level unavailable'
          : 'GDACS ' + event.alertLevel.toUpperCase() + ' alert',
        publishedAtIso: event.occurredAt,
        occurredAtIso: event.occurredAt,
        observedAtIso: event.observedAt,
        url: event.url,
      }));
    }
    gdacsCount = events.length;
  }

  signals.sort((a, b) => a.ageHours - b.ageHours);

  const [usgsPersistence, eonetPersistence] = await Promise.all([
    persistHazards('usgs-earthquakes', toUsgsHazardPersistenceRows(signals, observedAt)),
    persistHazards('nasa-eonet', toEonetHazardPersistenceRows(signals, observedAt)),
  ]);

  const liveSourceCount = [usgsAvailable, eonetAvailable, gdacsAvailable].filter(Boolean).length;
  const status = liveSourceCount === 0 ? 'unavailable' : liveSourceCount === 3 ? 'ok' : 'partial';

  return NextResponse.json({
    status,
    dataMode: liveSourceCount > 0 ? 'live' : 'unavailable',
    sourceStatus: {
      usgs: usgsAvailable ? 'ok' : 'unavailable',
      nasaEonet: eonetAvailable ? 'ok' : 'unavailable',
      gdacs: gdacsAvailable ? 'ok' : 'unavailable',
    },
    sourceErrors: { gdacs: gdacsResult.reason },
    sourceProviders: { gdacs: gdacsResult.provider },
    fetchedAtUtc: observedAt,
    persistence: {
      usgs: usgsPersistence,
      nasaEonet: eonetPersistence,
      gdacs: gdacsAvailable ? 'live_only_not_persisted' : 'unavailable',
    },
    coverage: 'partial',
    coverageNote:
      'Live Testnet map observations use source-attributed USGS, NASA EONET and GDACS point feeds. GDACS is live-only and is not written to the Testnet database because no GDACS source registry entry is provisioned there. News articles remain in the evidence layer and are not assigned guessed coordinates. Unavailable sources are shown explicitly; records without valid provider coordinates or timestamps are omitted.',
    sources: {
      usgsCount,
      eonetCount,
      gdacsCount,
      osintCount: 0,
    },
    signals,
  }, { status: status === 'unavailable' ? 503 : 200 });
}
