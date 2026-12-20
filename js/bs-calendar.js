// Bikram Sambat (BS) date conversion for Ivy Flow.
// Each year: the Gregorian date of 1 Baisakh and the number of days in each BS month.
// Month lengths match the nepali-date-converter library's table (checked December 2026).
// The start date of each year is worked out from 1 Baisakh 2080 = 14 April 2023.
// Check against an official Nepali calendar (patro) before relying on it, and add years as needed.
const BS_MONTH_TABLE = {
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
};
const BS_YEARS = {};
(function () {
  let start = new Date(2023, 3, 14);
  for (const y of Object.keys(BS_MONTH_TABLE).map(Number).sort()) {
    BS_YEARS[y] = { start: [start.getFullYear(), start.getMonth() + 1, start.getDate()], months: BS_MONTH_TABLE[y] };
    const total = BS_MONTH_TABLE[y].reduce((a, b) => a + b, 0);
    start = new Date(start.getFullYear(), start.getMonth(), start.getDate() + total);
  }
})();
const BS_MONTHS_NE = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुस', 'माघ', 'फागुन', 'चैत'];
const BS_MONTHS_EN = ['Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Asoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];
const NE_DIGITS = '०१२३४५६७८९';

function toNepaliDigits(n) { return String(n).replace(/[0-9]/g, d => NE_DIGITS[d]); }

// Gregorian Date -> {y, m (0-11), d} in BS, or null if outside the table.
function adToBs(date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  for (const y of Object.keys(BS_YEARS).map(Number).sort((a, b) => b - a)) {
    const info = BS_YEARS[y];
    const start = Date.UTC(info.start[0], info.start[1] - 1, info.start[2]);
    if (day >= start) {
      let diff = Math.round((day - start) / 86400000);
      for (let m = 0; m < 12; m++) {
        if (diff < info.months[m]) return { y, m, d: diff + 1 };
        diff -= info.months[m];
      }
      return null; // after the last year in the table
    }
  }
  return null;
}

// BS {y, m, d} -> Gregorian Date, or null.
function bsToAd(y, m, d) {
  const info = BS_YEARS[y];
  if (!info) return null;
  let days = d - 1;
  for (let i = 0; i < m; i++) days += info.months[i];
  return new Date(info.start[0], info.start[1] - 1, info.start[2] + days);
}

function formatBs(date, nepali) {
  const b = adToBs(date);
  if (!b) return null;
  return nepali
    ? `${toNepaliDigits(b.d)} ${BS_MONTHS_NE[b.m]} ${toNepaliDigits(b.y)}`
    : `${b.d} ${BS_MONTHS_EN[b.m]} ${b.y}`;
}
