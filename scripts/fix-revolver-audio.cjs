const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const marker = 'STRIKUBE_FIX10_GENERATED_REVOLVER_AUDIO';
if (!html.includes(marker)) {
  const pos = html.indexOf('const playStep=');
  if (pos < 0) throw new Error('Could not locate sound helper insertion point');
  const helper = [
    '// ' + marker + ': an offline WAV effect generated locally at runtime.',
    'let revolverShotAudio = null;',
    'let revolverShotObjectUrl = null;',
    'function makeRevolverShotWav() {',
    '  const rate = 44100, duration = 0.38, count = Math.floor(rate * duration);',
    '  const buffer = new ArrayBuffer(44 + count * 2), view = new DataView(buffer);',
    '  const put = (offset, value) => { for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i)); };',
    "  put(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); put(8, 'WAVE');",
    "  put(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);",
    '  view.setUint16(22, 1, true); view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true);',
    '  view.setUint16(32, 2, true); view.setUint16(34, 16, true); put(36, \'data\'); view.setUint32(40, count * 2, true);',
    '  let previous = 0;',
    '  for (let i = 0; i < count; i++) {',
    '    const t = i / rate, noise = Math.random() * 2 - 1, high = noise - previous * 0.78;',
    '    previous = noise;',
    '    const crack = high * Math.exp(-t / 0.017);',
    '    const body = (Math.sin(2 * Math.PI * 88 * t) + 0.32 * Math.sin(2 * Math.PI * 142 * t)) * Math.exp(-t / 0.095);',
    '    const metal = (Math.sin(2 * Math.PI * 735 * t) + 0.42 * Math.sin(2 * Math.PI * 1130 * t)) * Math.exp(-t / 0.105);',
    '    const tail = noise * Math.exp(-Math.max(0, t - 0.035) / 0.13);',
    '    const sample = Math.max(-1, Math.min(1, 0.34 * crack + 0.34 * body + 0.075 * metal + 0.10 * tail));',
    '    view.setInt16(44 + i * 2, sample * 32767, true);',
    '  }',
    '  return buffer;',
    '}',
    'function playRevolverShot() {',
    '  const volume = Math.max(0, Math.min(1, ((cfg.volMaster ?? 100) / 100) * ((cfg.volShot ?? 100) / 100)));',
    '  if (volume <= 0.001) return;',
    '  try {',
    '    if (!revolverShotAudio) {',
    "      const blob = new Blob([makeRevolverShotWav()], { type: 'audio/wav' });",
    '      revolverShotObjectUrl = URL.createObjectURL(blob);',
    '      revolverShotAudio = new Audio(revolverShotObjectUrl);',
    "      revolverShotAudio.preload = 'auto';",
    '    }',
    '    revolverShotAudio.volume = volume;',
    '    try { revolverShotAudio.pause(); revolverShotAudio.currentTime = 0; } catch (e) {}',
    '    const result = revolverShotAudio.play();',
    "    if (result && typeof result.catch === 'function') result.catch(() => playRevolverShotFallback(volume));",
    '  } catch (e) { playRevolverShotFallback(volume); }',
    '}',
    'function playRevolverShotFallback(volume) {',
    '  const k = Math.max(0, Math.min(1, volume));',
    "  nBurst(.075, .40 * k, 3200, 'highpass', 850);",
    "  nBurst(.20, .42 * k, 560, 'lowpass', 85);",
    "  snd(155, .19, .42 * k, 'sawtooth', 34);",
    "  setTimeout(() => snd(760, .045, .085 * k, 'triangle', 310), 38);",
    "  setTimeout(() => snd(1120, .035, .045 * k, 'square', 520), 88);",
    '}',
    ''
  ].join('\n');
  html = html.slice(0, pos) + helper + html.slice(pos);
}

const start = html.indexOf('function playShot(');
const end = html.indexOf('function playKnifeSlash(', start);
if (start < 0 || end < 0) throw new Error('Could not locate playShot()');
const replacement = [
  'function playShot(w, name) {',
  '  wakeAudio();',
  "  if (w === 1 || /revolver|револьвер/i.test(String(name || ''))) { playRevolverShot(); return; }",
  '  if (w === 2) {',
  "    snd(115, .22, .28, 'sawtooth', 26); nBurst(.34, .24, 1800, 'lowpass', 240);",
  "    setTimeout(() => snd(680, .045, .07, 'square', 420), 360);",
  "    setTimeout(() => snd(880, .05, .07, 'triangle', 1150), 490);",
  '  } else {',
  "    snd(150, .09, .15, 'sawtooth', 42); nBurst(.09, .15, 2600, 'bandpass', 900);",
  '  }',
  '}',
  ''
].join('\n');
html = html.slice(0, start) + replacement + html.slice(end);

if (html.includes('setTimeout(shell,420);playShot(cur)')) {
  html = html.replace('setTimeout(shell,420);playShot(cur)', 'setTimeout(shell,420);playShot(cur,w.n)');
}
const remoteOld = "if(e.k==='t'){const a=e.a.slice();if(e.by===myId)a[1]-=.15;tracer(a,e.b,tcol(e.by));const s=ents[e.by];if(s){s.kick=1;const fireW=(e.w===undefined?s.w:e.w),f=s.gs[fireW]&&s.gs[fireW].userData.mf;if(f){f.visible=true;setTimeout(()=>f.visible=false,78)}}}";
const remoteNew = "if(e.k==='t'){const a=e.a.slice();if(e.by===myId)a[1]-=.15;tracer(a,e.b,tcol(e.by));const s=ents[e.by];if(s){s.kick=1;const fireW=(e.w===undefined?s.w:e.w),f=s.gs[fireW]&&s.gs[fireW].userData.mf;if(f){f.visible=true;setTimeout(()=>f.visible=false,78)}}if(e.by!==myId)playShot(e.w)}";
if (html.includes(remoteOld) && !html.includes('if(e.by!==myId)playShot(e.w)')) html = html.replace(remoteOld, remoteNew);

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Applied Fix10 generated revolver audio:', indexPath);
