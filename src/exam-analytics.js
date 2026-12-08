import { inject } from '@vercel/analytics';

inject({ mode: 'production' }, import.meta.env.VERCEL_OBSERVABILITY_CLIENT_CONFIG);
