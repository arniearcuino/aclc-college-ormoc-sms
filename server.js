/**
 * Clean-URL Local Static Server for ACLC College Ormoc City SMS
 * Serves "/" (and clean routes without ".html") directly to the dashboard.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const ENTRY_HTML = 'aclc_college_ormoc_city_student_management_system.html';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.xls': 'application/vnd.ms-excel; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8'
};

const CLEAN_ROUTES = new Set(['/', '/dashboard', '/registrar', '/aclc', '/aclc_college_ormoc_sms']);

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const relPath = CLEAN_ROUTES.has(urlPath) ? ENTRY_HTML : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relPath);

  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`ACLC SMS running at http://localhost:${PORT}/`);
});
