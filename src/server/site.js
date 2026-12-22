import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import express from 'express';

// Only a configured origin can be published. Host and proxy headers are untrusted.
export function publicOrigin(value) {
  if (!value) return null;
  if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?\/?$/i.test(value)) {
    throw new Error('PUBLIC_ORIGIN must be an HTTPS origin without a path, credentials, query or fragment.');
  }
  return new URL(value).origin;
}

export function siteMetadata(html, value) {
  const origin = publicOrigin(value);
  const robots = 'User-agent: *\nAllow: /\n';
  if (!origin) return { html, robots, sitemap: null };
  const head = [
    `<link rel="canonical" href="${origin}/">`,
    `<meta property="og:url" content="${origin}/">`,
    `<meta property="og:image" content="${origin}/assets/share.jpg">`,
    '<meta property="og:image:alt" content="NoticeTrace exam timetable checker with a campus illustration">',
    `<meta name="twitter:image" content="${origin}/assets/share.jpg">`,
    '<meta name="twitter:image:alt" content="NoticeTrace exam timetable checker with a campus illustration">',
  ];
  return {
    html: html.replace('</head>', head.join('\n    ') + '\n  </head>'),
    robots: robots + `Sitemap: ${origin}/sitemap.xml\n`,
    sitemap: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/</loc></url></urlset>`,
  };
}

export async function serveSite(app, dist, origin) {
  const page = siteMetadata(await readFile(new URL('index.html', dist), 'utf8'), origin);
  app.get(['/', '/index.html'], (_req, res) => res.set('Cache-Control', 'no-cache').type('html').send(page.html));
  app.get('/robots.txt', (_req, res) => res.type('text').send(page.robots));
  if (page.sitemap) app.get('/sitemap.xml', (_req, res) => res.type('xml').send(page.sitemap));

  const assets = fileURLToPath(new URL('assets/', dist));
  const files = new Set(await readdir(assets));
  app.get('/assets/:name', (req, res, next) => {
    const { name } = req.params;
    if (!files.has(name) || !/-[\w-]{8}\.[a-z0-9]+$/.test(name)) return next();
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (files.has(name + '.br')) {
      res.vary('Accept-Encoding');
      if (req.get('Accept-Encoding') && req.acceptsEncodings('br', 'identity') === 'br') {
        return res.type(name.split('.').at(-1)).set('Content-Encoding', 'br')
          .sendFile(name + '.br', { root: assets, acceptRanges: false });
      }
    }
    next();
  });
  app.use('/assets', express.static(assets, { dotfiles: 'ignore', redirect: false }));
}
