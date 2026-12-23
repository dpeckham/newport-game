// Optional release builder. The source version in index.html needs no build.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const inline = process.argv.includes('--inline');
process.chdir(path.resolve(__dirname, '..'));
const read = (name) => fs.readFileSync(name, 'utf8');
async function packageGame() {
  let html = read('index.html').replace(
    /<script defer src="(.+?)"><\/script>/g,
    (_, file) => '<script>\n' + read(file) + '\n</script>',
  );
  html = html
    .replace(
      /url\((.+?\.woff2)\)/g,
      (_, font) => 'url(data:font/woff2;base64,' + fs.readFileSync(font).toString('base64') + ')',
    )
    .replace(
      'assets/icon.svg',
      'data:image/svg+xml;base64,' + fs.readFileSync('assets/icon.svg').toString('base64'),
    );
  // The game source lists each image once. Embed them in place so the
  // resulting HTML can run without other files and without a server.
  const files = [...html.matchAll(/['"]((?:mockups\/pixel|assets\/game)\/([a-z-]+)\.png)['"]/g)];
  if (!files.length || html.includes('<script defer')) throw Error('Incomplete source inlining');
  for (const [, file, key] of files) {
    const atlas = ['people', 'town', 'throws', 'bars', 'board', 'items'].includes(key);
    const width = atlas ? (inline ? 768 : 1254) : inline ? 640 : 960;
    const blob = await sharp(file)
      .resize(width)
      .webp({ quality: inline ? 78 : 94, alphaQuality: 100 })
      .toBuffer();
    html = html.replace(file, () => 'data:image/webp;base64,' + blob.toString('base64'));
  }
  if (inline) {
    html = html
      .replaceAll('min(100%,calc((100dvh - var(--bottom)) * 16 / 9))', '100%')
      .replace('min-height:100dvh', 'width:100%')
      .replace('background:#050b1e;', '')
      .replace('color:#fff6dd;', 'color:var(--foreground);')
      .replace('</style>', 'main{width:100%} #expand{display:none} body{display:block} </style>');
  }
  const licenses = ['jersey-10', 'press-start-2p'].map((font) =>
    read('mockups/type/' + font + '-OFL.txt'),
  );
  html += '\n<!-- ' + licenses.join('\n') + ' -->\n';
  const out = inline ? process.argv[3] : 'Tourist-Season.html';
  fs.writeFileSync(out, html);
  console.log(out, Buffer.byteLength(html), 'bytes');
}
packageGame().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
