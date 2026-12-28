// 두 가지 재생 방식:  내장 곡 = Web Audio로 실시간 연주,  내 음원 = <audio>
const Engine = (() => {
  let ctx, master, bus, wet, noise, timer, step, t0 = 0, startPos = 0, track = null, live = false, vol = 0.8;
  const el = new Audio();
  let elUrl = null;
  const SCALE = {0:[0,2,4,5,7,9,11], 1:[0,2,3,5,7,8,10]};
  const PROGS = {0:[[0,4,5,3],[0,5,3,4],[3,4,2,5],[0,2,3,4]], 1:[[0,5,2,6],[0,3,5,4],[5,6,0,0],[0,6,5,6]]};

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = vol;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
    const conv = ctx.createConvolver(), n = ctx.sampleRate * 2.2, ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/n, 3); }
    conv.buffer = ir; wet = ctx.createGain(); wet.gain.value = .28; wet.connect(conv).connect(master);
    noise = ctx.createBuffer(1, ctx.sampleRate * .4, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random()*2-1;
  }
  const rnd = (...a) => { let h = 2166136261; for (const c of a.join()) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h>>>13; h = Math.imul(h, 1540483477); return ((h ^ h>>>15)>>>0) / 4294967296; };
  const hz = m => 440 * Math.pow(2, (m-69)/12);
  function deg(tr, d) { const s = SCALE[tr.minor]; return tr.root + 12*Math.floor(d/7) + s[((d%7)+7)%7]; }

  function tone(m, t, dur, type, g, atk = .01, cut = 2400, det = 0) {
    const o = ctx.createOscillator(), a = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = hz(m); o.detune.value = det;
    f.type = 'lowpass'; f.frequency.value = cut;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t+atk);
    a.gain.setTargetAtTime(0, t + Math.max(atk, dur*.55), dur*.25);
    o.connect(f).connect(a).connect(bus); o.start(t); o.stop(t + dur*2 + .1);
  }
  function hit(t, type, freq, len, g) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), a = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq;
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0005, t+len);
    s.connect(f).connect(a).connect(bus); s.start(t); s.stop(t+len);
  }
  function kick(t, g) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t+.13);
    a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t+.3);
    o.connect(a).connect(bus); o.start(t); o.stop(t+.32);
  }

  function playStep(tr, n, t, sd, first) {
    const bar = Math.floor(n/16), s = n%16, seed = tr.id;
    const progs = PROGS[tr.minor], section = Math.floor(bar/8);
    const prog = progs[Math.floor(rnd(seed,'p',section%2)*progs.length)], root = prog[bar%4];
    const st = tr.style, bars = Math.floor(tr.dur/(sd*16));
    const quiet = bar < 4 || bar > bars-4 || section%5 === 3;   // 도입 / 브레이크 / 마무리
    const chord = [0,2,4,6].map(x => deg(tr, root+x));
    if (s === 0 || first) {
      const len = (16-s)*sd;
      if (st === 'folk') chord.forEach((m,i) => tone(m, t+i*.025, len*.8, 'triangle', .07, .005, 1800));
      else chord.forEach((m,i) => {
        const type = st === 'lofi' ? 'triangle' : 'sawtooth', cut = st === 'synth' ? 1100 : st === 'dream' ? 750 : 1300, g = st === 'lofi' ? .065 : .03;
        tone(m, t, len, type, g, st === 'lofi' ? .02 : .25, cut, -6); tone(m, t, len, type, g, st === 'lofi' ? .02 : .25, cut, 7);
      });
    }
    if (st === 'folk' && s%2 === 0) tone(chord[[0,2,1,3,2,1,3,2][s/2]]+12, t, sd*3, 'triangle', .055, .004, 2600);
    if (st === 'synth' && !quiet) tone(chord[s%4]+12, t, sd*1.1, 'square', .018, .004, 900+700*Math.sin(n/40));
    if (st === 'dream' && s%4 === 2) tone(chord[(s>>2)%4]+12, t, sd*5, 'sine', .05, .02);
    if (bar >= 2) {
      const b = deg(tr, root)-24;
      if (st === 'synth' ? s%4 === 2 : s === 0 || s === 10) tone(b+12*(b<30), t, sd*(st==='synth'?2:6), st==='synth'?'sawtooth':'triangle', st==='synth'?.1:.2, .008, 420);
    }
    if (!quiet) {
      const sw = st === 'lofi' && s%2 ? sd*.3 : 0;
      if (st === 'synth' ? s%4 === 0 : s === 0 || s === 10 || (st === 'lofi' && s === 7)) kick(t+sw, st === 'folk' ? .28 : .5);
      if (s === 4 || s === 12) hit(t, 'bandpass', 1700, st === 'dream' ? .28 : .16, st === 'folk' ? .1 : .22);
      if (s%2 === 0 || rnd(seed,'h',n%32) > .75) hit(t+sw, 'highpass', 7500, s%4 === 2 ? .09 : .04, .055);
    }
    if (bar >= 4 && section%5 !== 3) {                          // 멜로디: 4마디 모티프를 반복·변주
      const k = [seed, section%2, bar%4, s];
      if (s%2 === 0 && rnd(...k) > (s%4 === 0 ? .45 : .72)) {
        const d = root + [0,2,4,7,1,5][Math.floor(rnd(...k,'n')*6)];
        tone(deg(tr,d)+12, t, sd*(2+Math.floor(rnd(...k,'l')*4)), st === 'synth' ? 'square' : 'sine', st === 'synth' ? .04 : .11, .015, 2200);
      }
    }
  }

  function halt() {
    clearInterval(timer); timer = null;
    if (bus) { const b = bus; b.gain.setTargetAtTime(0, ctx.currentTime, .02); setTimeout(() => b.disconnect(), 200); bus = null; }
  }
  function position() {
    if (!track) return 0;
    if (track.local) return el.currentTime || 0;
    return live ? Math.max(0, Math.min(track.dur, startPos + ctx.currentTime - t0)) : startPos;
  }
  async function play(tr, pos = 0, url) {
    halt(); el.pause(); track = tr; live = true;
    if (tr.local) {
      if (elUrl !== url) { elUrl = url; el.src = url; }
      el.volume = vol; el.currentTime = pos;
      return el.play();
    }
    init(); ctx.resume();
    bus = ctx.createGain(); bus.connect(master); bus.connect(wet);
    const sd = 60/tr.bpm/4;
    startPos = pos; t0 = ctx.currentTime + .06; step = Math.ceil(pos/sd - 1e-6);
    let first = true;
    const tick = () => {
      while (step*sd < tr.dur-1 && t0 + step*sd - startPos < ctx.currentTime + 1.4) {   // 탭이 뒤로 가도 끊기지 않게 미리 예약
        playStep(tr, step, t0 + step*sd - startPos, sd, first); first = false; step++;
      }
    };
    tick(); timer = setInterval(tick, 100);
  }
  function pause() { startPos = position(); live = false; halt(); el.pause(); }
  function seek(p) { startPos = p; if (track?.local) el.currentTime = p; }   // 일시정지 상태에서만 사용
  function setVolume(v) { vol = v; el.volume = v; if (master) master.gain.value = v; }
  return {play, pause, seek, position, setVolume, ended: () => track && live && (track.local ? el.ended : position() >= track.dur - .05), el};
})();

// 내 음원 파일은 브라우저 안(IndexedDB)에만 저장됩니다.
const Files = (() => {
  let p;
  const open = () => p ||= new Promise((ok, no) => {
    const r = indexedDB.open('yegeonmusic', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('files');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((ok, no) => {
      const tx = db.transaction('files', mode), r = fn(tx.objectStore('files'));
      tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
    });
  };
  return {put:(id,f)=>run('readwrite',s=>s.put(f,id)), get:id=>run('readonly',s=>s.get(id)), del:id=>run('readwrite',s=>s.delete(id)), clear:()=>run('readwrite',s=>s.clear())};
})();
