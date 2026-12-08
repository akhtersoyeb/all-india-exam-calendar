import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import exams from '../top-50-exams-india.json';
import { App } from './app.jsx';
import { todayInIndia } from './calendar.js';
import './posthog.js';
import './link-tracking.js';
import { ExamPage } from './components/exam-details.jsx';
import { catalogPath, examPath } from './routes.js';
import './styles.css';

const root = document.getElementById('root');
const currentPath = window.location.pathname.replace(/\/?$/, '/');
const exam = exams.find(item => examPath(item) === currentPath);
const page = root.dataset.page ?? (currentPath === catalogPath ? 'catalog' : 'calendar');
const initialToday = root.dataset.today || todayInIndia();

const content = (
  <StrictMode>
    {exam ? <ExamPage exam={exam} /> : <App page={page} initialToday={initialToday} />}
  </StrictMode>
);

if (root.hasChildNodes()) hydrateRoot(root, content);
else createRoot(root).render(content);
