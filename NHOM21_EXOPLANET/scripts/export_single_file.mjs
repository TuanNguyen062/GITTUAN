import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'exports');
const CODE_OUT = path.join(OUT_DIR, 'nexus_all_code.txt');
const HTML_OUT = path.join(OUT_DIR, 'nexus_all_in_one.html');

const ROOT_FILES = [
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'index.html',
  'server.ts',
];

const INCLUDE_EXTS = new Set(['.ts', '.tsx', '.css', '.js', '.mjs']);

function walkSourceFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkSourceFiles(full, acc);
    } else if (INCLUDE_EXTS.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full);
    }
  }
  return acc;
}

fs.mkdirSync(OUT_DIR, { recursive: true });

// 1. Build single merged source code text file
const fileList = [
  ...ROOT_FILES.map((f) => path.join(ROOT, f)).filter((p) => fs.existsSync(p)),
  ...walkSourceFiles(path.join(ROOT, 'src')),
];

const entries = fileList.map((absPath) => {
  const relPath = path.relative(ROOT, absPath).replace(/\\/g, '/');
  const content = fs.readFileSync(absPath, 'utf8');
  const lines = content.split(/\r?\n/).length;
  const bytes = Buffer.byteLength(content, 'utf8');
  return { relPath, content, lines, bytes };
});

const totalLines = entries.reduce((sum, e) => sum + e.lines, 0);
const totalBytes = entries.reduce((sum, e) => sum + e.bytes, 0);

const toc = entries
  .map(
    (e, i) =>
      `${String(i + 1).padStart(2, '0')}. ${e.relPath.padEnd(46, ' ')} (${e.lines} lines, ${(e.bytes / 1024).toFixed(1)} KB)`
  )
  .join('\n');

const header = [
  '================================================================================',
  'NEXUS GAME STUDIO / DANCE STUDIO / AI FILM / 3D MOVIE — GOP TOAN BO MA NGUON',
  `So luong file: ${entries.length} | Tong so dong: ${totalLines} | Kich thuoc goc: ${(totalBytes / 1024).toFixed(1)} KB`,
  `Thoi diem xuat: ${new Date().toISOString()}`,
  '================================================================================',
  '',
  'DANH MUC FILE:',
  toc,
  '',
  '',
].join('\n');

const body = entries
  .map((e) =>
    [
      '/* ============================================================================',
      ` * FILE: ${e.relPath} (${e.lines} lines)`,
      ' * ============================================================================ */',
      e.content.trimEnd(),
      '',
      '',
    ].join('\n')
  )
  .join('');

fs.writeFileSync(CODE_OUT, header + body, 'utf8');
console.log(
  `Exported ${entries.length} source files -> ${path.relative(ROOT, CODE_OUT)} (${(fs.statSync(CODE_OUT).size / 1024).toFixed(1)} KB)`
);

// 2. Build single standalone HTML file from dist/
const distIndexPath = path.join(ROOT, 'dist', 'index.html');
if (fs.existsSync(distIndexPath)) {
  let html = fs.readFileSync(distIndexPath, 'utf8');

  // Inline stylesheet(s)
  html = html.replace(
    /<link\s+[^>]*rel=["']stylesheet["'][^>]*href=["'](\/assets\/[^"']+\.css)["'][^>]*>/gi,
    (match, href) => {
      const cssPath = path.join(ROOT, 'dist', href.replace(/^\//, ''));
      if (!fs.existsSync(cssPath)) return match;
      const css = fs.readFileSync(cssPath, 'utf8');
      const safeCss = css.replace(/<\/style/gi, '<\\/style');
      return `<style>${safeCss}</style>`;
    }
  );

  // Inline module script(s)
  html = html.replace(
    /<script\s+[^>]*type=["']module["'][^>]*src=["'](\/assets\/[^"']+\.js)["'][^>]*>\s*<\/script>/gi,
    (match, src) => {
      const jsPath = path.join(ROOT, 'dist', src.replace(/^\//, ''));
      if (!fs.existsSync(jsPath)) return match;
      const js = fs.readFileSync(jsPath, 'utf8');
      // Prevent any literal </script> inside bundled JS from breaking HTML parser
      const safeJs = js.replace(/<\/script/gi, '<\\/script');
      return `<script type="module">${safeJs}</script>`;
    }
  );

  fs.writeFileSync(HTML_OUT, html, 'utf8');
  console.log(
    `Exported standalone HTML -> ${path.relative(ROOT, HTML_OUT)} (${(fs.statSync(HTML_OUT).size / 1024 / 1024).toFixed(2)} MB)`
  );
} else {
  console.warn('dist/index.html not found — run build first to generate nexus_all_in_one.html');
}
