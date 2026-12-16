'use client';

import React, { useMemo, useState } from 'react';
import {
  Bot,
  Cpu,
  GitFork,
  Layers,
  Network,
  RotateCcw,
  Search,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  OBSIDIAN_KIND_STYLE,
  buildObsidianKnowledgeGraph,
  dispatchMultiAgentTeam,
  getConnectedCluster,
  type ObsidianNode,
  type ObsidianNodeKind,
} from '@/lib/obsidian-graph';
import type { AppLocale, GlobalSensedSignal, LiveEvent, ScenarioProbabilities } from '@/lib/types';

interface ObsidianMindGraphProps {
  locale: AppLocale;
  events: LiveEvent[];
  globalSignals: GlobalSensedSignal[];
  probabilities: ScenarioProbabilities;
}

const KIND_ORDER: Array<'all' | ObsidianNodeKind> = [
  'all',
  'scenario',
  'agent',
  'contract',
  'cyber',
  'market',
  'event',
];

export default function ObsidianMindGraph({
  locale,
  events,
  globalSignals,
  probabilities,
}: ObsidianMindGraphProps) {
  const ar = locale === 'ar';

  const baseGraph = useMemo(
    () =>
      buildObsidianKnowledgeGraph({
        events,
        globalSignals,
        probabilities,
        locale,
      }),
    [events, globalSignals, probabilities, locale]
  );

  const [nodeOverrides, setNodeOverrides] = useState<Record<string, { x: number; y: number }>>({});
  const [selectedNodeId, setSelectedNodeId] = useState<string>('sc-containment');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [kindFilter, setKindFilter] = useState<'all' | ObsidianNodeKind>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [activeDispatchNodeId, setActiveDispatchNodeId] = useState<string | null>(null);

  const nodes = useMemo(
    () =>
      baseGraph.nodes.map((node) => {
        const over = nodeOverrides[node.id];
        return over ? { ...node, x: over.x, y: over.y } : node;
      }),
    [baseGraph.nodes, nodeOverrides]
  );

  const graph = useMemo(
    () => ({
      ...baseGraph,
      nodes,
    }),
    [baseGraph, nodes]
  );

  const visibleNodes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return graph.nodes.filter((n) => {
      if (kindFilter !== 'all' && n.kind !== kindFilter) return false;
      if (q && !n.label.toLowerCase().includes(q) && !n.tags.some((t) => t.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [graph.nodes, kindFilter, searchQuery]);

  const visibleIdSet = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const focusId = hoveredNodeId || selectedNodeId;
  const cluster = useMemo(() => getConnectedCluster(graph, focusId), [graph, focusId]);

  const selectedNode: ObsidianNode =
    graph.nodes.find((n) => n.id === selectedNodeId) ?? graph.nodes[0];

  const dispatchPlan = useMemo(() => {
    const target =
      (activeDispatchNodeId && graph.nodes.find((n) => n.id === activeDispatchNodeId)) ||
      selectedNode;
    return target ? dispatchMultiAgentTeam(target, locale) : null;
  }, [activeDispatchNodeId, graph.nodes, selectedNode, locale]);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const viewX = ((e.clientX - rect.left) / rect.width) * graph.width;
    const viewY = ((e.clientY - rect.top) / rect.height) * graph.height;
    setNodeOverrides((prev) => ({
      ...prev,
      [draggingId]: {
        x: Math.max(55, Math.min(graph.width - 55, Math.round(viewX))),
        y: Math.max(45, Math.min(graph.height - 45, Math.round(viewY))),
      },
    }));
  };

  return (
    <section
      id="obsidian-mind"
      aria-labelledby="obsidian-mind-heading"
      dir={ar ? 'rtl' : 'ltr'}
      className="mx-4 my-4 rounded-2xl border border-indigo-500/25 bg-white p-4 shadow-sm dark:border-indigo-400/20 dark:bg-[#090D18] md:mx-6 md:p-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3 text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/15 dark:text-indigo-200">
            <Network className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="font-latin-math text-[10px] font-bold uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-300">
              OBSIDIAN KNOWLEDGE VAULT & MULTI-AGENT GRAPH
            </p>
            <h2 id="obsidian-mind-heading" className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {ar
                ? 'عقل أوبسايدن المعرفي وتنسيق الوكلاء المتعددة'
                : 'Obsidian Mind Graph & Multi-Agent Orchestrator'}
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-6 text-slate-600 dark:text-slate-300">
              {ar
                ? 'مخطط معرفي تفاعلي مفتوح المصدر يربط الأحداث العالمية، ثغرات CISA، نبض الأسواق، والوكلاء والعقود الذكية بعلاقات سببية قابلة للسحب والتكبير وحساب النتائج.'
                : 'Open-source inspired Obsidian graph correlating global events, CISA vulnerabilities, market velocity, smart contracts, and AI agents with interactive drag/zoom & outcome math.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
            <span className="text-slate-500 dark:text-slate-400">{ar ? 'ترابط العقد:' : 'Coherence:'}</span>{' '}
            <strong className="font-latin-math text-emerald-700 dark:text-emerald-300">{graph.coherenceScore}%</strong>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-white/10 dark:bg-white/[0.04]">
            <span className="text-slate-500 dark:text-slate-400">{ar ? 'المسار الغالب:' : 'Dominant:'}</span>{' '}
            <strong className="text-indigo-700 dark:text-indigo-300">{graph.dominantClusterLabel}</strong>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-white/10 dark:bg-black/25">
        <div className="flex flex-wrap items-center gap-1.5">
          {KIND_ORDER.map((kind) => {
            const active = kindFilter === kind;
            const style = kind === 'all' ? null : OBSIDIAN_KIND_STYLE[kind];
            return (
              <button
                key={kind}
                type="button"
                onClick={() => setKindFilter(kind)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-400 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {style && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: style.hex }}
                    aria-hidden="true"
                  />
                )}
                <span>
                  {kind === 'all'
                    ? ar
                      ? 'الكل'
                      : 'All'
                    : ar
                    ? style!.labelAr
                    : style!.labelEn}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={ar ? 'تصفية العقد والوسوم...' : 'Filter nodes or #tags...'}
              aria-label={ar ? 'بحث داخل عقل أوبسايدن' : 'Filter Obsidian Mind nodes'}
              className="w-44 rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-2.5 text-xs text-slate-900 placeholder:text-slate-400 dark:border-white/15 dark:bg-[#0B1020] dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white p-0.5 dark:border-white/15 dark:bg-[#0B1020]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              aria-label={ar ? 'تكبير المخطط' : 'Zoom in graph'}
              className="rounded p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              aria-label={ar ? 'تصغير المخطط' : 'Zoom out graph'}
              className="rounded p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setNodeOverrides({});
              }}
              aria-label={ar ? 'إعادة ضبط مواقع العقد' : 'Reset node positions'}
              className="rounded p-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Split: Obsidian Graph Canvas + Inspector / Multi-Agent Coordinator */}
      <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)]">
        {/* Obsidian Graph Canvas */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 dark:border-white/10 dark:bg-[#060911]">
          <svg
            data-testid="obsidian-graph-svg"
            viewBox={`0 0 ${graph.width} ${graph.height}`}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={() => setDraggingId(null)}
            onPointerLeave={() => setDraggingId(null)}
            className="h-[390px] w-full select-none sm:h-[460px]"
            role="img"
            aria-label={ar ? 'شبكة عقل أوبسايدن المعرفية' : 'Obsidian Mind Knowledge Graph'}
          >
            <defs>
              <radialGradient id="obsidian-glow" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stopColor="#6366F1" stopOpacity="0.18" />
                <stop offset="65%" stopColor="#0EA5E9" stopOpacity="0.05" />
                <stop offset="100%" stopColor="#060911" stopOpacity="0" />
              </radialGradient>
              <pattern id="obsidian-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1" fill="#334155" fillOpacity="0.35" />
              </pattern>
            </defs>

            <rect width={graph.width} height={graph.height} fill="#070A12" />
            <rect width={graph.width} height={graph.height} fill="url(#obsidian-grid)" />
            <rect width={graph.width} height={graph.height} fill="url(#obsidian-glow)" />

            <g
              transform={`translate(${graph.width / 2}, ${graph.height / 2}) scale(${zoom}) translate(${-graph.width / 2}, ${-graph.height / 2})`}
            >
              {/* Edges */}
              {graph.edges.map((edge) => {
                if (!visibleIdSet.has(edge.source) || !visibleIdSet.has(edge.target)) return null;
                const src = graph.nodes.find((n) => n.id === edge.source);
                const tgt = graph.nodes.find((n) => n.id === edge.target);
                if (!src || !tgt) return null;

                const highlighted =
                  edge.source === focusId || edge.target === focusId;
                const strokeColor =
                  edge.relation === 'mitigates'
                    ? '#34D399'
                    : edge.relation === 'causal'
                    ? '#F43F5E'
                    : edge.relation === 'orchestrates'
                    ? '#2DD4BF'
                    : '#A855F7';

                return (
                  <g key={edge.id}>
                    <line
                      x1={src.x}
                      y1={src.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={strokeColor}
                      strokeWidth={highlighted ? 2.4 : 1.15}
                      strokeOpacity={highlighted ? 0.92 : 0.22}
                      strokeDasharray={edge.relation === 'correlates' ? '5 4' : undefined}
                    />
                    {highlighted && (
                      <text
                        x={(src.x + tgt.x) / 2}
                        y={(src.y + tgt.y) / 2 - 5}
                        textAnchor="middle"
                        fill="#E2E8F0"
                        fontSize="10"
                        fontWeight="600"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nodes */}
              {visibleNodes.map((node) => {
                const style = OBSIDIAN_KIND_STYLE[node.kind];
                const isSelected = node.id === selectedNode?.id;
                const isNeighbor = cluster.neighborIds.has(node.id);
                const dimmed = focusId && !isNeighbor;

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    onPointerDown={() => {
                      setSelectedNodeId(node.id);
                      setDraggingId(node.id);
                    }}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className="cursor-pointer"
                    opacity={dimmed ? 0.28 : 1}
                  >
                    {isSelected && (
                      <circle
                        r={node.radius + 7}
                        fill="none"
                        stroke={style.hex}
                        strokeWidth={2}
                        strokeOpacity={0.75}
                      />
                    )}
                    <circle
                      r={node.radius}
                      fill={style.hex}
                      fillOpacity={isSelected ? 0.95 : 0.8}
                      stroke="#0F172A"
                      strokeWidth={2.5}
                    />
                    <text
                      y={node.radius + 14}
                      textAnchor="middle"
                      fill={isSelected ? '#FFFFFF' : '#CBD5E1'}
                      fontSize={isSelected ? '11.5' : '10.5'}
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {node.label}
                    </text>
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/50 px-3 py-2 text-[11px] text-slate-300">
            <span>
              {ar
                ? 'اسحب أي عقدة لإعادة الترتيب · انقر لاستعراض الروابط والوكلاء'
                : 'Drag any node to rearrange · Click to inspect backlinks & agent plan'}
            </span>
            <span className="font-latin-math text-indigo-300">
              {visibleNodes.length} nodes · {cluster.connectedEdges.length} active links
            </span>
          </div>
        </div>

        {/* Right Side: Selected Node Inspector + Multi-Agent Coordinator */}
        <div className="flex flex-col gap-4">
          {selectedNode && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-white/[0.03]">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className="inline-flex items-center gap-1.5 font-latin-math text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: OBSIDIAN_KIND_STYLE[selectedNode.kind].hex }}
                  >
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    {ar
                      ? OBSIDIAN_KIND_STYLE[selectedNode.kind].labelAr
                      : OBSIDIAN_KIND_STYLE[selectedNode.kind].labelEn}
                  </span>
                  <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {selectedNode.label}
                  </h3>
                </div>
                <span className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-latin-math text-xs font-bold text-slate-800 dark:border-white/15 dark:bg-black/30 dark:text-emerald-300">
                  {selectedNode.weight}%
                </span>
              </div>

              <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                {selectedNode.summary}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
                <code className="rounded border border-slate-200 bg-white px-2 py-1 font-latin-math text-indigo-700 dark:border-white/10 dark:bg-black/30 dark:text-indigo-300">
                  {selectedNode.formulaHint}
                </code>
                <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                  <GitFork className="h-3.5 w-3.5" aria-hidden="true" />
                  {selectedNode.backlinksCount} {ar ? 'روابط متبادلة' : 'backlinks'}
                </span>
              </div>

              {/* Jump to Neighbor Links */}
              {cluster.connectedEdges.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-3 dark:border-white/10">
                  <p className="mb-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    {ar ? 'العقد المتصلة مباشرة:' : 'Directly Connected Nodes:'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cluster.connectedEdges.map((edge) => {
                      const peerId =
                        edge.source === selectedNode.id ? edge.target : edge.source;
                      const peer = graph.nodes.find((n) => n.id === peerId);
                      if (!peer) return null;
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => setSelectedNodeId(peer.id)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-indigo-500 hover:text-indigo-700 dark:border-white/10 dark:bg-black/25 dark:text-slate-200 dark:hover:text-white"
                        >
                          {peer.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setActiveDispatchNodeId(selectedNode.id)}
                className="mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-500"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {ar
                    ? 'تكليف فريق الوكلاء الموزع لهذه العقدة'
                    : 'Dispatch Distributed AI Agent Team'}
                </span>
              </button>
            </div>
          )}

          {/* Distributed Multi-Agent Coordinator Output */}
          {dispatchPlan && (
            <div className="rounded-2xl border border-teal-500/25 bg-slate-50 p-4 dark:border-teal-400/20 dark:bg-teal-950/15">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    {ar
                      ? `تنسيق 4 وكلاء متخصصين · أفق ${dispatchPlan.recommendedHorizonHours} ساعة`
                      : `Coordinating 4 Specialist Agents · ${dispatchPlan.recommendedHorizonHours}h Horizon`}
                  </h4>
                </div>
                <span className="font-latin-math text-xs font-bold text-teal-700 dark:text-teal-300">
                  {dispatchPlan.combinedProbabilityPct}%
                </span>
              </div>

              <p className="mt-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                {dispatchPlan.contractPattern}
              </p>

              <div className="mt-3 space-y-2">
                {dispatchPlan.agents.map((ag) => (
                  <div
                    key={ag.agentId}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 text-[11px] dark:border-white/10 dark:bg-black/30"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-slate-900 dark:text-white">
                      <span className="inline-flex items-center gap-1.5">
                        <Bot className="h-3.5 w-3.5 text-teal-600 dark:text-teal-300" aria-hidden="true" />
                        {ar ? ag.roleTitleAr : ag.roleTitleEn}
                      </span>
                      <span className="font-latin-math text-emerald-700 dark:text-emerald-300">
                        {ag.confidencePct}%
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {ar ? ag.taskAr : ag.taskEn}
                    </p>
                    <p className="mt-1 font-latin-math text-[10px] text-slate-500 dark:text-slate-400">
                      {ag.freeResource} · ~{ag.estimatedLatencyMs}ms
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
