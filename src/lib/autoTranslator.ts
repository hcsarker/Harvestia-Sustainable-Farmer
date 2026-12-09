// Full-site automatic EN <-> BN translator using instant dictionary + cached translation API.
// Modifies Text.nodeValue in-place (preserving Text node identity so React reconciliation stays safe).

type Lang = 'en' | 'bn';

const CACHE_KEY = 'harvestia_tr_cache_v1';

// Instant offline dictionary for common UI & Harvestia terms (EN -> BN)
const EN_TO_BN: Record<string, string> = {
  'Dashboard': 'ড্যাশবোর্ড',
  'Story Journey': 'গল্পের যাত্রা',
  'Simulation': 'সিমুলেশন',
  'Courses': 'কোর্সসমূহ',
  'Mini Games': 'মিনি গেমস',
  'Quizzes': 'কুইজ',
  'Profile': 'প্রোফাইল',
  'Facts': 'কৃষি তথ্য',
  'Disease Scanner': 'রোগ শনাক্তকরণ',
  'Crop Calendar': 'ফসল ক্যালেন্ডার',
  'Community Forum': 'কমিউনিটি ফোরাম',
  'Certificates': 'সার্টিফিকেট',
  'My Results': 'আমার ফলাফল',
  'Main Navigation': 'মূল মেনু',
  'Quick Access': 'দ্রুত অ্যাক্সেস',
  'ADMIN PANEL': 'অ্যাডমিন প্যানেল',
  'Quiz Admin': 'কুইজ অ্যাডমিন',
  'Course Admin': 'কোর্স অ্যাডমিন',
  'Story Admin': 'গল্প অ্যাডমিন',
  'System Health': 'সিস্টেম হেলথ',
  'Explore Your Smart Farm': 'আপনার স্মার্ট খামার অন্বেষণ করুন',
  'Crop Management': 'ফসল ব্যবস্থাপনা',
  'Smart Irrigation': 'স্মার্ট সেচ',
  'Livestock Grazing': 'গবাদিপশু চারণ',
  'Farm Analytics': 'খামার বিশ্লেষণ',
  'Field Mapping': 'জমি ম্যাপিং',
  'Farming Guide': 'কৃষি গাইড',
  'Active': 'সক্রিয়',
  'Key Features:': 'মূল বৈশিষ্ট্য:',
  'Explore Module': 'মডিউল দেখুন',
  'Run the Farm Simulation': 'ফার্ম সিমুলেশন চালান',
  'Launch Simulation': 'সিমুলেশন শুরু করুন',
  'Local Conditions (NASA POWER)': 'স্থানীয় আবহাওয়া (NASA POWER)',
  'Soil Moisture (SMAP)': 'মাটির আর্দ্রতা (SMAP)',
  'Topsoil Moisture': 'উপরের মাটির আর্দ্রতা',
  'Air Temp': 'বায়ুর তাপমাত্রা',
  'Humidity': 'আর্দ্রতা',
  'Wind': 'বাতাস',
  'Solar': 'সৌর বিকিরণ',
  'Fact of the Day': 'আজকের কৃষি তথ্য',
  'Fields': 'জমি',
  'Health': 'স্বাস্থ্য',
  'Water Saved': 'পানি সাশ্রয়',
  'Efficiency': 'দক্ষতা',
  'Pastures': 'চারণভূমি',
  'Progress': 'অগ্রগতি',
  'Fields Monitored': 'পর্যবেক্ষিত জমি',
  'Active Courses': 'চলমান কোর্স',
  'Quizzes Completed': 'সম্পন্ন কুইজ',
  'Certificates Earned': 'অর্জিত সার্টিফিকেট',
  'Sign Out': 'লগ আউট',
  'Sign In': 'লগ ইন',
  'Loading...': 'লোড হচ্ছে...',
};

// Build reverse dictionary (BN -> EN)
const BN_TO_EN: Record<string, string> = Object.fromEntries(
  Object.entries(EN_TO_BN).map(([en, bn]) => [bn, en])
);

const originalTextMap = new WeakMap<Text, string>();
let translationCache: Record<string, string> = {};
try {
  const raw = localStorage.getItem(CACHE_KEY);
  if (raw) translationCache = JSON.parse(raw);
} catch {
  translationCache = {};
}

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(translationCache));
  } catch {
    // ignore quota errors
  }
}

function isTranslatableText(text: string): boolean {
  const trimmed = text.trim();
  if (!trimmed || trimmed.length < 2) return false;
  // Skip pure numbers, dates, units, symbols
  if (/^[\d\s.,:%°/+\\-]+$/.test(trimmed)) return false;
  if (/^(EN|বাংলা|HARVESTIA)$/i.test(trimmed)) return false;
  return true;
}

function hasBangla(text: string): boolean {
  return /[\u0980-\u09FF]/.test(text);
}

function hasEnglish(text: string): boolean {
  return /[A-Za-z]{2,}/.test(text);
}

async function fetchTranslation(text: string, targetLang: Lang): Promise<string | null> {
  const cacheKey = `${targetLang}:${text}`;
  if (translationCache[cacheKey]) return translationCache[cacheKey];

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const translated = Array.isArray(data?.[0])
      ? data[0].map((seg: unknown[]) => seg[0]).join('')
      : null;
    if (translated && typeof translated === 'string') {
      translationCache[cacheKey] = translated;
      saveCache();
      return translated;
    }
  } catch {
    // offline or blocked: silently keep original
  }
  return null;
}

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'CODE', 'PRE', 'SVG', 'TEXTAREA', 'INPUT']);

function collectTextNodes(root: Node): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest('[data-no-translate="true"]')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let current = walker.nextNode();
  while (current) {
    nodes.push(current as Text);
    current = walker.nextNode();
  }
  return nodes;
}

let activeLang: Lang = 'en';
let observer: MutationObserver | null = null;
let isApplying = false;
let pendingTimer: number | null = null;

async function translateNode(node: Text, targetLang: Lang) {
  const currentVal = node.nodeValue || '';
  if (!originalTextMap.has(node)) {
    if (!isTranslatableText(currentVal)) return;
    originalTextMap.set(node, currentVal);
  }

  const original = originalTextMap.get(node) || currentVal;
  const trimmed = original.trim();
  if (!isTranslatableText(trimmed)) return;

  const leading = original.match(/^\s*/)?.[0] || '';
  const trailing = original.match(/\s*$/)?.[0] || '';

  // Check if original is already in the target language
  if (targetLang === 'en' && !hasBangla(trimmed)) {
    if (node.nodeValue !== original) node.nodeValue = original;
    return;
  }
  if (targetLang === 'bn' && hasBangla(trimmed) && !hasEnglish(trimmed)) {
    if (node.nodeValue !== original) node.nodeValue = original;
    return;
  }

  // 1. Instant dictionary lookup
  const dictMatch = targetLang === 'bn' ? EN_TO_BN[trimmed] : BN_TO_EN[trimmed];
  if (dictMatch) {
    node.nodeValue = `${leading}${dictMatch}${trailing}`;
    return;
  }

  // 2. Cache lookup
  const cacheKey = `${targetLang}:${trimmed}`;
  if (translationCache[cacheKey]) {
    node.nodeValue = `${leading}${translationCache[cacheKey]}${trailing}`;
    return;
  }

  // 3. Async API fallback
  const translated = await fetchTranslation(trimmed, targetLang);
  if (translated && activeLang === targetLang && node.isConnected) {
    node.nodeValue = `${leading}${translated}${trailing}`;
  }
}

export async function applyPageTranslation(targetLang: Lang) {
  activeLang = targetLang;
  if (typeof document === 'undefined' || !document.body) return;

  isApplying = true;
  try {
    const textNodes = collectTextNodes(document.body);
    // Process in small concurrent batches to avoid flooding
    const batchSize = 20;
    for (let i = 0; i < textNodes.length; i += batchSize) {
      if (activeLang !== targetLang) break;
      const batch = textNodes.slice(i, i + batchSize);
      await Promise.all(batch.map((n) => translateNode(n, targetLang)));
    }
  } finally {
    isApplying = false;
  }
}

export function startAutoTranslator(initialLang: Lang) {
  activeLang = initialLang;
  if (typeof document === 'undefined' || !document.body) return;

  if (!observer) {
    observer = new MutationObserver(() => {
      if (isApplying) return;
      if (pendingTimer) window.clearTimeout(pendingTimer);
      pendingTimer = window.setTimeout(() => {
        applyPageTranslation(activeLang);
      }, 150);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  applyPageTranslation(initialLang);
}
