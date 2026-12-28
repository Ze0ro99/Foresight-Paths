import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  createCustomGovernanceProposal,
  evaluateBlockchainNodeTelemetry,
  evaluateSystemTelemetryAndProposals,
} from '@/lib/governance-engine.mjs';
import { getPiGatewayReadiness } from '@/lib/pi-readiness.mjs';
import { getVerifiedPiCookieSession, isSameOriginRequest } from '@/lib/pi-cookie-session';
import {
  fetchLiveHorizonBaseFee,
  fetchLiveHorizonLedgers,
  getV1RuntimeStore,
  hashAdminPasscode,
  supabaseServiceRest,
  verifyAdminPasscode,
} from '@/lib/server-v1-helpers';

export const dynamic = 'force-dynamic';

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getAdminAuthStatus() {
  const envKey = process.env.GOVERNANCE_ADMIN_KEY?.trim();
  if (envKey) {
    return { mode: 'env_configured' as const, canBootstrap: false };
  }
  const store = getV1RuntimeStore();
  if (store.claimedAdminCredential) {
    return { mode: 'claimed_runtime' as const, canBootstrap: false };
  }
  return { mode: 'unclaimed' as const, canBootstrap: true };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const locale = searchParams.get('locale') ?? 'ar';

  const [horizon, ledgersSample, readiness] = await Promise.all([
    fetchLiveHorizonBaseFee(),
    fetchLiveHorizonLedgers(5),
    Promise.resolve(getPiGatewayReadiness()),
  ]);

  const evaluated = evaluateSystemTelemetryAndProposals({
    horizonStatus: horizon.status,
    horizonBaseFeeStroops: horizon.baseFeeStroops,
    horizonLatencyMs: horizon.latencyMs,
    mcpPaidExecution: 'disabled',
    supabaseReady: readiness.ledgerConfigured,
    locale,
  });

  const blockchainTelemetry = evaluateBlockchainNodeTelemetry(
    ledgersSample.records,
    ledgersSample.latencyMs
  );

  const store = getV1RuntimeStore();
  const customProposals = store.customProposals as Array<{
    id: string;
    kind: string;
    activationTrack: 'pioneer_vote' | 'team_urgent';
    status: string;
    quorumRequired: number;
    votesFor: number;
    votesAgainst: number;
    origin: string;
    pricePi: string;
    title: string;
    summary: string;
  }>;

  const allProposals = [...customProposals, ...evaluated.proposals];
  const mergedProposals = allProposals.map((p) => {
    const delta = store.governanceCounters.get(p.id);
    if (!delta) return p;
    const totalFor = p.votesFor + delta.votesFor;
    const totalAgainst = p.votesAgainst + delta.votesAgainst;
    return {
      ...p,
      votesFor: totalFor,
      votesAgainst: totalAgainst,
      status: delta.status || (totalFor >= p.quorumRequired ? 'staged_rollout' : p.status),
    };
  });

  return NextResponse.json(
    {
      service: 'Foresight-Paths Dual-Track Governance & Blockchain Telemetry Monitor',
      horizon,
      blockchainTelemetry,
      telemetry: evaluated.telemetry,
      adminAuthStatus: getAdminAuthStatus(),
      proposals: mergedProposals,
      tracks: {
        pioneer_vote: 'Verified HttpOnly host-cookie session and one-vote-per-UID enforcement',
        team_urgent: 'Server-credential gated Team Console urgent/staged rollout track',
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  let body: {
    action?: 'pioneer_vote' | 'team_activate' | 'claim_team_admin' | 'create_proposal';
    proposalId?: string;
    direction?: 'for' | 'against';
    targetStatus?: 'staged_rollout' | 'activated';
    adminSecret?: string;
    passcode?: string;
    title?: string;
    summary?: string;
    kind?: string;
    activationTrack?: 'pioneer_vote' | 'team_urgent';
    proposerHandle?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const action = body.action ?? 'pioneer_vote';
  const store = getV1RuntimeStore();

  // First-run Team Console admin setup (scrypt hashed; env GOVERNANCE_ADMIN_KEY always takes precedence)
  if (action === 'claim_team_admin') {
    const envKey = process.env.GOVERNANCE_ADMIN_KEY?.trim();
    if (envKey) {
      return NextResponse.json(
        { error: 'Team Console credential is already configured in server environment settings.' },
        { status: 409 }
      );
    }
    if (store.claimedAdminCredential) {
      return NextResponse.json(
        { error: 'Team Console passcode has already been claimed on this server.' },
        { status: 409 }
      );
    }
    const rawPasscode = String(body.passcode || '').trim();
    if (rawPasscode.length < 8 || rawPasscode.length > 128) {
      return NextResponse.json(
        { error: 'Team Console passcode must be between 8 and 128 characters.' },
        { status: 400 }
      );
    }
    const { saltHex, hashHex } = hashAdminPasscode(rawPasscode);
    store.claimedAdminCredential = {
      saltHex,
      hashHex,
      claimedAtUtc: new Date().toISOString(),
    };
    return NextResponse.json({
      claimed: true,
      adminAuthStatus: getAdminAuthStatus(),
    });
  }

  if (action === 'create_proposal') {
    const built = createCustomGovernanceProposal({
      title: body.title,
      summary: body.summary,
      kind: body.kind,
      activationTrack: body.activationTrack,
      proposerHandle: body.proposerHandle,
    });
    if (!built.valid || !built.proposal) {
      return NextResponse.json({ error: built.error || 'Invalid proposal.' }, { status: 400 });
    }
    store.customProposals.unshift(built.proposal);
    void supabaseServiceRest('governance_proposals', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        id: built.proposal.id,
        kind: built.proposal.kind,
        activation_track: built.proposal.activationTrack,
        status: built.proposal.status,
        quorum_required: built.proposal.quorumRequired,
        votes_for: built.proposal.votesFor,
        votes_against: built.proposal.votesAgainst,
        origin: built.proposal.origin,
        title_i18n: { ar: built.proposal.title, en: built.proposal.title },
        summary_i18n: { ar: built.proposal.summary, en: built.proposal.summary },
      }),
    });
    return NextResponse.json({
      created: true,
      proposal: built.proposal,
    });
  }

  if (!body.proposalId || typeof body.proposalId !== 'string' || !/^[A-Za-z0-9_-]{3,80}$/.test(body.proposalId)) {
    return NextResponse.json({ error: 'A valid proposalId is required.' }, { status: 400 });
  }

  if (action === 'team_activate') {
    const configuredAdminKey = process.env.GOVERNANCE_ADMIN_KEY?.trim();
    const headerSecret =
      req.headers.get('x-governance-admin-key')?.trim() || body.adminSecret?.trim() || '';

    if (configuredAdminKey) {
      if (!headerSecret || !constantTimeMatch(headerSecret, configuredAdminKey)) {
        return NextResponse.json({ error: 'Unauthorized Team Console passcode.' }, { status: 403 });
      }
    } else if (store.claimedAdminCredential) {
      const ok =
        Boolean(headerSecret) &&
        verifyAdminPasscode(
          headerSecret,
          store.claimedAdminCredential.saltHex,
          store.claimedAdminCredential.hashHex
        );
      if (!ok) {
        return NextResponse.json({ error: 'Unauthorized Team Console passcode.' }, { status: 403 });
      }
    } else {
      return NextResponse.json(
        {
          error:
            'Team Console passcode is not initialized yet. Claim the first-run passcode in Team Console or set GOVERNANCE_ADMIN_KEY in server secrets.',
          code: 'admin_key_unconfigured',
        },
        { status: 503 }
      );
    }

    const nextStatus = body.targetStatus === 'activated' ? 'activated' : 'staged_rollout';
    const cur = store.governanceCounters.get(body.proposalId) ?? { votesFor: 0, votesAgainst: 0 };
    store.governanceCounters.set(body.proposalId, { ...cur, status: nextStatus });

    await supabaseServiceRest(`governance_proposals?id=eq.${encodeURIComponent(body.proposalId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });

    return NextResponse.json({
      updated: true,
      track: 'team_urgent',
      proposalId: body.proposalId,
      status: nextStatus,
    });
  }

  if (action === 'pioneer_vote') {
    if (body.direction !== 'for' && body.direction !== 'against') {
      return NextResponse.json({ error: 'direction must be "for" or "against".' }, { status: 400 });
    }
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: 'Same-origin requests are required.' }, { status: 403 });
    }
    const auth = await getVerifiedPiCookieSession(req);
    if (!auth.ok) {
      return NextResponse.json(
        { error: auth.status === 503 ? 'Pi session verification is temporarily unavailable.' : 'A verified Pi host session is required to cast a governance vote.' },
        { status: auth.status }
      );
    }
    const user = { uid: auth.session.uid };

    let voters = store.governanceVotes.get(body.proposalId);
    if (!voters) {
      voters = new Set();
      store.governanceVotes.set(body.proposalId, voters);
    }
    if (voters.has(user.uid)) {
      return NextResponse.json(
        { error: 'Duplicate vote blocked: each verified Pi Pioneer UID may vote once per proposal.', code: 'duplicate_vote_blocked' },
        { status: 409 }
      );
    }

    const dbVote = await supabaseServiceRest('rpc/record_governance_vote', {
      method: 'POST',
      body: JSON.stringify({
        p_proposal_id: body.proposalId,
        p_user_uid: user.uid,
        p_direction: body.direction,
        p_track: 'pioneer_vote',
      }),
    });

    if (!dbVote.ok && !dbVote.migrationPending && dbVote.status === 409) {
      return NextResponse.json(
        { error: 'Duplicate vote blocked by database constraint.', code: 'duplicate_vote_blocked' },
        { status: 409 }
      );
    }

    voters.add(user.uid);
    const cur = store.governanceCounters.get(body.proposalId) ?? { votesFor: 0, votesAgainst: 0 };
    const updated = {
      votesFor: cur.votesFor + (body.direction === 'for' ? 1 : 0),
      votesAgainst: cur.votesAgainst + (body.direction === 'against' ? 1 : 0),
      status: cur.status,
    };
    store.governanceCounters.set(body.proposalId, updated);

    return NextResponse.json({
      voted: true,
      track: 'pioneer_vote',
      proposalId: body.proposalId,
      direction: body.direction,
      voterUid: user.uid,
      persistenceMode: dbVote.ok ? 'supabase' : 'runtime_pending_migration',
      delta: updated,
    });
  }

  return NextResponse.json({ error: 'Unsupported governance action.' }, { status: 400 });
}
