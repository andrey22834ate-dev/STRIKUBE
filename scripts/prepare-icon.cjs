const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const root = path.resolve(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const match = html.match(/<link\\s+rel=["']icon["'][^>]*href=["']data:image\\/png;base64,([^"']+)["'][^>]*>/i);
  if (!match) {
    throw new Error('Embedded STRIKUBE PNG icon was not found in index.html');
  }

  const assetsDir = path.join(root, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  const pngPath = path.join(assetsDir, 'strikube-source.png');
  const icoPath = path.join(assetsDir, 'strikube.ico');

  fs.writeFileSync(pngPath, Buffer.from(match[1], 'base64'));
  const pngToIcoModule = await import('png-to-ico');
  const pngToIco = pngToIcoModule.default || pngToIcoModule;
  const icoBuffer = await pngToIco(pngPath);
  fs.writeFileSync(icoPath, icoBuffer);
  fs.unlinkSync(pngPath);

  console.log('Created embedded Windows icon:', icoPath, icoBuffer.length, 'bytes');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
