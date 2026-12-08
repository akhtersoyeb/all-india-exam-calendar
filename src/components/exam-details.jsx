import { ArrowUpRight, CalendarDays, ExternalLink } from 'lucide-react';
import { Button } from './ui/button.jsx';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from './ui/sheet.jsx';
import { EVENT_TYPES, fieldSource, fieldStatus, formatDay, listSchedules } from '../calendar.js';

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
        let value = date ? formatDay(date, 'full') : 'Awaiting date';
        if (schedule.examDates?.length && type === 'exam') {
          value = schedule.examDates.map(day => formatDay(day)).join(', ');
          value += ` ${schedule.examDates.at(-1).slice(0, 4)}`;
        } else if (date && last && date !== last) {
          value = `${formatDay(date)} – ${formatDay(last)}, ${last.slice(0, 4)}`;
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
          <div className="sheet-body">
            {relatedExams.length > 1 && (
              <div className="related-exams" role="group" aria-label="Exams sharing this event">
                {relatedExams.map(related => (
                  <Button key={related.id} variant={related.id === exam.id ? 'default' : 'outline'}
                    aria-pressed={related.id === exam.id} onClick={() => onSelectExam(related)}>{related.shortName}</Button>
                ))}
              </div>
            )}
            <p className="exam-description">{exam.description}</p>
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
            <dl className="exam-facts">
              <div><dt>Eligibility</dt><dd>{(exam.eligibilityLevels ?? [exam.eligibility]).join(' / ')}</dd></div>
              <div><dt>Mode</dt><dd>{exam.mode}</dd></div>
              <div><dt>Level</dt><dd>{exam.level}</dd></div>
              <div><dt>Frequency</dt><dd>{exam.frequency}</dd></div>
            </dl>
            {exam.eligibilityNotes && <p className="muted text-sm">{exam.eligibilityNotes}</p>}
            {exam.modeNotes && <p className="muted text-sm">{exam.modeNotes}</p>}
            <h3 className="sheet-section-title">Schedule</h3>
            {listSchedules(exam).map(schedule => (
              <section key={schedule.id} className="exam-schedule">
                <div className="exam-schedule-heading">
                  <h4>{schedule === exam ? `${schedule.cycle ?? '2027'} cycle` : `${schedule.name} · ${schedule.cycle}`}</h4>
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
          <div className="sheet-footer">
            <Button asChild><a href={exam.officialUrl} target="_blank" rel="noreferrer">Official website <ExternalLink size={15} /></a></Button>
            <a href={exam.sourceUrl} target="_blank" rel="noreferrer" className="text-link">Source notice <ArrowUpRight size={15} /></a>
            <p>Last verified {formatDay(exam.lastVerified, 'full')}</p>
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}
