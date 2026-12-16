import { NextRequest, NextResponse } from 'next/server';
import {
  CISA_KEV_CACHE_TTL_MS,
  CISA_KEV_FEED_URL,
  filterKevByQuery,
  normalizeCisaKevCatalog,
  orchestrateEnterpriseContainment,
} from '@/lib/cyber-kev.mjs';
import { getV1RuntimeStore, supabaseServiceRest } from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';

async function loadLiveCisaKev(forceRefresh = false) {
  const store = getV1RuntimeStore();
  const now = Date.now();
  if (
    !forceRefresh &&
    store.cisaCache &&
    now - store.cisaCache.fetchedAtMs < CISA_KEV_CACHE_TTL_MS
  ) {
    return {
      status: 'connected' as const,
      fromCache: true,
      ...store.cisaCache,
      sourceError: null,
    };
  }

  try {
    const res = await fetch(CISA_KEV_FEED_URL, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    const raw = await res.json();
    const normalized = normalizeCisaKevCatalog(raw);
    if (!normalized.valid) {
      throw new Error('INVALID_CISA_CATALOG_SCHEMA');
    }

    store.cisaCache = {
      fetchedAtMs: now,
      catalogVersion: normalized.catalogVersion,
      dateReleased: normalized.dateReleased,
      totalCount: normalized.totalCount,
      items: normalized.items,
    };

    // Optional background cache persist to cisa_kev_items (service_role only, non-blocking)
    const sampleBatch = normalized.items.slice(0, 50).map((item) => ({
      cve_id: item.cveId,
      vendor_project: item.vendorProject,
      product: item.product,
      vulnerability_name: item.vulnerabilityName,
      date_added: item.dateAdded,
      short_description: item.shortDescription,
      required_action: item.requiredAction,
      due_date: item.dueDate,
      known_ransomware_campaign_use: item.knownRansomwareCampaignUse,
    }));
    void supabaseServiceRest('cisa_kev_items?on_conflict=cve_id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(sampleBatch),
    });

    return {
      status: 'connected' as const,
      fromCache: false,
      ...store.cisaCache,
      sourceError: null,
    };
  } catch (err) {
    if (store.cisaCache) {
      return {
        status: 'connected' as const,
        fromCache: true,
        ...store.cisaCache,
        sourceError: err instanceof Error ? err.message : 'CISA_REFRESH_DEGRADED',
      };
    }
    return {
      status: 'source_unavailable' as const,
      fromCache: false,
      fetchedAtMs: now,
      catalogVersion: null,
      dateReleased: null,
      totalCount: 0,
      items: [],
      sourceError: err instanceof Error ? err.message : 'CISA_UPSTREAM_UNAVAILABLE',
    };
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get('q') ?? '';
  const ransomwareOnly = searchParams.get('ransomwareOnly') === 'true';
  const limit = Math.max(1, Math.min(50, Number(searchParams.get('limit')) || 12));
  const forceRefresh = searchParams.get('refresh') === '1';

  const catalog = await loadLiveCisaKev(forceRefresh);
  const matched = filterKevByQuery(catalog.items, query, ransomwareOnly, limit);

  return NextResponse.json(
    {
      source: 'CISA Known Exploited Vulnerabilities (Official Catalog)',
      status: catalog.status,
      fromCache: catalog.fromCache,
      catalogVersion: catalog.catalogVersion,
      dateReleased: catalog.dateReleased,
      totalCatalogCount: catalog.totalCount,
      returnedCount: matched.length,
      sourceError: catalog.sourceError,
      advisoryRule:
        'Presence of a CVE in CISA KEV requires verification against an authorized internal asset inventory and never implies compromise on its own.',
      items: matched,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  let body: {
    targetEntity?: string;
    domainType?: string;
    attackVector?: string;
    severity?: string;
    swarmScale?: number;
    keywordFilter?: string;
    locale?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const targetEntity = String(body.targetEntity || '').trim();
  if (targetEntity.length < 2 || targetEntity.length > 120) {
    return NextResponse.json(
      { error: 'Please specify a valid institution, bank, or app label (2-120 chars).' },
      { status: 400 }
    );
  }

  const catalog = await loadLiveCisaKev(false);
  const matchingCves = filterKevByQuery(
    catalog.items,
    body.keywordFilter || body.attackVector || '',
    body.attackVector === 'ai_ransomware',
    5
  );

  const plan = orchestrateEnterpriseContainment({
    targetEntity,
    domainType: body.domainType || 'bank',
    attackVector: body.attackVector || 'ai_ransomware',
    severity: body.severity || 'critical',
    matchingCves,
    swarmScale: Number(body.swarmScale) || 250,
    locale: body.locale || 'ar',
  });

  return NextResponse.json(
    {
      orchestrated: true,
      cisaCatalogStatus: catalog.status,
      cisaCatalogCount: catalog.totalCount,
      mission: plan,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
