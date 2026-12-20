import { build, context } from 'esbuild';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const watch = process.argv.includes('--watch');

function options(entry, outfile) {
  return {
    entryPoints: [path.join(root, entry)],
    outfile: path.join(root, outfile),
    bundle: true,
    minify: true,
    sourcemap: false,
    target: ['es2020'],
    logLevel: 'info',
  };
}

const jsBuild = options('frontend/js/main.js', 'static/js/app.js');
const cssBuild = options('frontend/css/vendor.css', 'static/css/vendor/swiper.css');

if (watch) {
  const jsCtx = await context(jsBuild);
  const cssCtx = await context(cssBuild);
  await Promise.all([jsCtx.watch(), cssCtx.watch()]);
  console.log('Наблюдение за frontend/ включено');
} else {
  await Promise.all([build(jsBuild), build(cssBuild)]);
  console.log('Собрано: static/js/app.js, static/css/vendor/swiper.css');
}
