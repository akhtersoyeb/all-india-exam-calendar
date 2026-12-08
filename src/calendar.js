export const CALENDAR_YEAR = '2027';
export const EVENT_TYPES = {
  registrationStart: { label: 'Registration opens', short: 'Opens', code: 'O' },
  registrationEnd: { label: 'Registration closes', short: 'Closes', code: 'C' },
  admitCard: { label: 'Admit card', short: 'Admit card', code: 'A' },
  exam: { label: 'Exam', short: 'Exam', code: 'E' },
  result: { label: 'Result', short: 'Result', code: 'R' },
};

const monthFormatter = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const shortFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayFormatter = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const fullFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const numericDay = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Kolkata',
});

function asDate(value) {
  return new Date(`${value}T00:00:00Z`);
}

export function todayInIndia(now = new Date()) {
  const parts = Object.fromEntries(numericDay.formatToParts(now).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function formatDay(date, variant = 'short') {
  const formatter = { short: shortFormatter, day: dayFormatter, full: fullFormatter }[variant];
  return formatter.format(asDate(date));
}

export function formatMonth(month) {
  return monthFormatter.format(asDate(`${month}-01`));
}

function isoDay(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date, count) {
  const value = asDate(date);
  value.setUTCDate(value.getUTCDate() + count);
  return isoDay(value);
}

export function shiftMonth(month, count) {
  const date = asDate(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return isoDay(date).slice(0, 7);
}

export function monthBounds(events) {
  const first = events[0]?.date.slice(0, 7);
  const last = events.at(-1)?.date.slice(0, 7);
  const start = `${CALENDAR_YEAR}-01`;
  const end = `${CALENDAR_YEAR}-12`;
  return [first && first < start ? first : start, last && last > end ? last : end];
}

export function monthCells(month) {
  const first = `${month}-01`;
  const firstWeekday = (asDate(first).getUTCDay() + 6) % 7;
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1);
  const monthLength = Number(last.slice(-2));
  const cellCount = Math.ceil((monthLength + firstWeekday) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => addDays(first, index - firstWeekday));
}

export function listSchedules(exam) {
  return exam.stages?.length ? exam.stages : [exam];
}

export function examDays(schedule) {
  if (schedule.examDates?.length) return schedule.examDates;
  const { examStart, examEnd } = schedule.dates;
  if (!examStart) return [];
  const days = [examStart];
  for (let date = addDays(examStart, 1); examEnd && date <= examEnd; date = addDays(date, 1)) {
    days.push(date);
  }
  return days;
}

export function fieldStatus(schedule, field) {
  return schedule.dateStatusByField?.[field] ?? schedule.dateStatus;
}

export function fieldSource(schedule, field) {
  return schedule.dateSources?.[field] ?? schedule.sourceUrl;
}

export function buildEvents(exams) {
  const events = new Map();
  for (const exam of exams) {
    for (const schedule of listSchedules(exam)) {
      const stage = schedule === exam ? null : schedule;
      for (const type of Object.keys(EVENT_TYPES)) {
        const field = type === 'exam' ? 'examStart' : type;
        const dates = type === 'exam' ? examDays(schedule) : [schedule.dates[field]].filter(Boolean);
        for (const date of dates) {
          const key = schedule.sharedEventId ?? `${exam.id}:${stage?.id ?? 'exam'}`;
          const seriesId = `${key}:${type}`;
          const id = `${seriesId}:${date}`;
          if (events.has(id)) {
            const event = events.get(id);
            event.examIds.push(exam.id);
            event.examNames.push(exam.shortName);
          } else {
            events.set(id, {
              id, seriesId, type, date, stage, examIds: [exam.id], examNames: [exam.shortName],
              status: fieldStatus(schedule, field), sourceUrl: fieldSource(schedule, field),
            });
          }
        }
      }
    }
  }
  return [...events.values()].sort((first, second) => first.date.localeCompare(second.date)
    || first.examNames[0].localeCompare(second.examNames[0]) || first.type.localeCompare(second.type));
}

function simplify(text) {
  return text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function filterExams(exams, filters) {
  const query = simplify(filters.search ?? '');
  const keywords = query.split(' ').filter(Boolean);
  const matches = exams.filter(exam => (
    (!filters.category || exam.category === filters.category)
      && (!filters.conductingBody || exam.conductingBody === filters.conductingBody)
      && (!filters.eligibility || (exam.eligibilityLevels ?? [exam.eligibility]).includes(filters.eligibility))
      && (!filters.level || exam.level === filters.level)
      && (!filters.mode || exam.mode === filters.mode || (exam.mode === 'mixed' && filters.mode !== 'mixed'))
  ));
  if (!query) return matches;

  const candidates = matches.map(exam => ({
    exam,
    names: [exam.name, exam.shortName, ...(exam.aliases ?? [])].map(simplify),
  }));
  const exact = candidates.filter(candidate => candidate.names.includes(query));
  return (exact.length ? exact : candidates.filter(candidate => (
    keywords.every(word => candidate.names.some(name => name.includes(word)))
  ))).map(candidate => candidate.exam);
}

export function filterEvents(events, exams, type, month, filters = {}) {
  const ids = new Set(exams.map(exam => exam.id));
  const query = simplify(filters.search ?? '');
  const variantIds = new Set(exams.filter(exam => query && exam.stages?.some(stage => (
    simplify(stage.name) === query
  ))).map(exam => exam.id));

  return events.filter(event => (!month || event.date.startsWith(month))
    && (!type || event.type === type)
    && (!filters.eligibility || !event.stage?.eligibility || filters.eligibility === event.stage.eligibility)
    && event.examIds.some(id => ids.has(id)
      && (!variantIds.has(id) || (event.stage && simplify(event.stage.name) === query))));
}

export function groupEvents(events) {
  const groups = new Map();
  for (const event of events) {
    if (!groups.has(event.date)) groups.set(event.date, []);
    groups.get(event.date).push(event);
  }
  return groups;
}
