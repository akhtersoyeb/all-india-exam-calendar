import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { buildEvents, filterExams, filterEvents, groupEvents, monthCells, monthBounds, todayInIndia } from '../src/calendar.js';

const exams = JSON.parse(readFileSync(new URL('../top-50-exams-india.json', import.meta.url)));
const events = () => buildEvents(exams);

test('uses the exact JEE Main Session 1 dates and excludes gaps', () => {
  const dates = events().filter(event => event.examIds.includes('jee-main') && event.stage.id === 'session-1' && event.type === 'exam');
  assert.deepEqual(dates.map(event => event.date), [20, 21, 22, 23, 24, 28].map(day => `2027-01-${day}`));
});

test('expands a continuous range, and emits one date when only a start is known', () => {
  const dates = buildEvents([
    { id: 'range', shortName: 'Range', dateStatus: 'confirmed', dates: { examStart: '2027-02-27', examEnd: '2027-03-02' } },
    { id: 'single', shortName: 'Unknown end', dateStatus: 'confirmed', dates: { examStart: '2027-11-21' } },
  ]);
  assert.deepEqual(dates.filter(event => event.examIds.includes('range')).map(event => event.date), [
    '2027-02-27', '2027-02-28', '2027-03-01', '2027-03-02',
  ]);
  assert.equal(dates.filter(event => event.examIds.includes('single')).length, 1);
});

test('uses field-specific status and source for deadlines', () => {
  const event = events().find(event => event.examIds.includes('cmat') && event.type === 'exam');
  assert.equal(event.status, 'tentative');
  assert.match(event.sourceUrl, /Notice_20261026114247/);
  const admit = events().find(event => event.examIds.includes('xat') && event.type === 'admitCard');
  assert.equal(admit.status, 'tentative');
});

test('deduplicates shared UPSC milestones and honors filters for either exam', () => {
  const shared = events().filter(event => event.id.startsWith('upsc-civil-services-prelims-2027:'));
  assert.equal(shared.length, 3);
  assert.deepEqual(shared.find(event => event.type === 'exam').examIds, ['upsc-cse', 'upsc-ifos']);
  const forestService = filterExams(exams, { search: 'Forest Service' });
  assert.equal(filterEvents(shared, forestService, 'exam', '2027-05').length, 1);
});

test('matches aliases and alternate eligibility, with exact facet and date filters', () => {
  assert.deepEqual(filterExams(exams, { search: '  ibps clerk  ' }).map(exam => exam.id), ['ibps-csa']);
  assert.ok(filterExams(exams, { category: 'Law', eligibility: 'graduate' }).some(exam => exam.id === 'clat'));
  assert.ok(filterExams(exams, { mode: 'offline', search: 'JEE Main' }).some(exam => exam.id === 'jee-main'));
  assert.equal(filterExams(exams, { level: 'state' }).length, 0);
  assert.equal(filterEvents(events(), exams, 'result', '2027-02').length, 0);
  assert.deepEqual([...groupEvents(filterEvents(events(), exams, 'exam', '2027-01')).keys()].slice(0, 2), ['2027-01-03', '2027-01-05']);
});

test('uses Monday weeks, includes lead-in registration months, and computes today in IST', () => {
  const cells = monthCells('2027-01');
  assert.equal(cells[0], '2026-12-28');
  assert.equal(cells.at(-1), '2027-01-31');
  assert.deepEqual(monthBounds(events()), ['2026-07', '2027-12']);
  assert.equal(todayInIndia(new Date('2026-12-31T19:00:00Z')), '2027-01-01');
});

test('filters CLAT variants by the stage-specific qualification and name', () => {
  const matches = filterExams(exams, { search: 'CLAT', eligibility: 'graduate' });
  const byLevel = filterEvents(events(), matches, 'exam', '2026-12', { eligibility: 'graduate' });
  assert.deepEqual(byLevel.map(event => event.stage.id), ['pg']);
  const byName = filterEvents(events(), matches, 'exam', '2026-12', { search: 'CLAT UG' });
  assert.deepEqual(byName.map(event => event.stage.id), ['ug']);
});
