export const CISA_KEV_FEED_URL =
  'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

export const CISA_KEV_CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Validates and normalizes CISA Known Exploited Vulnerabilities JSON records.
 * Never fabricates CVEs when upstream fields are malformed or missing.
 */
export function normalizeCisaKevCatalog(rawPayload) {
  if (!rawPayload || typeof rawPayload !== 'object' || !Array.isArray(rawPayload.vulnerabilities)) {
    return {
      valid: false,
      catalogVersion: null,
      dateReleased: null,
      totalCount: 0,
      items: [],
    };
  }

  const items = [];
  for (const row of rawPayload.vulnerabilities) {
    if (!row || typeof row !== 'object') continue;
    const cveId = typeof row.cveID === 'string' ? row.cveID.trim() : '';
    const vendorProject = typeof row.vendorProject === 'string' ? row.vendorProject.trim() : '';
    const product = typeof row.product === 'string' ? row.product.trim() : '';
    const vulnerabilityName =
      typeof row.vulnerabilityName === 'string' ? row.vulnerabilityName.trim() : '';
    const dateAdded = typeof row.dateAdded === 'string' ? row.dateAdded.trim() : '';
    const requiredAction = typeof row.requiredAction === 'string' ? row.requiredAction.trim() : '';
    const dueDate = typeof row.dueDate === 'string' ? row.dueDate.trim() : '';

    if (
      !/^CVE-\d{4}-\d{4,}$/i.test(cveId) ||
      !vendorProject ||
      !product ||
      !vulnerabilityName ||
      !/^\d{4}-\d{2}-\d{2}$/.test(dateAdded)
    ) {
      continue;
    }

    items.push({
      cveId: cveId.toUpperCase(),
      vendorProject: vendorProject.slice(0, 120),
      product: product.slice(0, 120),
      vulnerabilityName: vulnerabilityName.slice(0, 220),
      dateAdded,
      shortDescription:
        typeof row.shortDescription === 'string' ? row.shortDescription.trim().slice(0, 420) : '',
      requiredAction: requiredAction.slice(0, 320),
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(dueDate) ? dueDate : null,
      knownRansomwareCampaignUse:
        typeof row.knownRansomwareCampaignUse === 'string'
          ? row.knownRansomwareCampaignUse.trim()
          : 'Unknown',
    });
  }

  items.sort((a, b) => (b.dateAdded > a.dateAdded ? 1 : b.dateAdded < a.dateAdded ? -1 : 0));

  return {
    valid: items.length > 0,
    catalogVersion:
      typeof rawPayload.catalogVersion === 'string' ? rawPayload.catalogVersion.trim() : null,
    dateReleased:
      typeof rawPayload.dateReleased === 'string' ? rawPayload.dateReleased.trim() : null,
    totalCount: items.length,
    items,
  };
}

/**
 * Matches advisory CISA CVEs against a user-described stack/keyword query.
 * Explicitly flags that advisory CVE presence does NOT imply verified breach
 * without an authorized internal asset inventory.
 */
export function filterKevByQuery(items, query = '', ransomwareOnly = false, limit = 25) {
  const q = String(query || '').trim().toLowerCase();
  const filtered = (Array.isArray(items) ? items : []).filter((item) => {
    if (ransomwareOnly && String(item.knownRansomwareCampaignUse).toLowerCase() !== 'known') {
      return false;
    }
    if (!q) return true;
    return (
      item.cveId.toLowerCase().includes(q) ||
      item.vendorProject.toLowerCase().includes(q) ||
      item.product.toLowerCase().includes(q) ||
      item.vulnerabilityName.toLowerCase().includes(q)
    );
  });
  return filtered.slice(0, Math.max(1, Math.min(100, limit)));
}

/**
 * Builds the 4-swarm autonomous defense & containment mission plan for an enterprise,
 * bank, app, or institution under Testnet simulation. Returns clean final operational steps.
 * @param {{
 *   targetEntity?: string,
 *   domainType?: string,
 *   attackVector?: string,
 *   severity?: string,
 *   matchingCves?: Array<string | { cveId?: string }>,
 *   swarmScale?: number,
 *   locale?: string,
 * }} opts
 */
export function orchestrateEnterpriseContainment({
  targetEntity,
  domainType = 'bank',
  attackVector = 'ai_ransomware',
  severity = 'critical',
  matchingCves = [],
  swarmScale = 250,
  locale = 'ar',
}) {
  const safeTarget = String(targetEntity || '').trim() || (locale === 'ar' ? 'المؤسسة المستهدفة' : 'Target Institution');
  const clampedScale = Math.max(10, Math.min(5000, Math.round(Number(swarmScale) || 250)));
  const perSwarm = Math.max(2, Math.floor(clampedScale / 4));
  const cveIds = (Array.isArray(matchingCves) ? matchingCves : [])
    .slice(0, 5)
    .map((c) => c.cveId || c)
    .filter(Boolean);

  const labels = {
    ar: {
      advisoryNotice:
        'ملاحظة دقيقة: ظهور ثغرات CISA في الفحص الاستشاري يعني أولوية الفحص والترقيع فقط، ولا يُثبت اختراق الجهة فعلياً إلا بعد مطابقة جرد الأصول الداخلي المصرح به.',
      swarms: [
        {
          id: 'swarm_patch',
          title: 'سرب الإغلاق الاستباقي للثغرات',
          role: 'تحليل نمط الهجوم وسد ثغرات الدخول المستغلة قبل التوسع الجانبي',
          resultSummary: cveIds.length
            ? `تجهيز قوائم التحقق والترقيع لـ ${cveIds.join('، ')} وعزل نقاط النهاية المكشوفة في ${safeTarget}.`
            : `تطبيق قواعد تقييد الصلاحيات وتنظيف بوابات API وجدران الحماية الاستباقية في ${safeTarget}.`,
          status: 'active_sandbox',
        },
        {
          id: 'swarm_rebuild',
          title: 'سرب العزل ونقل البنية السليمة',
          role: 'عزل المقطع المتضرر وبناء نسخة تشغيلية نظيفة واستعادة الخدمات المتعطلة',
          resultSummary: `تجهيز بيئة تشغيل معزولة لاستعادة خدمات ${safeTarget} تدريجياً مع التحقق من سلامة النسخ الاحتياطية.`,
          status: 'standby_cleanroom',
        },
        {
          id: 'swarm_deception',
          title: 'سرب الفخاخ الرقمية والصد المضاد',
          role: 'تشتيت المهاجم أو الوكلاء المعادين عبر نقاط استدراج ومصائد توثيق أدلة',
          resultSummary: `نشر مسارات تضليل وفخاخ تتبع لتوثيق بصمات التوجيه وحظر عناوين الهجوم الآلية (بدون هجوم مضاد غير قانوني خارج نطاق الشبكة).`,
          status: 'trap_deployed',
        },
        {
          id: 'swarm_adaptive',
          title: 'سرب المراقبة التكيفية المستمرة',
          role: 'تحديث القواعد تلقائياً حسب تغيّر سلوك المهاجم وإشارات التهديد العالمية',
          resultSummary: `مواءمة مستمرة لنماذج الحماية على ${domainType} عبر آلية التحقق الدقيق بتكلفة مجمعة.`,
          status: 'continuous_watch',
        },
      ],
    },
    en: {
      advisoryNotice:
        'Verification boundary: CISA KEV matches prioritize defensive checks and patching; compromise is never assumed without an authorized internal asset inventory audit.',
      swarms: [
        {
          id: 'swarm_patch',
          title: 'Proactive Vulnerability Patching Swarm',
          role: 'Profiles attack behavior and closes exploited entry paths before lateral spread',
          resultSummary: cveIds.length
            ? `Prepared patch verification for ${cveIds.join(', ')} and locked exposed gateways around ${safeTarget}.`
            : `Enforced zero-trust policy hardening and API boundary filtering around ${safeTarget}.`,
          status: 'active_sandbox',
        },
        {
          id: 'swarm_rebuild',
          title: 'Clean-Room Isolation & Recovery Swarm',
          role: 'Quarantines compromised segments and restores services in an isolated clean zone',
          resultSummary: `Provisioned clean-room failover topology for ${safeTarget} with verified snapshot integrity checks.`,
          status: 'standby_cleanroom',
        },
        {
          id: 'swarm_deception',
          title: 'Counter-AI Deception & Honeypot Swarm',
          role: 'Attracts automated attackers into telemetry traps to isolate signatures and block IOCs',
          resultSummary: `Deployed canary tokens and decoy endpoints to capture attacker TTPs and revoke malicious sessions within authorized boundaries.`,
          status: 'trap_deployed',
        },
        {
          id: 'swarm_adaptive',
          title: 'Continuous Adaptive Shield Swarm',
          role: 'Evolves defensive policies dynamically alongside global threat telemetry',
          resultSummary: `Sustained defensive telemetry orchestration for ${domainType} via batched micro-execution checks.`,
          status: 'continuous_watch',
        },
      ],
    },
  };

  const selected = locale === 'ar' ? labels.ar : labels.en;

  return {
    missionId: `defense-${Date.now()}`,
    mode: 'testnet_operational_playbook',
    targetEntity: safeTarget,
    domainType,
    attackVector,
    severity,
    totalAllocatedMicroAgents: clampedScale,
    matchedCveAdvisories: cveIds,
    advisoryBoundaryNote: selected.advisoryNotice,
    estimatedMicroUnitCostPi: '0.00001',
    swarms: selected.swarms.map((s, idx) => ({
      ...s,
      allocatedAgents: idx === 0 ? clampedScale - perSwarm * 3 : perSwarm,
    })),
  };
}
