const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const indexPath = path.join(root, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

const audioMarker = 'const wakeAudio=()=>{';
if (!html.includes(audioMarker)) {
  const audioAnchor = 'let AC;';
  const audioPos = html.indexOf(audioAnchor);
  const mvPos = html.indexOf('const mv=', audioPos);
  if (audioPos < 0 || mvPos < 0) {
    throw new Error('Audio engine anchor not found in index.html');
  }
  const wakeCode = " const wakeAudio=()=>{try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume().catch(()=>{})}catch(e){}};document.addEventListener('pointerdown',wakeAudio,{capture:true,passive:true});document.addEventListener('keydown',wakeAudio,{capture:true});";
  html = html.slice(0, audioPos + audioAnchor.length) + wakeCode + html.slice(audioPos + audioAnchor.length);
}

const startMarker = 'function playShot(w){';
const endMarker = 'function playKnifeSlash(';
const start = html.indexOf(startMarker);
const end = start < 0 ? -1 : html.indexOf(endMarker, start);
if (start < 0 || end < 0) {
  throw new Error('Could not locate the existing playShot() function');
}

const replacement = `function playShot(w){
  wakeAudio();
  if(w===2){
    snd(115,.22,.28,'sawtooth',26);nBurst(.34,.24,1800,'lowpass',240);
    setTimeout(()=>snd(680,.045,.07,'square',420),360);
    setTimeout(()=>snd(880,.05,.07,'triangle',1150),490);
  }else if(w===1){
    // STRIKUBE REVOLVER AUDIO FIX: sharp report, heavy low-end body and metallic tail.
    const k=(cfg.volShot??100)/100;
    nBurst(.085,.34*k,3100,'highpass',950);
    nBurst(.22,.38*k,520,'lowpass',90);
    snd(170,.22,.35*k,'sawtooth',38);
    setTimeout(()=>snd(780,.045,.075*k,'triangle',340),45);
    setTimeout(()=>snd(1180,.035,.035*k,'square',560),95);
  }else{
    snd(150,.09,.15,'sawtooth',42);nBurst(.09,.15,2600,'bandpass',900);
  }
}`;

const existing = html.slice(start, end);
if (!existing.includes('STRIKUBE REVOLVER AUDIO FIX')) {
  html = html.slice(0, start) + replacement + '\n' + html.slice(end);
}

fs.writeFileSync(indexPath, html, 'utf8');
console.log('Revolver audio patch applied successfully.');
