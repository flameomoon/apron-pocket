/** Turns the web build into one self-contained page, so the app can be tapped through from a link. Usage: npm run build-preview */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

execFileSync('npx', ['expo', 'export', '-p', 'web', '--output-dir', 'dist'], { stdio: 'inherit', env: { ...process.env, EXPO_PUBLIC_SUPABASE_URL: '', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '' } });
const html = readFileSync('dist/index.html', 'utf8');
const types = { ttf: 'font/ttf', png: 'image/png' };
const scripts = [...html.matchAll(/<script src="\/([^"]+)"/g)].map(([, file]) =>
  readFileSync(`dist/${file}`, 'utf8')
    .replace(/\/assets\/[^"'`\s]+?\.(ttf|png)/g, (path, kind) => {
      const local = `dist${decodeURIComponent(path)}`;
      return existsSync(local) ? `data:${types[kind]};base64,${readFileSync(local).toString('base64')}` : path;
    })
    .replaceAll('</script', '<\\/script'));

writeFileSync('dist/preview.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Apron Pocket preview</title>
<meta name="claude:search" content="A tappable preview of Apron Pocket, a phone app for a household's shared recipes. Sign up, name a kitchen and set up colored folder sections. Sage green and cream, with folder tabs.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{height:100%;margin:0}body{overflow:hidden;background:#DDE4D0;display:grid;place-items:center}
#root{display:flex;width:100%;height:100%;overflow:hidden;position:relative}
@media(min-width:500px){#root{width:390px;height:min(844px,calc(100% - 32px));border-radius:44px;box-shadow:0 12px 40px #20473633}}
</style></head><body><div id="root"></div>
<script>
try { history.replaceState(null, '', '/'); } catch {}
try { localStorage.setItem('check', '1'); localStorage.removeItem('check'); } catch {
  const kept = new Map();
  Object.defineProperty(window, 'localStorage', { value: { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), clear: () => kept.clear() } });
}
</script>
${scripts.map((s) => `<script>${s}</script>`).join('\n')}
</body></html>`);
console.log('Wrote dist/preview.html');
