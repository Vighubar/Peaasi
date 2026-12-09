'use strict';
const SOUND = true;   // soft synthesized "tick/click" on pick up, snap and drop
const I18N = {
  et: {
    startTitle:'Võta hetk enda jaoks', startText:'Lühike paus, et rahuneda ja hinge tõmmata', start:'Alusta',
    choose:'Vali millega alustad', cardSort:'Sorteeri asjad värvide järgi', cardPuzzle:'Pane pilt tasapisi kokku', cardDraw:'Joonista oma lemmikvärvidega',
    endTitle:'Hea, et võtsid hetke enda jaoks.', endText:'Hinga sügavalt sisse ja aeglaselt välja. Võid mängida uuesti või kleebise kaasa võtta – selle koodi skaneerides leiad rohkem tuge ja infot.', again:'Tagasi algusesse', games:'Mängud',
    leaveQ:'Kas soovid mängu pooleli jätta?', stay:'Jätka', leave:'Lahku',
    finishQ:'Kas oled kindel, et soovid joonistamise lõpetada?', finishYes:'Jah, lõpetan', finishNo:'Ei, joonistan edasi',
    sorting:['Sorteeri','Astu hubasesse kohvikusse ja aita asjad korda seada. Pane kruusid, küpsised ja lusikad sama värvi taldrikule. Siin ei ole kiiret ega valesid vastuseid – tee kõike omas tempos.'],
    puzzle:['Pusle','Pane pusletükid ükshaaval oma kohale ja lase mõtetel rahuneda. Kiiret pole – keskendu korraga vaid ühele tükile.'],
    drawing:['Joonistamine','Vali värvid ja joonista, mida soovid. Siin pole õiget ega valet – lase käel liikuda ja mõtetel vaikselt hajuda.']
  },
  en: { // not in the Figma file: please have these checked
    startTitle:'Take a moment for yourself', startText:'A short pause to calm down and catch your breath', start:'Start',
    choose:'Choose what to start with', cardSort:'Sort things by colour', cardPuzzle:'Put the picture together bit by bit', cardDraw:'Draw with your favourite colours',
    endTitle:'Good that you took a moment for yourself.', endText:'Breathe in deeply and slowly out. You can play again or take a sticker with you – scan the code to find more support and info.', again:'Back to start', games:'Games',
    leaveQ:'Do you want to leave the game unfinished?', stay:'Continue', leave:'Leave',
    finishQ:'Are you sure you want to finish drawing?', finishYes:'Yes, finish', finishNo:'No, keep drawing',
    sorting:['Sort','Step into a cosy café and help tidy up. Put the mugs, cookies and spoons on the plate of the same colour. There is no rush and there are no wrong answers – take your time.'],
    puzzle:['Puzzle','Place the puzzle pieces one at a time and let your thoughts settle. There is no rush – focus on just one piece at a time.'],
    drawing:['Drawing','Pick your colours and draw whatever you like. There is no right or wrong here – let your hand move and your thoughts quietly drift.']
  }
};
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const stage = $('#stage'), overlay = $('#overlay');
let lang = 'et', screen = 'start', scale = 1, finishTimer = 0, dialog = null, drag = null;
const GAMES = ['sorting','puzzle','drawing'];

function fit(){
  scale = Math.min(innerWidth/1280, innerHeight/800);
  stage.style.transform = `scale(${scale}) translate(-640px,-400px)`;
}
addEventListener('resize', fit); fit();

/* ---------- navigation, language, dialogs ---------- */
function go(name){
  clearTimeout(finishTimer); cancelDrag(); closeDialog(false);
  screen = name; stage.dataset.screen = name;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === name));
  $('#flags').hidden = !['start','menu','end'].includes(name);
  $('#logo').hidden = !['start','end'].includes(name);
  $('#back').hidden = !(GAMES.includes(name) || name === 'menu'); $('#info').hidden = !GAMES.includes(name);
  if (name === 'sorting') sorting.reset();
  if (name === 'puzzle') puzzle.reset();
  if (name === 'drawing') drawing.reset();
}
function translate(){
  document.documentElement.lang = lang;
  $$('[data-i18n]').forEach(e => e.textContent = I18N[lang][e.dataset.i18n]);
}
function openDialog(kind){
  cancelDrag(); drawing.stop(); dialog = kind; overlay.hidden = false;
  const t = I18N[lang], isInfo = kind === 'info';
  $('.dialog.info').hidden = !isInfo; $('.dialog.confirm').hidden = isInfo;
  if (isInfo) { $('.info-text h2').textContent = t[screen][0]; $('.info-text p').textContent = t[screen][1]; return; }
  const leave = kind === 'leave';
  $('.question').textContent = leave ? t.leaveQ : t.finishQ;
  $('#yes').textContent = leave ? t.stay : t.finishYes;
  $('#no').textContent  = leave ? t.leave : t.finishNo;
}
function closeDialog(resume=true){
  overlay.hidden = true; dialog = null;
  if (resume && screen === 'sorting') sorting.check();
  if (resume && screen === 'puzzle') puzzle.check();
}
let busy = false;
function press(el, fn){
  if (busy) return;
  busy = true; el.classList.add('pressed');
  setTimeout(() => { busy = false; el.classList.remove('pressed'); fn(); }, 160);
}
$$('[data-go]').forEach(b => b.onclick = () => press(b, () => go(b.dataset.go)));
$$('[data-lang]').forEach(b => b.onclick = () => press(b, () => { lang = b.dataset.lang; translate(); }));
const onPress = (sel, fn) => $(sel).onclick = e => press(e.currentTarget, fn);
onPress('#back', () => { clearTimeout(finishTimer); if (screen === 'menu') go('start'); else openDialog('leave'); });
onPress('#info', () => { clearTimeout(finishTimer); openDialog('info'); });
onPress('#close', () => closeDialog());
// As designed: green (left) / red (right). Leave: Jätka | Lahku. Finish: Jah | Ei.
onPress('#yes', () => dialog === 'finish' ? go('end') : closeDialog());
onPress('#no', () => dialog === 'leave' ? go('menu') : closeDialog());
function finishAfter(ms){ clearTimeout(finishTimer); finishTimer = setTimeout(() => go('end'), ms); }

/* ---------- click feedback ---------- */
let audio;
function tick(kind){
  if (!SOUND) return;
  try {
    audio ||= new AudioContext(); audio.resume();
    const [freq, vol, len] = {lift:[1500,.05,.025], detent:[2300,.07,.018], drop:[850,.16,.045]}[kind];
    const t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq*.45, t+len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t+len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t+len);
  } catch { /* sound is optional */ }
}

/* ---------- shared drag engine ----------
   An item is {el, inner, w, h, x, y (centre), rest (scale), z, done, mask}.          */
const point = e => { const r = stage.getBoundingClientRect(); return {x:(e.clientX-r.left)/scale, y:(e.clientY-r.top)/scale}; };
const place = (it,x,y) => it.el.style.transform = `translate3d(${x}px,${y}px,0)`;
const size = (it,s,turn=0) => it.inner.style.transform = `rotate(${turn}deg) scale(${s})`;
const mode = (it,m) => { it.el.classList.remove('glide','detent'); if (m) it.el.classList.add(m); };

function makeItem(layer, images, w, h){
  const el = document.createElement('div'), inner = document.createElement('div');
  el.className = 'drag'; inner.className = 'scale';
  Object.assign(inner.style, {left:-w/2+'px', top:-h/2+'px', width:w+'px', height:h+'px'});
  // hit mask so a grab only lands on painted pixels, not on empty bounding boxes
  const mask = document.createElement('canvas'); mask.width = Math.ceil(w); mask.height = Math.ceil(h);
  const ctx = mask.getContext('2d', {willReadFrequently:true});
  for (const {src,x,y,iw,ih} of images){
    const img = new Image(); img.src = src; img.alt = '';
    Object.assign(img.style, {left:x+'px', top:y+'px', width:iw+'px', height:ih+'px'});
    img.onload = () => ctx.drawImage(img, x, y, iw, ih);
    inner.append(img);
  }
  el.append(inner); layer.append(el);
  return {el, inner, w, h, ctx, done:false};
}
function hit(it, p){
  const s = it.rest, a = -(it.turn||0)*Math.PI/180, dx = p.x-it.x, dy = p.y-it.y;
  const lx = (dx*Math.cos(a)-dy*Math.sin(a))/s + it.w/2, ly = (dx*Math.sin(a)+dy*Math.cos(a))/s + it.h/2;
  if (lx < -8 || ly < -8 || lx > it.w+8 || ly > it.h+8) return false;
  try { // 8px of finger tolerance around thin shapes such as spoon handles
    return [[0,0],[8,0],[-8,0],[0,8],[0,-8]].some(([dx,dy]) => {
      const x = lx+dx, y = ly+dy;
      return x >= 0 && y >= 0 && x < it.w && y < it.h && it.ctx.getImageData(x|0,y|0,1,1).data[3] > 60;
    });
  } catch { return lx >= 0 && ly >= 0 && lx <= it.w && ly <= it.h; } // file:// taints the canvas
}
function draggable(game){
  game.layer.addEventListener('pointerdown', e => {
    if (drag || dialog || (e.pointerType === 'mouse' && e.button)) return;
    const p = point(e);
    const it = game.items.filter(i => !i.done && !i.locked && hit(i,p)).sort((a,b) => b.z-a.z)[0];
    if (!it) return;
    e.preventDefault(); game.layer.setPointerCapture(e.pointerId);
    drag = {game, it, id:e.pointerId, dx:it.x-p.x, dy:it.y-p.y, x:it.x, y:it.y, snapped:false};
    it.z = ++game.top; it.el.style.zIndex = 1000;
    mode(it); it.el.classList.remove('click'); it.el.classList.add('held');
    size(it, game.liftScale(it)); tick('lift');
  });
  game.layer.addEventListener('pointermove', e => {
    if (!drag || drag.game !== game || e.pointerId !== drag.id) return;
    const {it} = drag, p = point(e);
    // keep the piece reachable inside the stage
    drag.x = Math.max(30, Math.min(1250, p.x+drag.dx));
    drag.y = Math.max(30, Math.min(770, p.y+drag.dy));
    const t = game.target(it), near = Math.hypot(drag.x-t.x, drag.y-t.y) < game.magnet;
    if (near !== drag.snapped){            // detent: jump in / out of the slot
      drag.snapped = near; mode(it,'detent'); void it.el.offsetWidth;
      if (near) tick('detent');
      setTimeout(() => { if (drag?.it === it) mode(it); }, 60);
      game.preview?.(it, near);
    }
    near ? place(it,t.x,t.y) : place(it,drag.x,drag.y);
  });
  const release = e => {
    if (!drag || drag.game !== game || e.pointerId !== drag.id) return;
    if (e.type !== 'pointerup') return cancelDrag();
    const {it, x, y, snapped} = drag; drag = null;
    it.el.classList.remove('held'); game.preview?.(it,false);
    if (snapped || game.accepts(it,x,y)) seat(game,it); else home(it);
  };
  game.layer.addEventListener('pointerup', release);
  game.layer.addEventListener('pointercancel', release);
  game.layer.addEventListener('lostpointercapture', release);
}
function seat(game, it){
  const t = game.target(it);
  it.done = true; it.turn = 0; it.x = t.x; it.y = t.y; it.rest = game.seatScale; it.z = t.z;
  mode(it,'detent'); place(it,t.x,t.y); size(it,it.rest);
  setTimeout(() => {                       // the "click" lands when the piece arrives
    if (!it.done) return;
    mode(it); it.el.style.zIndex = t.z; it.el.classList.add('click'); tick('drop'); navigator.vibrate?.(12);
    const ring = document.createElement('i'); ring.className = 'ring';
    const d = Math.min(130, it.w*it.rest);
    Object.assign(ring.style, {left:t.x-d/2+'px', top:t.y-d/2+'px', width:d+'px', height:d+'px', zIndex:999});
    game.layer.append(ring); setTimeout(() => ring.remove(), 240);
    game.check();
  }, 60);
}
function home(it){
  mode(it,'glide'); place(it,it.x,it.y); size(it,it.rest,it.turn);
  it.el.style.zIndex = it.z;
}
function cancelDrag(){
  if (!drag) return;
  const {it, game} = drag; drag = null;
  it.el.classList.remove('held'); game.preview?.(it,false); home(it);
}

/* ---------- sorting ---------- */
const sorting = (() => {
  const layer = $('#sorting .layer');
  // plate top-left: [while playing (screen-sorting-empty), finished (screen-sorting-full)]
  const PLATES = {yellow:[[106,218],[108,202]], green:[[106,553],[108,537]], red:[[561,218],[558,202]], blue:[[561,553],[558,537]]};
  // name: w,h, image offset x,y,iw,ih, tray x,y, seat offset from plate x,y, z on plate  (listed in tray stacking order)
  const DEF = [
    ['mug-blue',160,100,-5.66,-1.89,172,112, 55,155, 128,-34,1],
    ['spoon-yellow',200,155,0,0,200,155, 49,180, 140,9,2],
    ['spoon-green',200,155,0,0,200,155, 60,398, 145,3,3],
    ['spoon-red',200,155,0,0,200,155, 53,564, 124,8,2],
    ['spoon-blue',200,155,0,0,204,155, 7,74, 132,16,2],
    ['cookie-yellow',120,100,-5.64,-2.55,132,112, 98,244, 35,7,1],
    ['cookie-green',120,100,-3.04,-.96,124,109, 51,523, 30,18,2],
    ['cookie-red',120,100,-6.44,0,127,110, 18,367, 35,12,1],
    ['mug-red',120,100,-5.21,-1.5,131,111, 115,380, 151,-39,3],
    ['cookie-blue',120,100,-4,0,128,108, 156,627, 35,14,3],
    ['mug-green',120,170,-6.7,-1.5,133,181, 135,455, 133,-108,1],
    ['mug-yellow',120,170,-5.32,-1.5,131,180, 45,250, 153,-94,3],
  ];
  const plates = {};
  const game = {layer, items:[], top:0, magnet:75, seatScale:1,
    liftScale: () => 1.07,
    target(it){ const [px,py] = PLATES[it.colour][0]; return {x:px+it.ox+it.w/2, y:py+it.oy+it.h/2, z:it.pz}; },
    accepts(it,x,y){ // anywhere on (or just above) the matching plate counts
      const [px,py] = PLATES[it.colour][0];
      return ((x-(px+155))/190)**2 + ((y-(py+40))/150)**2 <= 1;
    },
    preview(it,on){ plates[it.colour].style.filter = on ? 'brightness(1.08) drop-shadow(0 0 10px #fff)' : ''; },
    check(){
      if (!game.items.every(i => i.done) || screen !== 'sorting') return;
      $('#sorting').classList.add('complete');
      for (const [c,[a,b]] of Object.entries(PLATES)) plates[c].style.transform = `translate(${b[0]-a[0]}px,${b[1]-a[1]}px)`;
      for (const it of game.items){ const [a,b] = PLATES[it.colour]; place(it, it.x+b[0]-a[0], it.y+b[1]-a[1]); }
      finishAfter(2500);
    }
  };
  draggable(game);
  game.reset = () => {
    layer.innerHTML = ''; game.items = []; game.top = 20; $('#sorting').classList.remove('complete');
    for (const [c,[[x,y]]] of Object.entries(PLATES)){
      const img = new Image(); img.src = `assets/plate-${c}.svg`; img.alt = c;
      img.className = 'plate' + (x > 400 ? ' right' : ''); img.style.left = x-4+'px'; img.style.top = y+'px';
      plates[c] = img; layer.append(img);
    }
    DEF.forEach(([name,w,h,x,y,iw,ih,tx,ty,ox,oy,pz],i) => {
      const it = makeItem(layer, [{src:`assets/${name}.svg`,x,y,iw,ih}], w, h);
      const colour = name.split('-')[1];
      Object.assign(it, {name, colour, ox, oy, pz, rest:1, z:i+10, x:966+tx+w/2, y:24+ty+h/2});
      if (PLATES[colour][0][0] > 400) it.el.classList.add('right');
      it.el.dataset.name = name; it.el.style.zIndex = it.z; place(it,it.x,it.y); game.items.push(it);
    });
  };
  return game;
})();

/* ---------- puzzle ---------- */
const puzzle = (() => {
  const layer = $('#puzzle .layer');
  const S = 772.6/555.91;                       // tray art -> full picture
  const PW = 148.244*S, PH = 172.696*S;         // elements are built at final size so they stay sharp
  const SMALL = .65/S;                          // size in the side trays
  let guideSlot, solved, timer = 0;
  const PREVIEW_MS = 1200;
  const game = {layer, items:[], top:0, magnet:42, seatScale:1,
    liftScale: () => 1.03,
    target: it => ({x:254 + S*(it.c*92.654-27.79) + PW/2, y:88 + S*(it.r*117.105-27.79) + PH/2, z:1}),
    accepts: () => false,                       // only the magnet range counts
    preview(it,on){
      const t = game.target(it);
      Object.assign(guideSlot.style, {left:t.x-PW/2+27.79*S+'px', top:t.y-PH/2+27.79*S+'px', width:92.654*S+'px', height:117.105*S+'px'});
      guideSlot.classList.toggle('on', on);
    },
    check(){
      if (!game.items.length || !game.items.every(i => i.done) || screen !== 'puzzle') return;
      solved.classList.add('on'); finishAfter(2500);
    }
  };
  draggable(game);
  const shuffle = list => {
    for (let i = list.length-1; i > 0; i--){ const j = Math.random()*(i+1)|0; [list[i],list[j]] = [list[j],list[i]]; }
    return list;
  };
  // Loose pieces land at random spots, angles and stacking order beside the build area.
  function scatter(){
    if (dialog) { timer = setTimeout(scatter, 400); return; }   // don't scatter behind a dialog
    solved.classList.remove('on'); $('#puzzle').classList.add('started');
    const jitter = n => (Math.random()-.5)*2*n;
    shuffle([...game.items]).forEach((it,n) => {
      const k = n%12, left = n < 12;
      it.x = (left ? 84 : 1099) + (k%2)*99 + jitter(14);
      it.y = 132 + Math.floor(k/2)*110 + (k%2)*12 + jitter(12);
      it.turn = jitter(24); it.rest = SMALL; it.z = 10 + Math.random()*24|0;
      it.el.style.transitionDelay = it.inner.style.transitionDelay = n*18+'ms';
      it.inner.style.transitionDuration = '260ms';
      home(it);
    });
    tick('drop');
    timer = setTimeout(() => game.items.forEach(it => {
      it.el.style.transitionDelay = it.inner.style.transitionDelay = it.inner.style.transitionDuration = '';
      mode(it); it.locked = false;
    }), 750);
  }
  game.reset = () => {
    clearTimeout(timer);
    layer.innerHTML = ''; game.items = []; game.top = 40; $('#puzzle').classList.remove('started');
    const guide = document.createElement('div'); guide.className = 'guide';
    guideSlot = document.createElement('div'); guideSlot.className = 'slot';
    solved = new Image(); solved.src = 'assets/landscape.svg'; solved.alt = ''; solved.className = 'solved on';
    layer.append(guide, guideSlot, solved);
    for (let i = 0; i < 24; i++){
      const it = makeItem(layer, [{src:`assets/piece-${i}.svg`,x:0,y:0,iw:149*S,ih:173*S}], PW, PH);
      Object.assign(it, {c:i%6, r:i/6|0, rest:1, turn:0, z:1, locked:true});
      const t = game.target(it); it.x = t.x; it.y = t.y;       // assembled underneath the preview
      it.el.dataset.name = 'piece-'+i; place(it,it.x,it.y); size(it,1); game.items.push(it);
    }
    timer = setTimeout(scatter, PREVIEW_MS);
  };
  return game;
})();

/* ---------- drawing ---------- */
const drawing = (() => {
  const canvas = $('canvas'), ctx = canvas.getContext('2d');
  const RES = Math.min(2, devicePixelRatio || 1);
  canvas.width = 1232*RES; canvas.height = 625*RES; ctx.scale(RES,RES);
  ctx.lineCap = ctx.lineJoin = 'round';
  const COLOURS = ['#ca9d96','#c47158','#d59659','#d2ab5f','#a1b1a0','#7fa2a0','#9fa9c6','#5e6089','#876d91','#464148','#7f5c48'];
  let colour = COLOURS[0], erasing = false, last = null, pointer = null;
  const mark = () => {
    $$('.swatches button').forEach(b => b.classList.toggle('on', !erasing && b.dataset.c === colour));
    $('#eraser').classList.toggle('on', erasing);
  };
  for (const c of COLOURS){
    const b = document.createElement('button'); b.dataset.c = c; b.style.setProperty('--c',c);
    b.setAttribute('aria-label',c); b.innerHTML = '<i></i>';
    b.onclick = () => { colour = c; erasing = false; mark(); };
    $('.swatches').append(b);
  }
  const at = e => { const p = point(e); return {x:p.x-24, y:p.y-23}; };
  const line = (a,b) => {
    ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    ctx.strokeStyle = colour; ctx.lineWidth = erasing ? 44 : 12;
    ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x+.01,b.y); ctx.stroke();
  };
  const stop = () => { pointer = null; last = null; };
  canvas.onpointerdown = e => { if (pointer !== null) return; pointer = e.pointerId; canvas.setPointerCapture(pointer); last = at(e); line(last,last); };
  canvas.onpointermove = e => { if (e.pointerId !== pointer) return; const p = at(e); line(last,p); last = p; };
  canvas.onpointerup = canvas.onpointercancel = stop;
  const clear = () => ctx.clearRect(0,0,1232,625);
  onPress('#clear', clear);
  $('#eraser').onclick = () => { erasing = !erasing; mark(); };
  onPress('#done', () => openDialog('finish'));
  return {stop, reset(){ clear(); stop(); colour = COLOURS[0]; erasing = false; mark(); }};
})();

translate(); go('start');
