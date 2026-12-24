/**
 * Deterministic Bikram Sambat (BS) and Gregorian (AD) date formatting helpers for Nepal institutions.
 */

const BS_MONTHS_EN = [
  'Baisakh',
  'Jestha',
  'Asar',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
] as const;

/**
 * Module constant for bs months ne.
 */
const BS_MONTHS_NE = [
  'वैशाख',
  'जेठ',
  'असार',
  'साउन',
  'भदौ',
  'असोज',
  'कार्तिक',
  'मंसिर',
  'पुस',
  'माघ',
  'फागुन',
  'चैत',
] as const;

/**
 * Module constant for nepali digits.
 */
const NEPALI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'] as const;

// Month lengths for BS years 2078–2086 anchored to 2078-01-01 BS == 2021-04-14 AD.
const BS_MONTH_DAYS: Record<number, readonly number[]> = {
  2078: [31, 31, 31, 32, 31, 31, 30, 29, 30, 29, 30, 30],
  2079: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2085: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2086: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
};

/**
 * Module constant for anchor ad utc.
 */
const ANCHOR_AD_UTC = Date.UTC(2021, 3, 14);
/**
 * Module constant for anchor bs year.
 */
const ANCHOR_BS_YEAR = 2078;
/**
 * Module constant for ms per day.
 */
const MS_PER_DAY = 86_400_000;

/**
 * Converts Western Arabic digits into Nepali Unicode Devanagari digits.
 */
export function toNepaliDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => NEPALI_DIGITS[Number(digit)] ?? digit);
}

/**
 * Converts a YYYY-MM-DD AD date string into approximate/exact BS year, month (1-12), and day.
 */
export function convertAdToBs(adDate: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(adDate.trim());
  if (!match) {
    return null;
  }
  const adUtc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(adUtc)) {
    return null;
  }
  let deltaDays = Math.floor((adUtc - ANCHOR_AD_UTC) / MS_PER_DAY);
  if (deltaDays < 0) {
    return null;
  }

  let year = ANCHOR_BS_YEAR;
  while (BS_MONTH_DAYS[year]) {
    const months = BS_MONTH_DAYS[year];
    for (let m = 0; m < 12; m += 1) {
      const daysInMonth = months[m];
      if (deltaDays < daysInMonth) {
        return { year, month: m + 1, day: deltaDays + 1 };
      }
      deltaDays -= daysInMonth;
    }
    year += 1;
  }
  return null;
}

/**
 * Formats a BS date object cleanly in English or Nepali Unicode.
 */
export function formatBsDate(
  bs: { year: number; month: number; day: number },
  language: 'en' | 'ne'
): string {
  const monthLabel =
    language === 'ne' ? BS_MONTHS_NE[bs.month - 1] ?? '' : BS_MONTHS_EN[bs.month - 1] ?? '';
  if (language === 'ne') {
    return `${toNepaliDigits(bs.year)} ${monthLabel} ${toNepaliDigits(bs.day)}`;
  }
  return `${bs.day} ${monthLabel} ${bs.year} BS`;
}

/**
 * Formats a YYYY-MM-DD AD date together with its BS equivalent for dual-calendar Nepal views.
 */
export function formatDualDate(adDate: string, language: 'en' | 'ne'): string {
  const bs = convertAdToBs(adDate);
  if (!bs) {
    return adDate;
  }
  return `${formatBsDate(bs, language)} (${adDate})`;
}

/**
 * Returns localized weekday names ordered Sunday through Saturday matching the Nepal workweek.
 */
export function getNepalWeekdays(language: 'en' | 'ne'): string[] {
  if (language === 'ne') {
    return ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार'];
  }
  return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
}

/**
 * Returns today's date in YYYY-MM-DD format safely.
 */
export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
