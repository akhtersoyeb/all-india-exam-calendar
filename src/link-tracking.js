import posthog from './posthog.js';

// Delegated listener so it works on prerendered exam pages (no React) and inside the details sheet.
if (typeof document !== 'undefined' && !window.__examSourceLinkTracking) {
  window.__examSourceLinkTracking = true;
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[data-track-link]') : null;
    if (!link) return;
    posthog.capture('exam_source_link_clicked', {
      link_type: link.dataset.trackLink,
      exam_id: link.dataset.examId,
      surface: link.dataset.surface,
    });
  });
}
