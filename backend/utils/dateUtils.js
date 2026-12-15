const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Returns today's date string (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTodayDateString() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Parses a YYYY-MM-DD or ISO date string into normalized UTC date parts.
 */
export function parseDateInput(input) {
  const raw = typeof input === 'string' ? input.trim() : '';
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);

  let year;
  let month;
  let day;

  if (match) {
    year = Number(match[1]);
    month = Number(match[2]);
    day = Number(match[3]);
  } else {
    const parsed = new Date(input);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    year = parsed.getUTCFullYear();
    month = parsed.getUTCMonth() + 1;
    day = parsed.getUTCDate();
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const date = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  const dateString = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { date, dateString, year, month, day };
}

/**
 * Builds a MongoDB filter object for dateString / year / month queries.
 */
export function buildDateFilter({ startDate, endDate, month, year }) {
  const filter = {};

  if (startDate || endDate) {
    filter.dateString = {};
    if (startDate) {
      const parsedStart = parseDateInput(startDate);
      if (parsedStart) filter.dateString.$gte = parsedStart.dateString;
    }
    if (endDate) {
      const parsedEnd = parseDateInput(endDate);
      if (parsedEnd) filter.dateString.$lte = parsedEnd.dateString;
    }
    if (Object.keys(filter.dateString).length === 0) {
      delete filter.dateString;
    }
  } else {
    if (year && Number.isInteger(Number(year))) {
      filter.year = Number(year);
    }
    if (month && Number.isInteger(Number(month)) && Number(month) >= 1 && Number(month) <= 12) {
      filter.month = Number(month);
    }
  }

  return filter;
}

export function getMonthLabel(monthIndex1Based) {
  return MONTHS[monthIndex1Based - 1] || '';
}
