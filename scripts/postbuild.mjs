// GitHub Pages (and most static hosts) have no SPA fallback, so a refresh on
// /blog/some-post would 404. Serving the app shell as 404.html fixes that.
import { copyFileSync, existsSync } from 'node:fs';

const index = 'dist/index.html';
if (existsSync(index)) {
  copyFileSync(index, 'dist/404.html');
  console.log('postbuild: dist/404.html created (SPA fallback)');
}
