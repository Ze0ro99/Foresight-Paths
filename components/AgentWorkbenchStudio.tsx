'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Cpu,
  ShieldAlert,
  TrendingUp,
  Briefcase,
  Play,
  PlusCircle,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { AppLocale } from '@/lib/types';

type WorkbenchSubTab = 'sandbox_run' | 'cyber_defense' | 'markets_diff' | 'business_lab';

interface WorkbenchAsset {
  slug: string;
  kind: 'mcp_agent' | 'pirc2_contract' | 'subscription_pack';
  visibility: 'private' | 'for_rent' | 'votable';
  pricePi: string;
  title: string;
  summary: string;
  origin: string;
  routing: {
    route: string;
    executionMethod: string;
  };
}

interface SandboxRun {
  runId: string;
  executedAtUtc: string;
  title: string;
  kind: string;
  targetContext: string;
  pricePi: string;
  horizonLedger: string | null;
  deliverables: string[];
}

interface CisaItem {
  cveId: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  requiredAction: string;
  knownRansomwareCampaignUse: string;
}

interface DefenseSwarm {
  id: string;
  title: string;
  role: string;
  resultSummary: string;
  allocatedAgents: number;
}

interface MarketQuote {
  id: 'gold' | 'oil' | 'btc' | 'eth';
  symbol: string;
  spotUsd: number | null;
  change24hPct: number | null;
  status: 'connected' | 'source_unavailable';
}

interface MarketScenarioResult {
  assetId: string;
  spotPrice: number | null;
  priceSourceStatus: string;
  inflectionWindowHours: number;
  curvatureKappa: number;
  probabilities: { crashRiskPct: number; rallyChancePct: number; rangeHoldPct: number };
  projectedBands: { upperBand: number | null; lowerBand: number | null };
  summary: string;
}

interface BusinessScenarioResult {
  projectName: string;
  financials: {
    netPayrollOutflow: number;
    payrollDeductions: number;
    estimatedTax: number;
    netProfitAfterTax: number;
    profitMarginPct: number;
  };
  stressTest: {
    globalShockPct: number;
    stressedRevenue: number;
    stressedInventoryCost: number;
    stressedNetProfit: number;
  };
  viabilityStatus: string;
  recommendations: string[];
  suggestedAgentPack: { slug: string; pricePi: string; kind: string };
}

const WORKBENCH_COPY: Record<
  AppLocale,
  {
    title: string;
    subtitle: string;
    subTabs: Record<WorkbenchSubTab, string>;
    selectAssetLabel: string;
    targetContextLabel: string;
    targetContextPh: string;
    aiToggleLabel: string;
    runNowBtn: string;
    runningBtn: string;
    createHeading: string;
    createTitlePh: string;
    createSummaryPh: string;
    createPriceLabel: string;
    createKindLabel: string;
    createVisLabel: string;
    createBtn: string;
    kindLabels: Record<'mcp_agent' | 'pirc2_contract' | 'subscription_pack', string>;
    visLabels: Record<'private' | 'for_rent' | 'votable', string>;
    routeHuman: Record<string, string>;
    recentRunsHeading: string;
    cyberTargetLabel: string;
    cyberTargetPh: string;
    cyberDomainLabel: string;
    cyberDomains: Record<'bank' | 'exchange' | 'cloud_api', string>;
    cyberVectorLabel: string;
    cyberVectors: Record<'ai_ransomware' | 'api_hijack' | 'zero_day_cve', string>;
    cyberScaleLabel: string;
    launchDefenseBtn: string;
    cisaHeading: string;
    cisaFilterPh: string;
    cisaFilterBtn: string;
    cisaUnavailable: string;
    marketAssetLabel: string;
    marketAssets: Record<'gold' | 'oil' | 'btc' | 'eth', string>;
    sourceUnavailableShort: string;
    marketShockLabel: string;
    marketHorizonLabel: string;
    marketBaselineLabel: string;
    runMarketBtn: string;
    crashRisk: string;
    rallyChance: string;
    rangeHold: string;
    inflectionWin: string;
    bizSpecLabel: string;
    bizSpecs: Record<string, string>;
    bizIdeaLabel: string;
    bizRevenueLabel: string;
    bizPayrollLabel: string;
    bizDedLabel: string;
    bizTaxLabel: string;
    bizInvLabel: string;
    bizOpexLabel: string;
    bizShockLabel: string;
    runBizBtn: string;
    makeAgentFromIdeaBtn: string;
    netPayroll: string;
    estTax: string;
    netProfit: string;
    stressedProfit: string;
  }
> = {
  ar: {
    title: 'مركز التشغيل التفاعلي للوكلاء والعقود والدفاع والأسواق (Pi Testnet)',
    subtitle: 'اختبر الوكلاء والعقود والاشتراكات مباشرة على شبكة الاختبار، أنشئ قدرات مخصصة لمشروعك، فعّل الحماية السيبرانية الفورية، واحسب سيناريوهات الأسواق والمشاريع.',
    subTabs: {
      sandbox_run: 'تشغيل وإنشاء الوكلاء والعقود',
      cyber_defense: 'الدفاع السيبراني و CISA',
      markets_diff: 'الأسواق (ذهب / نفط / كريبتو)',
      business_lab: 'المشاريع والرواتب والضرائب',
    },
    selectAssetLabel: 'اختر الوكيل أو العقد الذكي أو الاشتراك لتجربته',
    targetContextLabel: 'وصف التطبيق أو الحساب المستهدف بالتجربة',
    targetContextPh: 'مثال: متجر إلكتروني متصل بـ Pi أو بوابة دفع مصرفية',
    aiToggleLabel: 'استخدام التوليد الذكي المتقدم (Gemini) في النتيجة',
    runNowBtn: 'تشغيل وتجربة على Testnet الآن',
    runningBtn: 'جارٍ التنفيذ على Testnet…',
    createHeading: 'إنشاء وكيل ذكاء اصطناعي أو عقد ذكي أو اشتراك وقائي جديد',
    createTitlePh: 'اسم الوكيل أو الاشتراك الجديد لمشروعك',
    createSummaryPh: 'صف الوظيفة الوقائية أو التشغيلية التي ينفذها الوكيل لحسابك أو لتطبيقك…',
    createPriceLabel: 'التسعير بـ Pi',
    createKindLabel: 'النوع',
    createVisLabel: 'الإتاحة',
    createBtn: 'إنشاء وإتاحة للتجربة الفورية',
    kindLabels: {
      mcp_agent: 'وكيل ذكاء اصطناعي',
      pirc2_contract: 'عقد ذكي',
      subscription_pack: 'اشتراك وقائي مستمر',
    },
    visLabels: {
      for_rent: 'متاح للاستخدام والتأجير',
      votable: 'مطروح لتصويت المجتمع',
      private: 'خاص بمشروعي فقط',
    },
    routeHuman: {
      direct_onchain: 'تنفيذ مباشر على شبكة الاختبار',
      prepaid_credit_debit: 'خصم فوري من الرصيد المجمّع (بدون رسوم غاز إضافية)',
      prepaid_topup_required: 'يُنصح بشحن باقة 0.1 Pi لتغطية الطلبات الدقيقة',
      x402_batch_voucher: 'تجميع ذكي للطلبات الدقيقة لتخفيض الرسوم',
    },
    recentRunsHeading: 'النتائج التشغيلية المكتملة على Testnet',
    cyberTargetLabel: 'اسم الجهة أو البنك أو التطبيق المتعرض للتهديد',
    cyberTargetPh: 'مثال: مصرف رقمي أو بوابة تجارة إلكترونية',
    cyberDomainLabel: 'فئة الجهة',
    cyberDomains: {
      bank: 'مصرف / تقنية مالية',
      exchange: 'منصة تداول / محفظة',
      cloud_api: 'تطبيق سحابي / واجهة برمجية',
    },
    cyberVectorLabel: 'نمط الهجوم المرصود',
    cyberVectors: {
      ai_ransomware: 'فدية وهجمات وكلاء آلية',
      api_hijack: 'اختراق واجهات ومصادقة',
      zero_day_cve: 'ثغرات حرجة (Zero-Day / CISA)',
    },
    cyberScaleLabel: 'حجم السرب الدفاعي التقديري',
    launchDefenseBtn: 'تفعيل خطة العزل والسرب الدفاعي المضاد',
    cisaHeading: 'ثغرات CISA المستغلة المعروفة (بيانات رسمية مباشرة)',
    cisaFilterPh: 'ابحث برقم CVE أو اسم المنتج…',
    cisaFilterBtn: 'تصفية',
    cisaUnavailable: 'تعذر الوصول إلى مصدر CISA حالياً من بيئة التشغيل دون إنشاء سجلات وهمية.',
    marketAssetLabel: 'الأصل / السلعة',
    marketAssets: {
      gold: 'الذهب (XAU)',
      oil: 'النفط الخام (WTI)',
      btc: 'بيتكوين (BTC)',
      eth: 'إيثريوم (ETH)',
    },
    sourceUnavailableShort: 'المصدر غير متاح حالياً',
    marketShockLabel: 'نسبة الصدمة العالمية (%)',
    marketHorizonLabel: 'أفق التوقع (ساعة)',
    marketBaselineLabel: 'سعر مرجعي للاختبار (اختياري عند تعذر البث)',
    runMarketBtn: 'حساب المسار التفاضلي ونافذة التحول',
    crashRisk: 'احتمال التصحيح / الهبوط',
    rallyChance: 'احتمال الصعود والاختراق',
    rangeHold: 'احتمال التماسك',
    inflectionWin: 'نافذة التحول الزمنية',
    bizSpecLabel: 'التخصص / مجال العمل',
    bizSpecs: {
      business_accounting: 'إدارة الأعمال والمحاسبة والضرائب',
      trader: 'التداول والتحوط للأسواق',
      cyber_security: 'الأمن السيبراني وحماية الأنظمة',
      developer: 'برمجة التطبيقات والوكلاء',
    },
    bizIdeaLabel: 'اسم المشروع أو الفكرة الاستثمارية',
    bizRevenueLabel: 'الإيراد الشهري المتوقع',
    bizPayrollLabel: 'إجمالي الرواتب',
    bizDedLabel: 'نسبة الخصومات (%)',
    bizTaxLabel: 'نسبة الضريبة (%)',
    bizInvLabel: 'تكلفة المخزون والجرد',
    bizOpexLabel: 'المصروفات التشغيلية',
    bizShockLabel: 'شدة التقلب العالمي (%)',
    runBizBtn: 'تحليل الأرباح والضرائب وصمود الفكرة',
    makeAgentFromIdeaBtn: 'إنشاء وكيل وقائي مخصص لهذه الفكرة الآن',
    netPayroll: 'صافي الرواتب بعد الخصم',
    estTax: 'الضريبة المقدرة',
    netProfit: 'صافي الربح المتوقع',
    stressedProfit: 'صافي الربح تحت الصدمة العالمية',
  },
  en: {
    title: 'Interactive Testnet Workbench: Agents, Smart Contracts, Defense & Markets',
    subtitle: 'Invoke AI agents, smart contracts, and proactive subscriptions on Pi Testnet, create custom capabilities, orchestrate enterprise containment, and model market & business scenarios.',
    subTabs: {
      sandbox_run: 'Run & Create Agents / Contracts',
      cyber_defense: 'Cyber Defense & CISA KEV',
      markets_diff: 'Markets (Gold / Oil / Crypto)',
      business_lab: 'Business, Tax, Payroll & PnL',
    },
    selectAssetLabel: 'Select an AI Agent, Smart Contract, or Subscription to Test',
    targetContextLabel: 'Target App, Account, or Project Context',
    targetContextPh: 'e.g., Pi commerce storefront or digital banking API',
    aiToggleLabel: 'Enable advanced Gemini synthesis in output',
    runNowBtn: 'Invoke on Pi Testnet Now',
    runningBtn: 'Executing on Testnet…',
    createHeading: 'Create a New Proactive Agent, Smart Contract, or Subscription',
    createTitlePh: 'New agent or subscription name',
    createSummaryPh: 'Describe the defensive or operational capability for your app or project…',
    createPriceLabel: 'Price (Pi)',
    createKindLabel: 'Type',
    createVisLabel: 'Visibility',
    createBtn: 'Create & Ready for Testing',
    kindLabels: {
      mcp_agent: 'AI Agent',
      pirc2_contract: 'Smart Contract',
      subscription_pack: 'Proactive Subscription',
    },
    visLabels: {
      for_rent: 'Available for Rent',
      votable: 'Open for Governance Vote',
      private: 'Private to My Project',
    },
    routeHuman: {
      direct_onchain: 'Direct On-Chain Testnet Settlement',
      prepaid_credit_debit: 'Instant Prepaid Ledger Debit (Zero Extra Gas)',
      prepaid_topup_required: 'Recommended 0.1 Pi Batch Top-Up',
      x402_batch_voucher: 'Smart Micro-Batch Aggregation',
    },
    recentRunsHeading: 'Completed Testnet Execution Outcomes',
    cyberTargetLabel: 'Target Bank, Institution, or App Name',
    cyberTargetPh: 'e.g., Regional Digital Bank or Treasury Gateway',
    cyberDomainLabel: 'Sector Category',
    cyberDomains: {
      bank: 'Bank / FinTech',
      exchange: 'Exchange / Wallet',
      cloud_api: 'Cloud App / API',
    },
    cyberVectorLabel: 'Observed Attack Vector',
    cyberVectors: {
      ai_ransomware: 'AI Ransomware Swarm',
      api_hijack: 'API / Auth Hijack',
      zero_day_cve: 'Zero-Day / CISA CVE',
    },
    cyberScaleLabel: 'Defense Swarm Allocation',
    launchDefenseBtn: 'Activate 4-Swarm Containment Playbook',
    cisaHeading: 'Live CISA Known Exploited Vulnerabilities Catalog',
    cisaFilterPh: 'Filter by CVE ID, vendor, or product…',
    cisaFilterBtn: 'Filter',
    cisaUnavailable: 'Live CISA feed is currently unreachable from this host without fabricating records.',
    marketAssetLabel: 'Asset / Commodity',
    marketAssets: {
      gold: 'Gold (XAU)',
      oil: 'WTI Crude Oil',
      btc: 'Bitcoin (BTC)',
      eth: 'Ethereum (ETH)',
    },
    sourceUnavailableShort: 'Source unavailable',
    marketShockLabel: 'Global Shock Stress (%)',
    marketHorizonLabel: 'Horizon (Hours)',
    marketBaselineLabel: 'Sandbox Test Baseline (optional when live quote unavailable)',
    runMarketBtn: 'Compute Differential Trajectory & Inflection Window',
    crashRisk: 'Drawdown Risk',
    rallyChance: 'Breakout Probability',
    rangeHold: 'Consolidation',
    inflectionWin: 'Inflection Window',
    bizSpecLabel: 'Specialization',
    bizSpecs: {
      business_accounting: 'Business, Accounting & Tax',
      trader: 'Markets & Hedging',
      cyber_security: 'Cybersecurity & Containment',
      developer: 'App & Agent Engineering',
    },
    bizIdeaLabel: 'Project or Venture Name',
    bizRevenueLabel: 'Monthly Revenue',
    bizPayrollLabel: 'Gross Payroll',
    bizDedLabel: 'Deductions (%)',
    bizTaxLabel: 'Tax Rate (%)',
    bizInvLabel: 'Inventory Cost',
    bizOpexLabel: 'Operating Expenses',
    bizShockLabel: 'Global Volatility Shock (%)',
    runBizBtn: 'Compute Payroll, Tax, Inventory & Stress Viability',
    makeAgentFromIdeaBtn: 'Create Custom Protective Agent for This Plan',
    netPayroll: 'Net Payroll Outflow',
    estTax: 'Estimated Tax',
    netProfit: 'Projected Net Profit',
    stressedProfit: 'Profit Under Global Shock',
  },
  fr: {
    title: 'Atelier Testnet Interactif : Agents, Contrats, Défense & Marchés',
    subtitle: 'Testez agents IA, contrats intelligents et abonnements sur Pi Testnet, créez vos propres outils et modélisez risques cyber, marchés et projets.',
    subTabs: {
      sandbox_run: 'Agents & Contrats Testnet',
      cyber_defense: 'Cyberdéfense & CISA KEV',
      markets_diff: 'Marchés (Or / Pétrole / Crypto)',
      business_lab: 'Projets, Paie, Impôts & Stocks',
    },
    selectAssetLabel: 'Choisissez un agent, contrat ou abonnement à tester',
    targetContextLabel: 'Contexte de votre application ou compte',
    targetContextPh: 'ex. Boutique Pi ou portail bancaire',
    aiToggleLabel: 'Synthèse avancée via Gemini',
    runNowBtn: 'Exécuter sur Testnet',
    runningBtn: 'Exécution Testnet…',
    createHeading: 'Créer un nouvel agent, contrat ou abonnement préventif',
    createTitlePh: 'Nom de l’agent ou abonnement',
    createSummaryPh: 'Décrivez la fonction de protection ou d’automatisation…',
    createPriceLabel: 'Prix (Pi)',
    createKindLabel: 'Type',
    createVisLabel: 'Visibilité',
    createBtn: 'Créer et tester',
    kindLabels: {
      mcp_agent: 'Agent IA',
      pirc2_contract: 'Contrat Intelligent',
      subscription_pack: 'Abonnement Préventif',
    },
    visLabels: {
      for_rent: 'Disponible à la location',
      votable: 'Soumis au vote',
      private: 'Privé pour mon projet',
    },
    routeHuman: {
      direct_onchain: 'Règlement direct sur Testnet',
      prepaid_credit_debit: 'Débit instantané prépayé (sans frais extra)',
      prepaid_topup_required: 'Recharge recommandée 0,1 Pi',
      x402_batch_voucher: 'Regroupement intelligent de micro-frais',
    },
    recentRunsHeading: 'Résultats d’exécution sur Testnet',
    cyberTargetLabel: 'Banque, institution ou application ciblée',
    cyberTargetPh: 'ex. Banque Numérique Régionale',
    cyberDomainLabel: 'Secteur',
    cyberDomains: {
      bank: 'Banque / FinTech',
      exchange: 'Plateforme / Portefeuille',
      cloud_api: 'Application Cloud / API',
    },
    cyberVectorLabel: 'Vecteur d’attaque',
    cyberVectors: {
      ai_ransomware: 'Rançongiciel IA',
      api_hijack: 'Détournement API / Auth',
      zero_day_cve: 'Faille Zero-Day / CISA',
    },
    cyberScaleLabel: 'Taille de l’essaim défensif',
    launchDefenseBtn: 'Activer le plan de confinement 4 essaims',
    cisaHeading: 'Vulnérabilités CISA KEV en direct',
    cisaFilterPh: 'Filtrer par CVE ou produit…',
    cisaFilterBtn: 'Filtrer',
    cisaUnavailable: 'Flux CISA indisponible depuis cet hôte sans données fictives.',
    marketAssetLabel: 'Actif',
    marketAssets: {
      gold: 'Or (XAU)',
      oil: 'Pétrole brut (WTI)',
      btc: 'Bitcoin (BTC)',
      eth: 'Ethereum (ETH)',
    },
    sourceUnavailableShort: 'Source indisponible',
    marketShockLabel: 'Choc global (%)',
    marketHorizonLabel: 'Horizon (h)',
    marketBaselineLabel: 'Référence de test (si flux absent)',
    runMarketBtn: 'Calculer fenêtre différentielle',
    crashRisk: 'Risque de baisse',
    rallyChance: 'Hausse potentielle',
    rangeHold: 'Consolidation',
    inflectionWin: 'Fenêtre d’inflexion',
    bizSpecLabel: 'Spécialité',
    bizSpecs: {
      business_accounting: 'Gestion & Fiscalité',
      trader: 'Marchés & Couverture',
      cyber_security: 'Cybersécurité',
      developer: 'Développement Apps',
    },
    bizIdeaLabel: 'Nom du projet',
    bizRevenueLabel: 'Revenu mensuel',
    bizPayrollLabel: 'Masse salariale',
    bizDedLabel: 'Retenues (%)',
    bizTaxLabel: 'Impôt (%)',
    bizInvLabel: 'Coût des stocks',
    bizOpexLabel: 'Frais opérationnels',
    bizShockLabel: 'Choc mondial (%)',
    runBizBtn: 'Calculer rentabilité & résilience',
    makeAgentFromIdeaBtn: 'Créer un agent protecteur pour ce projet',
    netPayroll: 'Paie nette',
    estTax: 'Impôt estimé',
    netProfit: 'Bénéfice net',
    stressedProfit: 'Bénéfice sous choc',
  },
  id: {
    title: 'Meja Kerja Testnet Interaktif: Agen, Kontrak, Pertahanan & Pasar',
    subtitle: 'Uji agen AI, kontrak pintar, dan langganan di Pi Testnet, buat agen kustom untuk proyek Anda, kelola respons siber, dan hitung proyeksi pasar serta keuangan.',
    subTabs: {
      sandbox_run: 'Jalankan & Buat Agen',
      cyber_defense: 'Pertahanan Siber & CISA',
      markets_diff: 'Pasar (Emas / Minyak / Kripto)',
      business_lab: 'Proyek, Pajak, Gaji & Laba',
    },
    selectAssetLabel: 'Pilih Agen, Kontrak Pintar, atau Langganan',
    targetContextLabel: 'Konteks Aplikasi atau Akun Target',
    targetContextPh: 'mis. Aplikasi dagang Pi atau gateway bank',
    aiToggleLabel: 'Gunakan sintesis Gemini lanjutan',
    runNowBtn: 'Jalankan di Testnet Sekarang',
    runningBtn: 'Menjalankan di Testnet…',
    createHeading: 'Buat Agen AI, Kontrak Pintar, atau Langganan Baru',
    createTitlePh: 'Nama agen atau langganan baru',
    createSummaryPh: 'Jelaskan fungsi perlindungan atau otomatisasi…',
    createPriceLabel: 'Harga (Pi)',
    createKindLabel: 'Jenis',
    createVisLabel: 'Visibilitas',
    createBtn: 'Buat & Siap Diuji',
    kindLabels: {
      mcp_agent: 'Agen AI',
      pirc2_contract: 'Kontrak Pintar',
      subscription_pack: 'Langganan Proaktif',
    },
    visLabels: {
      for_rent: 'Tersedia Disewa',
      votable: 'Terbuka untuk Voting',
      private: 'Privat untuk Proyek Saya',
    },
    routeHuman: {
      direct_onchain: 'Penyelesaian Langsung Testnet',
      prepaid_credit_debit: 'Debit Saldo Prabayar Instan',
      prepaid_topup_required: 'Disarankan Isi Ulang 0.1 Pi',
      x402_batch_voucher: 'Penggabungan Biaya Mikro Cerdas',
    },
    recentRunsHeading: 'Hasil Eksekusi Testnet Terbaru',
    cyberTargetLabel: 'Nama Bank, Lembaga, atau Aplikasi',
    cyberTargetPh: 'mis. Bank Digital Nasional',
    cyberDomainLabel: 'Kategori Sektor',
    cyberDomains: {
      bank: 'Bank / FinTech',
      exchange: 'Bursa / Dompet',
      cloud_api: 'Aplikasi Cloud / API',
    },
    cyberVectorLabel: 'Vektor Serangan',
    cyberVectors: {
      ai_ransomware: 'Ransomware AI Otomatis',
      api_hijack: 'Pembajakan API / Autentikasi',
      zero_day_cve: 'Celah Zero-Day / CISA',
    },
    cyberScaleLabel: 'Skala Kawanan Pertahanan',
    launchDefenseBtn: 'Aktifkan Rencana Isolasi 4-Kawanan',
    cisaHeading: 'Katalog Kerentanan CISA KEV Langsung',
    cisaFilterPh: 'Cari CVE atau produk…',
    cisaFilterBtn: 'Saring',
    cisaUnavailable: 'Umpan CISA tidak terjangkau saat ini tanpa membuat data palsu.',
    marketAssetLabel: 'Aset',
    marketAssets: {
      gold: 'Emas (XAU)',
      oil: 'Minyak Mentah (WTI)',
      btc: 'Bitcoin (BTC)',
      eth: 'Ethereum (ETH)',
    },
    sourceUnavailableShort: 'Sumber tidak tersedia',
    marketShockLabel: 'Guncangan Global (%)',
    marketHorizonLabel: 'Horison (Jam)',
    marketBaselineLabel: 'Harga Uji (opsional jika live tidak tersedia)',
    runMarketBtn: 'Hitung Skenario Diferensial',
    crashRisk: 'Risiko Penurunan',
    rallyChance: 'Peluang Kenaikan',
    rangeHold: 'Konsolidasi',
    inflectionWin: 'Jendela Perubahan',
    bizSpecLabel: 'Spesialisasi',
    bizSpecs: {
      business_accounting: 'Bisnis, Akuntansi & Pajak',
      trader: 'Perdagangan & Lindung Nilai',
      cyber_security: 'Keamanan Siber',
      developer: 'Pengembang Aplikasi',
    },
    bizIdeaLabel: 'Nama Proyek / Ide Usaha',
    bizRevenueLabel: 'Pendapatan Bulanan',
    bizPayrollLabel: 'Total Gaji Kotor',
    bizDedLabel: 'Potongan (%)',
    bizTaxLabel: 'Tarif Pajak (%)',
    bizInvLabel: 'Biaya Inventaris',
    bizOpexLabel: 'Biaya Operasional',
    bizShockLabel: 'Guncangan Pasar (%)',
    runBizBtn: 'Analisis Laba, Pajak & Ketahanan Proyek',
    makeAgentFromIdeaBtn: 'Buat Agen Pelindung untuk Rencana Ini',
    netPayroll: 'Gaji Bersih',
    estTax: 'Estimasi Pajak',
    netProfit: 'Laba Bersih Proyeksi',
    stressedProfit: 'Laba Saat Guncangan Global',
  },
  vi: {
    title: 'Trung Tâm Thực Hành Testnet: Tác Nhân, Hợp Đồng, Phòng Thủ & Thị Trường',
    subtitle: 'Chạy thử tác nhân AI, hợp đồng thông minh và gói thuê bao trên Pi Testnet, tạo công cụ tùy chỉnh, điều phối phòng vệ mạng và tính toán kịch bản kinh doanh.',
    subTabs: {
      sandbox_run: 'Chạy & Tạo Tác Nhân',
      cyber_defense: 'Phòng Thủ Mạng & CISA',
      markets_diff: 'Thị Trường (Vàng / Dầu / Crypto)',
      business_lab: 'Dự Án, Thuế, Lương & Lãi Lỗ',
    },
    selectAssetLabel: 'Chọn Tác Nhân, Hợp Đồng Thông Minh hoặc Thuê Bao',
    targetContextLabel: 'Ngữ Cảnh Ứng Dụng hoặc Tài Khoản Mục Tiêu',
    targetContextPh: 'vd. Cổng thanh toán Pi hoặc ngân hàng số',
    aiToggleLabel: 'Bật tổng hợp chuyên sâu bằng Gemini',
    runNowBtn: 'Chạy Thử Trên Testnet Ngay',
    runningBtn: 'Đang Chạy Trên Testnet…',
    createHeading: 'Tạo Tác Nhân AI, Hợp Đồng Thông Minh hoặc Thuê Bao Mới',
    createTitlePh: 'Tên tác nhân hoặc thuê bao mới',
    createSummaryPh: 'Mô tả chức năng bảo vệ hoặc tự động hóa cho dự án của bạn…',
    createPriceLabel: 'Giá (Pi)',
    createKindLabel: 'Loại',
    createVisLabel: 'Hiển Thị',
    createBtn: 'Tạo & Sẵn Sàng Thử Nghiệm',
    kindLabels: {
      mcp_agent: 'Tác Nhân AI',
      pirc2_contract: 'Hợp Đồng Thông Minh',
      subscription_pack: 'Thuê Bao Chủ Động',
    },
    visLabels: {
      for_rent: 'Cho Thuê Sử Dụng',
      votable: 'Đưa Ra Bỏ Phiếu',
      private: 'Riêng Cho Dự Án Của Tôi',
    },
    routeHuman: {
      direct_onchain: 'Quyết toán trực tiếp trên Testnet',
      prepaid_credit_debit: 'Trừ trực tiếp số dư trả trước (không tốn thêm phí)',
      prepaid_topup_required: 'Khuyến nghị nạp gói 0,1 Pi',
      x402_batch_voucher: 'Gộp lô thông minh cho vi giao dịch',
    },
    recentRunsHeading: 'Kết Quả Vận Hành Testnet Gần Đây',
    cyberTargetLabel: 'Tên Ngân Hàng, Tổ Chức hoặc Ứng Dụng',
    cyberTargetPh: 'vd. Ngân Hàng Số Khu Vực',
    cyberDomainLabel: 'Lĩnh Vực',
    cyberDomains: {
      bank: 'Ngân hàng / Tài chính',
      exchange: 'Sàn / Ví điện tử',
      cloud_api: 'Ứng dụng Đám mây / API',
    },
    cyberVectorLabel: 'Hướng Tấn Công',
    cyberVectors: {
      ai_ransomware: 'Mã Độc AI Tự Động',
      api_hijack: 'Chiếm Quyền API / Xác Thực',
      zero_day_cve: 'Lỗ Hổng Zero-Day / CISA',
    },
    cyberScaleLabel: 'Quy Mô Bầy Phòng Thủ',
    launchDefenseBtn: 'Kích Hoạt Kế Hoạch Cô Lập 4 Nhánh',
    cisaHeading: 'Danh Mục Lỗ Hổng Đang Bị Khai Thác CISA KEV',
    cisaFilterPh: 'Tìm theo mã CVE hoặc sản phẩm…',
    cisaFilterBtn: 'Lọc',
    cisaUnavailable: 'Không thể kết nối nguồn CISA lúc này và hệ thống không tạo dữ liệu giả.',
    marketAssetLabel: 'Tài Sản',
    marketAssets: {
      gold: 'Vàng (XAU)',
      oil: 'Dầu Thô (WTI)',
      btc: 'Bitcoin (BTC)',
      eth: 'Ethereum (ETH)',
    },
    sourceUnavailableShort: 'Nguồn tạm gián đoạn',
    marketShockLabel: 'Biến Động Toàn Cầu (%)',
    marketHorizonLabel: 'Khung Thời Gian (Giờ)',
    marketBaselineLabel: 'Giá Tham Chiếu Thử Nghiệm (tùy chọn)',
    runMarketBtn: 'Tính Toán Kịch Bản Vi Phân',
    crashRisk: 'Rủi Ro Giảm Sâu',
    rallyChance: 'Cơ Hội Bứt Phá',
    rangeHold: 'Đi Ngang Tích Lũy',
    inflectionWin: 'Cửa Sổ Đảo Chiều',
    bizSpecLabel: 'Chuyên Ngành',
    bizSpecs: {
      business_accounting: 'Kinh Doanh, Kế Toán & Thuế',
      trader: 'Giao Dịch & Phòng Ngừa Rủi Ro',
      cyber_security: 'An Ninh Mạng',
      developer: 'Lập Trình Ứng Dụng',
    },
    bizIdeaLabel: 'Tên Dự Án / Ý Tưởng',
    bizRevenueLabel: 'Doanh Thu Tháng',
    bizPayrollLabel: 'Tổng Quỹ Lương',
    bizDedLabel: 'Khấu Trừ (%)',
    bizTaxLabel: 'Thuế Suất (%)',
    bizInvLabel: 'Chi Phí Tồn Kho',
    bizOpexLabel: 'Chi Phí Vận Hành',
    bizShockLabel: 'Cú Sốc Thị Trường (%)',
    runBizBtn: 'Phân Tích Lợi Nhuận, Thuế & Sức Chống Chịu',
    makeAgentFromIdeaBtn: 'Tạo Tác Nhân Bảo Vệ Cho Ý Tưởng Này',
    netPayroll: 'Lương Thực Trả',
    estTax: 'Thuế Ước Tính',
    netProfit: 'Lợi Nhuận Ròng',
    stressedProfit: 'Lợi Nhuận Khi Có Sốc Toàn Cầu',
  },
};

export default function AgentWorkbenchStudio({
  locale,
  initialSlug,
}: {
  locale: AppLocale;
  initialSlug?: string | null;
}) {
  const copy = WORKBENCH_COPY[locale];
  const [subTab, setSubTab] = useState<WorkbenchSubTab>('sandbox_run');

  // Workbench Assets & Sandbox Invocation
  const [assets, setAssets] = useState<WorkbenchAsset[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>(initialSlug || '');
  const [targetContext, setTargetContext] = useState('');
  const [useAiGemini, setUseAiGemini] = useState(false);
  const [runs, setRuns] = useState<SandboxRun[]>([]);
  const [runningSandbox, setRunningSandbox] = useState(false);
  const [sandboxMsg, setSandboxMsg] = useState('');

  // Create custom capability
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newPricePi, setNewPricePi] = useState('0.0001');
  const [newKind, setNewKind] = useState<'mcp_agent' | 'pirc2_contract' | 'subscription_pack'>('mcp_agent');
  const [newVis, setNewVis] = useState<'private' | 'for_rent' | 'votable'>('for_rent');
  const [creating, setCreating] = useState(false);

  // Cyber Defense & CISA KEV
  const [cisaItems, setCisaItems] = useState<CisaItem[]>([]);
  const [cisaStatus, setCisaStatus] = useState('loading');
  const [cisaTotal, setCisaTotal] = useState(0);
  const [cisaFilter, setCisaFilter] = useState('');
  const [cyberTarget, setCyberTarget] = useState('');
  const [cyberDomain, setCyberDomain] = useState('bank');
  const [cyberVector, setCyberVector] = useState('ai_ransomware');
  const [cyberScale, setCyberScale] = useState(400);
  const [missionResult, setMissionResult] = useState<{
    targetEntity: string;
    totalAllocatedMicroAgents: number;
    advisoryBoundaryNote: string;
    matchedCveAdvisories: string[];
    swarms: DefenseSwarm[];
  } | null>(null);
  const [cyberBusy, setCyberBusy] = useState(false);

  // Markets Differential
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [marketAsset, setMarketAsset] = useState<'gold' | 'oil' | 'btc' | 'eth'>('gold');
  const [shockPct, setShockPct] = useState(18);
  const [horizonHrs, setHorizonHrs] = useState(72);
  const [testBaseline, setTestBaseline] = useState('2650');
  const [marketScenario, setMarketScenario] = useState<MarketScenarioResult | null>(null);
  const [marketBusy, setMarketBusy] = useState(false);

  // Business & Project Viability
  const [bizSpec, setBizSpec] = useState('business_accounting');
  const [bizIdea, setBizIdea] = useState('');
  const [bizRev, setBizRev] = useState(55000);
  const [bizPayroll, setBizPayroll] = useState(14000);
  const [bizDed, setBizDed] = useState(8);
  const [bizTax, setBizTax] = useState(15);
  const [bizInv, setBizInv] = useState(12000);
  const [bizOpex, setBizOpex] = useState(5000);
  const [bizShock, setBizShock] = useState(18);
  const [bizResult, setBizResult] = useState<BusinessScenarioResult | null>(null);
  const [bizBusy, setBizBusy] = useState(false);

  const loadWorkbench = useCallback(async () => {
    try {
      const res = await fetch(`/api/workbench?locale=${locale}`, { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.assets)) {
        setAssets(data.assets);
        setRuns(Array.isArray(data.recentRuns) ? data.recentRuns : []);
        setSelectedSlug((prev) => prev || initialSlug || data.assets[0]?.slug || '');
      }
    } catch {
      // Keep interactive controls responsive
    }
  }, [initialSlug, locale]);

  const loadCisa = useCallback(async (q = '') => {
    try {
      const res = await fetch(`/api/cyber/cisa-kev?q=${encodeURIComponent(q)}&limit=8`, { cache: 'no-store' });
      const data = await res.json();
      setCisaStatus(data.status || 'source_unavailable');
      setCisaTotal(Number(data.totalCatalogCount) || 0);
      setCisaItems(Array.isArray(data.items) ? data.items : []);
    } catch {
      setCisaStatus('source_unavailable');
    }
  }, []);

  const loadMarkets = useCallback(async () => {
    try {
      const res = await fetch('/api/markets', { cache: 'no-store' });
      const data = await res.json();
      if (Array.isArray(data.quotes)) setQuotes(data.quotes);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadWorkbench();
      void loadCisa('');
      void loadMarkets();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadCisa, loadMarkets, loadWorkbench]);

  const invokeSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunningSandbox(true);
    setSandboxMsg('');
    try {
      const res = await fetch('/api/workbench', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invoke_sandbox',
          locale,
          slug: selectedSlug,
          targetContext: targetContext.trim() || undefined,
          useAiGemini,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.executed) {
        setSandboxMsg(data.error || 'Execution failed.');
        return;
      }
      setRuns((prev) => [data.run, ...prev.slice(0, 11)]);
      setSandboxMsg(data.run?.deliverables?.[0] || '');
    } catch {
      setSandboxMsg('Network error during Testnet invocation.');
    } finally {
      setRunningSandbox(false);
    }
  };

  const createCustomAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setSandboxMsg('');
    try {
      const res = await fetch('/api/workbench', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_asset',
          locale,
          title: newTitle.trim(),
          summary: newSummary.trim(),
          pricePi: newPricePi.trim(),
          kind: newKind,
          visibility: newVis,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.created) {
        setSandboxMsg(data.error || 'Unable to create asset.');
        return;
      }
      setNewTitle('');
      setNewSummary('');
      await loadWorkbench();
      if (data.asset?.slug) setSelectedSlug(data.asset.slug);
    } finally {
      setCreating(false);
    }
  };

  const launchCyberContainment = async (e: React.FormEvent) => {
    e.preventDefault();
    setCyberBusy(true);
    try {
      const res = await fetch('/api/cyber/cisa-kev', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetEntity: cyberTarget.trim() || (locale === 'ar' ? 'المصرف الرقمي' : 'Digital Bank'),
          domainType: cyberDomain,
          attackVector: cyberVector,
          swarmScale: cyberScale,
          keywordFilter: cisaFilter.trim(),
          locale,
        }),
      });
      const data = await res.json();
      if (res.ok && data.mission) {
        setMissionResult(data.mission);
      }
    } finally {
      setCyberBusy(false);
    }
  };

  const runMarketAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setMarketBusy(true);
    try {
      const res = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'market_differential',
          assetId: marketAsset,
          shockMagnitudePct: shockPct,
          horizonHours: horizonHrs,
          testBaselinePrice: Number(testBaseline) > 0 ? Number(testBaseline) : undefined,
          locale,
        }),
      });
      const data = await res.json();
      if (res.ok && data.scenario) setMarketScenario(data.scenario);
    } finally {
      setMarketBusy(false);
    }
  };

  const runBusinessAnalysis = async (e: React.FormEvent) => {
    e.preventDefault();
    setBizBusy(true);
    try {
      const res = await fetch('/api/markets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'business_project',
          specialization: bizSpec,
          ideaTitle: bizIdea.trim(),
          monthlyRevenue: bizRev,
          payrollGross: bizPayroll,
          deductionRatePct: bizDed,
          taxRatePct: bizTax,
          inventoryCost: bizInv,
          operatingExpenses: bizOpex,
          globalShockPct: bizShock,
          locale,
        }),
      });
      const data = await res.json();
      if (res.ok && data.result) setBizResult(data.result);
    } finally {
      setBizBusy(false);
    }
  };

  const createAgentFromBusinessPlan = async () => {
    if (!bizResult) return;
    await fetch('/api/workbench', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_asset',
        locale,
        title: `${bizResult.projectName} Guard`,
        summary: bizResult.recommendations[0] || 'Proactive financial and shock shield',
        pricePi: bizResult.suggestedAgentPack.pricePi,
        kind: 'subscription_pack',
        visibility: 'private',
      }),
    });
    await loadWorkbench();
    setSubTab('sandbox_run');
  };

  const selectedAssetObj = assets.find((a) => a.slug === selectedSlug) || assets[0];

  return (
    <div className="space-y-5">
      <section className="rounded-lg border border-[#2B2856] bg-[#101124] p-5">
        <div className="border-b border-[#2B2856] pb-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#C084FC]" aria-hidden="true" />
            <h3 className="text-base font-bold text-white">{copy.title}</h3>
          </div>
          <p className="mt-1 text-xs text-[#CBD5E1]">{copy.subtitle}</p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            {(
              [
                { id: 'sandbox_run', icon: Cpu },
                { id: 'cyber_defense', icon: ShieldAlert },
                { id: 'markets_diff', icon: TrendingUp },
                { id: 'business_lab', icon: Briefcase },
              ] as const
            ).map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSubTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                  subTab === id
                    ? 'bg-[#7C3AED] text-white'
                    : 'border border-[#312E81] bg-[#0C0D16] text-[#CBD5E1] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.subTabs[id]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 1. Testnet Agent / Contract / Subscription Invocation & Custom Creator */}
        {subTab === 'sandbox_run' && (
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 text-xs">
            <div className="lg:col-span-6 space-y-4">
              <form onSubmit={(e) => void invokeSandbox(e)} className="rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3">
                <div>
                  <label htmlFor="wb-asset-select" className="block font-semibold text-white">
                    {copy.selectAssetLabel}
                  </label>
                  <select
                    id="wb-asset-select"
                    value={selectedSlug}
                    onChange={(e) => setSelectedSlug(e.target.value)}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-xs text-white"
                  >
                    {assets.map((a) => (
                      <option key={a.slug} value={a.slug}>
                        [{copy.kindLabels[a.kind]}] {a.title} ({a.pricePi} Pi)
                      </option>
                    ))}
                  </select>
                </div>

                {selectedAssetObj && (
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-3 space-y-1">
                    <p className="text-[#CBD5E1]">{selectedAssetObj.summary}</p>
                    <p className="text-[11px] text-[#4ADE80]">
                      {copy.routeHuman[selectedAssetObj.routing.route] || selectedAssetObj.routing.route} · {selectedAssetObj.pricePi} Pi
                    </p>
                  </div>
                )}

                <div>
                  <label htmlFor="wb-context-input" className="block font-semibold text-white">
                    {copy.targetContextLabel}
                  </label>
                  <input
                    id="wb-context-input"
                    type="text"
                    value={targetContext}
                    onChange={(e) => setTargetContext(e.target.value)}
                    placeholder={copy.targetContextPh}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-xs text-white"
                  />
                </div>

                <label className="flex items-center gap-2 text-[11px] text-[#CBD5E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useAiGemini}
                    onChange={(e) => setUseAiGemini(e.target.checked)}
                    className="accent-[#7C3AED]"
                  />
                  <span>{copy.aiToggleLabel}</span>
                </label>

                <button
                  type="submit"
                  disabled={runningSandbox}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#7C3AED] px-4 py-2.5 font-semibold text-white hover:bg-[#6D28D9] disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{runningSandbox ? copy.runningBtn : copy.runNowBtn}</span>
                </button>
              </form>

              {sandboxMsg && (
                <div role="status" className="rounded border border-[#16A34A]/50 bg-[#0C1D16] p-3 text-xs leading-relaxed text-[#D1FAE5]">
                  {sandboxMsg}
                </div>
              )}

              {runs.length > 0 && (
                <div className="rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-2.5">
                  <div className="font-bold text-white">{copy.recentRunsHeading}</div>
                  {runs.slice(0, 4).map((r) => (
                    <div key={r.runId} className="rounded border border-[#1E1B4B] bg-[#101124] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{r.title}</span>
                        <span className="font-latin-math text-[11px] text-[#4ADE80]">{r.pricePi} Pi</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#CBD5E1]">{r.deliverables[0]}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={(e) => void createCustomAsset(e)} className="lg:col-span-6 rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3 h-fit">
              <div className="flex items-center gap-2 font-bold text-white">
                <PlusCircle className="h-4 w-4 text-[#C084FC]" aria-hidden="true" />
                <span>{copy.createHeading}</span>
              </div>

              <input
                type="text"
                required
                minLength={3}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={copy.createTitlePh}
                className="w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-xs text-white"
              />

              <textarea
                required
                minLength={8}
                rows={3}
                value={newSummary}
                onChange={(e) => setNewSummary(e.target.value)}
                placeholder={copy.createSummaryPh}
                className="w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-xs text-white"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.createKindLabel}</label>
                  <select
                    value={newKind}
                    onChange={(e) => setNewKind(e.target.value as 'mcp_agent' | 'pirc2_contract' | 'subscription_pack')}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2 py-2 text-xs text-white"
                  >
                    <option value="mcp_agent">{copy.kindLabels.mcp_agent}</option>
                    <option value="pirc2_contract">{copy.kindLabels.pirc2_contract}</option>
                    <option value="subscription_pack">{copy.kindLabels.subscription_pack}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.createVisLabel}</label>
                  <select
                    value={newVis}
                    onChange={(e) => setNewVis(e.target.value as 'private' | 'for_rent' | 'votable')}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2 py-2 text-xs text-white"
                  >
                    <option value="for_rent">{copy.visLabels.for_rent}</option>
                    <option value="votable">{copy.visLabels.votable}</option>
                    <option value="private">{copy.visLabels.private}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.createPriceLabel}</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={newPricePi}
                    onChange={(e) => setNewPricePi(e.target.value)}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 font-latin-math text-xs text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded border border-[#7C3AED] bg-[#2E1065] px-4 py-2 font-semibold text-white hover:bg-[#4C1D95] disabled:opacity-50"
              >
                {copy.createBtn}
              </button>
            </form>
          </div>
        )}

        {/* 2. Enterprise Cyber Defense & CISA KEV */}
        {subTab === 'cyber_defense' && (
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 text-xs">
            <form onSubmit={(e) => void launchCyberContainment(e)} className="lg:col-span-6 rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3 h-fit">
              <div>
                <label className="block font-semibold text-white">{copy.cyberTargetLabel}</label>
                <input
                  type="text"
                  required
                  value={cyberTarget}
                  onChange={(e) => setCyberTarget(e.target.value)}
                  placeholder={copy.cyberTargetPh}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.cyberDomainLabel}</label>
                  <select
                    value={cyberDomain}
                    onChange={(e) => setCyberDomain(e.target.value)}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2 py-2 text-xs text-white"
                  >
                    <option value="bank">{copy.cyberDomains.bank}</option>
                    <option value="exchange">{copy.cyberDomains.exchange}</option>
                    <option value="cloud_api">{copy.cyberDomains.cloud_api}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.cyberVectorLabel}</label>
                  <select
                    value={cyberVector}
                    onChange={(e) => setCyberVector(e.target.value)}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2 py-2 text-xs text-white"
                  >
                    <option value="ai_ransomware">{copy.cyberVectors.ai_ransomware}</option>
                    <option value="api_hijack">{copy.cyberVectors.api_hijack}</option>
                    <option value="zero_day_cve">{copy.cyberVectors.zero_day_cve}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#A5B4FC]">{copy.cyberScaleLabel}</label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={cyberScale}
                    onChange={(e) => setCyberScale(Number(e.target.value))}
                    className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2 py-2 font-latin-math text-xs text-white"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={cyberBusy}
                className="w-full rounded-md bg-[#E11D48] px-4 py-2.5 font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                {copy.launchDefenseBtn}
              </button>

              {missionResult && (
                <div className="mt-3 space-y-2.5 pt-2 border-t border-[#1E1B4B]">
                  <p className="rounded border border-[#F59E0B]/40 bg-[#261B0A] p-2.5 text-[11px] text-[#FDE68A]">
                    {missionResult.advisoryBoundaryNote}
                  </p>
                  {missionResult.swarms.map((sw) => (
                    <div key={sw.id} className="rounded border border-[#1E1B4B] bg-[#101124] p-3 space-y-1">
                      <div className="flex items-center justify-between gap-2 font-bold text-white">
                        <span>{sw.title}</span>
                        <span className="font-latin-math text-[11px] text-[#4ADE80]">{sw.allocatedAgents}</span>
                      </div>
                      <p className="text-[11px] text-[#CBD5E1]">{sw.resultSummary}</p>
                    </div>
                  ))}
                </div>
              )}
            </form>

            <div className="lg:col-span-6 rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-white">{copy.cisaHeading}</div>
                <span className="font-latin-math text-[11px] text-[#4ADE80]">
                  {cisaTotal > 0 ? `${cisaTotal} CVEs` : cisaStatus}
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cisaFilter}
                  onChange={(e) => setCisaFilter(e.target.value)}
                  placeholder={copy.cisaFilterPh}
                  className="flex-1 rounded border border-[#312E81] bg-[#101124] px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => void loadCisa(cisaFilter)}
                  className="rounded border border-[#312E81] bg-[#101124] px-3 py-1.5 text-xs font-semibold text-white hover:border-[#7C3AED]"
                >
                  {copy.cisaFilterBtn}
                </button>
              </div>
              {cisaStatus !== 'connected' ? (
                <p className="text-[11px] text-[#FBBF24]">{copy.cisaUnavailable}</p>
              ) : (
                <div className="space-y-2 max-h-[340px] overflow-y-auto">
                  {cisaItems.map((cve) => (
                    <div key={cve.cveId} className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-latin-math font-bold text-[#FDA4AF]">{cve.cveId}</span>
                        <span className="font-latin-math text-[10px] text-[#A5B4FC]">{cve.dateAdded}</span>
                      </div>
                      <div className="font-semibold text-white">{cve.vendorProject} · {cve.product}</div>
                      <p className="text-[11px] text-[#CBD5E1]">{cve.requiredAction || cve.vulnerabilityName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Global Markets & Differential Geometry Lab */}
        {subTab === 'markets_diff' && (
          <div className="mt-4 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
              {quotes.map((q) => (
                <div key={q.id} className="rounded border border-[#2B2856] bg-[#0C0D16] p-3">
                  <div className="text-[11px] text-[#A5B4FC]">{q.symbol}</div>
                  <div className="mt-1 font-latin-math text-base font-bold text-white">
                    {q.spotUsd ? `$${q.spotUsd.toLocaleString()}` : '—'}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#4ADE80]">
                    {q.change24hPct !== null ? (
                      <span className="font-latin-math">
                        {q.change24hPct > 0 ? '+' : ''}
                        {q.change24hPct}%
                      </span>
                    ) : (
                      copy.sourceUnavailableShort
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={(e) => void runMarketAnalysis(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-4 rounded border border-[#2B2856] bg-[#0C0D16] p-4 items-end">
              <div>
                <label className="block font-semibold text-white">{copy.marketAssetLabel}</label>
                <select
                  value={marketAsset}
                  onChange={(e) => setMarketAsset(e.target.value as 'gold' | 'oil' | 'btc' | 'eth')}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 text-xs text-white"
                >
                  <option value="gold">{copy.marketAssets.gold}</option>
                  <option value="oil">{copy.marketAssets.oil}</option>
                  <option value="btc">{copy.marketAssets.btc}</option>
                  <option value="eth">{copy.marketAssets.eth}</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-white">{copy.marketShockLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={80}
                  value={shockPct}
                  onChange={(e) => setShockPct(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 font-latin-math text-xs text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-white">{copy.marketHorizonLabel}</label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={horizonHrs}
                  onChange={(e) => setHorizonHrs(Number(e.target.value))}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 font-latin-math text-xs text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-white">{copy.marketBaselineLabel}</label>
                <input
                  type="number"
                  value={testBaseline}
                  onChange={(e) => setTestBaseline(e.target.value)}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 font-latin-math text-xs text-white"
                />
              </div>
              <div className="sm:col-span-4">
                <button
                  type="submit"
                  disabled={marketBusy}
                  className="w-full rounded-md bg-[#7C3AED] px-4 py-2.5 font-semibold text-white hover:bg-[#6D28D9]"
                >
                  {copy.runMarketBtn}
                </button>
              </div>
            </form>

            {marketScenario && (
              <div className="rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3">
                <p className="font-semibold text-white">{marketScenario.summary}</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.inflectionWin}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#C084FC]">
                      ~{marketScenario.inflectionWindowHours}h
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.crashRisk}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#FDA4AF]">
                      {marketScenario.probabilities.crashRiskPct}%
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.rallyChance}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#4ADE80]">
                      {marketScenario.probabilities.rallyChancePct}%
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.rangeHold}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-white">
                      {marketScenario.probabilities.rangeHoldPct}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. Business, Payroll, Tax, Inventory & Project Viability */}
        {subTab === 'business_lab' && (
          <div className="mt-4 space-y-4 text-xs">
            <form onSubmit={(e) => void runBusinessAnalysis(e)} className="grid grid-cols-1 gap-3 sm:grid-cols-4 rounded border border-[#2B2856] bg-[#0C0D16] p-4">
              <div className="sm:col-span-2">
                <label className="block font-semibold text-white">{copy.bizSpecLabel}</label>
                <select
                  value={bizSpec}
                  onChange={(e) => setBizSpec(e.target.value)}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 text-xs text-white"
                >
                  {Object.entries(copy.bizSpecs).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-white">{copy.bizIdeaLabel}</label>
                <input
                  type="text"
                  value={bizIdea}
                  onChange={(e) => setBizIdea(e.target.value)}
                  className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizRevenueLabel}</label>
                <input type="number" value={bizRev} onChange={(e) => setBizRev(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizPayrollLabel}</label>
                <input type="number" value={bizPayroll} onChange={(e) => setBizPayroll(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizDedLabel}</label>
                <input type="number" value={bizDed} onChange={(e) => setBizDed(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizTaxLabel}</label>
                <input type="number" value={bizTax} onChange={(e) => setBizTax(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizInvLabel}</label>
                <input type="number" value={bizInv} onChange={(e) => setBizInv(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizOpexLabel}</label>
                <input type="number" value={bizOpex} onChange={(e) => setBizOpex(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div>
                <label className="block text-[11px] text-[#A5B4FC]">{copy.bizShockLabel}</label>
                <input type="number" value={bizShock} onChange={(e) => setBizShock(Number(e.target.value))} className="mt-1 w-full rounded border border-[#312E81] bg-[#101124] px-2.5 py-1.5 font-latin-math text-white" />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={bizBusy}
                  className="w-full rounded-md bg-[#7C3AED] px-4 py-2 font-semibold text-white hover:bg-[#6D28D9]"
                >
                  {copy.runBizBtn}
                </button>
              </div>
            </form>

            {bizResult && (
              <div className="rounded border border-[#2B2856] bg-[#0C0D16] p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 tabular-nums">
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.netPayroll}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-white">
                      {bizResult.financials.netPayrollOutflow.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.estTax}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#FBBF24]">
                      {bizResult.financials.estimatedTax.toLocaleString()}
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.netProfit}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#4ADE80]">
                      {bizResult.financials.netProfitAfterTax.toLocaleString()} ({bizResult.financials.profitMarginPct}%)
                    </div>
                  </div>
                  <div className="rounded border border-[#1E1B4B] bg-[#101124] p-2.5">
                    <div className="text-[11px] text-[#A5B4FC]">{copy.stressedProfit}</div>
                    <div className="mt-1 font-latin-math text-base font-bold text-[#FDA4AF]">
                      {bizResult.stressTest.stressedNetProfit.toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {bizResult.recommendations.map((rec, i) => (
                    <div key={i} className="flex items-start gap-2 text-[#CBD5E1]">
                      {bizResult.viabilityStatus === 'resilient' ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FBBF24]" aria-hidden="true" />
                      )}
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void createAgentFromBusinessPlan()}
                  className="inline-flex items-center gap-2 rounded border border-[#16A34A]/60 bg-[#16A34A]/15 px-4 py-2 font-semibold text-[#4ADE80] hover:bg-[#16A34A]/25"
                >
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.makeAgentFromIdeaBtn}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
