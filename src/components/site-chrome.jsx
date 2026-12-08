import { CalendarDays, Clock3 } from 'lucide-react';
import { formatDay } from '../calendar.js';
import { catalogPath, homePath } from '../routes.js';

export function SiteHeader({ page, onNavigate }) {
  return (
    <header className="topbar">
      <div className="topbar-inner page-shell">
        <a href={homePath} onClick={onNavigate} className="brand" aria-label="Exam Calendar home">
          <span className="brand-icon"><CalendarDays size={20} strokeWidth={2} aria-hidden="true" /></span>
          <span>Exam Calendar</span>
        </a>
        <nav aria-label="Main navigation" className="topnav">
          <a href={homePath} onClick={onNavigate} aria-current={page === 'calendar' ? 'page' : undefined}>Calendar</a>
          <a href={catalogPath} onClick={onNavigate} aria-current={page === 'catalog' ? 'page' : undefined}>All exams</a>
        </nav>
        <span className="timezone"><Clock3 size={15} aria-hidden="true" /> India Standard Time <span>(IST)</span></span>
      </div>
    </header>
  );
}

export function SiteFooter({ updated }) {
  return (
    <footer className="page-footer">
      <span>Exam Calendar <span className="footer-slash">/</span> India</span>
      <span>Sources last checked <time dateTime={updated}>{formatDay(updated)} {updated.slice(0, 4)}</time></span>
    </footer>
  );
}
