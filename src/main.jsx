import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  Clock3, LayoutGrid, List, Search, SlidersHorizontal, X,
} from 'lucide-react';
import examDataUrl from '../top-50-exams-india.json?url';
import {
  buildEvents, CALENDAR_YEAR, EVENT_TYPES, filterEvents, filterExams,
  formatDay, groupEvents, monthBounds, shiftMonth, todayInIndia,
} from './calendar.js';
import { Agenda, CalendarGrid, DayPanel, Legend, MonthPicker } from './components/calendar-views.jsx';
import { ExamDetails, Status } from './components/exam-details.jsx';
import { Button } from './components/ui/button.jsx';
import './styles.css';

const unique = values => [...new Set(values)].sort((a, b) => a.localeCompare(b, 'en-IN', { numeric: true }));
const asOptions = values => values.map(value => [value, value.charAt(0).toUpperCase() + value.slice(1)]);

function prepareCalendar(exams) {
  const allEvents = buildEvents(exams);
  const [firstMonth, lastMonth] = monthBounds(allEvents);
  const months = [];
  for (let month = firstMonth; month <= lastMonth; month = shiftMonth(month, 1)) months.push(month);

  return {
    allEvents,
    months,
    examById: new Map(exams.map(exam => [exam.id, exam])),
    sortedExams: [...exams].sort((a, b) => a.shortName.localeCompare(b.shortName)),
    updated: exams.map(exam => exam.lastVerified).sort().at(-1),
    options: {
      categories: unique(exams.map(exam => exam.category)),
      bodies: unique(exams.map(exam => exam.conductingBody)),
      qualifications: unique(exams.flatMap(exam => exam.eligibilityLevels ?? [exam.eligibility])),
      levels: ['national', 'state'],
      modes: unique(exams.map(exam => exam.mode)),
    },
  };
}

function FilterSelect({ label, placeholder, value = '', options, onChange }) {
  return (
    <label className="filter-select">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{placeholder}</option>
        {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <ChevronDown size={15} aria-hidden="true" />
    </label>
  );
}

function FilterBar({ filters, setFilter, onReset, additional, setAdditional, matchLabel, options }) {
  const { categories, bodies, qualifications, levels, modes } = options;
  const hasFilters = Object.values(filters).some(Boolean);
  const extraCount = ['eventType', 'mode', 'level'].filter(key => filters[key]).length;
  return (
    <section className="filters" aria-label="Filter exams">
      <div className="filter-row">
        <label className="search-box">
          <Search size={19} aria-hidden="true" />
          <span className="sr-only">Search exams</span>
          <input type="search" placeholder="Search exams by name or acronym" value={filters.search ?? ''}
            onChange={event => setFilter('search', event.target.value)} />
        </label>
        <FilterSelect label="Category" placeholder="All categories" value={filters.category} options={asOptions(categories)}
          onChange={value => setFilter('category', value)} />
        <FilterSelect label="Conducting body" placeholder="All bodies" value={filters.conductingBody} options={asOptions(bodies)}
          onChange={value => setFilter('conductingBody', value)} />
        <FilterSelect label="Eligibility" placeholder="Any eligibility" value={filters.eligibility} options={asOptions(qualifications)}
          onChange={value => setFilter('eligibility', value)} />
        <Button variant="outline" className="more-filters" onClick={() => setAdditional(!additional)}
          aria-expanded={additional} aria-controls="additional-filters">
          <SlidersHorizontal size={16} /> Filters{extraCount > 0 && <span className="filter-count">{extraCount}</span>}
        </Button>
      </div>
      <div className="advanced-filters" id="additional-filters" hidden={!additional}>
        <FilterSelect label="Level" placeholder="All levels" value={filters.level} options={asOptions(levels)}
          onChange={value => setFilter('level', value)} />
        <FilterSelect label="Mode" placeholder="Any mode" value={filters.mode} options={asOptions(modes)}
          onChange={value => setFilter('mode', value)} />
        <FilterSelect label="Date type" placeholder="All date types" value={filters.eventType}
          options={Object.entries(EVENT_TYPES).map(([key, info]) => [key, info.label])}
          onChange={value => setFilter('eventType', value)} />
      </div>
      {hasFilters && (
        <div className="filter-feedback">
          <span role="status">{matchLabel}</span>
          <button type="button" className="text-link" onClick={onReset}><X size={14} /> Clear filters</button>
        </div>
      )}
    </section>
  );
}

function SiteHeader({ page, onPage }) {
  return (
    <header className="topbar">
      <div className="topbar-inner page-shell">
        <button type="button" className="brand" onClick={() => onPage('calendar')} aria-label="Exam Calendar home">
          <span className="brand-icon"><CalendarDays size={20} strokeWidth={2} /></span>
          <span>Exam Calendar</span>
        </button>
        <nav aria-label="Main navigation" className="topnav">
          <button type="button" aria-current={page === 'calendar' ? 'page' : undefined} onClick={() => onPage('calendar')}>Calendar</button>
          <button type="button" aria-current={page === 'catalog' ? 'page' : undefined} onClick={() => onPage('catalog')}>All exams</button>
        </nav>
        <span className="timezone"><Clock3 size={15} /> India Standard Time <span>(IST)</span></span>
      </div>
    </header>
  );
}

function Hero({ page, examCount }) {
  const isCatalog = page === 'catalog';
  return (
    <section className="hero">
      <div>
        <p className="eyebrow"><span className="eyebrow-rule" /> India’s competitive exams</p>
        <h1>{isCatalog ? 'All exams' : 'Exam Calendar'}<span>.</span></h1>
        <p className="lead">{isCatalog ? 'Find official sources, eligibility, and published dates by exam.' : 'Track exam dates, registration deadlines, and results in one place.'}</p>
      </div>
      <div className="hero-year">
        <span className="year-number">{CALENDAR_YEAR}</span>
        <span className="year-caption">{examCount} national exams tracked</span>
      </div>
    </section>
  );
}

function CalendarToolbar({ month, months, setMonth, today, onToday, view, onView }) {
  return (
    <div className="calendar-toolbar">
      <div className="month-controls">
        <MonthPicker month={month} months={months} onChange={setMonth} />
        <div className="month-arrows">
          <Button size="icon" variant="outline" aria-label="Previous month" disabled={month === months[0]}
            onClick={() => setMonth(shiftMonth(month, -1))}><ChevronLeft size={18} /></Button>
          <Button size="icon" variant="outline" aria-label="Next month" disabled={month === months.at(-1)}
            onClick={() => setMonth(shiftMonth(month, 1))}><ChevronRight size={18} /></Button>
        </div>
        {months.includes(today.slice(0, 7)) && <Button variant="ghost" className="today-button" onClick={onToday}>Today</Button>}
      </div>
      <div className="view-switch" role="group" aria-label="Calendar view">
        {[['month', 'Month', LayoutGrid], ['agenda', 'Agenda', List]].map(([value, label, Icon]) => (
          <Button key={value} variant={view === value ? 'default' : 'ghost'} onClick={() => onView(value)}
            aria-pressed={view === value}><Icon size={15} /> {label}</Button>
        ))}
      </div>
    </div>
  );
}

function Catalog({ items, onOpen, empty }) {
  return (
    <section className="catalog" aria-label="Exam directory">
      {items.length === 0 ? <div className="calendar-empty">{empty}</div> : (
        <ul>
          {items.map(exam => (
            <li key={exam.id}>
              <button type="button" className="catalog-row" onClick={event => onOpen(exam, null, event)}>
                <span><strong>{exam.shortName}</strong><small>{exam.name}</small></span>
                <span className="catalog-meta">{exam.category} · {exam.conductingBody}</span>
                <Status value={exam.dateStatus} />
                <ArrowUpRight size={18} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function App({ model }) {
  const { allEvents, months, examById, sortedExams, updated, options } = model;
  const today = todayInIndia();
  const initialMonth = today.startsWith(CALENDAR_YEAR) ? today.slice(0, 7) : `${CALENDAR_YEAR}-01`;
  const [page, setPage] = useState('calendar');
  const [view, setView] = useState('month');
  const [month, setMonth] = useState(initialMonth);
  const [pickedDate, setPickedDate] = useState(null);
  const [filters, setFilters] = useState({});
  const [additional, setAdditional] = useState(false);
  const [details, setDetails] = useState(null);
  const opener = useRef(null);
  const dayPanel = useRef(null);
  const matching = filterExams(sortedExams, filters);
  const matchingIds = new Set(matching.map(exam => exam.id));
  const visibleEvents = filterEvents(allEvents, matching, filters.eventType, month, filters);
  const grouped = groupEvents(visibleEvents);
  const datedMatches = new Set(visibleEvents.flatMap(event => event.examIds.filter(id => matchingIds.has(id)))).size;
  const relevantDay = visibleEvents.find(event => event.type === 'exam')?.date ?? visibleEvents[0]?.date;
  const activeDate = pickedDate ?? relevantDay ?? `${month}-01`;
  const relevantEvents = filters.eventType ? filterEvents(allEvents, matching, filters.eventType, null, filters) : [];
  const catalogItems = filters.eventType
    ? matching.filter(exam => relevantEvents.some(event => event.examIds.includes(exam.id)))
    : matching;

  const nextEvents = [];
  const seenSeries = new Set();
  for (const event of visibleEvents) {
    if (event.date <= activeDate || seenSeries.has(event.seriesId)) continue;
    seenSeries.add(event.seriesId);
    nextEvents.push(event);
    if (nextEvents.length === 3) break;
  }

  function selectMonth(value) {
    setMonth(value);
    setPickedDate(null);
  }

  function openDetails(exam, activeEvent, click) {
    opener.current = click.currentTarget;
    setDetails({ exam, activeEvent });
  }

  function openEvent(event, click) {
    const examId = event.examIds.find(id => matchingIds.has(id));
    openDetails(examById.get(examId), event, click);
  }

  function pickDate(date, focusDetails) {
    setPickedDate(date);
    if (focusDetails || window.matchMedia('(max-width: 760px)').matches) {
      dayPanel.current?.focus({ preventScroll: true });
      dayPanel.current?.scrollIntoView({ block: 'nearest' });
    }
  }

  const hasFilters = Object.values(filters).some(Boolean);
  const detailExams = details?.activeEvent?.examIds.filter(id => matchingIds.has(id)).map(id => examById.get(id)) ?? [];
  const matchCount = page === 'catalog' ? catalogItems.length : datedMatches;
  const matchLabel = `${matchCount} ${matchCount === 1 ? 'exam' : 'exams'}${page === 'catalog' ? ' found' : ' with matching dates this month'}`;
  let emptyMessage = 'No dates published for this month.';
  if (filters.level === 'state' && matching.length === 0) emptyMessage = 'This edition covers national exams.';
  else if (page === 'catalog') emptyMessage = 'No exams match these filters.';
  else if (hasFilters) emptyMessage = 'No dates match these filters.';
  const empty = (
    <>
      <CalendarDays size={25} strokeWidth={1.5} aria-hidden="true" />
      <p>{emptyMessage}</p>
      {hasFilters && <button type="button" className="text-link" onClick={() => setFilters({})}>Clear filters</button>}
      {page === 'calendar' && <button type="button" className="text-link" onClick={() => setPage('catalog')}>Browse exams <ArrowRight size={15} /></button>}
    </>
  );

  return (
    <>
      <a href="#main" className="skip-link">Skip to calendar content</a>
      <SiteHeader page={page} onPage={setPage} />
      <main id="main" className="page-shell">
        <Hero page={page} examCount={sortedExams.length} />
        <FilterBar options={options} filters={filters} setFilter={(key, value) => setFilters(current => ({ ...current, [key]: value }))}
          onReset={() => setFilters({})} additional={additional} setAdditional={setAdditional}
          matchLabel={matchLabel} />
        {page === 'catalog' ? <Catalog items={catalogItems} onOpen={openDetails} empty={empty} /> : (
          <div className="grid planner-grid">
            <section className="main calendar-panel" aria-label={view === 'month' ? 'Calendar' : 'Agenda'}>
              <CalendarToolbar month={month} months={months} setMonth={selectMonth} today={today}
                onToday={() => { setMonth(today.slice(0, 7)); setPickedDate(today); }} view={view} onView={setView} />
              <Legend />
              {view === 'month' ? (
                <CalendarGrid month={month} grouped={grouped} activeDate={activeDate} today={today} onPickDate={pickDate}
                  onOpenEvent={openEvent} matchingIds={matchingIds} empty={empty} />
              ) : <Agenda grouped={grouped} onOpenEvent={openEvent} matchingIds={matchingIds} empty={empty} />}
              <div className="calendar-footer">
                <span aria-live="polite">{visibleEvents.length} {visibleEvents.length === 1 ? 'event' : 'events'} in view</span>
                <span>All dates in IST</span>
              </div>
            </section>
            <DayPanel activeDate={activeDate} items={grouped.get(activeDate) ?? []} remaining={nextEvents}
              matchingIds={matchingIds} onOpenEvent={openEvent} onAgenda={() => setView('agenda')} panelRef={dayPanel} />
          </div>
        )}
        <footer className="page-footer">
          <span>Exam Calendar <span className="footer-slash">/</span> India</span>
          <span>Sources last checked {formatDay(updated)} {updated.slice(0, 4)}</span>
        </footer>
      </main>
      <ExamDetails exam={details?.exam} activeEvent={details?.activeEvent} relatedExams={detailExams}
        onSelectExam={exam => setDetails(current => ({ ...current, exam }))} onClose={() => setDetails(null)}
        returnFocus={() => opener.current?.focus()} />
    </>
  );
}

const root = createRoot(document.getElementById('root'));

async function loadCalendar() {
  root.render(<main className="page-shell startup-message" role="status">Loading the exam calendar…</main>);
  try {
    const response = await fetch(examDataUrl);
    if (!response.ok) throw new Error(`Exam data request failed with status ${response.status}`);
    const model = prepareCalendar(await response.json());
    root.render(<StrictMode><App model={model} /></StrictMode>);
  } catch (error) {
    console.error(error);
    root.render(
      <main className="page-shell startup-message" role="alert">
        <p>The exam calendar could not load.</p>
        <Button variant="outline" onClick={loadCalendar}>Try again</Button>
      </main>,
    );
  }
}

loadCalendar();
