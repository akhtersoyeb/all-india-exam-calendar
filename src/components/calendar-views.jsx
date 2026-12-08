import { ArrowRight, ArrowUpRight, CalendarDays, ChevronDown } from 'lucide-react';
import { EVENT_TYPES, formatDay, formatMonth, monthCells } from '../calendar.js';
import { Button } from './ui/button.jsx';
import { Status } from './exam-details.jsx';

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function EventMark({ type }) {
  return <span className={`event-mark event--${type}`} aria-hidden="true" />;
}

export function Legend() {
  return (
    <ul className="legend" aria-label="Calendar legend">
      {Object.entries(EVENT_TYPES).map(([type, meta]) => (
        <li key={type}><EventMark type={type} />{meta.label}</li>
      ))}
      <li className="legend-tentative"><span aria-hidden="true">~</span> Tentative</li>
    </ul>
  );
}

function eventTitle(event, matchingIds) {
  return event.examNames.filter((_, index) => matchingIds.has(event.examIds[index])).join(' / ');
}

function eventLabel(event, matchingIds) {
  const title = eventTitle(event, matchingIds);
  return event.stage?.name.startsWith(`${title} `) ? event.stage.name : title;
}

export function CalendarGrid({ month, grouped, activeDate, today, onPickDate, onOpenEvent, matchingIds, empty }) {
  const cells = monthCells(month);
  const weeks = Array.from({ length: cells.length / 7 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
  return (
    <>
      <table className="calendar-table" aria-label="Month calendar">
        <thead>
          <tr>{weekdays.map(day => <th scope="col" key={day}>{day}</th>)}</tr>
        </thead>
        <tbody>
          {weeks.map(week => (
            <tr key={week[0]}>
              {week.map(date => {
                const inMonth = date.startsWith(month);
                const items = grouped.get(date) ?? [];
                const current = date === activeDate;
                return (
                  <td key={date} className={current ? 'calendar-cell cell--selected' : inMonth ? 'calendar-cell' : 'calendar-cell cell--outside'}>
                    <div className="cell-inner">
                      {inMonth ? (
                        <button type="button" className="day-button" onClick={() => onPickDate(date)}
                          aria-label={`${formatDay(date, 'full')}, ${items.length} ${items.length === 1 ? 'event' : 'events'}`}
                          aria-pressed={current} aria-current={date === today ? 'date' : undefined}>
                          {Number(date.slice(-2))}
                          <span className="mobile-marks">
                            {items.slice(0, 3).map(item => <EventMark key={item.id} type={item.type} />)}
                          </span>
                        </button>
                      ) : <span className="outside-number">{Number(date.slice(-2))}</span>}
                      <div className="cell-events">
                        {items.slice(0, 2).map(event => {
                          const title = eventLabel(event, matchingIds);
                          const stageLabel = event.stage && title !== event.stage.name ? ` · ${event.stage.name}` : '';
                          const description = `${title} · ${EVENT_TYPES[event.type].label}${stageLabel}${event.status === 'tentative' ? ' · Tentative' : ''}`;
                          return <button type="button" key={event.id} onClick={click => onOpenEvent(event, click)}
                            className={`calendar-event event--${event.type}`} aria-label={description} title={description}>
                            <EventMark type={event.type} />
                            <span>{title}</span>
                            {event.status === 'tentative' && <small aria-hidden="true">~</small>}
                          </button>;
                        })}
                        {items.length > 2 && (
                          <button type="button" className="overflow-events" onClick={() => onPickDate(date, true)}>
                            +{items.length - 2} more
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {grouped.size === 0 && <div className="calendar-empty">{empty}</div>}
    </>
  );
}

export function EventRows({ events, onOpenEvent, matchingIds }) {
  return (
    <ul className="event-rows">
      {events.map(event => (
        <li key={event.id}>
          <button type="button" className="event-row" onClick={click => onOpenEvent(event, click)}>
            <span className={`event-icon event--${event.type}`} aria-hidden="true">{EVENT_TYPES[event.type].code}</span>
            <span className="event-row-copy">
              <strong>{eventTitle(event, matchingIds)}</strong>
              <span>{EVENT_TYPES[event.type].label}{event.stage && ` · ${event.stage.name}`}</span>
              {event.status === 'tentative' && <Status value="tentative" />}
            </span>
            <ArrowUpRight className="shrink-0 muted" size={16} />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Agenda({ grouped, onOpenEvent, matchingIds, empty }) {
  if (!grouped.size) return <div className="calendar-empty agenda-empty">{empty}</div>;
  return (
    <div className="agenda">
      {[...grouped].map(([date, events]) => (
        <section className="agenda-day" key={date} aria-label={formatDay(date, 'full')}>
          <h3><time dateTime={date}>{formatDay(date, 'day')}</time></h3>
          <EventRows events={events} onOpenEvent={onOpenEvent} matchingIds={matchingIds} />
        </section>
      ))}
    </div>
  );
}

export function DayPanel({ activeDate, items, remaining, matchingIds, onOpenEvent, onAgenda, panelRef }) {
  return (
    <aside className="aside day-panel" ref={panelRef} aria-label="Selected day" tabIndex={-1}>
      <div className="day-panel-top">
        <p className="eyebrow"><CalendarDays size={15} /> On this day</p>
        <h2><time dateTime={activeDate}>{formatDay(activeDate, 'day')}</time></h2>
        <p className="muted text-sm">{items.length ? `${items.length} scheduled ${items.length === 1 ? 'event' : 'events'}` : 'No scheduled events'}</p>
      </div>
      {items.length > 0 && <EventRows events={items} onOpenEvent={onOpenEvent} matchingIds={matchingIds} />}
      {remaining.length > 0 && (
        <div className="next-panel">
          <h3>Coming up</h3>
          <ul>
            {remaining.map(event => (
              <li key={event.id}>
                <button className="next-row" type="button" onClick={click => onOpenEvent(event, click)}>
                  <time dateTime={event.date}>{formatDay(event.date)}</time>
                  <span><strong>{eventLabel(event, matchingIds)}</strong><small>{EVENT_TYPES[event.type].label}{event.stage && eventLabel(event, matchingIds) !== event.stage.name && ` · ${event.stage.name}`}{event.status === 'tentative' ? ' · Tentative' : ''}</small></span>
                  <ArrowUpRight size={15} className="shrink-0 muted" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {remaining.length > 0 && <Button variant="ghost" className="agenda-link" onClick={onAgenda}>View month agenda <ArrowRight size={16} /></Button>}
    </aside>
  );
}

export function MonthPicker({ month, months, onChange }) {
  // Group registration lead-in months by year for a short, native keyboard-friendly picker.
  const years = [...new Set(months.map(value => value.slice(0, 4)))];
  return (
    <div className="month-picker">
      <h2>{formatMonth(month)}</h2>
      <select aria-label="Jump to month" value={month} onChange={event => onChange(event.target.value)}>
        {years.map(year => (
          <optgroup key={year} label={year}>
            {months.filter(value => value.startsWith(year)).map(value => (
              <option value={value} key={value}>{formatMonth(value)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown size={17} aria-hidden="true" />
    </div>
  );
}
