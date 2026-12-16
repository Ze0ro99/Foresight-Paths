'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Activity,
  Bot,
  Cpu,
  FileCode2,
  Gauge,
  Pause,
  Play,
  RefreshCw,
  Shield,
  Sliders,
} from 'lucide-react';
import {
  compute4DHologramMetrics,
  type HologramChannelId,
} from '@/lib/portal-ecosystem';
import type { AppLocale } from '@/lib/types';

interface ChannelToggle {
  id: HologramChannelId;
  color: string;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
}

const CHANNEL_DEFS: ChannelToggle[] = [
  {
    id: 'turquoise_received_shield',
    color: '#2DD4BF',
    ar: 'خطوط تركوازية — Pi المستلمة وحماية المعاملات',
    en: 'Turquoise Lines — Received Pi & Shield Protection',
    descAr: 'تدفقات الاستلام المحمية وحاجز التحقق التشفيري للمدفوعات.',
    descEn: 'Protected inbound Pi flows and cryptographic shield verification.',
  },
  {
    id: 'purple_mined_p2p',
    color: '#A855F7',
    ar: 'خطوط أرجوانية — Pi المعدّنة ومعاملات P2P للفريق الأساسي',
    en: 'Purple Lines — Mined Pi & Core Team P2P Flows',
    descAr: 'العملات المعدّنة وتوزيعات الفريق الأساسي المستخدمة في تحويلات النظير للنظير.',
    descEn: 'Mined supply and Core Team allocations routed across P2P settlements.',
  },
  {
    id: 'green_migrated_monitored',
    color: '#22C55E',
    ar: 'خطوط خضراء خطية — المحافظ المهاجرة والمقيدة والمرصودة',
    en: 'Green Linear Lines — Migrated, Restricted & Monitored Wallets',
    descAr: 'حزم خطية متوازية لمراقبة قيود الهجرة، الأقفال الزمنية، ونزاهة العقد.',
    descEn: 'Parallel linear vectors monitoring wallet migrations, locks & node health.',
  },
  {
    id: 'multicolor_market_velocity',
    color: '#F59E0B',
    ar: 'خطوط متعددة الألوان — مقياس سرعة السوق 4D',
    en: 'Multi-Color Strands — 4D Market Velocity Meter',
    descAr: 'نبض متعدد الطيف يتفاعل مع زمن الكتل وسرعة السيولة لحظياً.',
    descEn: 'Multi-spectrum filaments reacting in real time to ledger cadence & liquidity.',
  },
];

export default function Pi4DHologramCanvas({ locale }: { locale: AppLocale }) {
  const ar = locale === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [timeSlice, setTimeSlice] = useState(42);
  const [velocityFactor, setVelocityFactor] = useState(1.25);
  const [isPlaying, setIsPlaying] = useState(true);
  const [horizonFeeStroops, setHorizonFeeStroops] = useState(100_000);
  const [horizonLedgerSeq, setHorizonLedgerSeq] = useState<number | null>(null);
  const [webglStatus, setWebglStatus] = useState<'ready' | 'fallback'>('ready');
  const [activeChannels, setActiveChannels] = useState<Record<HologramChannelId, boolean>>({
    turquoise_received_shield: true,
    purple_mined_p2p: true,
    green_migrated_monitored: true,
    multicolor_market_velocity: true,
  });

  // Smart Contract & Incentive Agent Designer state
  const [contractTemplate, setContractTemplate] = useState<'incentive_escrow' | 'node_sla' | 'p2p_shield'>('incentive_escrow');
  const [incentivePi, setIncentivePi] = useState('0.05');
  const [compiledManifest, setCompiledManifest] = useState<string | null>(null);

  // Sync Refs for 60fps Three.js loop without re-creating renderer
  const stateRef = useRef({
    timeSlice,
    velocityFactor,
    isPlaying,
    activeChannels,
  });
  useEffect(() => {
    stateRef.current = { timeSlice, velocityFactor, isPlaying, activeChannels };
  }, [timeSlice, velocityFactor, isPlaying, activeChannels]);

  // Fetch real Testnet Horizon fee interval silently
  useEffect(() => {
    let active = true;
    const pullHorizon = async () => {
      try {
        const res = await fetch('/api/pi/testnet-fee');
        if (!res.ok) return;
        const data = (await res.json()) as {
          baseFeeStroops?: string | number;
          ledgerSequence?: string | number;
          lastLedger?: number;
        };
        if (active) {
          const parsedFee = Number(data.baseFeeStroops);
          if (Number.isFinite(parsedFee) && parsedFee > 0) {
            setHorizonFeeStroops(parsedFee);
          }
          const parsedLedger = Number(data.ledgerSequence ?? data.lastLedger);
          if (Number.isFinite(parsedLedger) && parsedLedger > 0) {
            setHorizonLedgerSeq(parsedLedger);
          }
        }
      } catch {
        // retain deterministic fallback fee
      }
    };
    void pullHorizon();
    const timer = setInterval(() => void pullHorizon(), 20000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  // Auto-advance W axis when playing
  useEffect(() => {
    if (!isPlaying) return;
    const iv = setInterval(() => {
      setTimeSlice((prev) => (prev + 1) % 101);
    }, 240);
    return () => clearInterval(iv);
  }, [isPlaying]);

  const metrics = useMemo(
    () => compute4DHologramMetrics(timeSlice, velocityFactor, horizonFeeStroops),
    [timeSlice, velocityFactor, horizonFeeStroops]
  );

  // Build interactive Three.js 4D Hologram Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      window.requestAnimationFrame(() => setWebglStatus('fallback'));
      return;
    }

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 420;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglStatus('fallback');
    };
    const onContextRestored = () => {
      setWebglStatus('ready');
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050814, 0.055);

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 2.4, 8.6);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4;
    controls.maxDistance = 16;

    // 3-Point Studio Lighting
    scene.add(new THREE.AmbientLight(0x88aaff, 0.65));
    const keyLight = new THREE.DirectionalLight(0x38bdf8, 1.3);
    keyLight.position.set(6, 8, 6);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xa855f7, 1.1);
    rimLight.position.set(-6, -4, -6);
    scene.add(rimLight);

    // Holographic Wireframe Core Sphere + Rings (Pi Core Manifold)
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    const icoGeo = new THREE.IcosahedronGeometry(1.35, 2);
    const icoEdges = new THREE.EdgesGeometry(icoGeo, 12);
    const coreWire = new THREE.LineSegments(
      icoEdges,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35 })
    );
    coreGroup.add(coreWire);

    const innerSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.62, 24, 24),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        emissive: 0x2dd4bf,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.85,
      })
    );
    coreGroup.add(innerSphere);

    // 1. Turquoise Helix Strands (Received Pi & Shield Protection)
    const turquoiseGroup = new THREE.Group();
    scene.add(turquoiseGroup);
    for (let s = 0; s < 5; s++) {
      const pts: THREE.Vector3[] = [];
      const offsetAngle = (s / 5) * Math.PI * 2;
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * Math.PI * 4;
        const r = 1.9 + 0.45 * Math.sin(t * 0.5 + s);
        pts.push(
          new THREE.Vector3(
            Math.cos(t + offsetAngle) * r,
            ((i / 80) - 0.5) * 4.2,
            Math.sin(t + offsetAngle) * r
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.85 })
      );
      turquoiseGroup.add(line);
    }

    // 2. Purple Helix / Orbital Rings (Mined Pi & Core Team P2P Flows)
    const purpleGroup = new THREE.Group();
    scene.add(purpleGroup);
    for (let p = 0; p < 5; p++) {
      const pts: THREE.Vector3[] = [];
      const phase = (p / 5) * Math.PI * 2;
      for (let i = 0; i <= 80; i++) {
        const t = (i / 80) * Math.PI * 2;
        const r = 2.65 + 0.32 * Math.cos(t * 3 + phase);
        pts.push(
          new THREE.Vector3(
            Math.cos(t + phase) * r,
            Math.sin(t * 2 + phase) * 1.1,
            Math.sin(t + phase) * r
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const loop = new THREE.LineLoop(
        geo,
        new THREE.LineBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.85 })
      );
      purpleGroup.add(loop);
    }

    // 3. Green Linear Grid / Axis Rays (Migrated, Restricted & Monitored Wallets)
    const greenGroup = new THREE.Group();
    scene.add(greenGroup);
    const greenPositions: number[] = [];
    for (let g = -3; g <= 3; g++) {
      const y = g * 0.65;
      greenPositions.push(-4.2, y, -1.8, 4.2, y, -1.8);
      greenPositions.push(-4.2, y, 1.8, 4.2, y, 1.8);
    }
    for (let x = -3; x <= 3; x++) {
      greenPositions.push(x * 1.2, -2.1, -1.8, x * 1.2, -2.1, 1.8);
    }
    const greenGeo = new THREE.BufferGeometry();
    greenGeo.setAttribute('position', new THREE.Float32BufferAttribute(greenPositions, 3));
    const greenLines = new THREE.LineSegments(
      greenGeo,
      new THREE.LineBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.72 })
    );
    greenGroup.add(greenLines);

    // 4. Multi-Color Velocity Particle Strands (Market Velocity Gauge)
    const velocityGroup = new THREE.Group();
    scene.add(velocityGroup);
    const velocityColors = [0xf59e0b, 0xec4899, 0x38bdf8, 0xfbbf24, 0xf43f5e, 0x60a5fa];
    for (let v = 0; v < 6; v++) {
      const pts: THREE.Vector3[] = [];
      const radius = 3.25 + (v % 3) * 0.32;
      const tilt = (v - 2.5) * 0.28;
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        pts.push(
          new THREE.Vector3(
            Math.cos(a) * radius,
            Math.sin(a) * Math.sin(tilt) * 2.4 + Math.cos(a * 4) * 0.16,
            Math.sin(a) * radius * Math.cos(tilt)
          )
        );
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const ring = new THREE.LineLoop(
        geo,
        new THREE.LineBasicMaterial({
          color: velocityColors[v],
          transparent: true,
          opacity: 0.9,
        })
      );
      velocityGroup.add(ring);
    }

    // Floating holographic telemetry particles
    const particleCount = 160;
    const pArray = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 1.6 + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI;
      pArray[i * 3] = Math.cos(theta) * Math.cos(phi) * r;
      pArray[i * 3 + 1] = Math.sin(phi) * r;
      pArray[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArray, 3));
    const particles = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xe0f2fe, size: 0.06, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    let rafId = 0;
    const startMs = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startMs) * 0.001;
      const { timeSlice: w, velocityFactor: vel, activeChannels: vis } = stateRef.current;
      const wAngle = (w / 100) * Math.PI * 2;

      turquoiseGroup.visible = vis.turquoise_received_shield;
      purpleGroup.visible = vis.purple_mined_p2p;
      greenGroup.visible = vis.green_migrated_monitored;
      velocityGroup.visible = vis.multicolor_market_velocity;

      coreGroup.rotation.y = elapsed * 0.35 + wAngle * 0.5;
      coreGroup.rotation.x = Math.sin(elapsed * 0.4 + wAngle) * 0.18;

      turquoiseGroup.rotation.y = elapsed * 0.48 * vel + wAngle;
      purpleGroup.rotation.y = -elapsed * 0.38 * vel - wAngle * 0.7;
      purpleGroup.rotation.z = Math.sin(wAngle) * 0.25;
      greenGroup.position.y = Math.sin(wAngle * 2) * 0.15;
      velocityGroup.rotation.y = elapsed * 0.9 * vel;
      velocityGroup.rotation.x = Math.cos(wAngle) * 0.35;
      particles.rotation.y = elapsed * 0.15;

      controls.update();
      renderer?.render(scene, camera);
    };
    animate();

    const onResize = () => {
      if (!container || !renderer) return;
      const nw = container.clientWidth || 720;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      icoGeo.dispose();
      icoEdges.dispose();
      pGeo.dispose();
      greenGeo.dispose();
      renderer?.dispose();
    };
  }, []);

  const buildSmartContractManifest = () => {
    const names = {
      incentive_escrow: 'IncentiveAgentSplitContract',
      node_sla: 'PiHorizonQualityMonitorContract',
      p2p_shield: 'TurquoiseShieldP2PGuardContract',
    };
    const manifest = {
      contractName: names[contractTemplate],
      network: 'Pi Testnet (Isolated Sandbox)',
      metricSyncInterval: 'Horizon 20s pulse',
      rewardPoolPi: incentivePi,
      hologramThresholdQuality: metrics.networkQualityScore,
      timeSlice4D: metrics.timeSlice,
      immutableGuard: 'Mainnet and active subscriptions remain isolated',
    };
    setCompiledManifest(JSON.stringify(manifest, null, 2));
  };

  return (
    <div className="space-y-6">
      {/* Main 4D Hologram Viewport */}
      <div className="overflow-hidden rounded-2xl border border-teal-500/25 bg-[#050814] shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#080E1E] px-4 py-3 text-xs text-slate-200">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-300" aria-hidden="true" />
            <span className="font-bold text-white">
              {ar ? 'الهولوجرام التفاعلي رباعي الأبعاد 4D — نبض شبكة Pi' : 'Interactive 4D Pi Network Hologram'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-latin-math text-[11px] text-teal-200 tabular-nums">
            <span>W={metrics.timeSlice}%</span>
            <span>·</span>
            <span>Velocity {metrics.marketVelocityIndex}/100</span>
            <span>·</span>
            <span>Quality {metrics.networkQualityScore}%</span>
            {horizonLedgerSeq && (
              <>
                <span>·</span>
                <span>Ledger #{horizonLedgerSeq}</span>
              </>
            )}
          </div>
        </div>

        <div className="relative h-[360px] w-full sm:h-[440px]" data-spatial-canvas="true">
          <div
            ref={mountRef}
            data-testid="pi-4d-hologram-canvas"
            className="h-full w-full"
            aria-label={ar ? 'عرض هولوجرام ثلاثي ورباعي الأبعاد التفاعلي لشبكة باي' : 'Interactive 4D Pi Network Hologram Canvas'}
          />

          {webglStatus === 'fallback' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#050814]/95 p-6 text-center text-xs text-slate-300">
              <p className="font-bold text-teal-300">
                {ar ? 'عرض تفاعلي بديل عند تعليق WebGL' : 'Lightweight 4D Matrix View (WebGL paused)'}
              </p>
              <p className="mt-2 max-w-md text-slate-400">
                {ar
                  ? 'يمكنك الاستمرار في تحريك محور الزمن W ومراقبة تدفقات الشبكة الأربعة أدناه.'
                  : 'Continue scrubbing the W temporal axis and inspecting all 4 flow channels below.'}
              </p>
            </div>
          )}

          {/* Clean unobtrusive HUD controls */}
          <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/55 px-3 py-1.5 text-[11px] text-white backdrop-blur-md">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1 font-semibold text-teal-300 hover:text-white"
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{isPlaying ? (ar ? 'إيقاف البعد الزمني' : 'Pause 4D') : (ar ? 'تشغيل البعد الزمني' : 'Play 4D')}</span>
              </button>
              <span className="text-white/30">·</span>
              <span className="text-slate-300">{ar ? 'اسحب لتدوير الهولوجرام' : 'Drag to orbit'}</span>
            </div>

            <div className="pointer-events-auto rounded-lg border border-white/15 bg-black/55 px-3 py-1.5 font-latin-math text-[11px] text-amber-300 backdrop-blur-md tabular-nums">
              Base Fee: {horizonFeeStroops} stroops
            </div>
          </div>
        </div>

        {/* 4D Temporal Slice W & Market Velocity Sliders */}
        <div className="grid gap-4 border-t border-white/10 bg-[#080E1E] p-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sliders className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
                {ar ? 'محور الزمن الرابع (W-Slice اللحظي)' : '4th Dimension Temporal Axis (W-Slice)'}
              </span>
              <span className="font-latin-math text-teal-300 tabular-nums">{timeSlice} / 100</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={timeSlice}
              onChange={(e) => {
                setIsPlaying(false);
                setTimeSlice(Number(e.target.value));
              }}
              aria-label={ar ? 'شريط الزمن الرابع W' : '4D temporal slice slider'}
              className="w-full accent-teal-400"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-200">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Gauge className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                {ar ? 'سرعة تدفق السوق في المنظومة' : 'Ecosystem Market Velocity Multiplier'}
              </span>
              <span className="font-latin-math text-amber-300 tabular-nums">{velocityFactor.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.4}
              step={0.05}
              value={velocityFactor}
              onChange={(e) => setVelocityFactor(Number(e.target.value))}
              aria-label={ar ? 'سرعة السوق' : 'Market velocity slider'}
              className="w-full accent-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Color-Coded Channel Filters + Live Metrics */}
      <div className="grid gap-3 sm:grid-cols-2">
        {CHANNEL_DEFS.map((ch) => {
          const stat = metrics.channels.find((c) => c.id === ch.id);
          const enabled = activeChannels[ch.id];
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() =>
                setActiveChannels((prev) => ({ ...prev, [ch.id]: !prev[ch.id] }))
              }
              aria-pressed={enabled}
              className={`flex flex-col justify-between rounded-xl border p-4 text-start transition ${
                enabled
                  ? 'border-slate-300 bg-white dark:border-white/15 dark:bg-white/[0.04]'
                  : 'border-slate-200 bg-slate-100/70 opacity-60 dark:border-white/5 dark:bg-white/[0.015]'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: ch.color }}
                    aria-hidden="true"
                  />
                  {ar ? ch.ar : ch.en}
                </span>
                <span className="font-latin-math text-xs font-bold tabular-nums" style={{ color: ch.color }}>
                  {stat?.intensityPct ?? 0}%
                </span>
              </div>
              <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
                {ar ? ch.descAr : ch.descEn}
              </p>
              <p className="mt-2 font-latin-math text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {stat?.flowRateLabel} · {stat?.activeStrands} {ar ? 'مسارات نشطة' : 'active filaments'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Smart Contract & Incentive Agent Builder paired with Network Quality */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center gap-2">
            <FileCode2 className="h-4 w-4 text-violet-600 dark:text-violet-300" aria-hidden="true" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              {ar ? 'إنشاء عقد ذكي ووكيل تحفيزي مرتبط بمقياس 4D' : 'Build 4D-Synced Smart Contract & Incentive Agent'}
            </h3>
          </div>
          <p className="mt-2 text-xs leading-6 text-slate-600 dark:text-slate-300">
            {ar
              ? 'صمّم عقد حوافز ومراقبة جودة لشبكة Pi Testnet دون تعديل أو إيقاف أي عقود أو مدفوعات قائمة.'
              : 'Compose an incentive and SLA contract blueprint for Pi Testnet without modifying active ledgers.'}
          </p>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="hologram-contract-select" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {ar ? 'نموذج العقد والوكيل' : 'Contract & Agent Blueprint'}
              </label>
              <select
                id="hologram-contract-select"
                value={contractTemplate}
                onChange={(e) => setContractTemplate(e.target.value as typeof contractTemplate)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
              >
                <option value="incentive_escrow">
                  {ar ? 'عقد تحفيز الوكلاء والمبدعين (PFOs + Test-Pi)' : 'Creator Incentive Split Contract (PFOs + Test-Pi)'}
                </option>
                <option value="node_sla">
                  {ar ? 'وكيل مراقبة جودة العقد وسرعة Horizon' : 'Node Quality & Horizon SLA Monitor Agent'}
                </option>
                <option value="p2p_shield">
                  {ar ? 'عقد حماية مسارات P2P والاستلام التركوازي' : 'Turquoise Shield & P2P Guard Contract'}
                </option>
              </select>
            </div>

            <div>
              <label htmlFor="hologram-incentive-pi" className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {ar ? 'مخصص الحافز التقديري (Test-Pi)' : 'Estimated Incentive Allocation (Test-Pi)'}
              </label>
              <input
                id="hologram-incentive-pi"
                type="text"
                value={incentivePi}
                onChange={(e) => setIncentivePi(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-latin-math text-xs text-slate-900 dark:border-white/15 dark:bg-[#0B0F1E] dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={buildSmartContractManifest}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 text-xs font-bold text-white transition hover:bg-teal-500"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              <span>{ar ? 'توليد مخطط العقد الذكي والوكيل التحفيزي' : 'Generate Contract & Incentive Agent Spec'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-4 w-4 text-teal-600 dark:text-teal-300" aria-hidden="true" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {ar ? 'قياس جودة الشبكة والتوافق' : 'Live Network Quality & Compliance Readout'}
              </h3>
            </div>
            <Shield className="h-4 w-4 text-emerald-500" aria-hidden="true" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 text-xs tabular-nums">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
              <p className="text-slate-500 dark:text-slate-400">{ar ? 'جودة الشبكة اللحظية' : 'Network Quality Score'}</p>
              <p className="mt-1 font-latin-math text-lg font-bold text-emerald-600 dark:text-emerald-300">
                {metrics.networkQualityScore}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-white/10 dark:bg-black/25">
              <p className="text-slate-500 dark:text-slate-400">{ar ? 'مؤشر سرعة السوق' : 'Market Velocity Index'}</p>
              <p className="mt-1 font-latin-math text-lg font-bold text-amber-600 dark:text-amber-300">
                {metrics.marketVelocityIndex} / 100
              </p>
            </div>
          </div>

          {compiledManifest ? (
            <pre
              dir="ltr"
              className="mt-4 max-h-44 overflow-auto rounded-xl border border-slate-300 bg-slate-950 p-3 font-latin-math text-[11px] leading-relaxed text-teal-200"
            >
              {compiledManifest}
            </pre>
          ) : (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-dashed border-slate-300 p-4 text-xs text-slate-500 dark:border-white/15 dark:text-slate-400">
              <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {ar
                  ? 'اضغط على زر التوليد لمعاينة مخطط العقد الذكي الجاهز للاختبار دون المساس بالمدفوعات الحالية.'
                  : 'Generate a spec to preview a Testnet-isolated smart contract & agent manifest.'}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
