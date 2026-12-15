// Data boundary. No DOM, Node API or Telegram dependency.
const DAY = 86_400_000;

function check(ok, field) {
  if (!ok) throw new TypeError('Invalid recap field: ' + field);
}
function object(value, field) {
  check(value !== null && typeof value === 'object' && !Array.isArray(value), field);
  return value;
}
function string(value, field, max = 72) {
  check(typeof value === 'string' && value.trim().length > 0 &&
    [...value].length <= max, field);
  return value.trim();
}
function count(value, field, max = Number.MAX_SAFE_INTEGER) {
  check(Number.isSafeInteger(value) && value >= 0 && value <= max, field);
  return value;
}
function date(value, field) {
  check(typeof value === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(value), field);
  const ms = Date.parse(value + 'T00:00:00Z');
  check(Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === value, field);
  return ms / DAY;
}

export function readPeriod(raw) {
  const { start, end } = object(raw, 'period');
  const from = date(start, 'period.start'), to = date(end, 'period.end');
  check(from <= to && start.slice(0,4) === end.slice(0,4), 'period');
  const year = Number(start.slice(0,4));
  const first = Number(start.slice(5,7)) - 1, last = Number(end.slice(5,7)) - 1;
  const capacities = [];
  for (let m = first; m <= last; m++) {
    capacities.push(Math.min(to + 1, Date.UTC(year,m+1,1) / DAY) -
      Math.max(from, Date.UTC(year,m,1) / DAY));
  }
  return { start, end, year, first, capacities, days: to - from + 1 };
}

function inPeriod(value, info, field) {
  const n = date(value, field);
  check(value >= info.start && value <= info.end, field);
  return n;
}

// Dates are calendar days in the host's reporting zone. Deduplicate before counting.
export function summarizeDays(period, days) {
  const info = readPeriod(period);
  const unique = new Set();
  for (const day of days) {
    inPeriod(day, info, 'dates');
    unique.add(day);
  }
  const dates = [...unique].sort();
  const months = info.capacities.map(() => 0);
  let length = 0, prev = -Infinity, streak = { length: 0 };
  for (const [i, day] of dates.entries()) {
    months[Number(day.slice(5,7)) - 1 - info.first]++;
    const n = date(day, 'dates');
    length = (n === prev + 1) ? length + 1 : 1;
    prev = n;
    if (length > streak.length) {
      streak = { length, start: dates[i - length + 1], end: day };
    }
  }
  return { ...(dates.length ? { firstDay: dates[0] } : {}),
    activeDays: dates.length, months, streak, dates };
}

function activity(input, info) {
  const result = {};
  if (input.dates !== undefined) {
    check(Array.isArray(input.dates) && input.dates.length <= 366, 'dates');
    const daily = summarizeDays(info, input.dates);
    // Daily data, when supplied, is complete. Reject contradictory totals.
    for (const key of ['firstDay','activeDays']) {
      if (input[key] !== undefined) check(input[key] === daily[key], key);
    }
    if (input.months !== undefined) {
      check(Array.isArray(input.months) && input.months.length === daily.months.length &&
        input.months.every((v,i) => v === null || v === daily.months[i]), 'months');
    }
    if (input.streak !== undefined) {
      object(input.streak, 'streak');
      check(daily.streak.length === input.streak.length, 'streak.length');
      if (input.streak.start !== undefined || input.streak.end !== undefined) {
        const a = daily.dates.indexOf(input.streak.start);
        check(a >= 0 && daily.dates[a + daily.streak.length - 1] === input.streak.end &&
          date(input.streak.end, 'streak.end') - date(input.streak.start,'streak.start') + 1 === daily.streak.length, 'streak');
      }
    }
    return daily;
  }
  if (input.firstDay !== undefined) {
    inPeriod(input.firstDay, info, 'firstDay');
    result.firstDay = input.firstDay;
  }
  if (input.activeDays !== undefined) result.activeDays = count(input.activeDays,'activeDays',info.days);
  if (input.months !== undefined) {
    check(Array.isArray(input.months) && input.months.length === info.capacities.length,'months');
    result.months = Array.from(input.months, (n,i) => n === null ? null : count(n,'months.'+i, info.capacities[i]));
    const min = result.months.reduce((sum,n) => sum + (n ?? 0), 0);
    const max = result.months.reduce((sum,n,i) => sum + (n ?? info.capacities[i]), 0);
    if (min === max && result.activeDays === undefined) result.activeDays = min;
    if (result.activeDays !== undefined) check(result.activeDays >= min && result.activeDays <= max, 'activeDays');
  }
  if (result.firstDay !== undefined) {
    const first = Number(result.firstDay.slice(5,7)) - 1 - info.first;
    check(result.activeDays !== 0 &&
      (result.activeDays === undefined || result.activeDays <= date(info.end,'period') - date(result.firstDay,'firstDay') + 1) &&
      result.months?.[first] !== 0 && !result.months?.slice(0,first).some(n => n > 0), 'firstDay');
  }
  if (input.streak !== undefined) {
    const s = object(input.streak, 'streak');
    const length = count(s.length,'streak.length',result.activeDays ?? info.days);
    check(length > 0 || !result.activeDays, 'streak.length');
    result.streak = {length};
    if (s.start !== undefined || s.end !== undefined) {
      const first = inPeriod(s.start, info, 'streak.start');
      const last = inPeriod(s.end, info, 'streak.end');
      check(length > 0 && last - first + 1 === length && (!result.firstDay || s.start >= result.firstDay), 'streak');
      result.streak = {length, start:s.start, end:s.end};
    }
  }
  return result;
}

function asset(raw, images, type) {
  const item = object(raw,type);
  const out = { title: string(item.title, type+'.title') };
  if (item.detail !== undefined) out.detail = string(item.detail, type+'.detail', 180);
  if (images && item.image !== undefined) out.image = string(item.image, type+'.image', 1024);
  if (type === 'card') {
    if (images && item.backImage !== undefined) out.backImage = string(item.backImage, 'card.backImage', 1024);
    if (item.subtitle !== undefined) out.subtitle = string(item.subtitle, 'card.subtitle', 64);
  } else {
    out.value = typeof item.value === 'number' ? count(item.value, 'highlight.value') :
      string(item.value, 'highlight.value', 48);
  }
  return out;
}

// Also call this server-side BEFORE serialization to enforce field minimization.
export function normalizeRecap(raw) {
  object(raw,'recap');
  check(raw.version === 1,'version');
  const info = readPeriod(raw.period);
  const p = raw.privacy === undefined ? {} : object(raw.privacy, 'privacy');
  const privacy = { name:false, rank:false, images:false, export:false, cards:true, highlights:true };
  for (const key of Object.keys(privacy)) {
    if (p[key] !== undefined) {
      check(typeof p[key] === 'boolean','privacy.'+key);
      privacy[key] = p[key];
    }
  }
  const out = { version:1, period:{start:info.start,end:info.end}, privacy, ...activity(raw, info) };
  if (privacy.name && raw.name !== undefined) out.name = string(raw.name,'name',48);
  if (privacy.rank && raw.rank !== undefined) {
    const rank = object(raw.rank,'rank');
    check(count(rank.place,'rank.place') > 0, 'rank.place');
    out.rank = {place:rank.place};
    if (rank.total !== undefined) {
      check(count(rank.total,'rank.total') >= rank.place, 'rank.total');
      out.rank.total = rank.total;
    }
    if (rank.label !== undefined) out.rank.label = string(rank.label,'rank.label',64);
  }
  if (privacy.cards && raw.cards !== undefined) {
    const src = object(raw.cards,'cards');
    const cards = {};
    for (const k of ['received','distinct']) {
      if (src[k] !== undefined) cards[k] = count(src[k],'cards.'+k);
    }
    if (cards.received !== undefined && cards.distinct !== undefined) {
      check(cards.received >= cards.distinct, 'cards.distinct');
    }
    if (src.items !== undefined) {
      check(Array.isArray(src.items) && src.items.length <= 24, 'cards.items');
      cards.items = Array.from(src.items, c => asset(c,privacy.images,'card'));
    }
    if (src.rarest !== undefined) cards.rarest = asset(src.rarest,privacy.images,'card');
    out.cards = cards;
  }
  if (privacy.highlights && raw.highlights !== undefined) {
    check(Array.isArray(raw.highlights) && raw.highlights.length <= 8,'highlights');
    out.highlights = Array.from(raw.highlights, h => asset(h,privacy.images,'highlight'));
  }
  return out;
}

// Only the following aggregate counters may be drawn on a shareable image.
export function posterData(raw) {
  const d = normalizeRecap(raw);
  if (!d.privacy.export) return null;
  const values = {activeDays:d.activeDays, streak:d.streak?.length,
    received:d.cards?.received, distinct:d.cards?.distinct};
  const metrics = Object.entries(values).filter(([,n]) => n !== undefined);
  return metrics.length ? { period:d.period, metrics } : null;
}

export function storyOrder(raw) {
  const d = normalizeRecap(raw);
  const scenes = ['cover'];
  if (d.firstDay) scenes.push('first');
  if (d.months?.some(n => n !== null) || d.activeDays !== undefined) scenes.push('calendar');
  if (d.streak?.length) scenes.push('streak');
  if (d.cards && (d.cards.received !== undefined || d.cards.distinct !== undefined || d.cards.items?.length)) scenes.push('album');
  if (d.cards?.rarest) scenes.push('rare');
  if (d.rank) scenes.push('rank');
  for (const [i] of (d.highlights ?? []).entries()) scenes.push('highlight:'+i);
  if (scenes.length === 1) scenes.push('empty');
  scenes.push('final');
  return scenes;
}

export function mediaURL(ref, base, resolveMedia) {
  if (!ref || typeof ref !== 'string') return null;
  try {
    const root = new URL(base);
    const target = resolveMedia ? resolveMedia(ref) : ref;
    if (typeof target !== 'string' || /[\s\\\x00-\x1f]/.test(target) || !target) return null;
    if (!resolveMedia && /^(?:[a-z][a-z\d+.\-]*:|\/\/)/i.test(target)) return null;
    const url = new URL(target, root);
    if (url.username || url.password) return null;
    if (url.origin === root.origin && /^(http|https):$/.test(url.protocol)) return url.href;
    if (resolveMedia && url.protocol === 'https:') return url.href;
  } catch { /* Missing and invalid assets use local artwork. */ }
  return null;
}
