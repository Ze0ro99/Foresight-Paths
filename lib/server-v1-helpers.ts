import crypto from 'node:crypto';
import { normalizeHorizonInt } from './pi-fee.mjs';
import { resolveSupabaseServiceKey, resolveSupabaseUrl } from './supabase-config.mjs';

const HORIZON_LEDGER_URL = 'https://api.testnet.minepi.com/ledgers?order=desc&limit=1';
const PI_API_BASE = 'https://api.minepi.com/v2';

export interface HorizonFeeSnapshot {
  status: 'connected' | 'unavailable';
  baseFeeStroops: string;
  ledgerSequence: string | null;
  ledgerClosedAt: string | null;
  latencyMs: number;
  fetchedAtUtc: string;
  source: string;
}

export async function fetchLiveHorizonBaseFee(): Promise<HorizonFeeSnapshot> {
  const startedAt = Date.now();
  try {
    const res = await fetch(HORIZON_LEDGER_URL, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    const latencyMs = Math.max(1, Date.now() - startedAt);
    if (!res.ok) {
      return {
        status: 'unavailable',
        baseFeeStroops: '100000',
        ledgerSequence: null,
        ledgerClosedAt: null,
        latencyMs,
        fetchedAtUtc: new Date().toISOString(),
        source: HORIZON_LEDGER_URL,
      };
    }
    const payload = (await res.json()) as {
      _embedded?: {
        records?: Array<{
          sequence?: string | number;
          base_fee_in_stroops?: string | number;
          closed_at?: string;
        }>;
      };
    };
    const rec = payload._embedded?.records?.[0];
    const baseFeeStroops = normalizeHorizonInt(rec?.base_fee_in_stroops) ?? '100000';
    const ledgerSequence = normalizeHorizonInt(rec?.sequence);
    return {
      status: 'connected',
      baseFeeStroops,
      ledgerSequence,
      ledgerClosedAt: rec?.closed_at ?? null,
      latencyMs,
      fetchedAtUtc: new Date().toISOString(),
      source: HORIZON_LEDGER_URL,
    };
  } catch {
    return {
      status: 'unavailable',
      baseFeeStroops: '100000',
      ledgerSequence: null,
      ledgerClosedAt: null,
      latencyMs: Math.max(1, Date.now() - startedAt),
      fetchedAtUtc: new Date().toISOString(),
      source: HORIZON_LEDGER_URL,
    };
  }
}

export async function fetchLiveHorizonLedgers(limit = 5): Promise<{
  status: 'connected' | 'unavailable';
  records: Array<Record<string, unknown>>;
  latencyMs: number;
}> {
  const startedAt = Date.now();
  const safeLimit = Math.max(1, Math.min(10, Math.round(limit)));
  try {
    const res = await fetch(`https://api.testnet.minepi.com/ledgers?order=desc&limit=${safeLimit}`, {
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(7000),
    });
    const latencyMs = Math.max(1, Date.now() - startedAt);
    if (!res.ok) {
      return { status: 'unavailable', records: [], latencyMs };
    }
    const payload = (await res.json()) as {
      _embedded?: { records?: Array<Record<string, unknown>> };
    };
    const records = Array.isArray(payload._embedded?.records) ? payload._embedded.records : [];
    return { status: records.length > 0 ? 'connected' : 'unavailable', records, latencyMs };
  } catch {
    return { status: 'unavailable', records: [], latencyMs: Math.max(1, Date.now() - startedAt) };
  }
}

export function extractBearerToken(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

export async function verifyPiBearerIdentity(
  accessToken: string | null
): Promise<{ uid: string; username?: string | null } | null> {
  if (!accessToken || accessToken.length > 2048) return null;
  try {
    const res = await fetch(`${PI_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const data = (await res.json().catch(() => null)) as { uid?: string; username?: string } | null;
    if (!data?.uid) return null;
    return { uid: data.uid, username: data.username ?? null };
  } catch {
    return null;
  }
}

export async function supabaseServiceRest<T>(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null; migrationPending?: boolean }> {
  const url = resolveSupabaseUrl();
  const key = resolveSupabaseServiceKey();
  if (!url || !key) {
    return { ok: false, status: 503, data: null };
  }
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      ...init,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch {
      parsed = null;
    }
    const errCode = (parsed as { code?: string } | null)?.code;
    const migrationPending =
      res.status === 404 || errCode === 'PGRST205' || errCode === 'PGRST202';
    return { ok: res.ok, status: res.status, data: parsed as T | null, migrationPending };
  } catch {
    return { ok: false, status: 502, data: null };
  }
}

export function hashAdminPasscode(passcode: string): { saltHex: string; hashHex: string } {
  const saltHex = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(passcode, saltHex, 64).toString('hex');
  return { saltHex, hashHex };
}

export function verifyAdminPasscode(passcode: string, saltHex: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(passcode, saltHex, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export interface V1RuntimeMemoryStore {
  processedIdempotency: Map<string, Record<string, unknown>>;
  developerAssets: Array<Record<string, unknown>>;
  governanceVotes: Map<string, Set<string>>;
  governanceCounters: Map<string, { votesFor: number; votesAgainst: number; status?: string }>;
  customProposals: Array<Record<string, unknown>>;
  claimedAdminCredential: { saltHex: string; hashHex: string; claimedAtUtc: string } | null;
  cisaCache: {
    fetchedAtMs: number;
    catalogVersion: string | null;
    dateReleased: string | null;
    totalCount: number;
    items: Array<Record<string, unknown>>;
  } | null;
  marketCache: {
    fetchedAtMs: number;
    payload: Record<string, unknown>;
  } | null;
  newsCache: {
    fetchedAtMs: number;
    cooldownUntilMs: number;
    fetchedAtUtc: string;
    persistence: string;
    articles: Array<Record<string, unknown>>;
    sourceError: string | null;
    sourceCauseCode: string | null;
    sourceHttpStatus: number | null;
  } | null;
  newsInFlight: Promise<Record<string, unknown>> | null;
  sandboxRuns: Array<Record<string, unknown>>;
}

const g = globalThis as typeof globalThis & { __foresightV1Store?: V1RuntimeMemoryStore };

export function getV1RuntimeStore(): V1RuntimeMemoryStore {
  if (!g.__foresightV1Store) {
    g.__foresightV1Store = {
      processedIdempotency: new Map(),
      developerAssets: [],
      governanceVotes: new Map(),
      governanceCounters: new Map(),
      customProposals: [],
      claimedAdminCredential: null,
      cisaCache: null,
      marketCache: null,
      newsCache: null,
      newsInFlight: null,
      sandboxRuns: [],
    };
  }
  return g.__foresightV1Store;
}

export function sha256Hex(payload: unknown): string {
  return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
}
