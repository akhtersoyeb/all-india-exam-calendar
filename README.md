# India Exam Calendar

A 2027 calendar and directory for 50 national exams in India. Exam dates, date status, eligibility and source notices come from `top-50-exams-india.json`. Rebuild after updating the dataset.

## Development

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run dev
```

## Deploy on Vercel

Import the Git repository into Vercel. The Vercel configuration runs the Vite build and serves its generated output automatically. It uses `https://india-exam-calendar.vercel.app` for canonical URLs, social previews and the sitemap. Set `SITE_URL` in the Vercel project if the production domain changes.

To preview a production build locally, use the same site URL for both commands.

```sh
SITE_URL=https://india-exam-calendar.vercel.app npm run build
SITE_URL=https://india-exam-calendar.vercel.app npm run preview
```

Once the site is live, submit `https://india-exam-calendar.vercel.app/sitemap.xml` in Google Search Console.
