// 곡 / 플레이리스트 데이터. 곡을 바꾸고 싶으면 여기만 고치면 됩니다.
const PALETTES = {
  night: ['#241C3B', '#704DE5', '#F9C0A8', '#241C3B'],
  violet:['#704DE5', '#F5D3E8', '#A2BCF6', '#704DE5'],
  slate: ['#4B4063', '#A2BCF6', '#C9EDDC', '#4B4063'],
  pink:  ['#F5D3E8', '#F9C0A8', '#704DE5', '#F5D3E8'],
  sky:   ['#A2BCF6', '#EEE9FF', '#241C3B', '#A2BCF6'],
  peach: ['#F9C0A8', '#FFFFFF', '#F5D3E8', '#F9C0A8'],
  mint:  ['#C9EDDC', '#F8E3A0', '#4B4063', '#C9EDDC'],
  forest:['#241C3B', '#C9EDDC', '#704DE5', '#241C3B'],
};

// [id, 제목, 아티스트, 장르, 길이(초), 커버, 무드, 지역, 급상승, 연주 스타일, bpm, 으뜸음(MIDI), 단조]
const TRACKS = [
  ['t1','파도 사이','LUNE','alternative pop',248,'night','midnight','국내',1,'dream',84,57,1],
  ['t2','달빛 고속도로','NOON','electronic',222,'violet','midnight','국내',1,'synth',104,53,1],
  ['t3','여름의 마지막 장면','MISO','indie',235,'slate','daylight','국내',0,'folk',96,60,0],
  ['t4','어떤 이름의 우리','RIVER','acoustic',214,'pink','slowdown','국내',0,'folk',78,55,0],
  ['t5','백야','DAWN CLUB','electronic',256,'sky','midnight','해외',1,'synth',112,50,1],
  ['t6','밤의 우편함','HANA','indie folk',201,'peach','slowdown','국내',0,'folk',82,58,0],
  ['t7','모든 불빛이 꺼진 뒤','HANA','indie folk',228,'slate','midnight','국내',0,'dream',72,52,1],
  ['t8','잠들지 않는 도시','DAWN CLUB','electronic',243,'pink','midnight','해외',1,'synth',118,55,1],
  ['t9','계절에 남긴 말','LUNE','alternative pop',219,'sky','slowdown','국내',0,'dream',76,60,0],
  ['t10','스물다섯 번째 밤','LUNE','r&b',232,'forest','midnight','국내',0,'lofi',74,56,1],
  ['t11','아무도 모르는 계절','RIVER','acoustic',207,'forest','slowdown','국내',0,'folk',88,57,1],
  ['t12','유리 정원','MISO','r&b',216,'mint','focus','국내',1,'lofi',80,53,0],
  ['t13','느린 오후','NOON','lo-fi r&b',185,'peach','focus','국내',0,'lofi',70,58,0],
  ['t14','햇살 한 조각','MISO','indie',192,'mint','daylight','국내',0,'folk',108,62,0],
  ['t15','Paper Moon Drive','DAWN CLUB','electronic',238,'violet','daylight','해외',0,'synth',108,57,0],
  ['t16','Low Tide Letters','OSLO PARK','indie',226,'sky','focus','해외',1,'dream',80,55,0],
  ['t17','Corner Café','OSLO PARK','lo-fi r&b',178,'peach','focus','해외',0,'lofi',76,60,0],
  ['t18','Orange Hours','OSLO PARK','indie',204,'pink','daylight','해외',0,'folk',102,59,0],
  ['t19','유월의 창가','HANA','indie folk',211,'mint','slowdown','국내',0,'dream',70,53,0],
  ['t20','초록의 온도','RIVER','acoustic',197,'forest','daylight','국내',1,'folk',98,55,0],
].map(([id,title,artist,genre,dur,cover,mood,region,hot,style,bpm,root,minor]) =>
  ({id,title,artist,genre,dur,cover,mood,region,hot,style,bpm,root,minor}));

const LYRICS = {
  t1: ['파도와 파도 사이에','잠깐 멈춘 숨을 두고','말하지 못한 이름을','모래 위에 적어 두네','밀려오면 지워질 걸','알면서도 다시 쓰고','너와 나의 거리만큼','바다는 또 깊어지네'],
  t2: ['창문을 조금 내리면','달빛이 옆자리에 앉아','목적지는 비워 둔 채','우린 남쪽으로 달려','가로등이 박자가 되고','엔진 소리가 노래가 돼','오늘 밤 이 도로 끝에','새벽이 먼저 와 있을까'],
  t3: ['젖은 운동화를 말리고','남은 얼음을 깨물던','그 여름의 마지막 장면','아직 끝나지 않았어','바람이 필름을 감으면','네 웃음에서 멈추는','짧고 눈부신 한 컷','오래 틀어 놓을게'],
  t9: ['낙엽 뒤에 적은 말은','겨울이 먼저 읽었대','늦은 답장을 기다리다','봄이 와 버렸네','계절은 돌아오는데','말들은 돌아오지 않아','그래도 나는 여전히','같은 자리에 적어 두네'],
  t10:['스물다섯 번째 밤엔','조금 덜 울기로 했어','불 꺼진 방 한가운데','작은 노래를 켜 두고','어른이 된다는 건 아마','혼자서도 춤추는 일','느리게 한 바퀴 돌면','내일이 와 있겠지'],
};

const MOODS = {
  midnight:{name:'MIDNIGHT',desc:'깊은 밤의 감성',bg:'#241C3B',a:'#704DE5',b:'#4B4063',light:1,ko:'차분한 밤',cover:'violet'},
  daylight:{name:'DAYLIGHT',desc:'기분 좋은 햇살',bg:'#F5D3E8',a:'#FFFFFF',b:'#F9C0A8',ko:'반짝이는 하루',cover:'slate'},
  focus:{name:'FOCUS',desc:'온전히 나에게',bg:'#A2BCF6',a:'#704DE5',b:'#4B4063',ko:'집중의 시간',cover:'pink'},
  slowdown:{name:'SLOW DOWN',desc:'잠깐의 휴식',bg:'#C9EDDC',a:'#FFFFFF',b:'#F9C0A8',ko:'기분 좋은 휴식',cover:'sky'},
};
const GENRES = {'모든 장르':'', '인디':'indie', 'R&B':'r&b', '일렉트로닉':'electronic', '어쿠스틱':'acoustic', '팝':'pop'};

const CURATED = [
  {id:'c0',name:'느리게 흐르는 밤의 온도',desc:'생각을 비우고 싶은 순간',cover:'night',tracks:['t1','t10','t7','t9','t13','t19','t16','t6','t4']},
  {id:'c1',name:'비 오는 오후',desc:'차분한 감성',cover:'night',tracks:['t9','t13','t6','t19','t11','t12']},
  {id:'c2',name:'드라이브 나잇',desc:'도시의 밤',cover:'violet',tracks:['t2','t8','t5','t15','t10','t1']},
  {id:'c3',name:'햇살 한 스푼',desc:'맑은 에너지',cover:'slate',tracks:['t14','t18','t20','t3','t15']},
  ...Object.entries(MOODS).map(([k,m]) =>
    ({id:'m-'+k,name:m.name,desc:m.desc,cover:m.cover,tracks:TRACKS.filter(t=>t.mood===k).map(t=>t.id)})),
];
const DEFAULT_LISTS = [
  {id:'p1',name:'Night Drive Club',desc:'퇴근길에 어울리는 도시의 불빛',cover:'slate',tracks:['t2','t7','t8','t5','t1','t10','t15']},
  {id:'p2',name:'Slow Morning',desc:'느긋한 아침',cover:'mint',tracks:['t14','t4','t13','t19','t17','t20']},
  {id:'p3',name:'Blue Hour',desc:'해 질 녘의 무드',cover:'violet',tracks:['t3','t9','t16','t11','t12']},
];
const ARTISTS = {
  'LUNE':['일상을 조용히 물들이는 사운드.','섬세한 멜로디와 낯선 도시의 풍경을 노래합니다.'],
  'NOON':['한낮과 한밤 사이의 비트.','달리는 창밖 풍경 같은 전자음을 만듭니다.'],
  'MISO':['여름을 닮은 목소리.','사소한 장면을 오래 기억하는 노래를 씁니다.'],
  'RIVER':['기타 한 대로 흐르는 이야기.','꾸미지 않은 어쿠스틱 사운드를 들려줍니다.'],
  'HANA':['편지처럼 건네는 포크.','잠들기 전의 작은 마음들을 노래합니다.'],
  'DAWN CLUB':['새벽까지 꺼지지 않는 리듬.','도시의 불빛을 신시사이저로 옮깁니다.'],
  'OSLO PARK':['공원 벤치에서 시작된 밴드.','느슨하고 따뜻한 인디 사운드를 연주합니다.'],
};
