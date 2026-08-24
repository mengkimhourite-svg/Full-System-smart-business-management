import { useCallback, useEffect, useState } from 'react';

// Lightweight bilingual (English / Khmer) support for the Card Color Manager.
//
// The wider app has no i18n framework, so we keep the translation surface small
// and scoped to this feature only. The chosen language is persisted under a
// versioned key and reused across the app for any future localized strings.
//
// Khmer strings are included so the customization UI is fully usable in both
// languages (a hard requirement of the feature). The toggle lives inside the
// Card Colors popover.

const LANG_KEY = 'sbs_language_v1';

const STRINGS = {
  en: {
    cardColors: 'Card Colors',
    resetAll: 'Reset All',
    resetAllTitle: 'Reset all card customizations?',
    resetAllMessage: 'This will restore every card to its default color and fonts. This cannot be undone.',
    cancel: 'Cancel',
    confirmReset: 'Reset All',
    cardColor: 'Card Color',
    fontColor: 'Font Color',
    title: 'Title',
    value: 'Value',
    secondary: 'Secondary Text',
    trend: 'Trend',
    auto: 'Auto',
    custom: 'Custom',
    hue: 'Hue',
    red: 'R',
    green: 'G',
    blue: 'B',
    hex: 'HEX',
    preview: 'Current color',
    resetPicker: 'Reset',
    fontHint: 'Choose Auto to match the theme, or a custom color for each text role.',
    lowContrast: 'Low contrast — Auto recommended',
    language: 'Language',
    close: 'Close',
    colorFor: 'Card color',
    fontFor: 'Font color',
    resetCard: 'Reset card',
    openColorPicker: 'Change card color',
    openFontPanel: 'Change font colors',
    financialSummary: 'Financial Summary',
    orders: 'Orders',
    customers: 'Customers',
    inventory: 'Inventory',
  },
  km: {
    cardColors: 'ពណ៌កាត់',
    resetAll: 'កំណត់ឡើងវិញទាំងអស់',
    resetAllTitle: 'កំណត់ពណ៌កាត់ឡើងវិញទាំងអស់?',
    resetAllMessage: 'នេះនឹងស្ដារកាត់ទាំងអស់ទៅពណ៌ និងពុម្ពអក្សរលំនាំដើម។ មិនអាចម៉ូចក្រោយបានទេ។',
    cancel: 'បោះបង់',
    confirmReset: 'កំណត់ឡើងវិញ',
    cardColor: 'ពណ៌កាត់',
    fontColor: 'ពណ៌អក្សរ',
    title: 'ចំណងជើង',
    value: 'តម្លៃ',
    secondary: 'អត្ថបទរង',
    trend: 'និន្នាការ',
    auto: 'ស្វ័យប្រវត្តិ',
    custom: 'ផ្ទាល់ខ្លួន',
    hue: 'ឺ',
    red: 'R',
    green: 'G',
    blue: 'B',
    hex: 'HEX',
    preview: 'ពណ៌បច្ចុប្បន្ន',
    resetPicker: 'កំណត់ឡើងវិញ',
    fontHint: 'ជ្រើសរើសស្វ័យប្រវត្តិដើម្បីផ្គូនឹងធីម ឬពណ៌ផ្ទាល់ខ្លួនសម្រាប់តួនាទីអក្សរនីមួយៗ។',
    lowContrast: 'ពណ៌ផ្ទុយទាប — ណែនាំឱ្យប្រើស្វ័យប្រវត្តិ',
    language: 'ភាសា',
    close: 'បិទ',
    colorFor: 'ពណ៌កាត់',
    fontFor: 'ពណ៌អក្សរ',
    resetCard: 'កំណត់កាត់ឡើងវិញ',
    openColorPicker: 'ផ្លាស់ប្ដូរពណ៌កាត់',
    openFontPanel: 'ផ្លាស់ប្ដូរពណ៌អក្សរ',
    financialSummary: 'សេខសរុប',
    orders: 'ការបញ្ជាទិញ',
    customers: 'អតិថិជន',
    inventory: 'ស្តុក',
  },
};

// Logical dashboard cards actually present on the Dashboard KPI row, grouped by
// their real sections. Labels are bilingual. No invented cards.
export const CARD_REGISTRY = [
  {
    groupEn: 'financialSummary',
    cards: [
      { id: 'kpi-sales', en: 'Total Sales', km: 'សរុបការលក់' },
      { id: 'kpi-revenue', en: 'Revenue', km: 'ចំណូល' },
    ],
  },
  {
    groupEn: 'orders',
    cards: [{ id: 'kpi-orders', en: 'Orders', km: 'ការបញ្ជាទិញ' }],
  },
  {
    groupEn: 'customers',
    cards: [{ id: 'kpi-customers', en: 'Customers', km: 'អតិថិជន' }],
  },
  {
    groupEn: 'inventory',
    cards: [
      { id: 'kpi-products', en: 'Products', km: 'ផលិតផល' },
      { id: 'kpi-lowstock', en: 'Low Stock', km: 'ស្តុកទាប' },
    ],
  },
];

function getStoredLang() {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return v === 'en' || v === 'km' ? v : 'en';
  } catch {
    return 'en';
  }
}

export function useCardI18n() {
  const [lang, setLangState] = useState(getStoredLang);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  const setLang = useCallback((next) => {
    setLangState(next === 'km' ? 'km' : 'en');
  }, []);

  const t = useCallback(
    (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key,
    [lang]
  );

  // Resolve a card label in the active language.
  const cardLabel = useCallback(
    (card) => (lang === 'km' && card.km ? card.km : card.en),
    [lang]
  );

  return { lang, setLang, t, cardLabel };
}
