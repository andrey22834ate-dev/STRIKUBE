const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
const marker = 'STRIKUBE_FIX11_REVOLVER_AUDIO';

const audioCode = [
  '// STRIKUBE_FIX11_REVOLVER_AUDIO: native Web Audio buffer, no external file or media element.',
  'let revolverShotBuffer = null;',
  'function wakeAudio() {',
  '  try {',
  '    const Ctx = window.AudioContext || window.webkitAudioContext;',
  '    if (!Ctx) return null;',
  "    if (!AC || AC.state === 'closed') AC = new Ctx();",
  "    if (AC.state === 'suspended') {",
  '      const resumeResult = AC.resume();',
  "      if (resumeResult && typeof resumeResult.catch === 'function') resumeResult.catch(() => {});",
  '    }',
  '    return AC;',
  '  } catch (e) { return null; }',
  '}',
  'function makeRevolverShotBuffer(ctx) {',
  '  const rate = ctx.sampleRate || 44100;',
  '  const duration = 0.42;',
  '  const count = Math.floor(rate * duration);',
  '  const buffer = ctx.createBuffer(1, count, rate);',
  '  const data = buffer.getChannelData(0);',
  '  let previous = 0;',
  '  for (let i = 0; i < count; i++) {',
  '    const t = i / rate;',
  '    const noise = Math.random() * 2 - 1;',
  '    const high = noise - previous * 0.82;',
  '    previous = noise;',
  '    const crack = high * Math.exp(-t / 0.014);',
  '    const body = (Math.sin(2 * Math.PI * 92 * t) + 0.30 * Math.sin(2 * Math.PI * 148 * t)) * Math.exp(-t / 0.105);',
  '    const metal = (Math.sin(2 * Math.PI * 720 * t) + 0.38 * Math.sin(2 * Math.PI * 1160 * t)) * Math.exp(-t / 0.12);',
  '    const tail = noise * Math.exp(-Math.max(0, t - 0.03) / 0.15);',
  '    data[i] = Math.max(-1, Math.min(1, 0.43 * crack + 0.37 * body + 0.075 * metal + 0.105 * tail));',
  '  }',
  '  return buffer;',
  '}',
  'function playRevolverShot() {',
  '  const shotVolume = Math.max(0, Math.min(1, (cfg.volShot ?? 100) / 100));',
  '  if (shotVolume <= 0.001) return;',
  '  try {',
  '    const ctx = wakeAudio();',
  "    if (!ctx) throw new Error('Web Audio is unavailable');",
  '    if (!revolverShotBuffer || revolverShotBuffer.sampleRate !== ctx.sampleRate) {',
  '      revolverShotBuffer = makeRevolverShotBuffer(ctx);',
  '    }',
  '    const source = ctx.createBufferSource();',
  '    const gain = ctx.createGain();',
  '    source.buffer = revolverShotBuffer;',
  '    gain.gain.setValueAtTime(Math.min(1, mv() * shotVolume * 0.95), ctx.currentTime);',
  '    source.connect(gain);',
  '    gain.connect(ctx.destination);',
  '    source.start(0);',
  '  } catch (e) {',
  '    try {',
  "      nBurst(.075, .42 * shotVolume, 3200, 'highpass', 850);",
  "      nBurst(.20, .40 * shotVolume, 560, 'lowpass', 85);",
  "      snd(155, .19, .42 * shotVolume, 'sawtooth', 34);",
  "      setTimeout(() => snd(760, .045, .085 * shotVolume, 'triangle', 310), 38);",
  "      setTimeout(() => snd(1120, .035, .045 * shotVolume, 'square', 520), 88);",
  '    } catch (_) {}',
  '  }',
  '}',
  ''
].join('\n');

if (!html.includes(marker)) {
  const fix10Start = html.indexOf('// STRIKUBE_FIX10_GENERATED_REVOLVER_AUDIO');
  const playStepPos = html.indexOf('const playStep=');
  if (playStepPos < 0) throw new Error('Could not locate audio helper insertion point');
  if (fix10Start >= 0) html = html.slice(0, fix10Start) + audioCode + html.slice(playStepPos);
  else html = html.slice(0, playStepPos) + audioCode + html.slice(playStepPos);
}

const startShot = html.indexOf('function playShot(');
const endShot = html.indexOf('function playKnifeSlash(', startShot);
if (startShot < 0 || endShot < 0) throw new Error('Could not locate playShot()');
const shotFunction = [
  'function playShot(w, name) {',
  '  try { wakeAudio(); } catch (e) {}',
  "  if (w === 1 || /revolver|револьвер/i.test(String(name || ''))) {",
  '    playRevolverShot();',
  '    return;',
  '  }',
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
html = html.slice(0, startShot) + shotFunction + html.slice(endShot);

const ammoTail = 'ammo[cur]--;nx=now()+w.rate;kick=1;sh=w.rec*25;pitch+=w.rec*(scoped&&cur===2?.5:1);yaw+=(Math.random()-.5)*w.rec;';
if (!html.includes(ammoTail)) throw new Error('Could not locate weapon fire start');
if (!html.slice(html.indexOf(ammoTail), html.indexOf(ammoTail) + ammoTail.length + 40).includes('playShot(cur,w.n)')) {
  html = html.replace(ammoTail, ammoTail + 'playShot(cur,w.n);');
}

const firePattern = /send\(\{t:'s',o:\[o\.x,o\.y,o\.z\],d:\[d\.x,d\.y,d\.z\],w:cur\}\);\s*const f=wp\[cur\]\.userData\.mf;f\.visible=true;setTimeout\(\(\)=>f\.visible=false,45\);lastShot=now\(\);fl2\.intensity=3;setTimeout\(\(\)=>fl2\.intensity=0,50\);setTimeout\(shell,420\);playShot\(cur(?:,w\.n)?\)\}/;
if (firePattern.test(html)) {
  const safeTail = [
    "send({t:'s',o:[o.x,o.y,o.z],d:[d.x,d.y,d.z],w:cur});",
    '  const gun=wp[cur],muzzle=gun&&gun.userData&&gun.userData.mf;if(muzzle){muzzle.visible=true;setTimeout(()=>{muzzle.visible=false},45)}lastShot=now();if(fl2){fl2.intensity=3;setTimeout(()=>{fl2.intensity=0},50)}if(typeof shell===\'function\')setTimeout(shell,420)}'
  ].join('\n');
  html = html.replace(firePattern, safeTail);
} else if (html.includes('const f=wp[cur].userData.mf')) {
  throw new Error('Found unsafe muzzle flash expression, but could not replace fire() tail');
}

const remoteShotOld = "if(e.k==='t'){const a=e.a.slice();if(e.by===myId)a[1]-=.15;tracer(a,e.b,tcol(e.by));const s=ents[e.by];if(s){s.kick=1;const fireW=(e.w===undefined?s.w:e.w),f=s.gs[fireW]&&s.gs[fireW].userData.mf;if(f){f.visible=true;setTimeout(()=>f.visible=false,78)}}}";
const remoteShotNew = "if(e.k==='t'){const a=e.a.slice();if(e.by===myId)a[1]-=.15;tracer(a,e.b,tcol(e.by));const s=ents[e.by];if(s){s.kick=1;const fireW=(e.w===undefined?s.w:e.w),rg=s.gs[fireW],f=rg&&rg.userData&&rg.userData.mf;if(f){f.visible=true;setTimeout(()=>{f.visible=false},78)}}if(e.by!==myId)playShot(e.w)}";
if (html.includes(remoteShotOld)) html = html.replace(remoteShotOld, remoteShotNew);

html = html.replace('function shell(){wg.getWorldPosition(V);burst(V,0xd9a441,1,1.5,.04,1,2)}', 'function shell(){if(!wg||!V)return;wg.getWorldPosition(V);burst(V,0xd9a441,1,1.5,.04,1,2)}');


const peerMarker = 'STRIKUBE_FIX12_SHARED_PEER_SERVER';
if (!html.includes('STRIKUBE_RENDER_WEBSOCKET_ONLINE') && !html.includes(peerMarker)) {
  const peerConfigOld = 'const PEER_CFG={debug:0,config:{iceCandidatePoolSize:10,iceServers:[';
  const peerConfigNew = "/* " + peerMarker + " */const PEER_CFG={debug:0,host:'0.peerjs.com',port:443,path:'/',secure:true,config:{iceCandidatePoolSize:10,iceServers:[";
  if (!html.includes(peerConfigOld)) throw new Error('Could not find the shared PeerJS configuration');
  html = html.replace(peerConfigOld, peerConfigNew);
}

if (!html.includes(marker) || !html.includes('function wakeAudio()') || html.includes('const f=wp[cur].userData.mf') || !html.includes('playShot(cur,w.n);')) {
  throw new Error('Fix11 verification failed');
}
fs.writeFileSync(indexPath, html, 'utf8');
console.log('STRIKUBE Fix11: revolver audio, Web Audio wake-up, fire() and muzzle-flash guards applied.');
