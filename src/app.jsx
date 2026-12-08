import { Analytics } from '@vercel/analytics/react';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, ArrowUpRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  LayoutGrid, List, Search, SlidersHorizontal, X,
} from 'lucide-react';
import exams from '../top-50-exams-india.json';
import {
  buildEvents, CALENDAR_YEAR, EVENT_TYPES, filterEvents, filterExams,
  groupEvents, monthBounds, shiftMonth, todayInIndia,
} from './calendar.js';
import { Agenda, CalendarGrid, DayPanel, Legend, MonthPicker } from './components/calendar-views.jsx';
import { ExamDetails, Status } from './components/exam-details.jsx';
import { Button } from './components/ui/button.jsx';
import { SiteFooter, SiteHeader } from './components/site-chrome.jsx';
import { catalogPath, examPath } from './routes.js';
import posthog from './posthog.js';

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

function Hero({ page, examCount }) {
  const isCatalog = page === 'catalog';
  return (
    <section className="hero">
      <div>
        <p className="eyebrow"><span className="eyebrow-rule" /> India’s competitive exams</p>
        <h1>{isCatalog ? 'All exams' : 'Exam Calendar'}<span>.</span></h1>
        <p className="lead">{isCatalog ? 'Find official sources, eligibility, and published dates by exam.' : 'Track 2027 exam dates, registration deadlines, admit cards, and results for India’s national exams.'}</p>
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
              <a className="catalog-row" href={examPath(exam)} onClick={event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                onOpen(exam, null, event);
              }}>
                <span><strong>{exam.shortName}</strong><small>{exam.name}</small></span>
                <span className="catalog-meta">{exam.category} · {exam.conductingBody}</span>
                <Status value={exam.dateStatus} />
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const model = prepareCalendar(exams);
const plannerStateKey = `exam-calendar:${catalogPath}:navigation`;

function defaultMonth(today) {
  return today.startsWith(CALENDAR_YEAR) ? today.slice(0, 7) : `${CALENDAR_YEAR}-01`;
}

export function App({ page, initialToday }) {
  const { allEvents, months, examById, sortedExams, updated, options } = model;
  const [today, setToday] = useState(initialToday);
  const [view, setView] = useState('month');
  const [month, setMonth] = useState(() => defaultMonth(initialToday));
  const [pickedDate, setPickedDate] = useState(null);
  const [filters, setFilters] = useState({});
  const [additional, setAdditional] = useState(false);
  const [details, setDetails] = useState(null);
  useEffect(() => {
    const current = todayInIndia();
    if (current !== initialToday) {
      setToday(current);
      setMonth(month => month === defaultMonth(initialToday) ? defaultMonth(current) : month);
    }
    // Restore the planner when following a link between the two HTML pages.
    try {
      const saved = JSON.parse(sessionStorage.getItem(plannerStateKey));
      sessionStorage.removeItem(plannerStateKey);
      if (saved?.page !== page) return;
      setFilters(saved.filters);
      setAdditional(saved.additional);
      setView(saved.view);
      if (months.includes(saved.month)) {
        setMonth(saved.month);
        setPickedDate(saved.pickedDate);
      }
      posthog.logger.info('planner state restored', { page, view: saved.view });
    } catch {
      // Navigation still works when the browser blocks session storage.
      posthog.logger.warn('planner state restore failed', { page });
    }
  }, [initialToday, page, months]);

  function keepPlannerState(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const nextPage = event.currentTarget.pathname === catalogPath ? 'catalog' : 'calendar';
    if (nextPage === page) return;
    try {
      sessionStorage.setItem(plannerStateKey, JSON.stringify({
        page: nextPage, filters, additional, view, month, pickedDate,
      }));
    } catch {
      // The link remains usable without session storage.
    }
  }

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

  const searchTerm = (filters.search ?? '').trim();
  const matchingCount = matching.length;
  useEffect(() => {
    if (searchTerm.length < 2) return undefined;
    // Debounced so one search is one event; the text itself is never sent.
    const timer = setTimeout(() => {
      posthog.capture('exam_search_performed', { query_length: searchTerm.length, result_count: matchingCount, page });
    }, 800);
    return () => clearTimeout(timer);
  }, [searchTerm]); // eslint-disable-line react-hooks/exhaustive-deps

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
    posthog.capture('exam_details_opened', {
      exam_id: exam.id,
      exam_category: exam.category,
      source: activeEvent ? 'calendar_event' : 'catalog',
      event_type: activeEvent?.type,
      page,
    });
    posthog.logger.info('exam details opened', { exam_id: exam.id, page });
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

  function changeFilter(key, value) {
    if (key !== 'search' && value) posthog.capture('exam_filter_changed', { filter_name: key, filter_value: value, page });
    setFilters(current => ({ ...current, [key]: value }));
  }

  function clearFilters() {
    posthog.capture('exam_filters_cleared', { active_filter_count: Object.values(filters).filter(Boolean).length, page });
    setFilters({});
  }

  function changeView(value) {
    if (value !== view) posthog.capture('calendar_view_changed', { view: value });
    setView(value);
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
      {hasFilters && <button type="button" className="text-link" onClick={clearFilters}>Clear filters</button>}
      {page === 'calendar' && <a className="text-link" href={catalogPath} onClick={keepPlannerState}>Browse exams <ArrowRight size={15} /></a>}
    </>
  );

  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <SiteHeader page={page} onNavigate={keepPlannerState} />
      <main id="main" className="page-shell">
        <Hero page={page} examCount={sortedExams.length} />
        <FilterBar options={options} filters={filters} setFilter={changeFilter}
          onReset={clearFilters} additional={additional} setAdditional={setAdditional}
          matchLabel={matchLabel} />
        {page === 'catalog' ? <Catalog items={catalogItems} onOpen={openDetails} empty={empty} /> : (
          <div className="grid planner-grid">
            <section className="main calendar-panel" aria-label={view === 'month' ? 'Calendar' : 'Agenda'}>
              <CalendarToolbar month={month} months={months} setMonth={selectMonth} today={today}
                onToday={() => { setMonth(today.slice(0, 7)); setPickedDate(today); }} view={view} onView={changeView} />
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
              matchingIds={matchingIds} onOpenEvent={openEvent} onAgenda={() => changeView('agenda')} panelRef={dayPanel} />
          </div>
        )}
        <SiteFooter updated={updated} />
      </main>
      <ExamDetails exam={details?.exam} activeEvent={details?.activeEvent} relatedExams={detailExams}
        onSelectExam={exam => setDetails(current => ({ ...current, exam }))} onClose={() => setDetails(null)}
        returnFocus={() => opener.current?.focus()} />
      <Analytics configString={import.meta.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG} />
    </>
  );
}
