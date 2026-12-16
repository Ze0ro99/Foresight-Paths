import type { AppLocale, GlobalSensedSignal, LiveEvent, ScenarioProbabilities } from './types';

export type ObsidianNodeKind = 'event' | 'market' | 'cyber' | 'scenario' | 'contract' | 'agent';

export type ObsidianEdgeRelation = 'causal' | 'mitigates' | 'correlates' | 'orchestrates';

export interface ObsidianNode {
  id: string;
  label: string;
  kind: ObsidianNodeKind;
  x: number;
  y: number;
  radius: number;
  weight: number; // 0..100
  backlinksCount: number;
  tags: string[];
  summary: string;
  formulaHint: string;
}

export interface ObsidianEdge {
  id: string;
  source: string;
  target: string;
  relation: ObsidianEdgeRelation;
  strength: number; // 0.1..1.0
  label: string;
}

export interface ObsidianGraphState {
  width: number;
  height: number;
  nodes: ObsidianNode[];
  edges: ObsidianEdge[];
  coherenceScore: number;
  dominantClusterLabel: string;
}

export interface CoordinatedAgentTask {
  agentId: string;
  roleTitleAr: string;
  roleTitleEn: string;
  freeResource: string;
  taskAr: string;
  taskEn: string;
  confidencePct: number;
  estimatedLatencyMs: number;
}

export interface MultiAgentDispatchPlan {
  focusNodeId: string;
  focusLabel: string;
  combinedProbabilityPct: number;
  recommendedHorizonHours: number;
  contractPattern: string;
  agents: CoordinatedAgentTask[];
}

export const OBSIDIAN_KIND_STYLE: Record<
  ObsidianNodeKind,
  { hex: string; labelAr: string; labelEn: string }
> = {
  event: { hex: '#38BDF8', labelAr: 'أحداث عالمية', labelEn: 'Global Events' },
  market: { hex: '#FBBF24', labelAr: 'أسواق وسيولة', labelEn: 'Markets & Liquidity' },
  cyber: { hex: '#F43F5E', labelAr: 'تهديدات سيبرانية', labelEn: 'Cyber Threats' },
  scenario: { hex: '#A855F7', labelAr: 'مسارات السيناريو', labelEn: 'Scenario Paths' },
  contract: { hex: '#34D399', labelAr: 'عقود ذكية', labelEn: 'Smart Contracts' },
  agent: { hex: '#2DD4BF', labelAr: 'وكلاء ذكاء', labelEn: 'AI Agents' },
};

function clampCoord(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function buildObsidianKnowledgeGraph(params: {
  events: LiveEvent[];
  globalSignals: GlobalSensedSignal[];
  probabilities: ScenarioProbabilities;
  locale: AppLocale;
}): ObsidianGraphState {
  const { events, globalSignals, probabilities, locale } = params;
  const ar = locale === 'ar';
  const width = 960;
  const height = 540;
  const cx = width / 2;
  const cy = height / 2;

  const rawNodes: Omit<ObsidianNode, 'backlinksCount'>[] = [];
  const edges: ObsidianEdge[] = [];

  // Core Scenario Hubs (inner ring)
  const scenarioDefs: Array<{
    id: string;
    labelAr: string;
    labelEn: string;
    weight: number;
    angle: number;
    summaryAr: string;
    summaryEn: string;
    formula: string;
  }> = [
    {
      id: 'sc-containment',
      labelAr: 'تكيّف واحتواء مبكر',
      labelEn: 'Resilient Adaptation',
      weight: probabilities.adaptation,
      angle: -Math.PI / 2,
      summaryAr: 'استجابة منسقة للثغرات والأسواق تخفض معامل العدوى المالي.',
      summaryEn: 'Coordinated patch & liquidity buffers dampen systemic contagion.',
      formula: 'P(A) = σ(π·ΔR - λ·KEV)',
    },
    {
      id: 'sc-escalation',
      labelAr: 'تجزؤ وتشعب المسارات',
      labelEn: 'Systemic Fragmentation',
      weight: probabilities.fragmentation,
      angle: Math.PI / 6,
      summaryAr: 'تزامن اضطراب الممرات الملاحية مع صدمات السيولة والتشفير.',
      summaryEn: 'Corridor friction coupled with liquidity shocks and exploit waves.',
      formula: 'P(F) = ∫ (V_mkt · H_corridor) dt',
    },
    {
      id: 'sc-shock',
      labelAr: 'هشاشة وصدمة بنيوية',
      labelEn: 'Structural Fragility',
      weight: probabilities.fragility,
      angle: (5 * Math.PI) / 6,
      summaryAr: 'تقاطع أعطال العقد الحرجة مع ذعر الأسواق ونقص الإمداد.',
      summaryEn: 'SPOF infrastructure outages intersecting supply bottlenecks.',
      formula: 'P(S) = max(SPOF) · exp(β·t)',
    },
  ];

  for (const sc of scenarioDefs) {
    const r = 108;
    rawNodes.push({
      id: sc.id,
      label: ar ? sc.labelAr : sc.labelEn,
      kind: 'scenario',
      x: clampCoord(cx + r * Math.cos(sc.angle), 80, width - 80),
      y: clampCoord(cy + r * Math.sin(sc.angle), 60, height - 60),
      radius: 22 + Math.round(sc.weight * 0.12),
      weight: Math.max(10, Math.round(sc.weight)),
      tags: ['#scenario', `#p${Math.round(sc.weight)}`],
      summary: ar ? sc.summaryAr : sc.summaryEn,
      formulaHint: sc.formula,
    });
  }

  // Event & Signal Nodes (spaced symmetrically away from central scenario ring)
  const eventAnchors: Array<[number, number]> = [
    [255, 195],
    [705, 195],
    [235, 315],
    [725, 315],
  ];
  const topEvents = events.slice(0, 4);
  topEvents.forEach((ev, idx) => {
    const [ex, ey] = eventAnchors[idx] ?? [260 + idx * 140, 200];
    const id = `ev-${ev.id}`;
    rawNodes.push({
      id,
      label: ev.title.length > 26 ? `${ev.title.slice(0, 24)}…` : ev.title,
      kind: ev.sector === 'finance' ? 'market' : 'event',
      x: ex,
      y: ey,
      radius: 15,
      weight: Math.min(96, Math.max(35, 50 + Math.round(Math.abs(ev.marketImpactBps) * 0.5))),
      tags: [`#${ev.sector}`, `#${ev.reliabilityGrade}`],
      summary: ev.summary,
      formulaHint: `Δbps=${ev.marketImpactBps} · ${ev.latencySpikeMs}ms`,
    });

    edges.push({
      id: `edge-${id}-esc`,
      source: id,
      target: ev.marketImpactBps > 20 ? 'sc-escalation' : 'sc-containment',
      relation: 'causal',
      strength: Number((0.45 + Math.min(0.45, Math.abs(ev.marketImpactBps) / 100)).toFixed(2)),
      label: ar ? 'تأثير مساري' : 'Trajectory weight',
    });
  });

  // Live Signals (USGS / EONET) in dedicated clear top & bottom slots
  const signalAnchors: Array<[number, number]> = [
    [480, 68],
    [480, 478],
  ];
  const topSignals = globalSignals.slice(0, 2);
  topSignals.forEach((sig, idx) => {
    const [sx, sy] = signalAnchors[idx] ?? [480, 68 + idx * 410];
    const id = `sig-${sig.id}`;
    rawNodes.push({
      id,
      label: sig.title.length > 26 ? `${sig.title.slice(0, 24)}…` : sig.title,
      kind: 'event',
      x: sx,
      y: sy,
      radius: 13,
      weight: 68,
      tags: [`#${sig.source}`, '#live-telemetry'],
      summary: `${sig.source}: ${sig.locationName} (${sig.severityLabel})`,
      formulaHint: `${sig.lat.toFixed(1)}, ${sig.lng.toFixed(1)}`,
    });
    edges.push({
      id: `edge-${id}-sc`,
      source: id,
      target: 'sc-shock',
      relation: 'correlates',
      strength: 0.62,
      label: ar ? 'ارتباط جغرافي' : 'Geo correlation',
    });
  });

  // Cyber, Market, Smart Contract & AI Agent Specialist Cluster (outer curated constellation)
  const specialistNodes: Array<{
    id: string;
    labelAr: string;
    labelEn: string;
    kind: ObsidianNodeKind;
    x: number;
    y: number;
    weight: number;
    tags: string[];
    summaryAr: string;
    summaryEn: string;
    formula: string;
    links: Array<{ target: string; relation: ObsidianEdgeRelation; strength: number; labelAr: string; labelEn: string }>;
  }> = [
    {
      id: 'cy-kev-shield',
      labelAr: 'راصد ثغرات CISA KEV',
      labelEn: 'CISA KEV Exploit Radar',
      kind: 'cyber',
      x: 155,
      y: 115,
      weight: 84,
      tags: ['#cisa-kev', '#zero-day'],
      summaryAr: 'يربط الثغرات النشطة بنقاط الفشل المصرفية والشبكية قبل استغلالها.',
      summaryEn: 'Maps live exploited CVEs against banking & routing hubs.',
      formula: 'Risk = CVSS · EPSS · KEV',
      links: [
        { target: 'sc-shock', relation: 'causal', strength: 0.78, labelAr: 'خطر اختراق', labelEn: 'Breach vector' },
        { target: 'ag-threat-scout', relation: 'orchestrates', strength: 0.91, labelAr: 'تغذية الوكيل', labelEn: 'Feeds agent' },
      ],
    },
    {
      id: 'mk-commodities',
      labelAr: 'مؤشر الذهب والنفط والكربتو',
      labelEn: 'Gold, Oil & Crypto Pulse',
      kind: 'market',
      x: 805,
      y: 120,
      weight: 79,
      tags: ['#binance-24h', '#macro'],
      summaryAr: 'يقيس تسارع السيولة والتقلب بين الأصول الرقمية والسلع الاستراتيجية.',
      summaryEn: 'Tracks 24h liquidity acceleration across crypto & macro commodities.',
      formula: 'V_mkt = ΔP_24h · √σ',
      links: [
        { target: 'sc-escalation', relation: 'correlates', strength: 0.82, labelAr: 'تقلب سعري', labelEn: 'Price regime' },
        { target: 'ag-market-corr', relation: 'orchestrates', strength: 0.88, labelAr: 'ربط تنبؤي', labelEn: 'Correlates' },
      ],
    },
    {
      id: 'ag-threat-scout',
      labelAr: 'وكيل كشف الهجمات السيبرانية',
      labelEn: 'Cyber Threat Scout Agent',
      kind: 'agent',
      x: 145,
      y: 390,
      weight: 88,
      tags: ['#mcp-free', '#read-only'],
      summaryAr: 'وكيل استباقي يفحص التنبيهات دون صلاحيات تعديل ويقترح إجراءات العزل.',
      summaryEn: 'Proactive read-only cyber verifier generating SLA containment briefs.',
      formula: 'Latency < 350ms · ReadOnly',
      links: [
        { target: 'ct-sla-shield', relation: 'orchestrates', strength: 0.85, labelAr: 'تفويض عقد', labelEn: 'Stages contract' },
        { target: 'sc-containment', relation: 'mitigates', strength: 0.89, labelAr: 'تخفيف المخاطر', labelEn: 'Mitigates risk' },
      ],
    },
    {
      id: 'ag-market-corr',
      labelAr: 'وكيل تزامن 4D وسرعة السوق',
      labelEn: '4D Velocity Correlator Agent',
      kind: 'agent',
      x: 815,
      y: 390,
      weight: 91,
      tags: ['#horizon-4d', '#stellar'],
      summaryAr: 'يدمج تدفقات Horizon 4D مع مؤشرات الأسواق لضبط نوافذ القرار.',
      summaryEn: 'Correlates Pi Horizon 4D streams with global spot velocity.',
      formula: 'Q_4d = f(W, Horizon_fee)',
      links: [
        { target: 'ct-escrow-pfo', relation: 'orchestrates', strength: 0.87, labelAr: 'توثيق تسوية', labelEn: 'Verifies rules' },
        { target: 'sc-containment', relation: 'mitigates', strength: 0.77, labelAr: 'اتزان السيولة', labelEn: 'Stabilizes' },
      ],
    },
    {
      id: 'ct-sla-shield',
      labelAr: 'عقد حماية البنية التحتية والبنوك',
      labelEn: 'Bank & Infra SLA Contract',
      kind: 'contract',
      x: 340,
      y: 465,
      weight: 86,
      tags: ['#soroban-draft', '#immutable'],
      summaryAr: 'عقد ذكي معزول يوثق استجابة الطوارئ ويحمي الملكية الفكرية دون كشف الأكواد.',
      summaryEn: 'Isolated audit smart contract sealing emergency SLA rules & creator IP.',
      formula: 'Hash(IP) · Gate(Testnet)',
      links: [
        { target: 'sc-containment', relation: 'mitigates', strength: 0.92, labelAr: 'حماية تعاقدية', labelEn: 'Locks guardrails' },
      ],
    },
    {
      id: 'ct-escrow-pfo',
      labelAr: 'عقد اقتصاد الوكلاء والتوزيع المتساوي',
      labelEn: 'Equal Split & Agent Rental Contract',
      kind: 'contract',
      x: 620,
      y: 465,
      weight: 83,
      tags: ['#stroops-exact', '#pi-testnet'],
      summaryAr: 'يقسّم مهام الفريق ومكافآت الإيجار بدقة Stroop دون المساس بالمدفوعات الحية.',
      summaryEn: 'Splits team tasks & PFO rewards to exact stroop precision safely.',
      formula: 'Σ Shares ≡ Pool (mod N)',
      links: [
        { target: 'sc-containment', relation: 'mitigates', strength: 0.81, labelAr: 'توزيع عادل', labelEn: 'Equitable split' },
      ],
    },
  ];

  for (const spec of specialistNodes) {
    rawNodes.push({
      id: spec.id,
      label: ar ? spec.labelAr : spec.labelEn,
      kind: spec.kind,
      x: spec.x,
      y: spec.y,
      radius: spec.kind === 'agent' ? 18 : 16,
      weight: spec.weight,
      tags: spec.tags,
      summary: ar ? spec.summaryAr : spec.summaryEn,
      formulaHint: spec.formula,
    });
    for (const link of spec.links) {
      edges.push({
        id: `edge-${spec.id}-${link.target}`,
        source: spec.id,
        target: link.target,
        relation: link.relation,
        strength: link.strength,
        label: ar ? link.labelAr : link.labelEn,
      });
    }
  }

  // Compute backlink counts for every node (Obsidian vault metric)
  const backlinkCounts = new Map<string, number>();
  for (const edge of edges) {
    backlinkCounts.set(edge.source, (backlinkCounts.get(edge.source) ?? 0) + 1);
    backlinkCounts.set(edge.target, (backlinkCounts.get(edge.target) ?? 0) + 1);
  }

  const nodes: ObsidianNode[] = rawNodes.map((n) => ({
    ...n,
    backlinksCount: backlinkCounts.get(n.id) ?? 0,
  }));

  const avgStrength =
    edges.length > 0
      ? edges.reduce((acc, e) => acc + e.strength, 0) / edges.length
      : 0.7;

  const dominantNode = scenarioDefs.reduce((a, b) => (b.weight > a.weight ? b : a));

  return {
    width,
    height,
    nodes,
    edges,
    coherenceScore: Math.round(Math.min(99, 55 + avgStrength * 44)),
    dominantClusterLabel: ar ? dominantNode.labelAr : dominantNode.labelEn,
  };
}

export function getConnectedCluster(
  graph: ObsidianGraphState,
  focusNodeId: string | null
): {
  neighborIds: Set<string>;
  connectedEdges: ObsidianEdge[];
} {
  if (!focusNodeId) {
    return { neighborIds: new Set<string>(), connectedEdges: [] };
  }
  const neighborIds = new Set<string>([focusNodeId]);
  const connectedEdges: ObsidianEdge[] = [];
  for (const edge of graph.edges) {
    if (edge.source === focusNodeId || edge.target === focusNodeId) {
      connectedEdges.push(edge);
      neighborIds.add(edge.source);
      neighborIds.add(edge.target);
    }
  }
  return { neighborIds, connectedEdges };
}

export function dispatchMultiAgentTeam(
  node: ObsidianNode,
  locale: AppLocale
): MultiAgentDispatchPlan {
  const ar = locale === 'ar';
  const baseProb = Math.max(24, Math.min(94, Math.round(node.weight * 0.88 + node.backlinksCount * 2)));

  const contractPattern =
    node.kind === 'cyber' || node.kind === 'event'
      ? 'SLA Emergency Guard & Disclosure Escrow'
      : node.kind === 'market'
      ? 'Threshold Volatility Oracle Alert'
      : 'Multi-Agent Stroops Task & Reward Split';

  const agents: CoordinatedAgentTask[] = [
    {
      agentId: 'threat-scout',
      roleTitleAr: 'وكيل استطلاع التهديدات (Threat Scout)',
      roleTitleEn: 'Threat Scout Agent',
      freeResource: 'CISA KEV + USGS/EONET MCP',
      taskAr: `فحص الارتباطات الأمنية والبيئية المحيطة بعقدة «${node.label}».`,
      taskEn: `Cross-check cyber & environmental vectors around "${node.label}".`,
      confidencePct: Math.min(97, baseProb + 6),
      estimatedLatencyMs: 280,
    },
    {
      agentId: 'market-correlator',
      roleTitleAr: 'وكيل الارتباط المالي 4D',
      roleTitleEn: '4D Market Correlator Agent',
      freeResource: 'Stellar Horizon + Spot Feed',
      taskAr: 'قياس حساسية الذهب والنفط وسرعة Pi Horizon لهذه الإشارة.',
      taskEn: 'Measure Gold, Oil & Pi Horizon velocity sensitivity to this signal.',
      confidencePct: Math.min(95, baseProb + 2),
      estimatedLatencyMs: 340,
    },
    {
      agentId: 'data-scrubber',
      roleTitleAr: 'وكيل تنقيح وحماية البيانات (ajaxx)',
      roleTitleEn: 'Data Scrubber Guardian',
      freeResource: 'ajaxx-data-scrubber Local',
      taskAr: 'حجب المفاتيح والعناوين الحساسة تلقائياً قبل أي تداول جماعي.',
      taskEn: 'Auto-redact keys, seeds & PII prior to collaborative team dispatch.',
      confidencePct: 99,
      estimatedLatencyMs: 25,
    },
    {
      agentId: 'contract-builder',
      roleTitleAr: 'مهندس العقود الذكية وتوزيع المهام',
      roleTitleEn: 'Smart Contract & Team Split Architect',
      freeResource: 'No-Code Contract Blueprints',
      taskAr: 'صياغة مسودة عقد ذكي معزول جاهز للتقييم والتصويت في الحوكمة.',
      taskEn: 'Draft isolated smart contract parameters ready for team review.',
      confidencePct: Math.min(93, baseProb),
      estimatedLatencyMs: 190,
    },
  ];

  return {
    focusNodeId: node.id,
    focusLabel: node.label,
    combinedProbabilityPct: baseProb,
    recommendedHorizonHours: node.kind === 'cyber' ? 6 : node.kind === 'market' ? 12 : 24,
    contractPattern: ar
      ? `${contractPattern} (مسودة قابلة للتجربة)`
      : `${contractPattern} (Sandbox Blueprint)`,
    agents,
  };
}
