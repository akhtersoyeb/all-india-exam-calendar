import { inject } from '@vercel/analytics';
import './posthog.js';
import './link-tracking.js';

inject({ mode: 'production' }, import.meta.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG);
