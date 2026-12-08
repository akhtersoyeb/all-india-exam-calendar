import posthog from 'posthog-js';

const token = import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_POSTHOG_HOST;

function requireConfig(name, value) {
  if (value) return true;
  if (import.meta.env.DEV) {
    throw new Error(
      `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`,
    );
  }
  return false;
}

if (typeof window !== 'undefined' && !posthog.__loaded) {
  if (requireConfig('VITE_POSTHOG_PROJECT_TOKEN', token) && requireConfig('VITE_POSTHOG_HOST', host)) {
    posthog.init(token, {
      api_host: host,
      defaults: '2026-08-30',
      // Autocapture uncaught errors and unhandled promise rejections ($exception events)
      capture_exceptions: true,
      // Structured logs sent via posthog.logger only; console output is not captured.
      logs: {
        serviceName: 'all-india-exam-calendar-web',
        environment: import.meta.env.MODE,
      },
    });
    posthog.logger.info('page loaded', { path: window.location.pathname });
  }
}

export default posthog;
