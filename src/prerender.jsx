import { renderToString } from 'react-dom/server';
import exams from '../top-50-exams-india.json';
import { App } from './app.jsx';
import { CALENDAR_YEAR, todayInIndia } from './calendar.js';
import { ExamPage } from './components/exam-details.jsx';

const today = todayInIndia();

function renderApp(page) {
  return renderToString(<App page={page} initialToday={today} />);
}

export function renderPages() {
  return [
    {
      path: '',
      title: `India Exam Calendar ${CALENDAR_YEAR} | Exam Dates & Deadlines`,
      description: `Track ${CALENDAR_YEAR} exam dates, registration deadlines, admit cards and results for ${exams.length} national exams in India, including JEE Main, NEET, UPSC and SSC.`,
      content: renderApp('calendar'),
      page: 'calendar',
      today,
    },
    {
      path: 'exams/',
      title: `All India Competitive Exams ${CALENDAR_YEAR} | Exam Directory`,
      description: `Browse ${exams.length} national entrance, recruitment and qualification exams in India. Find eligibility, published schedules and official notices.`,
      content: renderApp('catalog'),
      page: 'catalog',
      today,
    },
    ...exams.map(exam => ({
      path: `exams/${exam.id}/`,
      examName: exam.shortName,
      title: `${exam.shortName} ${CALENDAR_YEAR} Exam Dates & Eligibility`,
      description: `Check ${exam.shortName} ${CALENDAR_YEAR} for published exam dates, registration deadlines, eligibility and official notices from ${exam.conductingBody}.`,
      content: renderToString(<ExamPage exam={exam} />),
    })),
  ];
}
