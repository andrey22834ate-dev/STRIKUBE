const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const marker = 'STRIKUBE_TEMP_ALL_SKINS_TEST';
const saveLine = 'const save=()=>{inv.coins=Math.max(0,inv.coins);inv.elo=Math.max(0,inv.elo);try{localStorage.bs_inv=JSON.stringify(inv)}catch(e){}};';

if (html.includes(marker)) {
  console.log('STRIKUBE temporary all-skins mode is already enabled.');
  process.exit(0);
}

const matches = html.split(saveLine).length - 1;
if (matches !== 1) {
  throw new Error('Could not safely locate the inventory save function (matches: ' + matches + ').');
}

const unlockCode = [
  saveLine,
  '',
  '// ' + marker + ': unlock every cosmetic only in this temporary EXE build.',
  'if (!Array.isArray(SK) || SK.length !== 7) throw new Error("Unexpected STRIKUBE skin catalog.");',
  'inv.own = SK.map(category => category.map((_, index) => index));',
  'save();',
  ''
].join('\n');

html = html.replace(saveLine, unlockCode);

if (!html.includes(marker) || !html.includes('inv.own = SK.map(category => category.map((_, index) => index));')) {
  throw new Error('Temporary all-skins patch verification failed.');
}

fs.writeFileSync(indexPath, html, 'utf8');
const categorySizes = [12, 11, 8, 7, 7, 6, 6];
console.log('Temporary test build: all ' + categorySizes.reduce((a, b) => a + b, 0) + ' catalog skins are unlocked.');
console.log('Unlocked categories: ' + categorySizes.join(', '));
