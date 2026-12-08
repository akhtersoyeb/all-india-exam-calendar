# India Exam Calendar

A 2027 calendar and directory for 50 national exams in India. Exam dates, date status, eligibility and source notices come from `top-50-exams-india.json`. Rebuild after updating the dataset.

## Development

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run dev
```

## Production

Set `SITE_URL` to the public HTTPS URL when building. Use the same value when previewing a build hosted under a subpath.

```sh
SITE_URL=https://calendar.example.com/ npm run build
SITE_URL=https://calendar.example.com/ npm run preview
```

Publish `dist/` on a static host. Serve directory indexes at paths such as `/exams/jee-main/` and return HTTP 404 for unknown URLs. Use the sitemap URL in `robots.txt` when submitting the deployed site to Google Search Console.

A build without `SITE_URL` serves from `/` and omits the canonical URLs, absolute social metadata and sitemap. For a subpath deployment, set `SITE_URL` to the full base URL and publish the generated robots.txt directives at the host root, alongside any existing directives for that host.
