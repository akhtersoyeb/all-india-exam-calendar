import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const site = 'https://calendar.example/exam-calendar/';
const exams = JSON.parse(readFileSync(new URL('../top-50-exams-india.json', import.meta.url)));
function buildSite(testContext, url) {
  const output = mkdtempSync(join(tmpdir(), 'exam-calendar-test-'));
  testContext.after(() => rmSync(output, { recursive: true, force: true }));
  execFileSync('npm', ['run', 'build', '--', '--outDir', output], {
    env: { ...process.env, SITE_URL: url },
  });
  return { output, read: path => readFileSync(join(output, path), 'utf8') };
}

test('production build exposes the calendar, directory, and every exam in HTML', context => {
  const { output, read } = buildSite(context, site);

  assert.ok(existsSync(join(output, 'favicon.png')));
  const socialCard = readFileSync(join(output, 'social-card.png'));
  assert.equal(socialCard.readUInt32BE(16), 1200);
  assert.equal(socialCard.readUInt32BE(20), 630);

  const home = read('index.html');
  const directory = read('exams/index.html');
  const sitemap = read('sitemap.xml');

  assert.match(home, /<h1>Exam Calendar/);
  assert.ok(home.includes(`rel="canonical" href="${site}"`));
  assert.match(home, /"@type":"WebSite"/);
  assert.ok(home.includes('href="/exam-calendar/exams/"'));
  assert.ok(directory.includes(`rel="canonical" href="${site}exams/"`));
  assert.match(directory, /<h1>All exams/);
  assert.ok(read('robots.txt').includes(`Sitemap: ${site}sitemap.xml`));
  assert.equal((sitemap.match(/<loc>/g) ?? []).length, exams.length + 2);

  const titles = new Set();
  for (const exam of exams) {
    const path = `exams/${exam.id}/`;
    const html = read(`${path}index.html`);
    assert.ok(directory.includes(`href="/exam-calendar/${path}"`), path);
    assert.ok(html.includes(`rel="canonical" href="${site}${path}"`), path);
    assert.ok(html.includes(`property="og:url" content="${site}${path}"`), path);
    assert.ok(html.includes(`property="og:image" content="${site}social-card.png"`), path);
    assert.ok(sitemap.includes(`<loc>${site}${path}</loc>`), path);
    assert.ok(html.includes(exam.officialUrl.replaceAll('&', '&amp;')), path);
    const scripts = [...html.matchAll(/<script type="module"[^>]*src="([^"]+)"/g)];
    assert.equal(scripts.length, 1, path);
    assert.match(scripts[0][1], /^\/exam-calendar\/assets\/exam-analytics-.*\.js$/);
    assert.ok(existsSync(join(output, scripts[0][1].slice('/exam-calendar/'.length))), path);
    titles.add(html.match(/<title>([^<]+)<\/title>/)?.[1]);
  }
  assert.equal(titles.size, exams.length);
  assert.match(read('exams/jee-main/index.html'), /datetime="2027-01-28"/i);
  assert.doesNotMatch(read('exams/jee-main/index.html'), /datetime="2027-01-25"/i);
  assert.match(read('exams/neet-ug/index.html'), /Dates are awaiting an official announcement/);
});

test('a build without a domain omits absolute SEO URLs', context => {
  const { output, read } = buildSite(context, '');
  assert.doesNotMatch(read('index.html'), /rel="canonical"|property="og:url"/);
  assert.doesNotMatch(read('robots.txt'), /Sitemap:/);
  assert.equal(existsSync(join(output, 'sitemap.xml')), false);
});
