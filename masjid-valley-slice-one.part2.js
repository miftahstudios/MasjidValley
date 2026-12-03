/* ---------------- update / collide ---------------- */
const keys = new Set();

function playerBox(x,y){ return { x:x-7, y:y-13, w:14, h:13 }; }
function blocked(x,y){
  const box = playerBox(x,y);
  if(box.x < 6 || box.y < 6 || box.x+box.w > WW-6 || box.y+box.h > WH-4) return true;
  for(const s of SOLIDS) if(rectsOverlap(box,s)) return true;
  return false;
}

function updatePlayer(dt){
  if(state.dialogue || panelOpen() || state.screen !== 'play') return;
  let dx = 0, dy = 0;
  if(keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if(keys.has('d') || keys.has('arrowright')) dx += 1;
  if(keys.has('w') || keys.has('arrowup')) dy -= 1;
  if(keys.has('s') || keys.has('arrowdown')) dy += 1;
  const moving = dx !== 0 || dy !== 0;
  state.player.moving = moving;
  if(!moving) return;
  if(dx && dy){ const k = Math.SQRT1_2; dx *= k; dy *= k; }
  const speed = (keys.has('shift') ? 168 : 102);
  const nx = state.player.x + dx * speed * dt;
  const ny = state.player.y + dy * speed * dt;
  if(!blocked(nx, state.player.y)) state.player.x = nx;
  if(!blocked(state.player.x, ny)) state.player.y = ny;
  state.player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
  state.player.anim += dt;
  state.player.frame = state.player.anim * 9;
}

function updateCat(dt){
  const c = state.cat;
  const follow = state.catAff >= 4;
  if(c.wait > 0){ c.wait -= dt; }
  else {
    if(follow){
      const dx = state.player.x - 34 - c.x, dy = state.player.y + 8 - c.y;
      if(Math.hypot(dx,dy) > 40){ c.tx = state.player.x - 34; c.ty = state.player.y + 8; }
      else { c.tx = c.x; c.ty = c.y; }
      c.wait = 0.4;
    } else {
      c.tx = 9*TILE + Math.random()*17*TILE;
      c.ty = 8*TILE + Math.random()*8*TILE;
      c.wait = 1.6 + Math.random()*3;
    }
  }
  const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx,dy);
  if(d > 2){
    const sp = follow ? 118 : 34;
    c.x += dx/d * sp * dt;
    c.y += dy/d * sp * dt;
    c.dir = Math.abs(dx) > Math.abs(dy) ? (dx<0?'left':'right') : (dy<0?'up':'down');
  }
  c.anim += dt * (d > 2 ? 6 : 1.5);
}

const PRAYERS = [
  { name:'Fajr', at:300 }, { name:'Dhuhr', at:750 }, { name:'Asr', at:945 },
  { name:'Maghrib', at:1095 }, { name:'Isha', at:1170 }
];
function prayerName(){
  let n = PRAYERS[0].name;
  for(const p of PRAYERS) if(state.minute >= p.at) n = p.name;
  return n;
}
let lastPrayer = 'Fajr';
let capWarned = false;

function updateClock(dt){
  if(state.screen !== 'play' || state.dialogue || panelOpen()) return;
  state.minute = Math.min(1200, state.minute + dt * 2.4);
  const pn = prayerName();
  if(pn !== lastPrayer){
    lastPrayer = pn;
    ding();
    const notes = {
      Fajr:'Fajr — the valley wakes. The garden needs water.',
      Dhuhr:'Dhuhr — the sun is high. Shops are open between prayers.',
      Asr:'Asr — the light turns gold.',
      Maghrib:'Maghrib — the lanterns come on.',
      Isha:'Isha — the courtyard grows quiet.'
    };
    toast(notes[pn] || pn);
    if(pn === 'Isha') capWarned = true;
  }
  updateHUD();
}

function updateHUD(){
  const m = Math.floor(state.minute);
  let h = Math.floor(m/60), mm = m % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  let hh = h % 12; if(hh === 0) hh = 12;
  document.getElementById('hudTime').textContent = `${hh}:${String(mm).padStart(2,'0')} ${ampm}`;
  document.getElementById('hudPrayer').textContent = prayerName();
  const dow = ((state.day-1) % 28) + 1;
  const mon = MONTHS[Math.floor((state.day-1)/28) % 12];
  document.getElementById('hudDate').textContent = `${dow} ${mon} · Day ${state.day}`;
  document.getElementById('hudCoins').textContent = `${state.coins} coins`;
  document.getElementById('energyFill').style.width = `${clamp(state.energy/state.maxEnergy,0,1)*100}%`;
}

function toast(msg, ms){
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), ms || 3200);
}

/* ---------------- audio: a single soft ding, never the adhan ---------------- */
let audioCtx = null;
function ding(){
  try{
    if(!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), gn = audioCtx.createGain();
    o.type = 'sine'; o.frequency.value = 880;
    gn.gain.setValueAtTime(0.0001, audioCtx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.06, audioCtx.currentTime + 0.02);
    gn.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.1);
    o.connect(gn).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + 1.2);
  }catch(e){}
}

/* ---------------- interactables ---------------- */
function plotLabel(p){
  if(!p.crop) return `Plant ${CROPS[state.sel].name} seed (${state.seeds[state.sel]} left)`;
  const c = CROPS[p.crop];
  if(p.stage >= c.grow) return `Harvest ${c.name} (×${c.yield})`;
  if(!p.watered) return `${c.name} — needs water (C)`;
  return `${c.name} — growing (${p.stage}/${c.grow} nights)`;
}

function nearest(){
  const px = state.player.x, py = state.player.y - 8;
  let best = null, bd = 1e9;
  const consider = (cx, cy, radius, obj) => {
    const d = Math.hypot(px-cx, py-cy);
    if(d < radius && d < bd){ bd = d; best = obj; }
  };
  state.plots.forEach((p,i) => consider(p.tx*TILE+16, p.ty*TILE+16, 54, { kind:'plot', i }));
  consider(576, 250, 74, { kind:'hall' });
  consider(128, 726, 64, { kind:'house' });
  consider(930, 300, 82, { kind:'stall' });
  consider(BOARD.x+17, BOARD.y+16, 62, { kind:'board' });
  NPCS.forEach((n,i) => consider(n.x, n.y-22, 60, { kind:'npc', i }));
  consider(state.cat.x, state.cat.y-8, 46, { kind:'cat' });
  return best;
}

function interactLabel(obj){
  if(!obj) return '';
  switch(obj.kind){
    case 'plot': return plotLabel(state.plots[obj.i]);
    case 'hall': return state.carpet ? 'X — step into the prayer hall' : 'X — look at the prayer hall';
    case 'house': return 'X — sleep until Fajr';
    case 'stall': return 'X — Abu Khalid\u2019s stall';
    case 'board': return 'X — restoration board';
    case 'npc': return `X — talk to ${NPCS[obj.i].name}`;
    case 'cat': return 'X — pet the masjid cat';
  }
  return '';
}

function doInteract(){
  if(state.screen === 'hall'){ state.screen = 'play'; return; }
  if(state.screen !== 'play') return;
  if(state.dialogue){ advanceDialogue(); return; }
  if(panelOpen()) return;
  const obj = nearest();
  if(!obj) return;
  switch(obj.kind){
    case 'plot': plotAction(obj.i); break;
    case 'hall': state.screen = 'hall'; break;
    case 'house': askSleep(); break;
    case 'stall': openStall(); break;
    case 'board': openRestore(); break;
    case 'npc': talkTo(obj.i); break;
    case 'cat': petCat(); break;
  }
}

function plotAction(i){
  const p = state.plots[i];
  if(!p.crop){
    const kind = state.sel;
    if(state.seeds[kind] <= 0){ toast(`No ${CROPS[kind].name} seeds. Abu Khalid sells them.`); return; }
    if(state.energy < 2){ toast('Too tired to plant. Sleep at home.'); return; }
    state.seeds[kind]--;
    p.crop = kind; p.stage = 0; p.watered = false;
    state.energy -= 2; state.planted++;
    toast(`${CROPS[kind].name} planted. Water it with C.`);
    renderHotbar(); updateHUD();
    return;
  }
  const c = CROPS[p.crop];
  if(p.stage >= c.grow){
    if(state.energy < 2){ toast('Too tired to harvest. Sleep at home.'); return; }
    state.inv[p.crop] += c.yield;
    state.harvested += c.yield;
    state.energy -= 2;
    p.crop = null; p.stage = 0; p.watered = false;
    toast(`Harvested ${c.name} ×${c.yield}.`);
    updateHUD();
    return;
  }
  if(!p.watered) toast(`${c.name} still needs water — press C facing the plot.`);
  else toast(`${c.name} is growing. Sleep to pass the night.`);
}

function waterFacing(){
  if(state.screen !== 'play' || state.dialogue || panelOpen()) return;
  const obj = nearest();
  if(!obj || obj.kind !== 'plot'){ toast('Face a garden plot to use the watering can.'); return; }
  const p = state.plots[obj.i];
  if(!p.crop){ toast('Nothing planted there yet.'); return; }
  if(p.watered){ toast('Already watered today.'); return; }
  if(state.energy < 4){ toast('Too tired. Sleep at home to recover.'); return; }
  p.watered = true; state.energy -= 4;
  updateHUD();
  const c = CROPS[p.crop];
  toast(`${c.name} watered. ${p.stage >= c.grow ? 'Ready to harvest!' : `Grows tonight (${p.stage+1}/${c.grow}).`}`);
}

function petCat(){
  state.catAff++;
  const lines = [
    'The cat leans into your hand and purrs.',
    'She blinks slowly at you — the highest compliment a cat gives.',
    'She follows you a little way across the courtyard.',
    'The masjid cat has decided you belong here.'
  ];
  toast(lines[Math.min(lines.length-1, Math.floor(state.catAff/2))]);
  ding();
}

/* ---------------- dialogue ---------------- */
function say(name, portrait, lines, onEnd){
  state.dialogue = { name, portrait, lines, i:0, onEnd };
  const d = document.getElementById('dialogue');
  d.classList.remove('hidden');
  document.getElementById('dlgName').textContent = name;
  document.getElementById('dlgHint').textContent = 'X / click to continue';
  drawPortrait(document.getElementById('dlgPortrait'), portrait, name);
  document.getElementById('dlgText').textContent = lines[0];
}

function advanceDialogue(){
  const d = state.dialogue;
  if(!d) return;
  d.i++;
  if(d.i >= d.lines.length){
    state.dialogue = null;
    document.getElementById('dialogue').classList.add('hidden');
    if(d.onEnd) d.onEnd();
    return;
  }
  document.getElementById('dlgText').textContent = d.lines[d.i];
}

function drawPortrait(cv, o, name){
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0,0,cv.width,cv.height);
  c.fillStyle = '#e9d9b6'; c.fillRect(0,0,cv.width,cv.height);
  c.fillStyle = '#dfc99f'; c.fillRect(0,0,cv.width,10);
  c.fillStyle = '#8a6a45'; c.fillRect(0,54,cv.width,cv.height-54);
  const cx = 42, base = 56;
  // shoulders
  c.fillStyle = o.outfit;
  c.beginPath(); c.moveTo(cx-30, base+26); c.lineTo(cx-14, base-2); c.lineTo(cx+14, base-2); c.lineTo(cx+30, base+26); c.closePath(); c.fill();
  // neck
  c.fillStyle = o.skin; c.fillRect(cx-7, base-8, 14, 12);
  // head
  c.fillRect(cx-15, base-34, 30, 28);
  c.fillRect(cx-16, base-30, 2, 20);
  c.fillRect(cx+14, base-30, 2, 20);
  if(o.gender === 'girl'){
    const hj = o.hijab || o.outfit;
    c.fillStyle = hj;
    c.fillRect(cx-19, base-42, 38, 26);
    c.fillRect(cx-21, base-20, 42, 16);
    c.fillStyle = o.skin;
    c.fillRect(cx-11, base-38, 22, 24);
    c.fillRect(cx-11, base-15, 22, 4);
    if(o.hijabStyle === 2){ c.fillStyle = '#d8b25e'; c.fillRect(cx+10, base-22, 6, 6); }
  } else {
    c.fillStyle = o.kufi || '#f2ecd9';
    c.fillRect(cx-17, base-44, 34, 12);
    c.fillRect(cx-17, base-33, 34, 3);
    if(o.kufiStyle === 1){ c.fillStyle = '#d8b25e'; c.fillRect(cx-17, base-38, 34, 3); }
    if(o.kufiStyle === 2){ c.fillStyle = '#d8b25e'; c.fillRect(cx-8, base-41, 5, 5); c.fillRect(cx+3, base-41, 5, 5); }
  }
  // eyes
  c.fillStyle = '#fdf6e4';
  c.fillRect(cx-10, base-26, 8, 6);
  c.fillRect(cx+2, base-26, 8, 6);
  c.fillStyle = '#3a2b22';
  c.fillRect(cx-7, base-25, 4, 4);
  c.fillRect(cx+5, base-25, 4, 4);
  c.fillStyle = '#fdf6e4';
  c.fillRect(cx-6, base-24, 1, 1);
  c.fillRect(cx+6, base-24, 1, 1);
  // brows
  c.fillStyle = '#4b3a2c';
  c.fillRect(cx-10, base-30, 8, 2);
  c.fillRect(cx+2, base-30, 8, 2);
  // nose + mouth
  c.fillStyle = 'rgba(90,60,40,.5)';
  c.fillRect(cx-1, base-19, 2, 4);
  c.fillStyle = '#8a4a3c';
  c.fillRect(cx-4, base-13, 8, 2);
  // blush
  c.fillStyle = 'rgba(196,116,96,.28)';
  c.fillRect(cx-13, base-19, 5, 3);
  c.fillRect(cx+8, base-19, 5, 3);
  // beard
  if(o.beard){
    c.fillStyle = '#4b3a2c';
    c.beginPath(); c.moveTo(cx-12, base-15); c.lineTo(cx+12, base-15);
    c.lineTo(cx+8, base-4); c.lineTo(cx-8, base-4); c.closePath(); c.fill();
    c.fillStyle = '#8a4a3c';
    c.fillRect(cx-4, base-13, 8, 2);
  }
  if(o.elder){ c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(cx-13, base-32, 26, 2); }
  // frame line
  c.strokeStyle = '#7c5233'; c.lineWidth = 2; c.strokeRect(1,1,cv.width-2,cv.height-2);
}

/* ---------------- NPC talk ---------------- */
function talkTo(i){
  const n = NPCS[i];
  const p = { ...n.o };
  p.skin = n.o.skin;
  if(n.id === 'imam'){
    if(state.carpet && !state.ended){ endGame(); return; }
    const q = state.quests.yusuf;
    if(!q.done){
      const total = state.inv.mint + state.inv.tomato + state.inv.melon;
      if(total >= q.need){
        let left = q.need;
        for(const k of ['mint','tomato','melon']){
          const take = Math.min(state.inv[k], left);
          state.inv[k] -= take; left -= take;
          if(left <= 0) break;
        }
        q.done = true; state.coins += 60; state.seeds.tomato += 2;
        renderHotbar(); updateHUD();
        say(n.name, p, [
          `${state.name}, you brought food for the communal meal. Thank you.`,
          'The courtyard has not smelled like a shared table in years.',
          'Take these coins for the masjid fund — and tomato seeds from Abu Khalid\u2019s store.',
          'When you are ready, the prayer hall carpet is the first restoration. The board by the courtyard lists it.'
        ]);
      } else {
        say(n.name, p, [
          `${state.name}. The masjid has been quiet a long time.`,
          'Before anything else, the courtyard meal needs food — bring me any 3 crops from the garden.',
          `You have ${total} of 3 today. The plots by the wall are yours to tend.`,
          'And when the garden gives, remember the prayer hall. Its carpet has been worn thin for twenty years.'
        ]);
      }
      return;
    }
    if(!state.carpet){
      say(n.name, p, [
        `${state.name}, the meal was a mercy. People stayed and talked until Isha.`,
        'The next restoration is the prayer hall carpet. It needs 200 coins from honest trade.',
        'The board by the courtyard keeps the count. May your work be easy.'
      ]);
    } else {
      say(n.name, p, ['Look at it, ' + state.name + '. The hall is full again.']);
    }
    return;
  }
  if(n.id === 'maryam'){
    const q = state.quests.maryam;
    if(q.done){
      say(n.name, p, [
        `${state.name}, the children loved the mint lesson. They made tea for the whole class.`,
        'Umm Layla is sewing Eid clothes already, if you can believe it.',
        'Keep the garden growing. The library shelves are next, after the carpet.'
      ]);
      return;
    }
    if(state.inv.mint >= q.need){
      state.inv.mint -= q.need;
      q.done = true; state.coins += 40; state.seeds.mint += 2;
      renderHotbar(); updateHUD();
      say(n.name, p, [
        'Mint! Fresh mint. The children will learn to name it in the lesson today.',
        `Here, ${state.name} — 40 coins from the class fund, and mint seed from my own packet.`,
        'You have a gardener\u2019s hands. That is your grandmother\u2019s doing.'
      ]);
    } else {
      say(n.name, p, [
        `${state.name}, welcome. I teach the children here, now that the shelves are half full.`,
        'The lesson tomorrow needs 2 mint from the garden. Would you grow it for them?',
        `You have ${state.inv.mint} of 2. Mint is quick — three nights if you water it.`
      ]);
    }
    return;
  }
  if(n.id === 'khalid'){
    say(n.name, p, [
      `${state.name}! Seeds, or selling today?`,
      'Honest prices, both ways. No interest, no gambling, no cleverness — just trade.'
    ], openStall);
    return;
  }
  if(n.id === 'layla'){
    const catLine = state.catAff >= 3
      ? 'The cat follows you now. She only does that for people she likes.'
      : 'That cat sleeps in the courtyard every afternoon. She lets me watch, but not touch.';
    say(n.name, p, [
      'Assalamu alaikum! Are you the one who came back for the masjid?',
      catLine,
      'When the garden grows flowers, can I have one? A pink one.'
    ]);
    return;
  }
}
