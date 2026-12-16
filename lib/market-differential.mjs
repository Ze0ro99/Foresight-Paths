export const PI_MATH_CONSTANT = 3.141592653589793;

/**
 * Computes deterministic differential geometry & pi-harmonic horizon scenarios
 * over an observed live spot quote or explicit sandbox baseline.
 * Never claims unverified fixed GCV values.
 * @param {{
 *   assetId?: string,
 *   spotPrice?: number | null,
 *   priceSourceStatus?: string,
 *   change24hPct?: number,
 *   shockMagnitudePct?: number,
 *   horizonHours?: number,
 *   locale?: string,
 * }} opts
 */
export function computeDifferentialMarketScenario({
  assetId = 'gold',
  spotPrice = null,
  priceSourceStatus = 'unavailable',
  change24hPct = 0,
  shockMagnitudePct = 15,
  horizonHours = 72,
  locale = 'ar',
}) {
  const numericSpot = typeof spotPrice === 'number' && Number.isFinite(spotPrice) && spotPrice > 0 ? spotPrice : null;
  const safeShock = Math.max(1, Math.min(80, Number(shockMagnitudePct) || 15));
  const safeHours = Math.max(1, Math.min(720, Number(horizonHours) || 72));
  const safeDelta24 = Number.isFinite(Number(change24hPct)) ? Number(change24hPct) : 0;

  // Differential curvature kappa driven by velocity + shock intensity normalized against pi
  const angularFreq = (2 * PI_MATH_CONSTANT) / Math.max(12, safeHours);
  const volatilityRate = Math.min(0.95, Math.abs(safeDelta24) / 25 + safeShock / 100);
  const curvatureKappa = Number(((volatilityRate * PI_MATH_CONSTANT) / (1 + angularFreq)).toFixed(4));

  // Time-to-inflection window in hours
  const inflectionHours = Math.max(
    2,
    Math.round((safeHours / PI_MATH_CONSTANT) * (1 - Math.min(0.65, volatilityRate * 0.45)))
  );

  // Probabilities normalized to 100%
  const rawStress = Math.round(30 + volatilityRate * 42);
  const rawBreakout = Math.round(25 + Math.max(0, safeDelta24) * 1.4);
  const rawConsolidation = Math.max(10, 100 - Math.min(85, rawStress + rawBreakout));
  const sum = rawStress + rawBreakout + rawConsolidation;

  const crashRiskPct = Math.round((rawStress / sum) * 100);
  const rallyChancePct = Math.round((rawBreakout / sum) * 100);
  const rangeHoldPct = Math.max(0, 100 - crashRiskPct - rallyChancePct);

  const upperBand = numericSpot ? Number((numericSpot * (1 + (safeShock / 100) * 0.72)).toFixed(2)) : null;
  const lowerBand = numericSpot ? Number((numericSpot * (1 - (safeShock / 100) * 0.85)).toFixed(2)) : null;

  const summary =
    locale === 'ar'
      ? numericSpot
        ? `انحناء التقلب التفاضلي κ=${curvatureKappa}: نافذة التحول المرجحة خلال ~${inflectionHours} ساعة؛ احتمال الهبوط الحاد ${crashRiskPct}% مقابل احتمال الصعود ${rallyChancePct}%.`
        : `لا يوجد سعر فوري حي متاح لهذا الأصل حالياً؛ تم احتساب مؤشر الانحناء والزمن النسبي فقط (κ=${curvatureKappa}، نافذة التحول ~${inflectionHours} ساعة).`
      : numericSpot
        ? `Differential curvature κ=${curvatureKappa}: projected inflection window ~${inflectionHours}h; drawdown pressure ${crashRiskPct}% vs upside breakout ${rallyChancePct}%.`
        : `Live spot price unavailable for this feed; relative curvature κ=${curvatureKappa} and ~${inflectionHours}h inflection window computed without fabricating spot prices.`;

  return {
    assetId,
    spotPrice: numericSpot,
    priceSourceStatus,
    change24hPct: Number(safeDelta24.toFixed(2)),
    horizonHours: safeHours,
    inflectionWindowHours: inflectionHours,
    curvatureKappa,
    piHarmonicPhase: Number((Math.sin(angularFreq * inflectionHours) * PI_MATH_CONSTANT).toFixed(4)),
    probabilities: {
      crashRiskPct,
      rallyChancePct,
      rangeHoldPct,
    },
    projectedBands: {
      upperBand,
      lowerBand,
    },
    summary,
  };
}

/**
 * Deterministic financial, tax, payroll, inventory & project viability analyzer
 * paired with live global shock stress-testing and protective agent recommendation.
 */
export function computeBusinessAndProjectScenario({
  specialization = 'business_accounting',
  monthlyRevenue = 50000,
  payrollGross = 15000,
  deductionRatePct = 8,
  taxRatePct = 15,
  inventoryCost = 12000,
  operatingExpenses = 6000,
  globalShockPct = 18,
  ideaTitle = '',
  locale = 'ar',
}) {
  const rev = Math.max(0, Number(monthlyRevenue) || 0);
  const payroll = Math.max(0, Number(payrollGross) || 0);
  const dedPct = Math.max(0, Math.min(60, Number(deductionRatePct) || 0));
  const taxPct = Math.max(0, Math.min(60, Number(taxRatePct) || 0));
  const inv = Math.max(0, Number(inventoryCost) || 0);
  const opex = Math.max(0, Number(operatingExpenses) || 0);
  const shockPct = Math.max(0, Math.min(75, Number(globalShockPct) || 0));

  const payrollDeductions = Number(((payroll * dedPct) / 100).toFixed(2));
  const netPayrollOutflow = Number((payroll - payrollDeductions).toFixed(2));
  const totalCostsBeforeTax = Number((netPayrollOutflow + inv + opex).toFixed(2));
  const grossOperatingProfit = Number((rev - totalCostsBeforeTax).toFixed(2));
  const estimatedTax = grossOperatingProfit > 0 ? Number(((grossOperatingProfit * taxPct) / 100).toFixed(2)) : 0;
  const netProfitAfterTax = Number((grossOperatingProfit - estimatedTax).toFixed(2));
  const profitMarginPct = rev > 0 ? Number(((netProfitAfterTax / rev) * 100).toFixed(2)) : 0;

  // Global shock stress test: models sudden supply/demand contraction using shockPct
  const stressedRevenue = Number((rev * (1 - (shockPct * 0.65) / 100)).toFixed(2));
  const stressedInventoryCost = Number((inv * (1 + (shockPct * 0.4) / 100)).toFixed(2));
  const stressedGross = Number((stressedRevenue - (netPayrollOutflow + stressedInventoryCost + opex)).toFixed(2));
  const stressedTax = stressedGross > 0 ? Number(((stressedGross * taxPct) / 100).toFixed(2)) : 0;
  const stressedNetProfit = Number((stressedGross - stressedTax).toFixed(2));

  const viabilityStatus =
    stressedNetProfit > 0 && profitMarginPct >= 12
      ? 'resilient'
      : netProfitAfterTax > 0
        ? 'moderate_exposure'
        : 'high_loss_risk';

  const ar = locale === 'ar';
  const projectName = String(ideaTitle || '').trim() || (ar ? 'خطة المشروع الحالية' : 'Current Project Plan');

  const recommendations =
    viabilityStatus === 'resilient'
      ? [
          ar
            ? `مشروع "${projectName}" يحقق هامش ربح صافي ${profitMarginPct}% ويصمد أمام صدمة عالمية بنسبة ${shockPct}%.`
            : `"${projectName}" maintains a ${profitMarginPct}% net margin and stays profitable under a ${shockPct}% global shock.`,
          ar
            ? 'فعّل اشتراك مراقبة المخزون والأسواق بـ 0.05 Pi لحماية سلاسل التوريد وتكاليف الشحن تلقائياً.'
            : 'Activate a 0.05 Pi supply & price-hedge subscription to monitor shipping and inventory shocks.',
        ]
      : viabilityStatus === 'moderate_exposure'
        ? [
            ar
              ? `تنبيه: صافي الربح يتحول إلى ${stressedNetProfit} عند حدوث اضطراب عالمي بنسبة ${shockPct}%؛ يُنصح بتثبيت 20% احتياطي سيولة.`
              : `Advisory: Net profit shifts to ${stressedNetProfit} under a ${shockPct}% shock; ring-fence a 20% liquidity buffer.`,
            ar
              ? 'استخدم وكيل تحسين الضرائب والخصومات وأتمتة الفواتير لتقليل المصروفات التشغيلية بنسبة 8-12%.'
              : 'Deploy automated payroll/tax & supplier optimization agents to trim operating overhead by 8-12%.',
          ]
        : [
            ar
              ? `خطر خسارة مرتفع (${netProfitAfterTax}): التكاليف والرواتب والمخزون تتجاوز الإيراد المتوقع — أعد هيكلة التسعير أو خفّض تكلفة الجرد قبل الإطلاق.`
              : `High loss exposure (${netProfitAfterTax}): combined costs exceed revenue — restructure pricing or trim inventory burn before launch.`,
            ar
              ? 'أنشئ وكيل إنذار مبكر مخصص للسيولة والضرائب وعقود الموردين قبل الالتزام المالي.'
              : 'Create a custom cashflow, tax-reserve, and supplier-hedge agent before committing capital.',
          ];

  const suggestedAgentPack =
    specialization === 'cyber_security'
      ? { slug: 'sentinel-cisa-guard', pricePi: '0.0001', kind: 'mcp_agent' }
      : specialization === 'trader'
        ? { slug: 'macro-differential-shield', pricePi: '0.005', kind: 'subscription_pack' }
        : specialization === 'developer'
          ? { slug: 'pios-dev-ops-autopilot', pricePi: '0.0005', kind: 'pirc2_contract' }
          : { slug: 'treasury-tax-payroll-guard', pricePi: '0.001', kind: 'subscription_pack' };

  return {
    specialization,
    projectName,
    financials: {
      monthlyRevenue: rev,
      payrollGross: payroll,
      payrollDeductions,
      netPayrollOutflow,
      inventoryCost: inv,
      operatingExpenses: opex,
      grossOperatingProfit,
      estimatedTax,
      netProfitAfterTax,
      profitMarginPct,
    },
    stressTest: {
      globalShockPct: shockPct,
      stressedRevenue,
      stressedInventoryCost,
      stressedNetProfit,
    },
    viabilityStatus,
    recommendations,
    suggestedAgentPack,
  };
}
