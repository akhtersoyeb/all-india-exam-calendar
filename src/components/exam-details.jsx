import { Fragment } from 'react';
import { ArrowUpRight, CalendarDays, ChevronLeft, ExternalLink } from 'lucide-react';
import { SiteFooter, SiteHeader } from './site-chrome.jsx';
import { catalogPath, examPath } from '../routes.js';
import { Button } from './ui/button.jsx';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './ui/sheet.jsx';
import { CALENDAR_YEAR, EVENT_TYPES, fieldSource, fieldStatus, formatDay, listSchedules } from '../calendar.js';

export function Status({ value }) {
  const labels = { confirmed: 'Confirmed', tentative: 'Tentative', unannounced: 'Awaiting dates' };
  return <span className={`status status--${value}`}>{labels[value]}</span>;
}

function ScheduleDates({ schedule }) {
  if (!Object.values(schedule.dates).some(Boolean)) {
    return (
      <p className="muted text-sm">
        Dates are awaiting an official announcement.{' '}
        <a className="text-link" href={schedule.sourceUrl} target="_blank" rel="noreferrer">Check stage source <ArrowUpRight size={14} /></a>
      </p>
    );
  }

  return (
    <dl className="schedule-dates">
      {Object.entries(EVENT_TYPES).map(([type, meta]) => {
        const field = type === 'exam' ? 'examStart' : type;
        const date = schedule.dates[field];
        const last = type === 'exam' ? schedule.dates.examEnd : null;
        let value = date ? <time dateTime={date}>{formatDay(date, 'full')}</time> : 'Awaiting date';
        if (schedule.examDates?.length && type === 'exam') {
          value = schedule.examDates.map((day, index) => (
            <Fragment key={day}>
              {index > 0 && ', '}<time dateTime={day}>{formatDay(day)} {day.slice(0, 4)}</time>
            </Fragment>
          ));
        } else if (date && last && date !== last) {
          value = <><time dateTime={date}>{formatDay(date)} {date.slice(0, 4)}</time> – <time dateTime={last}>{formatDay(last)} {last.slice(0, 4)}</time></>;
        }
        return (
          <div className="schedule-date" key={type}>
            <dt>{meta.label}</dt>
            <dd>
              <span>{value}</span>
              {date && (
                <span className="schedule-date-source">
                  {fieldStatus(schedule, field) === 'tentative' && <Status value="tentative" />}
                  <a href={fieldSource(schedule, field)} target="_blank" rel="noreferrer" aria-label={`Official source for ${meta.label.toLowerCase()}`}>
                    <ArrowUpRight size={15} />
                  </a>
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function ExamBody({ exam, children, standalone }) {
  const ScheduleHeading = standalone ? 'h2' : 'h3';
  const StageHeading = standalone ? 'h3' : 'h4';
  return (
    <div className="sheet-body">
      <p className="exam-description">{exam.description}</p>
      {children}
      <dl className="exam-facts">
        <div><dt>Eligibility</dt><dd>{(exam.eligibilityLevels ?? [exam.eligibility]).join(' / ')}</dd></div>
        <div><dt>Mode</dt><dd>{exam.mode}</dd></div>
        <div><dt>Level</dt><dd>{exam.level}</dd></div>
        <div><dt>Frequency</dt><dd>{exam.frequency}</dd></div>
      </dl>
      {exam.eligibilityNotes && <p className="muted text-sm">{exam.eligibilityNotes}</p>}
      {exam.modeNotes && <p className="muted text-sm">{exam.modeNotes}</p>}
      <ScheduleHeading className="sheet-section-title">Schedule</ScheduleHeading>
      {listSchedules(exam).map(schedule => (
        <section key={schedule.id} className="exam-schedule">
          <div className="exam-schedule-heading">
            <StageHeading>{schedule === exam ? `${schedule.cycle ?? CALENDAR_YEAR} cycle` : `${schedule.name} · ${schedule.cycle}`}</StageHeading>
            <Status value={schedule.dateStatus} />
          </div>
          <ScheduleDates schedule={schedule} />
          {schedule.notes && <p className="muted text-sm">{schedule.notes}</p>}
        </section>
      ))}
      {exam.applicantsApprox != null && (
        <p className="muted text-sm">
          {new Intl.NumberFormat('en-IN').format(exam.applicantsApprox)} {exam.applicantsSource.measure} in {exam.applicantsSource.cycle}.{' '}
          <a className="text-link" href={exam.applicantsSource.sourceUrl} target="_blank" rel="noreferrer">Participation source</a>
        </p>
      )}
    </div>
  );
}

function ExamSources({ exam, standalone }) {
  return (
    <div className="sheet-footer">
      <Button asChild><a href={exam.officialUrl} target="_blank" rel="noreferrer" data-track-link="official_website" data-exam-id={exam.id} data-surface={standalone ? 'exam_page' : 'details_sheet'}>Official website <ExternalLink size={15} /></a></Button>
      <a href={exam.sourceUrl} target="_blank" rel="noreferrer" className="text-link" data-track-link="source_notice" data-exam-id={exam.id} data-surface={standalone ? 'exam_page' : 'details_sheet'}>Source notice <ArrowUpRight size={15} /></a>
      {!standalone && (
        <>
          <a href={examPath(exam)} className="text-link">Full exam page <ArrowUpRight size={15} /></a>
          <p>Last verified <time dateTime={exam.lastVerified}>{formatDay(exam.lastVerified, 'full')}</time></p>
        </>
      )}
    </div>
  );
}

export function ExamPage({ exam }) {
  return (
    <>
      <a href="#main" className="skip-link">Skip to main content</a>
      <SiteHeader />
      <main id="main" className="page-shell exam-page">
        <article>
          <header className="exam-page-header">
            <a href={catalogPath} className="text-link"><ChevronLeft size={16} /> All exams</a>
            <p className="eyebrow">{exam.category} <span aria-hidden="true">/</span> {exam.conductingBody}</p>
            <h1>{exam.shortName} {CALENDAR_YEAR}</h1>
            <p className="lead">{exam.name}</p>
          </header>
          <ExamBody exam={exam} standalone />
          <ExamSources exam={exam} standalone />
        </article>
        <SiteFooter updated={exam.lastVerified} />
      </main>
    </>
  );
}

export function ExamDetails({ exam, activeEvent, relatedExams, onSelectExam, onClose, returnFocus }) {
  return (
    <Sheet open={Boolean(exam)} onOpenChange={open => { if (!open) onClose(); }}>
      {exam && (
        <SheetContent onCloseAutoFocus={event => { event.preventDefault(); returnFocus(); }}>
          <div className="sheet-header">
            <p className="eyebrow">{exam.category} <span aria-hidden="true">/</span> {exam.conductingBody}</p>
            <SheetTitle className="sheet-title">{exam.shortName}</SheetTitle>
            <SheetDescription className="sheet-description">{exam.name}</SheetDescription>
          </div>
          <ExamBody exam={exam}>
            {relatedExams.length > 1 && (
              <div className="related-exams" role="group" aria-label="Exams sharing this event">
                {relatedExams.map(related => (
                  <Button key={related.id} variant={related.id === exam.id ? 'default' : 'outline'}
                    aria-pressed={related.id === exam.id} onClick={() => onSelectExam(related)}>{related.shortName}</Button>
                ))}
              </div>
            )}
            {activeEvent && (
              <div className="event-callout">
                <CalendarDays size={19} />
                <div>
                  <strong>{EVENT_TYPES[activeEvent.type].label}</strong>
                  <p>{formatDay(activeEvent.date, 'full')}{activeEvent.stage && ` · ${activeEvent.stage.name}`}</p>
                </div>
                <Status value={activeEvent.status} />
              </div>
            )}
          </ExamBody>
          <ExamSources exam={exam} />
        </SheetContent>
      )}
    </Sheet>
  );
}
