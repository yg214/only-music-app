const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;

/* ---------- 저장되는 상태 ---------- */
const KEY = 'yegeonmusic';
const fresh = () => ({name:'yegeon', ready:false, genres:[], moods:['midnight'], likes:[], saved:[], follows:[], lists:structuredClone(DEFAULT_LISTS),
  local:[], recent:[], seen:[], stats:{}, volume:.8, notify:true});
let S = fresh();
try { S = {...S, ...JSON.parse(localStorage.getItem(KEY) || '{}')}; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
const month = () => { const d = new Date(), k = `${d.getFullYear()}-${d.getMonth()+1}`; return S.stats[k] ||= {plays:0, secs:0, fresh:0}; };
const track = id => TRACKS.find(t => t.id === id) || S.local.find(t => t.id === id);
const songs = ids => ids.map(track).filter(Boolean);
const list = id => id === 'likes' ? {id, name:'좋아요 누른 음악', desc:'마음에 담아 둔 곡', cover:'pink', tracks:S.likes}
  : id === 'recent' ? {id, name:'최근 들은 음악', desc:'다시 듣고 싶은 순간', cover:'forest', tracks:S.recent}
  : id === 'local' ? {id, name:'내 음원', desc:'이 기기에서 추가한 음악', cover:'peach', tracks:S.local.map(t => t.id)}
  : S.lists.find(l => l.id === id) || CURATED.find(l => l.id === id);
const toggle = (arr, v) => { const i = arr.indexOf(v); i < 0 ? arr.unshift(v) : arr.splice(i,1); return i < 0; };

/* ---------- 그림 조각 ---------- */
function cover(k, cls = '') {
  const [bg,a,b,d] = PALETTES[k] || PALETTES.night, dark = ['night','slate','forest','violet'].includes(k);
  return `<div class="cover"><svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="100" height="100" fill="${bg}"/>
  <circle cx="66" cy="32" r="27.5" fill="${a}"/><circle cx="27.5" cy="72" r="21.5" fill="${b}"/><path d="M20 21.5h43" stroke="#fff" stroke-width="1" opacity="${dark?.6:.8}"/>
  <g class="${cls}"><circle cx="50" cy="57" r="17.5" fill="${d}" stroke="#fff" stroke-width=".8"/><path d="M50 44a13 13 0 0 1 13 13" fill="none" stroke="#fff" stroke-width=".6" opacity=".45"/></g><circle cx="50" cy="57" r="3.2" fill="#fff"/></svg></div>`;
}
const I = (p, s = 22, fill) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const P = {
  home:'<path d="M3 11l9-7 9 7M5.5 10v10h13V10M10 20v-5h4v5"/>', search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  chart:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5" fill="currentColor"/><circle cx="17.5" cy="16" r="2.5" fill="currentColor"/>',
  library:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9h10M7 13h10"/>', heart:'<path d="M12 20S3.5 15 3.5 9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 6-8.5 11-8.5 11z"/>',
  dots:'<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="2.6"/>', back:'<path d="M15 5l-7 7 7 7"/>', up:'<path d="M6 18L18 6M9 6h9v9"/>', plus:'<path d="M12 5v14M5 12h14"/>', go:'<path d="M9 5l7 7-7 7"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>', pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>', next:'<path d="M3 6v12l9-6zM12 6v12l9-6z"/>', prev:'<path d="M21 6v12l-9-6zM12 6v12l-9-6z"/>',
  list:'<path d="M4 7h16M4 12h16M4 17h10"/>', x:'<path d="M6 6l12 12M18 6L6 18"/>',
};
const status = () => `<div class="status"><span class="clock">${clock()}</span><svg width="44" height="12" viewBox="0 0 44 12" fill="currentColor" aria-hidden="true"><path d="M0 8h3v4H0zM4.5 5.500h3V12h-3zM9 3h3v9H9z"/><rect x="21" y=".5" width="20" height="11" rx="3" fill="none" stroke="currentColor"/><rect x="23" y="2.500" width="16" height="7" rx="1.500"/><path d="M42.500 4v4z"/></svg></div>`;
const clock = () => { const d = new Date(); return `${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`; };
const btn = (act, arg, label, inner, cls = 'ic') => `<button class="${cls}" data-act="${act}" data-arg="${esc(arg)}" aria-label="${esc(label)}">${inner}</button>`;
const heart = id => { const on = S.likes.includes(id); return btn('like', id, on ? '좋아요 취소' : '좋아요', I(P.heart,20,on), 'ic'+(on?' on':'')); };
const more = (id, ctx = '') => btn('more', id+'|'+ctx, '더보기', I(P.dots));

// ctx: 누른 곡이 속한 목록 (이어서 재생할 곡들)
let ctxs = {};
function row(t, ctx, right, rank) {
  return `<div class="row${P_.cur?.id === t.id ? ' now' : ''}" data-row="${t.id}"><button class="main" data-act="play" data-arg="${t.id}|${ctx}">
    ${rank ? `<span class="rank">${String(rank).padStart(2,'0')}</span>` : ''}${cover(t.cover)}<span class="tx"><b>${esc(t.title)}</b><span class="sub" style="display:block">${esc(t.artist)}${right === 'heart' && t.genre ? ' · '+esc(t.genre) : ''}</span></span></button>${right === 'heart' ? heart(t.id) : more(t.id, ctx)}</div>`;
}
const rows = (ts, ctx, right, rank) => { ctxs[ctx] = ts.map(t => t.id); return ts.map((t,i) => row(t, ctx, right, rank && i+1)).join(''); };
const plRow = l => `<button class="row" style="width:100%" data-act="go" data-arg="playlist/${l.id}">${cover(l.cover).replace('class="cover"','class="cover" style="width:72px;height:72px"')}<span class="tx"><b class="serif" style="font-size:15px">${esc(l.name)}</b><span class="sub" style="display:block">${esc(l.desc || '나만의 플레이리스트')} · ${songs(l.tracks).length}곡</span></span><span style="color:var(--v)">${I(P.go,16)}</span></button>`;
const sec = (t, link = '') => `<div class="sec"><h2>${t}</h2>${link}</div>`;
const link = (label, to) => `<button class="link" data-act="go" data-arg="${to}">${label}</button>`;
const total = ts => { const m = Math.round(ts.reduce((a,t) => a+t.dur, 0)/60); return m >= 60 ? `${Math.floor(m/60)}시간 ${m%60}분` : `${m}분`; };
const hello = () => { const h = new Date().getHours(); return h < 5 ? '아직 잠들지 않은 밤이네요' : h < 11 ? '좋은 아침이에요' : '오늘은 어떤 음악이 필요해요?'; };
const forYou = () => { const sc = t => (S.moods.includes(t.mood)?2:0) + (S.genres.some(g => t.genre.includes(g))?2:0); return [...TRACKS].sort((a,b) => sc(b)-sc(a)); };

/* ---------- 화면 ---------- */
let genre = '모든 장르', query = '', region = '전체', step = 1;
const V = {
  splash: () => `<section class="full splash"><svg class="art" viewBox="0 0 390 560" preserveAspectRatio="xMidYMin slice" width="100%" aria-hidden="true">
    <circle cx="108" cy="330" r="206" fill="#704DE5"/><circle cx="318" cy="168" r="138" fill="#F5D3E8"/><circle cx="228" cy="340" r="114" fill="#A2BCF6"/>
    <g class="disc"><circle cx="228" cy="340" r="79" fill="#241C3B"/>${[36,42,48,54,60].map(r => `<circle cx="228" cy="340" r="${r}" fill="none" stroke="#704DE5" stroke-dasharray="${r*5.9} ${r*.383}"/>`).join('')}</g></svg>
    ${status()}<div class="txt"><h1 class="serif">PLAY YOUR<br>OWN MOOD.</h1><p class="serif" style="color:var(--pink);font-size:20px;font-weight:700;margin-top:24px">only ${esc(S.name)}music</p><p style="margin-top:6px;color:#D8D2E6">음악으로 완성하는 나만의 순간</p>
    <button class="btn" data-act="start">나의 플레이리스트 시작하기</button></div></section>`,

  onboard: () => {
    const body = step === 1
      ? [`어떤 장르를<br>자주 들으세요?`, '여러 개를 골라도 좋아요.', `<div class="g2">${Object.entries(GENRES).slice(1).map(([k,g]) => `<button class="pick flat ${S.genres.includes(g)?'on':''}" aria-pressed="${S.genres.includes(g)}" data-act="pickGenre" data-arg="${esc(g)}"><b>${k}</b></button>`).join('')}</div>`]
      : step === 2 ? [`지금 당신의 무드는<br>어떤 색인가요?`, '좋아하는 무드를 골라 더 잘 맞는 음악을 추천받아요.', `<div class="g2">${Object.entries(MOODS).map(([k,m]) => `<button class="pick ${S.moods.includes(k)?'on':''}" aria-pressed="${S.moods.includes(k)}" data-act="pickMood" data-arg="${k}">${cover(m.cover)}<b>${m.ko}</b></button>`).join('')}</div>`]
      : [`어떤 이름으로<br>불러 드릴까요?`, '홈 화면과 마이페이지에 표시돼요.', `<input class="field" id="name" maxlength="16" value="${esc(S.name)}" aria-label="이름">`];
    return `<section class="full">${status()}<div class="pad" style="flex:1;display:flex;flex-direction:column"><div class="head" style="align-items:center"><span class="link">0${step} / 03</span>${step > 1 ? '<button class="link" data-act="stepBack">이전</button>' : ''}</div>
      <div class="prog"><i style="width:${step/3*100}%"></i></div><h1>${body[0]}</h1><p class="sub" style="margin:10px 0 24px">${body[1]}</p>${body[2]}
      <div style="margin-top:auto;padding-top:28px"><button class="btn" data-act="stepNext">${step < 3 ? '다음' : '내 취향으로 음악 시작하기'}</button></div></div></section>`;
  },

  home: () => `${status()}<div class="pad"><div class="head"><div><h1 class="serif" style="font-size:25px">only ${esc(S.name)}music</h1><p class="sub">${hello()}</p></div>${btn('go','my','마이페이지',esc((S.name[0]||'Y').toUpperCase()),'avatar')}</div>
    <button class="search" data-act="go" data-arg="search">${I(P.search)}아티스트, 노래, 무드를 검색해보세요</button>
    <div class="hero" style="height:200px"><i class="c" style="width:126px;height:126px;background:var(--v);right:4px;top:16px"></i><i class="c" style="width:90px;height:90px;background:var(--pink);right:16px;top:84px"></i><i class="c" style="width:40px;height:40px;background:var(--ink);right:41px;top:109px"></i>
      <span class="eyebrow" style="color:var(--pink)">CURATED FOR YOU</span><h1>느리게 흐르는<br>밤의 온도</h1><p style="font-size:12px;color:#D8D2E6;margin-bottom:10px">생각을 비우고 싶은 순간, ${list('c0').tracks.length}곡</p><button class="pill" data-act="playList" data-arg="c0">${I(P.play,12,1)}바로 듣기</button></div>
    ${sec('당신의 하루에', link('더보기 ↗','search'))}<div class="g3">${['c1','c2','c3'].map(list).map(l => `<button data-act="go" data-arg="playlist/${l.id}">${cover(l.cover)}<b>${l.name}</b><span class="sub">${l.desc}</span></button>`).join('')}</div>
    ${sec('지금 주목할 음악')}${rows(forYou().slice(0,5),'foryou','heart')}</div>`,

  search: () => `${status()}<div class="pad"><div class="head"><div><h1>새로운 음악 찾기</h1><p class="sub">당신의 다음 최애곡을 발견해보세요.</p></div></div>
    <label class="search">${I(P.search)}<input id="q" type="text" placeholder="어떤 음악을 찾고 있나요?" value="${esc(query)}" aria-label="음악 검색" autocomplete="off"></label>
    <div class="chips">${Object.keys(GENRES).map(g => `<button class="${g===genre?'on':''}" data-act="genre" data-arg="${esc(g)}">${esc(g)}</button>`).join('')}</div><div id="results">${results()}</div></div>`,

  chart: () => {
    const d = new Date(), ts = TRACKS.filter(t => region === '전체' || (region === '급상승' ? t.hot : t.region === region));
    return `${status()}<div class="pad"><div class="head"><div><h1>오늘의 인기 차트</h1><p class="sub">${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()} · 매일 업데이트</p></div></div>
    <button class="hero" style="background:var(--v);height:136px" data-act="playCtx" data-arg="chart"><i class="c" style="width:100px;height:100px;background:var(--pink);right:6px;top:8px"></i><i class="c" style="width:62px;height:62px;background:var(--sky);right:16px;top:52px"></i><span class="eyebrow">THE TOP ${TRACKS.length}</span><h1>지금 가장<br>많이 듣는 음악</h1></button>
    <div class="chips" style="margin-bottom:10px">${['전체','국내','해외','급상승'].map(r => `<button class="${r===region?'on':''}" data-act="region" data-arg="${r}">${r}</button>`).join('')}</div><div class="lined">${rows(ts,'chart','more',true)}</div></div>`;
  },

  library: () => {
    const rec = songs(S.recent).slice(0,4), saved = S.saved.map(list).filter(Boolean);
    return `${status()}<div class="pad"><div class="head"><div><h1>내 음악 보관함</h1><p class="sub">내 취향을 모아 두는 가장 좋은 방법</p></div>${btn('add','','추가',I(P.plus))}</div>
    <div class="g2" style="margin-top:18px"><button class="stat" style="background:var(--lav)" data-act="go" data-arg="playlist/likes"><span style="color:var(--v)">${I(P.heart)}</span><div><b>${songs(S.likes).length}</b><span>좋아하는 곡</span></div></button>
    <button class="stat" style="background:var(--pink)" data-act="go" data-arg="playlist/local">${I(P.chart)}<div><b>${S.local.length}</b><span>내 음원</span></div></button></div>
    ${sec('내 플레이리스트','<button class="link" data-act="newList">새로 만들기</button>')}${S.lists.map(plRow).join('') || '<p class="empty">아직 플레이리스트가 없어요. 새로 만들어 보세요.</p>'}
    ${saved.length ? sec('저장한 플레이리스트') + saved.map(plRow).join('') : ''}
    ${sec('최근 재생', rec.length ? link('모두 보기','playlist/recent') : '')}${rec.length ? rows(rec,'recentTop','heart') : '<p class="empty">음악을 재생하면 여기에 모여요.</p>'}</div>`;
  },

  playlist: id => {
    const l = list(id); if (!l) return V.library();
    const ts = songs(l.tracks), own = S.lists.includes(l), cur = CURATED.includes(l), on = S.saved.includes(id);
    return `<div class="phead dark">${status()}<div class="top">${btn('back','','뒤로',I(P.back))}<span>${own ? 'MY PLAYLIST' : cur ? 'SHARED PLAYLIST' : 'LIBRARY'}</span>${own ? btn('listMenu',id,'플레이리스트 메뉴',I(P.dots)) : cur ? btn('savePl',id,on?'저장 취소':'보관함에 저장',I(P.heart,22,on)) : '<span class="ic"></span>'}</div>${cover(l.cover)}<h1 class="serif">${esc(l.name.toUpperCase())}</h1></div>
    <div class="pad"><p class="sub" style="text-align:center;padding:12px 0 16px">${esc(l.desc || '나만의 플레이리스트')}<br>${ts.length}곡 · ${total(ts)}</p>
    <div style="display:flex;gap:10px"><button class="btn" data-act="playList" data-arg="${id}" ${ts.length?'':'disabled'}>${I(P.play,14,1)}전체 재생</button><button class="btn soft" data-act="shuffleList" data-arg="${id}" ${ts.length?'':'disabled'}>랜덤</button></div>
    ${sec('수록곡', id === 'local' ? '<button class="link" data-act="import">+ 음원 추가</button>' : `<span class="link">${ts.length} TRACKS</span>`)}${ts.length ? rows(ts,'pl:'+id,'more') : `<p class="empty">${id === 'local' ? 'MP3, M4A, WAV 파일을 추가해 보세요.<br>파일은 이 브라우저에만 저장돼요.' : '아직 담긴 곡이 없어요.<br>곡 옆의 ··· 버튼으로 추가할 수 있어요.'}</p>`}</div>`;
  },

  artist: name => {
    const ts = [...TRACKS, ...S.local].filter(t => t.artist === name), info = ARTISTS[name] || ['내가 추가한 아티스트.','내 음원에서 찾은 곡들이에요.'], on = S.follows.includes(name);
    return `<div class="ahead dark"><i class="blob" style="width:352px;height:352px;background:var(--v);left:74px;top:-66px"></i><i class="blob" style="width:184px;height:184px;background:var(--pink);left:206px;top:82px"></i><i class="blob" style="width:120px;height:120px;background:var(--ink);left:240px;top:124px"></i>${status()}
      <div class="top">${btn('back','','뒤로',I(P.back))}${btn('share',name,'공유',I(P.up))}</div><div class="nm"><span class="eyebrow">FEATURED ARTIST</span><h1 class="serif" style="${name.length > 7 ? 'font-size:36px' : ''}">${esc(name)}</h1><button class="pill follow" data-act="follow" data-arg="${esc(name)}">${on ? '팔로잉 ✓' : '팔로우'}</button></div></div>
    <div class="pad" style="padding-top:22px"><h2 style="font-size:17px">${info[0]}</h2><p class="sub" style="margin:4px 0 18px">${info[1]}</p><button class="btn" data-act="playCtx" data-arg="artist">${I(P.play,14,1)}아티스트 인기곡 듣기</button>${sec('대표곡')}${rows(ts,'artist','heart')}</div>`;
  },

  my: () => {
    const m = month(), h = m.secs/3600;
    return `${status()}<div class="pad"><div class="head"><h1>마이페이지</h1></div><button style="display:flex;align-items:center;gap:18px;margin:20px 0 22px" data-act="rename"><span style="width:76px;height:76px;border-radius:50%;background:var(--lav);display:grid;place-items:center"><span style="width:42px;height:42px;border-radius:50%;background:var(--v);color:#fff;display:grid;place-items:center;font-weight:700;font-size:18px">${esc((S.name[0]||'Y').toUpperCase())}</span></span><span><b class="serif" style="font-size:22px">${esc(S.name)}</b><span class="sub" style="display:block">오늘도 나만의 리듬으로</span></span></button>
    <button class="hero" data-act="go" data-arg="playlist/local"><span class="eyebrow" style="color:var(--pink)">MY OWN MUSIC</span><h2 style="margin:8px 0 4px">더 깊게, 더 자유롭게</h2><p style="font-size:12px;color:#D8D2E6">내 음원을 추가해 나만의 음악 공간을 완성해보세요.</p></button>
    ${sec('이번 달 내 음악 기록')}<div class="g3"><div class="card"><b>${m.plays}</b><span>재생한 곡</span></div><div class="card"><b>${h >= 1 ? h.toFixed(h < 10 ? 1 : 0)+'h' : Math.floor(m.secs/60)+'m'}</b><span>감상 시간</span></div><div class="card"><b>${m.fresh}</b><span>새로 찾은 곡</span></div></div>
    ${sec('내 음악 관리')}<button class="menu" data-act="go" data-arg="playlist/likes">좋아요 누른 음악</button><button class="menu" data-act="tab" data-arg="library">플레이리스트 관리</button><button class="menu" data-act="go" data-arg="playlist/recent">최근 들은 음악</button><button class="menu" data-act="settings">설정 및 알림</button></div>`;
  },

  now: () => {
    const t = P_.cur; if (!t) return V.home();
    return `<section class="full np dark"><i class="blob" style="width:380px;height:380px;background:var(--slate);left:-72px;top:-60px"></i><i class="blob" style="width:260px;height:260px;background:var(--v);right:-90px;top:200px"></i>${status()}
      <div class="top">${btn('back','','닫기',I(P.back))}<span>NOW PLAYING</span>${more(t.id)}</div>${cover(t.cover,'disc')}
      <div class="low"><div class="head"><div style="min-width:0"><h1 style="overflow-wrap:anywhere">${esc(t.title)}</h1><button class="sub" data-act="go" data-arg="artist/${esc(t.artist)}">${esc(t.artist)}</button></div>${heart(t.id)}</div>
      <input type="range" id="seek" min="0" max="${t.dur}" step="0.1" value="0" aria-label="재생 위치"><div class="times"><span id="pos">0:00</span><span>${fmt(t.dur)}</span></div>
      <div class="ctl"><button class="t ${P_.shuffle?'on':''}" aria-pressed="${P_.shuffle}" data-act="shuffle">랜덤</button>${btn('prev','','이전 곡',I(P.prev,30,1),'s')}${btn('toggle','','재생/일시정지',I(P_.playing?P.pause:P.play,26,1),'p')}${btn('next','','다음 곡',I(P.next,30,1),'s')}<button class="t ${P_.repeat?'on':''}" data-act="repeat">${['반복','전체 반복','한 곡 반복'][P_.repeat]}</button></div>
      <div class="foot"><button data-act="lyrics">♪ 가사 보기</button><button data-act="queue">${I(P.list,16)}재생목록</button></div></div></section>`;
  },
};
function results() {
  const q = query.trim().toLowerCase(), g = GENRES[genre];
  if (!q && !g) { ctxs.pick = ['t6','t12','t16','t19'];
    return `${sec('무드로 탐색하기')}<div class="g2">${Object.entries(MOODS).map(([k,m]) => `<button class="mood" style="background:${m.bg};color:${m.light?'#fff':'var(--ink)'}" data-act="go" data-arg="playlist/m-${k}"><i style="width:88px;height:88px;background:${m.a};right:4px;top:10px"></i><i style="width:48px;height:48px;background:${m.b};right:12px;top:62px"></i><b class="serif">${m.name}</b><span>${m.desc}</span></button>`).join('')}</div>
    <p class="eyebrow" style="color:var(--v);margin-top:28px">EDITOR'S PICK</p><h2 style="margin-bottom:8px">이번 주 놓치면 아쉬운 발견</h2>${rows(songs(ctxs.pick),'pick','heart')}`; }
  const ts = [...TRACKS, ...S.local].filter(t => (!g || t.genre.includes(g)) && (!q || [t.title,t.artist,t.genre,MOODS[t.mood]?.name,MOODS[t.mood]?.ko,MOODS[t.mood]?.desc].join(' ').toLowerCase().includes(q)));
  const names = q ? Object.keys(ARTISTS).filter(a => a.toLowerCase().includes(q)) : [];
  return `${names.length ? sec('아티스트') + `<div class="chips" style="margin-top:0">${names.map(a => `<button data-act="go" data-arg="artist/${a}">${a}</button>`).join('')}</div>` : ''}${sec('곡', `<span class="link">${ts.length}곡</span>`)}${ts.length ? rows(ts,'search','heart') : '<p class="empty">찾는 음악이 없어요. 다른 단어로 검색해 보세요.</p>'}`;
}

/* ---------- 화면 이동 ---------- */
const TABS = {home:'홈', search:'탐색', chart:'차트', library:'보관함'};
let stack = [{v:'splash'}], tab = 'home';
const here = () => stack[stack.length-1];
function render(keep = true) {
  const h = here(), el = $('#screen'), top = keep ? el.scrollTop : h.y || 0;
  el.innerHTML = V[h.v](h.arg); el.scrollTop = top;
  const full = ['splash','onboard','now'].includes(h.v);
  $('#nav').hidden = full;
  $('#nav').innerHTML = Object.entries(TABS).map(([k,l]) => `<button class="${k===tab?'on':''}" ${k===tab?'aria-current="page"':''} data-act="tab" data-arg="${k}">${I(P[k],24)}${l}</button>`).join('');
  drawMini(); tickUI();
}
function drawMini() {
  const t = P_.cur, hide = !t || ['splash','onboard','now'].includes(here().v);
  $('#mini').hidden = hide; if (hide) return;
  $('#mini').innerHTML = `<div class="row"><button class="main" data-act="go" data-arg="now">${cover(t.cover)}<span class="tx"><b>${esc(t.title)}</b><span class="sub" style="display:block">${esc(t.artist)}</span></span></button>${btn('toggle','','재생/일시정지',I(P_.playing?P.pause:P.play,20,1))}${btn('next','','다음 곡',I(P.next,20,1))}</div><i class="bar"></i>`;
}
function go(path) {
  const i = path.indexOf('/'), v = i < 0 ? path : path.slice(0,i), arg = i < 0 ? undefined : path.slice(i+1);
  if (TABS[v]) tab = v;
  if (here().v === v && here().arg === arg) return;
  if (here().v === 'now') stack.pop(); else here().y = $('#screen').scrollTop;
  stack.push({v,arg}); render(false);
}
const back = () => { if (stack.length > 1) stack.pop(); if (TABS[here().v]) tab = here().v; render(false); };
let toastT;
const toast = m => { $('#toast').textContent = m; $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 2000); };
const sheet = html => { $('#sheet').innerHTML = `<div class="sh" role="dialog" aria-modal="true">${html}</div>`; $('#sheet').hidden = false; };
const close = () => { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; onAsk = null; };
const opt = (act, arg, label, extra = '', cls = '') => `<button class="opt ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}${extra}</button>`;
let onAsk = null;
function ask(title, val, label, fn) {
  sheet(`<h2>${title}</h2><input class="field" id="ask" maxlength="30" value="${esc(val)}" aria-label="${title}"><button class="btn" style="margin-top:14px" data-act="askOk">${label}</button>`);
  onAsk = fn; $('#ask').focus(); $('#ask').select();
}

/* ---------- 재생 ---------- */
const P_ = {cur:null, queue:[], base:[], i:0, playing:false, shuffle:false, repeat:0};
const urls = {};
const mix = a => { for (let i = a.length-1; i > 0; i--) { const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]] = [a[j],a[i]]; } return a; };
function setQueue(ids, id) {
  P_.base = [...ids]; P_.queue = P_.shuffle ? [id, ...mix(ids.filter(x => x !== id))] : [...ids];
  P_.i = Math.max(0, P_.queue.indexOf(id)); load();
}
async function load(pos = 0, count = true) {
  const t = track(P_.queue[P_.i]); if (!t) return stop();
  P_.cur = t; P_.playing = true;
  if (count) {
    const m = month(); m.plays++;
    if (!S.seen.includes(t.id)) { S.seen.push(t.id); m.fresh++; }
    S.recent = [t.id, ...S.recent.filter(x => x !== t.id)].slice(0,50); save();
    if (S.notify && here().v !== 'now') toast(`♪ ${t.title} · ${t.artist}`);
    document.title = `${t.title} · ${t.artist}`;
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title:t.title, artist:t.artist, album:'only yegeonmusic'});
  }
  render();
  try {
    if (t.local && !urls[t.id]) {
      const f = await Files.get(t.id); if (!f) throw new Error('missing');
      urls[t.id] = URL.createObjectURL(f);
      if (P_.cur !== t || !P_.playing) return;      // 불러오는 사이 다른 곡으로 넘어감
    }
    await Engine.play(t, pos, urls[t.id]);
  } catch (e) {
    if (e.name === 'AbortError' || P_.cur !== t) return;
    P_.playing = false; render(); toast('이 곡을 재생할 수 없어요');
  }
}
function stop() { Engine.pause(); P_.playing = false; P_.cur = null; if (here().v === 'now') back(); else render(); }
function toggle_() { if (!P_.cur) return; if (P_.playing) { Engine.pause(); P_.playing = false; render(); } else load(Engine.ended() || Engine.position() >= P_.cur.dur-.1 ? 0 : Engine.position(), false); }
function next(auto) {
  if (!P_.cur) return;
  if (auto && P_.repeat === 2) return load();
  if (P_.i+1 < P_.queue.length) { P_.i++; return load(); }
  if (P_.repeat === 1 || !auto) { P_.i = 0; return load(); }
  Engine.pause(); P_.playing = false; render();
}
function prev() { if (!P_.cur) return; if (Engine.position() < 3 && P_.i > 0) P_.i--; load(0, false), P_.cur && (document.title = `${P_.cur.title} · ${P_.cur.artist}`); }
let dragging = false, lastT = performance.now(), saveN = 0;
function tickUI() {
  if (!P_.cur) return;
  const p = Engine.position(), pc = p/P_.cur.dur*100+'%', s = $('#seek'), b = $('#mini .bar');
  if (b) b.style.width = pc;
  if (s && !dragging) { s.value = p; s.style.setProperty('--p', pc); $('#pos').textContent = fmt(p); }
  const ly = document.querySelectorAll('.ly p');
  if (ly.length) { const k = Math.min(ly.length-1, Math.floor(p/P_.cur.dur*ly.length)); ly.forEach((e,i) => e.classList.toggle('on', i === k)); }
}
setInterval(() => {
  const now = performance.now(), dt = (now-lastT)/1000; lastT = now;
  document.querySelectorAll('.clock').forEach(e => e.textContent = clock());
  if (!P_.playing) return;
  month().secs += Math.min(dt, 2); if (++saveN % 20 === 0) save();
  tickUI(); if (Engine.ended()) next(true);
}, 250);

/* ---------- 내 음원 추가 ---------- */
const duration = url => new Promise((ok, no) => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(a.duration); a.onerror = () => no(new Error('decode')); a.src = url; });
async function importFiles(files) {
  let n = 0, bad = 0;
  for (const f of files) {
    const url = URL.createObjectURL(f);
    try {
      const d = await duration(url); if (!isFinite(d) || !d) throw new Error('duration');
      const id = 'l' + Date.now().toString(36) + n, m = f.name.replace(/\.[^.]+$/,'').split(/\s+-\s+/);
      await Files.put(id, f); urls[id] = url;
      S.local.push({id, local:true, title:(m.length > 1 ? m.slice(1).join(' - ') : m[0]), artist:m.length > 1 ? m[0] : '내 음원', genre:'', dur:d, cover:Object.keys(PALETTES)[S.local.length%8]}); n++;
    } catch { URL.revokeObjectURL(url); bad++; }
  }
  save(); render(); toast(bad ? `${n}곡 추가, ${bad}개는 열 수 없는 파일이에요` : `${n}곡을 추가했어요`);
}

/* ---------- 버튼 동작 ---------- */
const A = {
  start: () => { stack = [{v:S.ready ? 'home' : 'onboard'}]; step = 1; render(false); },
  pickGenre: g => { toggle(S.genres,g); save(); render(); }, pickMood: m => { toggle(S.moods,m); save(); render(); },
  stepBack: () => { step--; render(false); },
  stepNext: () => { if (step < 3) { step++; return render(false); } S.name = $('#name').value.trim() || 'yegeon'; S.ready = true; save(); stack = [{v:'home'}]; tab = 'home'; render(false); },
  go: p => { close(); go(p); }, tab: t => { tab = t; stack = [{v:t}]; render(false); }, back,
  play: a => { const i = a.indexOf('|'), id = a.slice(0,i), ids = ctxs[a.slice(i+1)] || [id]; if (P_.cur?.id === id) { if (!P_.playing) toggle_(); go('now'); } else setQueue(ids, id); },
  playList: id => { const ids = songs(list(id).tracks).map(t => t.id); if (ids.length) { P_.shuffle = false; setQueue(ids, ids[0]); } },
  shuffleList: id => { const ids = songs(list(id).tracks).map(t => t.id); if (ids.length) { P_.shuffle = true; setQueue(ids, ids[Math.floor(Math.random()*ids.length)]); } },
  playCtx: c => { const ids = ctxs[c]; if (ids?.length) setQueue(ids, P_.shuffle ? ids[Math.floor(Math.random()*ids.length)] : ids[0]); },
  toggle: toggle_, next: () => next(false), prev,
  shuffle: () => { P_.shuffle = !P_.shuffle; const id = P_.cur.id; P_.queue = P_.shuffle ? [id, ...mix(P_.base.filter(x => x !== id))] : [...P_.base]; if (!P_.queue.includes(id)) P_.queue.unshift(id); P_.i = P_.queue.indexOf(id); render(); },
  repeat: () => { P_.repeat = (P_.repeat+1)%3; render(); },
  like: id => { toast(toggle(S.likes,id) ? '좋아요에 담았어요' : '좋아요를 취소했어요'); save(); render(); },
  savePl: id => { toast(toggle(S.saved,id) ? '보관함에 저장했어요' : '보관함에서 뺐어요'); save(); render(); },
  follow: n => { toast(toggle(S.follows,n) ? `${n}을(를) 팔로우해요` : '팔로우를 취소했어요'); save(); render(); },
  share: async n => { try { await navigator.clipboard.writeText(`only ${S.name}music에서 ${n} 듣는 중 ♪`); toast('공유 문구를 복사했어요'); } catch { toast('복사하지 못했어요'); } },
  genre: g => { genre = g; render(); }, region: r => { region = r; render(); },
  more: a => { const [id,ctx] = a.split('|'), t = track(id), pl = ctx?.startsWith('pl:') ? S.lists.find(l => l.id === ctx.slice(3)) : null;
    sheet(`<h2>${esc(t.title)}</h2>${opt('like1',id,S.likes.includes(id)?'좋아요 취소':'좋아요')}${opt('playNext',id,'다음에 재생')}${opt('addTo',id,'플레이리스트에 추가')}${opt('go','artist/'+t.artist,'아티스트 보기')}${pl ? opt('removeFrom',pl.id+'|'+id,'이 플레이리스트에서 빼기','','red') : ''}${t.local ? opt('delLocal',id,'내 음원에서 삭제','','red') : ''}`); },
  like1: id => { close(); A.like(id); },
  playNext: id => { close(); if (!P_.cur) return setQueue([id], id); if (P_.cur.id === id) return toast('지금 재생 중인 곡이에요'); P_.queue = P_.queue.filter((x,i) => x !== id || i === P_.i); P_.i = P_.queue.indexOf(P_.cur.id); P_.queue.splice(P_.i+1,0,id); if (!P_.base.includes(id)) P_.base.push(id); toast('다음 곡으로 넣었어요'); },
  addTo: id => sheet(`<h2>플레이리스트에 추가</h2>${S.lists.map(l => opt('addTo2',l.id+'|'+id,esc(l.name),`<span class="sub">${songs(l.tracks).length}곡</span>`)).join('')}${opt('newList',id,'+ 새 플레이리스트')}`),
  addTo2: a => { const [l,id] = a.split('|'), p = list(l); close(); if (p.tracks.includes(id)) return toast('이미 담긴 곡이에요'); p.tracks.push(id); save(); render(); toast(`${p.name}에 담았어요`); },
  removeFrom: a => { const [l,id] = a.split('|'), p = list(l); p.tracks = p.tracks.filter(x => x !== id); save(); close(); render(); toast('플레이리스트에서 뺐어요'); },
  add: () => sheet(`<h2>보관함에 추가</h2>${opt('newList','','새 플레이리스트 만들기')}${opt('import','','내 음원 파일 추가')}`),
  newList: id => ask('새 플레이리스트', '', '만들기', v => { if (!v) return toast('이름을 입력해 주세요'); const l = {id:'p'+Date.now().toString(36), name:v, desc:'', cover:Object.keys(PALETTES)[S.lists.length%8], tracks:id ? [id] : []}; S.lists.push(l); save(); close(); id ? (render(), toast(`${v}에 담았어요`)) : go('playlist/'+l.id); }),
  listMenu: id => sheet(`<h2>${esc(list(id).name)}</h2>${opt('renameList',id,'이름 바꾸기')}${opt('delList',id,'플레이리스트 삭제','','red')}`),
  renameList: id => ask('이름 바꾸기', list(id).name, '저장', v => { if (!v) return toast('이름을 입력해 주세요'); list(id).name = v; save(); close(); render(); }),
  delList: id => sheet(`<h2>'${esc(list(id).name)}'을(를) 삭제할까요?</h2><p class="sub">곡은 그대로 남고 플레이리스트만 사라져요.</p>${opt('delList2',id,'삭제','','red')}${opt('close','','취소')}`),
  delList2: id => { S.lists = S.lists.filter(l => l.id !== id); save(); close(); back(); toast('삭제했어요'); },
  delLocal: async id => { close(); if (P_.cur?.id === id) stop(); P_.queue = P_.queue.filter(x => x !== id); P_.base = P_.base.filter(x => x !== id); P_.i = P_.cur ? P_.queue.indexOf(P_.cur.id) : 0;
    S.local = S.local.filter(t => t.id !== id); S.likes = S.likes.filter(x => x !== id); S.recent = S.recent.filter(x => x !== id); S.lists.forEach(l => l.tracks = l.tracks.filter(x => x !== id));
    save(); render(); if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } try { await Files.del(id); toast('삭제했어요'); } catch { toast('파일을 지우지 못했어요'); } },
  import: () => { close(); $('#file').click(); },
  lyrics: () => { const l = LYRICS[P_.cur.id]; sheet(`<h2>${esc(P_.cur.title)}</h2><div class="ly">${l ? l.map(x => `<p>${x}</p>`).join('') : '<div class="empty">이 곡은 등록된 가사가 없어요.</div>'}</div>`); tickUI(); },
  queue: () => sheet(`<h2>재생목록</h2>${P_.queue.map((id,i) => { const t = track(id); return t ? `<button class="row ${i===P_.i?'now':''}" style="width:100%" data-act="jump" data-arg="${i}">${cover(t.cover)}<span class="tx"><b>${esc(t.title)}</b><span class="sub" style="display:block">${esc(t.artist)}</span></span><span class="sub">${fmt(t.dur)}</span></button>` : ''; }).join('')}`),
  jump: i => { P_.i = +i; close(); load(); },
  rename: () => ask('이름 바꾸기', S.name, '저장', v => { if (!v) return toast('이름을 입력해 주세요'); S.name = v.slice(0,16); save(); close(); render(); }),
  settings: () => sheet(`<h2>설정 및 알림</h2><label class="opt">음량<input type="range" id="vol" min="0" max="1" step="0.01" value="${S.volume}" style="--p:${S.volume*100}%;flex:1;margin-left:20px"></label>${opt('notify','','곡이 바뀔 때 알림',`<span class="sub">${S.notify?'켜짐':'꺼짐'}</span>`)}${opt('retaste','','취향 다시 고르기')}${opt('reset','','모든 데이터 초기화','','red')}`),
  notify: () => { S.notify = !S.notify; save(); A.settings(); },
  retaste: () => { close(); step = 1; stack = [{v:'onboard'}]; render(false); },
  reset: () => sheet(`<h2>모두 초기화할까요?</h2><p class="sub">좋아요, 플레이리스트, 기록, 추가한 음원이 전부 사라지고 되돌릴 수 없어요.</p>${opt('reset2','','초기화','','red')}${opt('close','','취소')}`),
  reset2: async () => { close(); stop(); try { await Files.clear(); } catch {} S = fresh(); save(); Engine.setVolume(S.volume); stack = [{v:'splash'}]; tab = 'home'; render(false); },
  close, askOk: () => onAsk?.($('#ask').value.trim()),
};
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return close();
  const b = e.target.closest('[data-act]'); if (b && !b.disabled) A[b.dataset.act](b.dataset.arg);
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { query = t.value; $('#results').innerHTML = results(); }
  if (t.id === 'seek') { dragging = true; t.style.setProperty('--p', t.value/t.max*100+'%'); $('#pos').textContent = fmt(+t.value); }
  if (t.id === 'vol') { S.volume = +t.value; t.style.setProperty('--p', t.value*100+'%'); Engine.setVolume(S.volume); save(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'seek') { dragging = false; if (P_.playing) load(+e.target.value, false); else { Engine.seek(+e.target.value); tickUI(); } }
  if (e.target.id === 'file') { const f = [...e.target.files]; e.target.value = ''; if (f.length) importFiles(f); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') return $('#sheet').hidden ? (stack.length > 1 && back()) : close();
  if (e.key === 'Enter' && e.target.id === 'ask' && !e.isComposing) return A.askOk();
  if (e.key === ' ' && !e.target.closest('input,button')) { e.preventDefault(); toggle_(); }
});
if ('mediaSession' in navigator) for (const [k,f] of [['play',toggle_],['pause',toggle_],['nexttrack',() => next(false)],['previoustrack',prev]]) try { navigator.mediaSession.setActionHandler(k,f); } catch {}
addEventListener('pagehide', save);
Engine.setVolume(S.volume); render(false);
