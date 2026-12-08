import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import { getSiteUrl } from './site-url.js';

const { values } = parseArgs({ options: { outDir: { type: 'string', default: 'dist' } } });
const output = resolve(values.outDir);
const mode = 'production';
const siteUrl = getSiteUrl(mode);
const examAnalyticsEntry = 'src/exam-analytics.js';
const escape = text => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const jsonLd = value => `<script type="application/ld+json">${JSON.stringify(value).replaceAll('<', '\\u003c')}</script>`;
const siteName = 'India Exam Calendar';

function metadata(page) {
  const title = escape(page.title);
  const description = escape(page.description);
  const tags = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${siteName}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta name="twitter:card" content="${siteUrl ? 'summary_large_image' : 'summary'}" />`,
  ];
  if (siteUrl) {
    const url = escape(new URL(page.path, siteUrl).href);
    const image = escape(new URL('social-card.png', siteUrl).href);
    tags.push(
      `<link rel="canonical" href="${url}" />`,
      `<meta property="og:url" content="${url}" />`,
      `<meta property="og:image" content="${image}" />`,
      '<meta property="og:image:width" content="1200" />',
      '<meta property="og:image:height" content="630" />',
      `<meta property="og:image:alt" content="${siteName}" />`,
    );
    if (!page.path) {
      tags.push(jsonLd({
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteName,
        alternateName: 'Exam Calendar India',
        url: siteUrl.href,
        inLanguage: 'en-IN',
      }));
    } else {
      const crumbs = [
        { name: siteName, item: siteUrl.href },
        { name: 'All exams', item: new URL('exams/', siteUrl).href },
      ];
      if (page.examName) crumbs.push({ name: page.examName, item: new URL(page.path, siteUrl).href });
      tags.push(jsonLd({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((crumb, index) => ({
          '@type': 'ListItem', position: index + 1, ...crumb,
        })),
      }));
    }
  }
  return tags.join('\n    ');
}

function renderHtml(template, page, examAnalyticsUrl) {
  const rootAttributes = page.page ? ` data-page="${page.page}" data-today="${page.today}"` : '';
  let html = template
    .replace(/<title>[^<]*<\/title>/, () => `<title>${escape(page.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escape(page.description)}" />`)
    .replace('<!--page-metadata-->', () => metadata(page))
    .replace('<div id="root"></div>', () => `<div id="root"${rootAttributes}>${page.content}</div>`);
  if (!page.page) {
    html = html
      .replace(/<script type="module"[^>]*><\/script>/,
        () => `<script type="module" src="${escape(examAnalyticsUrl)}"></script>`)
      .replace(/\s*<link rel="modulepreload"[^>]*>/g, '');
  }
  return html;
}

const serverOutput = await mkdtemp(join(process.cwd(), 'node_modules', '.exam-prerender-'));
try {
  await build({
    mode,
    build: {
      outDir: output,
      emptyOutDir: true,
      manifest: true,
      rolldownOptions: { input: ['index.html', examAnalyticsEntry] },
    },
  });
  await build({
    mode,
    publicDir: false,
    build: {
      ssr: 'src/prerender.jsx',
      outDir: serverOutput,
      rolldownOptions: { output: { entryFileNames: 'prerender.mjs' } },
    },
  });

  const { renderPages } = await import(pathToFileURL(join(serverOutput, 'prerender.mjs')).href);
  const template = await readFile(join(output, 'index.html'), 'utf8');
  const manifest = JSON.parse(await readFile(join(output, '.vite', 'manifest.json'), 'utf8'));
  const examAnalyticsUrl = `${siteUrl?.pathname ?? '/'}${manifest[examAnalyticsEntry].file}`;
  const pages = renderPages();
  for (const page of pages) {
    const directory = join(output, page.path);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), renderHtml(template, page, examAnalyticsUrl));
  }

  const sitemapUrl = siteUrl && new URL('sitemap.xml', siteUrl).href;
  await writeFile(join(output, 'robots.txt'), `User-agent: *\nAllow: /\n${sitemapUrl ? `Sitemap: ${sitemapUrl}\n` : ''}`);
  if (siteUrl) {
    const locations = pages.map(page => `  <url><loc>${escape(new URL(page.path, siteUrl).href)}</loc></url>`);
    await writeFile(join(output, 'sitemap.xml'), [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...locations,
      '</urlset>\n',
    ].join('\n'));
  }

  console.log(`Pre-rendered ${pages.length} pages into ${output}`);
  if (!siteUrl) console.log('Set SITE_URL to enable canonical URLs and the production sitemap.');
} finally {
  await rm(serverOutput, { recursive: true, force: true });
}
