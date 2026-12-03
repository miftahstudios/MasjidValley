/* ---------------- panels ---------------- */
function panelOpen(){ return !document.getElementById('panel').classList.contains('hidden'); }
function openPanel(html){
  const box = document.getElementById('panelBox');
  box.innerHTML = html;
  document.getElementById('panel').classList.remove('hidden');
  document.getElementById('prompt').classList.add('hidden');
}
function closePanel(){
  document.getElementById('panel').classList.add('hidden');
  document.getElementById('panelBox').innerHTML = '';
}

function openStall(){
  const rows = Object.keys(CROPS).map(k => {
    const c = CROPS[k];
    return `<div class="lineItem">
      <div><b>${c.name} seed</b><small>${c.seed} coins · grows in ${c.grow} nights</small></div>
      <button class="btn" data-buy="${k}">Buy</button>
    </div>`;
  }).join('');
  const sellRows = Object.keys(CROPS).map(k => {
    const c = CROPS[k];
    return `<div class="lineItem">
      <div><b>Sell ${c.name}</b><small>you have ${state.inv[k]} · ${c.sell} coins each</small></div>
      <button class="btn green" data-sell="${k}">Sell 1</button>
    </div>`;
  }).join('');
  openPanel(`
    <h2>Abu Khalid's stall</h2>
    <div class="sub">Honest trade · ${state.coins} coins</div>
    <div class="list">${rows}</div>
    <div class="sub" style="margin-top:14px">Your harvest</div>
    <div class="list">${sellRows}</div>
    <div class="closeRow"><button class="btn" data-close="1">Close (Esc)</button></div>
  `);
  document.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => {
    const k = b.dataset.buy, c = CROPS[k];
    if(state.coins < c.seed){ toast('Not enough coins.'); return; }
    state.coins -= c.seed; state.seeds[k]++; renderHotbar(); updateHUD(); openStall();
  });
  document.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => {
    const k = b.dataset.sell;
    if(state.inv[k] <= 0){ toast('Nothing to sell.'); return; }
    state.inv[k]--; state.coins += CROPS[k].sell; updateHUD(); openStall();
  });
  document.querySelector('[data-close]').onclick = closePanel;
}

function openRestore(){
  const cost = 200;
  const pct = state.carpet ? 100 : clamp(Math.round(state.coins / cost * 100), 0, 99);
  openPanel(`
    <h2>Restoration board</h2>
    <div class="sub">Masjid Valley · first project</div>
    <p><b>The prayer hall carpet</b> — worn thin by twenty years of footsteps. 200 coins from honest trade.</p>
    <div class="prog"><div style="width:${pct}%"></div></div>
    <p style="font-size:11px;color:#8a6c44">${state.carpet ? 'Restored. The hall is green and gold again.' : `${state.coins} / ${cost} coins`}</p>
    ${state.carpet
      ? `<p>The cat has already found the warm spot by the mihrab.</p>`
      : `<p>Coins come from selling harvest at Abu Khalid's stall, and from the neighborhood's requests.</p>`}
    <div class="closeRow">
      ${state.carpet ? '' : `<button class="btn green" id="restoreBtn">Restore — 200 coins</button>`}
      <button class="btn" data-close="1">Close (Esc)</button>
    </div>
  `);
  const rb = document.getElementById('restoreBtn');
  if(rb) rb.onclick = () => {
    if(state.coins < cost){ toast('Not enough coins yet — keep growing and selling.'); return; }
    state.coins -= cost; state.carpet = true;
    updateHUD(); ding();
    closePanel();
    setTimeout(() => {
      say('The prayer hall', { gender:'girl', skin:'#c98d63', outfit:'#4f7d76', hijab:'#3f6a63' }, [
        'The new carpet is laid wall to wall — deep green, with a gold border the length of the hall.',
        'The worn patch by the door is gone. The room smells of wool and dust and light.',
        'The masjid cat walks in, turns twice, and settles by the mihrab.',
        'Imam Yusuf is waiting at the door.'
      ]);
    }, 260);
  };
  document.querySelector('[data-close]').onclick = closePanel;
}

function askSleep(){
  openPanel(`
    <h2>Your grandmother's house</h2>
    <div class="sub">${state.day} ${MONTHS[Math.floor((state.day-1)/28)%12]} · ${formatTime()}</div>
    <p>The bed is made. The window is open on the courtyard.</p>
    <p style="font-size:11.5px;color:#7b5f3f">Crops you watered tonight will grow. Energy returns with Fajr.</p>
    <div class="closeRow">
      <button class="btn green" id="sleepBtn">Sleep until Fajr</button>
      <button class="btn" data-close="1">Not yet</button>
    </div>
  `);
  document.getElementById('sleepBtn').onclick = advanceDay;
  document.querySelector('[data-close]').onclick = closePanel;
}

function formatTime(){
  const m = Math.floor(state.minute);
  let h = Math.floor(m/60), mm = m%60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  let hh = h%12; if(hh===0) hh=12;
  return `${hh}:${String(mm).padStart(2,'0')} ${apm(ampm)}`;
}
function apm(x){ return x; }

function advanceDay(){
  closePanel();
  let grown = 0;
  state.plots.forEach(p => {
    if(p.crop && p.watered){
      const c = CROPS[p.crop];
      if(p.stage < c.grow){ p.stage++; grown++; }
    }
    p.watered = false;
  });
  state.day++;
  state.minute = 300;
  state.energy = state.maxEnergy;
  lastPrayer = 'Fajr';
  state.player.x = 560; state.player.y = 600; state.player.dir = 'up';
  state.cat.x = 15*TILE; state.cat.y = 13*TILE; state.cat.wait = 1;
  save();
  updateHUD();
  const dow = ((state.day-1) % 28) + 1;
  const mon = MONTHS[Math.floor((state.day-1)/28) % 12];
  openPanel(`
    <h2>Fajr ledgers</h2>
    <div class="sub">${dow} ${mon} · Day ${state.day}</div>
    <div class="list">
      <div class="lineItem"><div><b>Sleep</b><small>${grown} plot${grown===1?'':'s'} grew overnight</small></div><div>✓</div></div>
      <div class="lineItem"><div><b>Harvested so far</b><small>all days</small></div><div>${state.harvested}</div></div>
      <div class="lineItem"><div><b>Coins</b><small>honest trade</small></div><div>${state.coins}</div></div>
      <div class="lineItem"><div><b>Carpet</b><small>restoration progress</small></div><div>${state.carpet ? 'restored' : Math.min(99, Math.round(state.coins/2)) + '%'}</div></div>
    </div>
    <p style="font-size:11.5px;color:#7b5f3f;margin-top:10px">Water the plots each day with C. Crops only grow on nights they were watered.</p>
    <div class="closeRow"><button class="btn green" id="wakeBtn">Begin the day</button></div>
  `);
  document.getElementById('wakeBtn').onclick = () => { closePanel(); };
}

function openMenu(tab){
  tab = tab || 'menu';
  let html = '';
  if(tab === 'tasks'){
    const q = state.quests;
    html = `
      <h2>Journal</h2><div class="sub">Tasks · press I to close</div>
      <div class="list">
        <div class="lineItem"><div><b>${q.yusuf.done ? '✓ ' : ''}Food for the courtyard meal</b>
          <small>Imam Yusuf · any 3 crops</small></div><div>${q.yusuf.done ? 'done' : (state.inv.mint+state.inv.tomato+state.inv.melon) + '/3'}</div></div>
        <div class="lineItem"><div><b>${q.maryam.done ? '✓ ' : ''}Mint for the children's lesson</b>
          <small>Umm Maryam · 2 mint</small></div><div>${q.maryam.done ? 'done' : state.inv.mint + '/2'}</div></div>
        <div class="lineItem"><div><b>${state.carpet ? '✓ ' : ''}Restore the prayer hall carpet</b>
          <small>Restoration board · 200 coins</small></div><div>${state.carpet ? 'done' : state.coins + '/200'}</div></div>
      </div>
      <p style="font-size:11px;color:#7b5f3f;margin-top:10px">The task list is never pinned to the screen. It lives here, in the journal.</p>`;
  } else if(tab === 'controls'){
    html = `
      <h2>Controls</h2><div class="sub">Stardew layout</div>
      <table class="ctl">
        <tr><td>Walk</td><td><span class="kbd">W</span><span class="kbd">A</span><span class="kbd">S</span><span class="kbd">D</span> / arrows</td></tr>
        <tr><td>Run</td><td><span class="kbd">Shift</span></td></tr>
        <tr><td>Check / talk / do</td><td><span class="kbd">X</span> or <span class="kbd">E</span></td></tr>
        <tr><td>Use tool (water)</td><td><span class="kbd">C</span></td></tr>
        <tr><td>Select seed</td><td><span class="kbd">1</span><span class="kbd">2</span><span class="kbd">3</span></td></tr>
        <tr><td>Journal / tasks</td><td><span class="kbd">I</span> or <span class="kbd">F</span></td></tr>
        <tr><td>Menu</td><td><span class="kbd">Esc</span> / gear icon</td></tr>
      </table>
      <p style="font-size:11px;color:#7b5f3f;margin-top:10px">Walking up to something shows a prompt. Nothing is clicked through a menu.</p>`;
  } else if(tab === 'restore'){
    html = `
      <h2>Restoration</h2><div class="sub">Year One · project 1 of 5</div>
      <p><b>Prayer hall carpet</b> — 200 coins.</p>
      <div class="prog"><div style="width:${state.carpet?100:clamp(Math.round(state.coins/2),0,99)}%"></div></div>
      <p style="font-size:11.5px;color:#7b5f3f">In the full game the restorations are: carpet, wudu area, library shelves, minaret, and the dome — each a bundle of goods and coins, each visibly changing the building.</p>`;
  } else {
    html = `
      <h2>Masjid Valley</h2><div class="sub">Slice one</div>
      <p>${state.name} · ${state.gender === 'girl' ? 'girl' : 'boy'} · cat: ${state.catColor}</p>
      <div class="menuGrid">
        <button class="btn" data-tab="tasks">Journal</button>
        <button class="btn" data-tab="controls">Controls</button>
        <button class="btn" data-tab="restore">Restoration</button>
        <button class="btn" data-tab="about">About</button>
      </div>`;
  }
  html += `<div class="closeRow"><button class="btn" data-close="1">Close</button></div>`;
  openPanel(html);
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openMenu(b.dataset.tab));
  document.querySelector('[data-close]').onclick = closePanel;
}

/* ---------------- ending ---------------- */
function endGame(){
  state.ended = true;
  const c = { gender:'boy', skin:'#a86d47', outfit:'#ece3cd', kufi:'#f4efdf', beard:true, elder:true };
  say('Imam Yusuf', c, [
    `${state.name}. Come and look at Fajr.`,
    'The hall is full. The carpet is new, the garden is green, and the cat is asleep in the sun by the mihrab.',
    'Your grandmother asked for one thing: bring the masjid back to life. Look around you.',
    'This is not the end of it. The year turns, and the neighborhood keeps growing.'
  ], () => {
    document.getElementById('endingText').textContent =
      `${state.name}, the prayer hall is full again. The garden feeds the kitchen, and the neighborhood has started to come back.`;
    document.getElementById('endingStats').innerHTML = `
      <div>Harvested: <b>${state.harvested}</b></div>
      <div>Planted: <b>${state.planted}</b></div>
      <div>Coins earned: <b>${state.coins}</b></div>
      <div>Days lived: <b>${state.day}</b></div>
      <div>Carpet: <b>restored</b></div>
      <div>Cat affection: <b>${state.catAff}</b></div>`;
    document.getElementById('ending').classList.remove('hidden');
  });
}

/* ---------------- save / load ---------------- */
const SAVE_KEY = 'masjid-valley-slice-one';
function save(){
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      name: state.name, gender: state.gender, outfit: state.outfit, skin: state.skin,
      style: state.style, catColor: state.catColor, coins: state.coins, day: state.day,
      seeds: state.seeds, inv: state.inv, plots: state.plots, harvested: state.harvested,
      planted: state.planted, carpet: state.carpet, catAff: state.catAff, quests: state.quests
    }));
  }catch(e){}
}
function hasSave(){ try{ return !!localStorage.getItem(SAVE_KEY); }catch(e){ return false; } }
function loadSave(){
  try{
    const d = JSON.parse(localStorage.getItem(SAVE_KEY));
    if(!d) return false;
    Object.assign(state, d);
    setUpPlots();
    state.screen = 'play';
    return true;
  }catch(e){ return false; }
}

/* ---------------- setup ---------------- */
function setUpPlots(){
  if(state.plots && state.plots.length === PLOT_TILES.length){ return; }
  state.plots = PLOT_TILES.map(([tx,ty]) => ({ tx, ty, crop:null, stage:0, watered:false }));
}

function renderHotbar(){
  const bar = document.getElementById('hotbar');
  const keys = ['mint','tomato','melon'];
  bar.innerHTML = keys.map((k,i) => `
    <div class="slot ${state.sel===k?'sel':''}" data-seed="${k}" title="${CROPS[k].name} seed">
      <span class="n">${i+1}</span>
      <span class="dot" style="background:${CROPS[k].fruit || CROPS[k].leaf}"></span>
      <span class="cnt">${state.seeds[k]}</span>
    </div>`).join('');
  bar.querySelectorAll('[data-seed]').forEach(el => el.onclick = () => { state.sel = el.dataset.seed; renderHotbar(); });
}

/* ---------------- rendering loop ---------------- */
function drawScene(){
  const cam = state.cam;
  cam.x = Math.round(clamp(state.player.x - VW/2, 0, WW - VW));
  cam.y = Math.round(clamp(state.player.y - VH/2 + 20, 0, WH - VH));

  ctx.clearRect(0,0,VW,VH);
  ctx.drawImage(groundCv, cam.x, cam.y, VW, VH, 0, 0, VW, VH);

  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  const items = [];
  items.push({ y: MB.y + MB.h, d: drawMasjid });
  items.push({ y: HB.y + HB.h, d: drawHouse });
  items.push({ y: SB.y + SB.h, d: drawStall });
  items.push({ y: BOARD.y + BOARD.h, d: drawBoard });
  items.push({ y: 16*TILE + 4, d: drawFence });
  items.push({ y: 16*TILE - 2, d: drawPlots });
  for(const t of TREES) items.push({ y: t.y, d: () => drawTree(t) });

  NPCS.forEach(n => items.push({
    y: n.y,
    d: () => drawPerson(n.x, n.y, n.o, n.dir || 'down', false, 0, n.small ? 0.72 : 1)
  }));
  items.push({ y: state.cat.y, d: drawCat });
  items.push({
    y: state.player.y,
    d: () => drawPerson(state.player.x, state.player.y, personOpts(), state.player.dir, state.player.moving, state.player.frame, 1)
  });

  items.sort((a,b) => a.y - b.y);
  for(const it of items) it.d();

  // interaction indicator
  const obj = nearest();
  if(obj && !state.dialogue && !panelOpen()){
    let ix = 0, iy = 0;
    if(obj.kind === 'plot'){ ix = state.plots[obj.i].tx*TILE+16; iy = state.plots[obj.i].ty*TILE - 6; }
    else if(obj.kind === 'npc'){ ix = NPCS[obj.i].x; iy = NPCS[obj.i].y - 56; }
    else if(obj.kind === 'cat'){ ix = state.cat.x; iy = state.cat.y - 26; }
    else if(obj.kind === 'hall'){ ix = 576; iy = 150; }
    else if(obj.kind === 'house'){ ix = 128; iy = HB.y + HB.h - 60; }
    else if(obj.kind === 'stall'){ ix = 930; iy = SB.y - 10; }
    else if(obj.kind === 'board'){ ix = BOARD.x + 17; iy = BOARD.y - 10; }
    const bob = Math.sin(performance.now()/260) * 2;
    ctx.fillStyle = '#f7ecd5';
    ctx.fillRect(ix-10, iy-10+bob, 20, 16);
    ctx.fillStyle = '#7c5233';
    ctx.fillRect(ix-10, iy-10+bob, 20, 3);
    ctx.fillStyle = '#3a2b22';
    ctx.font = 'bold 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('X', ix, iy+2+bob);
    ctx.textAlign = 'left';
  }

  ctx.restore();
  drawLighting();
}

function drawIntro(t){
  const sky = ctx.createLinearGradient(0,0,0,VH);
  sky.addColorStop(0, '#2b3a53');
  sky.addColorStop(0.35, '#6d6f86');
  sky.addColorStop(0.62, '#c79079');
  sky.addColorStop(0.85, '#e8b784');
  sky.addColorStop(1, '#f0cf9d');
  ctx.fillStyle = sky; ctx.fillRect(0,0,VW,VH);

  // stars
  for(let i=0;i<44;i++){
    const x = (i*137)%VW, y = (i*71)%(VH*0.45);
    const tw = 0.4 + 0.6*Math.abs(Math.sin(t/1400 + i));
    ctx.fillStyle = `rgba(255,244,214,${tw*0.7})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // sun
  const sx = VW*0.7, sy = VH*0.66;
  const glow = ctx.createRadialGradient(sx, sy, 6, sx, sy, 190);
  glow.addColorStop(0, 'rgba(255,235,190,.95)');
  glow.addColorStop(0.35, 'rgba(255,206,150,.45)');
  glow.addColorStop(1, 'rgba(255,206,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx-190, sy-190, 380, 380);
  ellipse(sx, sy, 34, 34, '#ffeec2');

  // hills
  ctx.fillStyle = '#5c6b56';
  ctx.beginPath(); ctx.moveTo(-20, VH*0.72);
  for(let x=-20; x<=VW+20; x+=40){ ctx.lineTo(x, VH*0.72 - 40*Math.sin(x/210) - 24); }
  ctx.lineTo(VW+20, VH); ctx.lineTo(-20, VH); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#47563f';
  ctx.beginPath(); ctx.moveTo(-20, VH*0.8);
  for(let x=-20; x<=VW+20; x+=40){ ctx.lineTo(x, VH*0.8 - 26*Math.sin(x/170+1.2) - 10); }
  ctx.lineTo(VW+20, VH); ctx.lineTo(-20, VH); ctx.closePath(); ctx.fill();

  // masjid silhouette on the hill
  ctx.save();
  ctx.translate(VW*0.5 - VW*0.28, VH*0.30);
  ctx.globalAlpha = 0.92;
  drawIntroMasjid();
  ctx.restore();

  // foreground trees
  ctx.save(); ctx.globalAlpha = 0.95;
  for(const [x,sc] of [[70,1.1],[150,0.8],[860,1.15],[930,0.85]]){
    ctx.save(); ctx.translate(x, VH*0.92); ctx.scale(sc,sc);
    ellipse(0, 0, 30, 9, 'rgba(30,36,26,.4)');
    ctx.fillStyle = '#33402e';
    ellipse(0,-56, 34, 30, '#33402e');
    ellipse(-18,-40, 24, 20, '#2c382a');
    ellipse(20,-40, 22, 19, '#3a4936');
    ctx.restore();
  }
  ctx.restore();
}

function drawIntroMasjid(){
  const w = 480, h = 150;
  // dome
  ctx.fillStyle = '#5b717e';
  ctx.beginPath(); ctx.ellipse(0, 0, 104, 62, 0, Math.PI, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#6d8794';
  ctx.beginPath(); ctx.ellipse(-24, -22, 40, 30, 0, Math.PI, Math.PI*2); ctx.fill();
  ctx.fillStyle = '#5b717e';
  ctx.beginPath(); ctx.ellipse(-120, 12, 56, 34, 0, Math.PI, Math.PI*2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(120, 12, 56, 34, 0, Math.PI, Math.PI*2); ctx.fill();
  ctx.fillRect(-180, 10, 360, 18);
  // wall
  ctx.fillStyle = '#3f4b46';
  ctx.fillRect(-190, 22, 380, h-22);
  // minarets
  for(const mx of [-210, 196]){
    ctx.fillStyle = '#43514c';
    ctx.fillRect(mx, -104, 18, h + 104);
    ctx.fillStyle = '#6d8794';
    ctx.beginPath(); ctx.moveTo(mx+9, -146); ctx.lineTo(mx+22, -100); ctx.lineTo(mx-4, -100); ctx.closePath(); ctx.fill();
  }
  // windows lit
  for(let i=-2;i<=2;i++){
    ctx.fillStyle = 'rgba(255,206,130,.5)';
    ctx.beginPath(); ctx.moveTo(i*58-9, h); ctx.lineTo(i*58-9, h-40);
    ctx.arc(i*58, h-40, 9, Math.PI, 0); ctx.lineTo(i*58+9, h); ctx.closePath(); ctx.fill();
  }
}

/* ---------------- hall view ---------------- */
function drawHall(t){
  ctx.fillStyle = '#1c1a17'; ctx.fillRect(0,0,VW,VH);
  const floorY = 180, floorH = 320;
  // walls
  ctx.fillStyle = '#d9ccae'; ctx.fillRect(60, 40, VW-120, floorY-40);
  ctx.fillStyle = '#c8b995'; ctx.fillRect(60, 40, VW-120, 14);
  // arches along back wall
  for(let i=0;i<5;i++){
    const ax = 170 + i*160;
    arch(ax, floorY-10, 76, 130, '#a89a7c');
    arch(ax, floorY-16, 62, 114, '#7d6f58');
    // window light
    const grd = ctx.createLinearGradient(0, floorY-140, 0, floorY);
    grd.addColorStop(0, 'rgba(255,232,182,.55)');
    grd.addColorStop(1, 'rgba(255,232,182,.08)');
    ctx.fillStyle = grd; arch(ax, floorY-22, 48, 92, grd);
  }
  // mihrab
  arch(VW/2, floorY-6, 96, 150, '#8d6b4a');
  arch(VW/2, floorY-14, 78, 128, '#4f7d76');
  arch(VW/2, floorY-22, 60, 104, '#3f6a63');
  // side columns
  for(let i=0;i<6;i++){
    ctx.fillStyle = '#b8a987'; ctx.fillRect(90+i*160, 40, 18, floorY-40);
    ctx.fillStyle = '#cdbf9c'; ctx.fillRect(88+i*160, 36, 22, 8);
  }
  // floor
  ctx.fillStyle = '#b9a889'; ctx.fillRect(60, floorY, VW-120, floorH);
  ctx.strokeStyle = '#a89877'; ctx.lineWidth = 1;
  for(let y=floorY; y<floorY+floorH; y+=40){ ctx.beginPath(); ctx.moveTo(60,y); ctx.lineTo(VW-60,y); ctx.stroke(); }
  for(let x=60; x<VW-60; x+=80){ ctx.beginPath(); ctx.moveTo(x,floorY); ctx.lineTo(x,floorY+floorH); ctx.stroke(); }

  if(state.carpet){
    // deep green carpet with gold border and mihrab motif
    ctx.fillStyle = '#3f6a63'; ctx.fillRect(80, floorY+18, VW-160, floorH-40);
    ctx.strokeStyle = '#c79b53'; ctx.lineWidth = 8;
    ctx.strokeRect(96, floorY+32, VW-192, floorH-68);
    ctx.strokeStyle = '#5f8f86'; ctx.lineWidth = 3;
    ctx.strokeRect(112, floorY+48, VW-224, floorH-100);
    // prayer rows
    ctx.strokeStyle = 'rgba(199,155,83,.5)'; ctx.lineWidth = 2;
    for(let i=0;i<4;i++){
      const y = floorY + 90 + i*54;
      for(let x=140; x<VW-140; x+=54){
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x, y-28); ctx.lineTo(x+26, y-34); ctx.lineTo(x+52, y-28); ctx.lineTo(x+52, y);
        ctx.stroke();
      }
    }
    // cat asleep on the carpet
    const cx = VW/2 + 190, cy = floorY + 210;
    ellipse(cx, cy, 20, 7, 'rgba(40,30,20,.2)');
    const look = { amber:'#d99a4e', layl:'#3f3a45', bayda:'#efe6d6' }[state.catColor];
    ellipse(cx, cy-8, 18, 11, look);
    ellipse(cx+12, cy-4, 10, 8, look);
    ellipse(cx-10, cy-14, 7, 6, look);
  } else {
    // worn carpet
    ctx.fillStyle = '#7a5f4a'; ctx.fillRect(120, floorY+30, VW-240, floorH-80);
    ctx.strokeStyle = '#8d705a'; ctx.lineWidth = 6;
    ctx.strokeRect(136, floorY+46, VW-272, floorH-112);
    ctx.fillStyle = '#6a5140';
    for(let i=0;i<14;i++){
      const px = 150 + (i*61)%(VW-320), py = floorY + 70 + (i*47)%(floorH-140);
      ctx.fillRect(px, py, 20+ (i%4)*8, 8);
    }
    // holes / patches
    ctx.fillStyle = '#5d4636';
    ctx.fillRect(VW/2-40, floorY+120, 70, 18);
    ctx.fillRect(VW/2+80, floorY+200, 90, 14);
  }

  // light shafts
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for(let i=0;i<5;i++){
    const ax = 170 + i*160;
    const grd = ctx.createLinearGradient(ax, 60, ax+70, floorY+floorH);
    grd.addColorStop(0, 'rgba(255,226,168,.16)');
    grd.addColorStop(1, 'rgba(255,226,168,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.moveTo(ax-30, 70); ctx.lineTo(ax+34, 70); ctx.lineTo(ax+150, VH); ctx.lineTo(ax-10, VH); ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // caption
  ctx.fillStyle = 'rgba(20,16,12,.72)';
  ctx.fillRect(VW/2-230, VH-86, 460, 58);
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 2; ctx.strokeRect(VW/2-230, VH-86, 460, 58);
  ctx.fillStyle = '#f7ecd5';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(state.carpet ? 'The prayer hall — restored' : 'The prayer hall — worn thin by twenty years', VW/2, VH-58);
  ctx.font = '11px "Courier New", monospace';
  ctx.fillStyle = '#d8c39b';
  ctx.fillText(state.carpet ? 'The masjid cat sleeps by the mihrab. Press X to step back out.' : 'Press X to step back out into the courtyard.', VW/2, VH-40);
  ctx.textAlign = 'left';
}

/* ---------------- main loop ---------------- */
let lastT = 0;
function loop(t){
  const dt = Math.min(0.05, (t - lastT)/1000 || 0);
  lastT = t;
  if(state.screen === 'intro'){
    drawIntro(t);
  } else if(state.screen === 'hall'){
    drawHall(t);
  } else if(state.screen === 'play'){
    updatePlayer(dt);
    updateCat(dt);
    updateClock(dt);
    const obj = nearest();
    const pr = document.getElementById('prompt');
    if(obj && !state.dialogue && !panelOpen()){
      pr.textContent = interactLabel(obj);
      pr.classList.remove('hidden');
    } else pr.classList.add('hidden');
    drawScene();
  }
  requestAnimationFrame(loop);
}

/* ---------------- input ---------------- */
function onKey(e){
  const k = e.key.toLowerCase();
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if(e.repeat) { keys.add(k); return; }

  if(state.screen === 'intro'){
    if(k === 'x' || k === 'enter'){ startFlow(); }
    else if(k === 'c' && hasSave()){ if(loadSave()) enterGame(); }
    return;
  }
  if(state.screen === 'creator'){ return; }
  if(state.screen === 'hall'){
    if(k === 'x' || k === 'e' || k === 'escape'){ state.screen = 'play'; }
    return;
  }

  if(!state.ended && !document.getElementById('ending').classList.contains('hidden')){
    if(k === 'x' || k === 'enter' || k === 'escape') closeEnding();
    return;
  }

  if(k === 'escape'){
    if(!document.getElementById('ending').classList.contains('hidden')) closeEnding();
    else if(panelOpen()) closePanel();
    else if(state.dialogue) advanceDialogue();
    else openMenu('menu');
    return;
  }
  if(panelOpen()){
    if(k === 'i' || k === 'f') closePanel();
    return;
  }
  if(state.dialogue){
    if(k === 'x' || k === 'e' || k === ' ' || k === 'enter') advanceDialogue();
    return;
  }
  if(k === 'x' || k === 'e'){ doInteract(); return; }
  if(k === 'c'){ waterFacing(); return; }
  if(k === 'i' || k === 'f'){ openMenu('tasks'); return; }
  if(k === '1'){ state.sel = 'mint'; renderHotbar(); }
  if(k === '2'){ state.sel = 'tomato'; renderHotbar(); }
  if(k === '3'){ state.sel = 'melon'; renderHotbar(); }
  keys.add(k);
}

window.addEventListener('keydown', onKey);
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

/* mouse / touch: click dialogue or world to interact */
CV.addEventListener('click', () => {
  if(state.screen === 'intro') startFlow();
  else if(state.screen === 'hall') state.screen = 'play';
  else if(state.screen === 'play' && !panelOpen()) doInteract();
});
document.getElementById('dialogue').addEventListener('click', advanceDialogue);
document.getElementById('gear').addEventListener('click', () => openMenu('menu'));

/* ---------------- flow ---------------- */
function startFlow(){
  state.screen = 'creator';
  document.getElementById('intro').classList.add('hidden');
  document.getElementById('creator').classList.remove('hidden');
  buildCreator();
}

function enterGame(){
  state.screen = 'play';
  document.getElementById('intro').classList.add('hidden');
  document.getElementById('creator').classList.add('hidden');
  document.getElementById('hud').classList.remove('hidden');
  setUpPlots();
  renderHotbar();
  updateHUD();
  state.started = true;
  setTimeout(() => toast('Walk to the garden plots. Plant with X, water with C.'), 500);
}

function closeEnding(){
  document.getElementById('ending').classList.add('hidden');
}

/* ---------------- creator UI ---------------- */
const OUTFITS = ['#557a6b','#4f6f8f','#8f5f6b','#b08b52','#6a5f8f','#4f7d76','#8a6f4f','#7a8a5f'];
const SKINS = ['#e0b48e','#c98d63','#a86d47','#8a5535','#6d4227'];
const CATS = [
  { id:'amber', name:'Amber', desc:'Orange tabby — the courtyard cat' },
  { id:'layl', name:'Layl', desc:'Black night cat — eyes catch the lanterns' },
  { id:'bayda', name:'Bayda', desc:'White with patches — bright on stone' }
];
const STYLES_G = ['Classic wrap','Soft drape','Gold pin'];
const STYLES_B = ['Plain kufi','Gold band','Embroidered'];

function buildCreator(){
  const genders = document.querySelectorAll('[data-gender]');
  genders.forEach(b => {
    b.classList.toggle('on', b.dataset.gender === state.gender);
    b.onclick = () => { state.gender = b.dataset.gender; buildCreator(); };
  });

  const outfits = document.getElementById('outfitSwatches');
  outfits.innerHTML = OUTFITS.map(c => `<div class="sw ${c===state.outfit?'on':''}" style="background:${c}" data-c="${c}"></div>`).join('');
  outfits.querySelectorAll('[data-c]').forEach(el => el.onclick = () => { state.outfit = el.dataset.c; buildCreator(); });
  document.getElementById('outfitLabel').textContent = state.gender === 'girl' ? 'Abaya colour' : 'Qamis colour';

  const skins = document.getElementById('skinSwatches');
  skins.innerHTML = SKINS.map(c => `<div class="sw ${c===state.skin?'on':''}" style="background:${c}" data-s="${c}"></div>`).join('');
  skins.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { state.skin = el.dataset.s; buildCreator(); });

  const styles = state.gender === 'girl' ? STYLES_G : STYLES_B;
  const styleBox = document.getElementById('styleChips');
  styleBox.innerHTML = styles.map((s,i) => `<button class="chip ${i===state.style?'on':''}" data-st="${i}">${s}</button>`).join('');
  styleBox.querySelectorAll('[data-st]').forEach(el => el.onclick = () => { state.style = +el.dataset.st; buildCreator(); });
  document.getElementById('styleLabel').textContent = state.gender === 'girl' ? 'Hijab style' : 'Kufi style';

  const cats = document.getElementById('catCards');
  cats.innerHTML = CATS.map(c => `
    <div class="catcard ${c.id===state.catColor?'on':''}" data-cat="${c.id}">
      <canvas width="72" height="46"></canvas>
      <b>${c.name}</b>
      <span style="font-size:9.5px;color:#6b5136">${c.desc}</span>
    </div>`).join('');
  cats.querySelectorAll('[data-cat]').forEach(el => el.onclick = () => { state.catColor = el.dataset.cat; buildCreator(); });

  document.getElementById('nameInput').value = state.name;
  document.getElementById('nameInput').oninput = e => { state.name = e.target.value.trim().slice(0,14) || 'Amina'; drawPreview(); };

  drawPreview();
  CATS.forEach((c,i) => {
    const cv = cats.querySelectorAll('canvas')[i];
    if(cv) drawCatChip(cv, c.id);
  });
}

function personOpts(){
  return {
    gender: state.gender, outfit: state.outfit, skin: state.skin,
    hijab: state.outfit, hijabStyle: state.style,
    kufi: '#f2ecd9', kufiStyle: state.style, beard: false
  };
}

function drawPreview(){
  const cv = document.getElementById('preview');
  if(!cv) return;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0,0,cv.width,cv.height);
  c.fillStyle = '#cfd9c0'; c.fillRect(0,0,cv.width,cv.height);
  // ground
  c.fillStyle = '#b7c9a4'; c.fillRect(0,cv.height-38,cv.width,38);
  c.fillStyle = '#9fb98b';
  for(let i=0;i<8;i++) c.fillRect((i*19+7)%cv.width, cv.height-30+(i%3)*6, 3, 4);
  // draw the character on the main canvas as a scratch surface, then copy it in
  ctx.clearRect(0,0,120,200);
  ctx.fillStyle = '#cfd9c0'; ctx.fillRect(0,0,120,200);
  drawPerson(60, 176, personOpts(), 'down', false, 0, 2.55);
  c.drawImage(CV, 0, 0, 120, 200, 0, 0, 120, 200);
  ctx.clearRect(0,0,120,200);
  // the cat beside them
  const ctv = document.createElement('canvas'); ctv.width = 80; ctv.height = 60;
  drawCatChip(ctv, state.catColor, 1.5);
  c.drawImage(ctv, 56, 116);
}

function drawCatChip(cv, id, scale){
  scale = scale || 1;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.clearRect(0,0,cv.width,cv.height);
  const look = { amber:{body:'#d99a4e', dark:'#b97a35', patch:null},
                 layl:{body:'#3f3a45', dark:'#2e2a34', patch:null},
                 bayda:{body:'#efe6d6', dark:'#d6c9b4', patch:'#d99a4e'} }[id];
  const x = cv.width*0.5, y = cv.height - 10;
  c.save(); c.translate(x,y); c.scale(scale, scale);
  c.fillStyle = 'rgba(58,43,34,.2)';
  c.beginPath(); c.ellipse(0,0,10,3,0,0,7); c.fill();
  c.fillStyle = look.body;
  c.beginPath(); c.ellipse(0,-8,9,6,0,0,7); c.fill();
  c.fillStyle = look.dark;
  c.beginPath(); c.ellipse(2,-7,6,4,0,0,7); c.fill();
  if(look.patch){ c.fillStyle = look.patch; c.beginPath(); c.ellipse(-3,-9,3,3,0,0,7); c.fill(); }
  c.fillStyle = look.body;
  c.beginPath(); c.ellipse(-8,-12,6,5,0,0,7); c.fill();
  c.fillStyle = look.body;
  c.beginPath(); c.moveTo(-12,-16); c.lineTo(-10,-21); c.lineTo(-8,-16); c.fill();
  c.beginPath(); c.moveTo(-6,-16); c.lineTo(-4,-21); c.lineTo(-2,-16); c.fill();
  c.fillStyle = '#3a4a35';
  c.fillRect(-10,-13,1.5,2); c.fillRect(-7,-13,1.5,2);
  c.strokeStyle = look.dark; c.lineWidth = 2;
  c.beginPath(); c.moveTo(8,-7); c.quadraticCurveTo(14,-7,13,-14); c.stroke();
  c.restore();
}

document.getElementById('beginBtn').addEventListener('click', () => {
  state.name = (document.getElementById('nameInput').value || 'Amina').trim().slice(0,14) || 'Amina';
  setUpPlots();
  state.day = 1; state.minute = 300; state.coins = 60; state.energy = state.maxEnergy;
  enterGame();
});

/* ---------------- boot ---------------- */
buildGround();
buildSolids();
setUpPlots();
renderHotbar();
updateHUD();
if(hasSave()){
  const el = document.getElementById('continueHint');
  if(el) el.textContent = '· C to continue your saved game';
}
requestAnimationFrame(loop);
