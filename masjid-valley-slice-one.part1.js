"use strict";
/* ============================================================
   MASJID VALLEY — Slice One  (part 1 of 2)
   One walkable courtyard, 6 plots, 3 crops, a Fajr-to-Isha day,
   honest trade, and the prayer hall carpet to restore.
   ============================================================ */

const TILE = 32, MAPW = 36, MAPH = 24, WW = MAPW * TILE, WH = MAPH * TILE;
const CV = document.getElementById('game');
const ctx = CV.getContext('2d');
ctx.imageSmoothingEnabled = false;
const VW = CV.width, VH = CV.height;

const C = {
  grass:'#7fa35c', grass2:'#75994f', grass3:'#8cb066', tuft:'#5d8143', flower:'#e8d98a',
  stone:'#cfc3a5', stone2:'#c6b99b', stoneLine:'#b4a78a', stoneDark:'#a2947a',
  path:'#bb9b6c', path2:'#b1915f',
  wall:'#e7ddc1', wallShade:'#d3c5a4', trim:'#8d6b4a', trimDark:'#6b4f34',
  roof:'#a4563f', roofDark:'#87412e',
  dome:'#8ea9b6', domeDark:'#738d9b', domeLight:'#aec5cf',
  soil:'#7b5a3f', soilDark:'#694a33', soilWet:'#5d422e',
  wood:'#9a6f48', woodDark:'#7d5838'
};

const MONTHS = ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Ula','Jumada al-Akhirah',
                'Rajab','Sha\u2019ban','Ramadan','Shawwal','Dhul-Qa\u2019dah','Dhul-Hijjah'];

const CROPS = {
  mint:   { name:'Mint',   grow:3, yield:2, seed:12, sell:22, leaf:'#7fbf6a', leaf2:'#5f9a4d' },
  tomato: { name:'Tomato', grow:4, yield:2, seed:22, sell:40, leaf:'#4f8a45', leaf2:'#3d6f36', fruit:'#c9503f' },
  melon:  { name:'Melon',  grow:5, yield:3, seed:40, sell:70, leaf:'#6f9a45', leaf2:'#527a33', fruit:'#a9c46a' }
};

const SOLIDS = [];
const PATHS = [
  {x:548, y:544, w:26, h:104},
  {x:112, y:618, w:470, h:26},
  {x:112, y:618, w:26, h:130},
  {x:556, y:214, w:40, h:40},
  {x:840, y:300, w:60, h:26}
];
const PLOT_TILES = [[5,11],[7,11],[9,11],[5,13],[7,13],[9,13]];
const MB = { x:11*TILE, y:1*TILE, w:14*TILE, h:6*TILE };   // masjid
const HB = { x:2*TILE,  y:19*TILE, w:4*TILE,  h:4*TILE };  // your house
const SB = { x:27*TILE, y:9*TILE,  w:4*TILE,  h:2*TILE };  // market stall
const BOARD = { x:800, y:432, w:34, h:30 };

const state = {
  screen: 'intro',
  name: 'Amina', gender: 'girl', outfit: '#557a6b', skin: '#c98d63', style: 0, catColor: 'amber',
  coins: 60, day: 1, minute: 300, energy: 270, maxEnergy: 270,
  seeds: { mint:4, tomato:2, melon:1 }, sel: 'mint',
  inv: { mint:0, tomato:0, melon:0 },
  plots: [], harvested: 0, planted: 0, carpet: false,
  catAff: 0,
  cat: { x: 15*TILE, y: 13*TILE, tx: 15*TILE, ty: 13*TILE, wait: 0, dir: 'down', anim: 0 },
  quests: { yusuf:{ need:3, done:false }, maryam:{ need:2, done:false } },
  player: { x: 560, y: 600, dir: 'down', moving: false, anim: 0, frame: 0 },
  cam: { x: 0, y: 0 },
  ended: false, started: false, talkToday: {}
};

const NPCS = [
  { id:'imam', name:'Imam Yusuf', x: 16*TILE+16, y: 10*TILE+4,
    o:{ gender:'boy', skin:'#a86d47', outfit:'#ece3cd', kufi:'#f4efdf', beard:true, elder:true } },
  { id:'maryam', name:'Umm Maryam', x: 11*TILE+22, y: 12*TILE+18,
    o:{ gender:'girl', skin:'#c98d63', outfit:'#4f7d76', hijab:'#3f6a63', teacher:true } },
  { id:'khalid', name:'Abu Khalid', x: 928, y: 384,
    o:{ gender:'boy', skin:'#8a5535', outfit:'#7b8f5a', kufi:'#6f5637', beard:true } },
  { id:'layla', name:'Layla', x: 13*TILE+8, y: 15*TILE+16, small:true,
    o:{ gender:'girl', skin:'#c98d63', outfit:'#c9808f', hijab:'#b06a79' } }
];

/* ---------------- helpers ---------------- */
const clamp = (v,a,b) => v<a?a:v>b?b:v;
function hash2(x,y){ let n = x*374761393 + y*668265263; n = (n ^ (n>>13)) * 1274126177; return ((n ^ (n>>16))>>>0)/4294967295; }
function rectsOverlap(a,b){ return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y; }
function r(x,y,w,h,col){ ctx.fillStyle=col; ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h)); }
function ellipse(x,y,rx,ry,col){ ctx.fillStyle=col; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2); ctx.fill(); }

/* ---------------- ground (baked once) ---------------- */
const groundCv = document.createElement('canvas');
groundCv.width = WW; groundCv.height = WH;
const g = groundCv.getContext('2d');

function buildGround(){
  g.imageSmoothingEnabled = false;
  g.fillStyle = C.grass; g.fillRect(0,0,WW,WH);
  for(let ty=0; ty<MAPH; ty++){
    for(let tx=0; tx<MAPW; tx++){
      const hh = hash2(tx,ty), x = tx*TILE, y = ty*TILE;
      if(hh < 0.16){ g.fillStyle = C.grass2; g.fillRect(x,y,TILE,TILE); }
      else if(hh > 0.90){ g.fillStyle = C.grass3; g.fillRect(x,y,TILE,TILE); }
      if(hh > 0.42){
        g.fillStyle = C.tuft;
        const ox = 4 + Math.floor(hash2(tx+7,ty)*18), oy = 6 + Math.floor(hash2(tx,ty+9)*18);
        g.fillRect(x+ox, y+oy, 2, 4);
        g.fillRect(x+ox+4, y+oy+2, 2, 3);
      }
      if(hh > 0.965 && hh < 0.985){
        g.fillStyle = C.flower; g.fillRect(x+12, y+14, 3, 3);
        g.fillStyle = '#e0b2c2'; g.fillRect(x+20, y+9, 3, 3);
      }
    }
  }
  // courtyard stone
  const cx0 = 8*TILE, cy0 = 7*TILE, cw = 20*TILE, ch = 11*TILE;
  g.fillStyle = C.stone; g.fillRect(cx0, cy0, cw, ch);
  for(let y=cy0; y<cy0+ch; y+=TILE){
    for(let x=cx0; x<cx0+cw; x+=TILE){
      const hh = hash2(x/TILE, y/TILE);
      g.fillStyle = hh<0.35 ? C.stone2 : C.stone;
      g.fillRect(x,y,TILE,TILE);
      g.strokeStyle = C.stoneLine; g.lineWidth = 1;
      g.strokeRect(x+0.5, y+0.5, TILE-1, TILE-1);
      if(hh > 0.7){ g.fillStyle = C.stoneDark; g.fillRect(x+8, y+20, 3, 2); g.fillRect(x+22, y+9, 2, 2); }
    }
  }
  // path edges: soften stone border
  g.fillStyle = 'rgba(120,100,70,.18)';
  g.fillRect(cx0, cy0-3, cw, 3); g.fillRect(cx0, cy0+ch, cw, 3);

  // paths
  for(const p of PATHS){
    g.fillStyle = C.path; g.fillRect(p.x, p.y, p.w, p.h);
    g.fillStyle = C.path2;
    for(let y=p.y; y<p.y+p.h; y+=8){
      for(let x=p.x; x<p.x+p.w; x+=8){
        if(hash2(x,y) > 0.72) g.fillRect(x+2, y+2, 3, 3);
      }
    }
  }
}

/* ---------------- solids ---------------- */
function buildSolids(){
  SOLIDS.length = 0;
  SOLIDS.push({x:MB.x, y:MB.y, w:MB.w, h:MB.h});
  SOLIDS.push({x:HB.x, y:HB.y, w:HB.w, h:HB.h});
  SOLIDS.push({x:SB.x, y:SB.y, w:SB.w, h:SB.h});
  SOLIDS.push({x:BOARD.x, y:BOARD.y, w:BOARD.w, h:BOARD.h});
  // garden fence
  const fx0 = 4*TILE, fy0 = 10*TILE, fx1 = 11*TILE, fy1 = 16*TILE;
  SOLIDS.push({x:fx0-6, y:fy0-6, w:fx1-fx0+12, h:10});
  SOLIDS.push({x:fx0-6, y:fy0, w:10, h:fy1-fy0});
  SOLIDS.push({x:fx1-4, y:fy0, w:10, h:fy1-fy0});
  SOLIDS.push({x:fx0-6, y:fy1-8, w:3*TILE+4, h:10});
  SOLIDS.push({x:8*TILE-2, y:fy1-8, w:3*TILE+8, h:10});
  // plots
  for(const [tx,ty] of PLOT_TILES) SOLIDS.push({x:tx*TILE+2, y:ty*TILE+6, w:TILE-4, h:TILE-8});
  // trees
  for(const t of TREES) SOLIDS.push({x:t.x-9, y:t.y-8, w:18, h:12});
}

const TREES = [
  {x:20*TILE+16, y:19*TILE, r:2}, {x:23*TILE+8, y:20*TILE+8, r:2},
  {x:30*TILE+16, y:5*TILE+8, r:2}, {x:7*TILE, y:20*TILE, r:2},
  {x:32*TILE+8, y:15*TILE+16, r:2}, {x:2*TILE+8, y:11*TILE, r:2},
  {x:14*TILE, y:20*TILE+16, r:2}, {x:26*TILE+16, y:20*TILE, r:2},
  {x:33*TILE+8, y:11*TILE, r:2}, {x:9*TILE+8, y:4*TILE+8, r:2},
  {x:28*TILE+16, y:16*TILE+16, r:2}, {x:33*TILE, y:20*TILE+16, r:2},
  {x:1*TILE+8, y:6*TILE, r:2}, {x:20*TILE, y:3*TILE, r:2}
];

/* ---------------- drawing: buildings ---------------- */
function shadowEl(x,y,rx,ry){ ellipse(x, y, rx, ry, 'rgba(58,43,34,.18)'); }

function domeAt(cx, by, rx, ry){
  // drum
  r(cx-rx*0.92, by-6, rx*1.84, 8, C.domeDark);
  // body
  ctx.fillStyle = C.dome;
  ctx.beginPath(); ctx.ellipse(cx, by-2, rx, ry, 0, Math.PI, Math.PI*2); ctx.fill();
  // highlight
  ctx.fillStyle = C.domeLight;
  ctx.beginPath(); ctx.ellipse(cx-rx*0.28, by-2-ry*0.42, rx*0.42, ry*0.34, 0, Math.PI, Math.PI*2); ctx.fill();
  // ribbing
  ctx.strokeStyle = 'rgba(90,115,128,.35)'; ctx.lineWidth = 1;
  for(let i=-2;i<=2;i++){
    ctx.beginPath();
    ctx.moveTo(cx + i*rx*0.33, by-2);
    ctx.lineTo(cx + i*rx*0.33*0.82, by-2-ry*0.86);
    ctx.stroke();
  }
  // finial
  r(cx-2, by-2-ry-12, 4, 13, '#6d8290');
  r(cx-4, by-2-ry-6, 8, 3, '#6d8290');
}

function drawMinaret(x, base, w){
  const top = base - 252;
  r(x, top+34, w, base-top-34, C.wall);
  r(x+w-5, top+34, 5, base-top-34, C.wallShade);
  // arched slit windows
  for(let i=0;i<4;i++) r(x+w/2-2, top+58+i*38, 4, 12, '#6f6250');
  // balcony
  r(x-6, top+44, w+12, 6, C.trim);
  r(x-4, top+50, w+8, 4, C.trimDark);
  // conical cap
  ctx.fillStyle = C.domeDark;
  ctx.beginPath(); ctx.moveTo(x+w/2, top-24); ctx.lineTo(x+w+2, top+36); ctx.lineTo(x-2, top+36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath(); ctx.moveTo(x+w/2, top-24); ctx.lineTo(x+w/2-2, top+36); ctx.lineTo(x-2, top+36); ctx.closePath(); ctx.fill();
  r(x+w/2-2, top-32, 4, 10, '#6d8290');
}

function drawMasjid(){
  const {x,y,w,h} = MB, base = y+h;
  shadowEl(x+w/2, base+8, w*0.52, 12);
  drawMinaret(x+18, base, 19);
  drawMinaret(x+w-37, base, 19);

  // main walls
  r(x, y+42, w, h-42, C.wall);
  r(x, y+42, w, 8, '#f1e8d0');
  r(x, base-12, w, 12, C.wallShade);
  r(x, y+42, 6, h-42, C.wallShade);
  // stone courses
  ctx.strokeStyle = 'rgba(170,155,125,.5)'; ctx.lineWidth = 1;
  for(let yy=y+60; yy<base-12; yy+=16){
    ctx.beginPath(); ctx.moveTo(x+4, yy+0.5); ctx.lineTo(x+w-4, yy+0.5); ctx.stroke();
  }
  // domes
  domeAt(x+w/2, y+52, 96, 58);
  domeAt(x+w/2-124, y+74, 54, 34);
  domeAt(x+w/2+124, y+74, 54, 34);
  domeAt(x+w/2-196, y+84, 32, 22);
  domeAt(x+w/2+196, y+84, 32, 22);

  // arched windows along the front
  const winY = y+118;
  for(let i=-3; i<=3; i++){
    if(i===0) continue;
    arch(x+w/2 + i*56, winY, 22, 34, '#7d6a52');
    arch(x+w/2 + i*56, winY+4, 16, 26, '#9fb6bf');
  }
  // door
  arch(x+w/2, base-18, 52, 84, C.trimDark);
  arch(x+w/2, base-14, 42, 72, '#3f3326');
  r(x+w/2-26, base-22, 52, 8, C.trim);
  // tile band
  ctx.fillStyle = '#5f8a8a';
  for(let i=0;i<28;i++) ctx.fillRect(x+8+i*16, base-30, 9, 5);
  r(x, base-24, w, 3, C.trim);

  // hanging lanterns at the door
  lantern(x+w/2-40, base-96);
  lantern(x+w/2+40, base-96);
  // steps
  r(x+w/2-70, base, 140, 7, '#bcae90');
  r(x+w/2-84, base+7, 168, 7, '#b3a586');
}

function arch(cx, by, w, h, col){
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(cx-w/2, by);
  ctx.lineTo(cx-w/2, by-h+w/2);
  ctx.arc(cx, by-h+w/2, w/2, Math.PI, 0);
  ctx.lineTo(cx+w/2, by);
  ctx.closePath(); ctx.fill();
}

function lantern(x,y){
  r(x-1, y-18, 2, 12, '#5f5445');
  r(x-6, y-6, 12, 14, '#c9a24f');
  r(x-3, y-3, 6, 8, '#ffe6a8');
}

function drawHouse(){
  const {x,y,w,h} = HB, base = y+h;
  shadowEl(x+w/2, base+6, w*0.55, 10);
  r(x, y+34, w, h-34, C.wall);
  r(x, y+34, w, 6, '#f2e9d3');
  r(x+w-6, y+34, 6, h-34, C.wallShade);
  // roof
  ctx.fillStyle = C.roof;
  ctx.beginPath();
  ctx.moveTo(x-10, y+40); ctx.lineTo(x+w/2, y-4); ctx.lineTo(x+w+10, y+40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.roofDark;
  ctx.beginPath();
  ctx.moveTo(x-10, y+40); ctx.lineTo(x+w/2, y-4); ctx.lineTo(x+w/2, y+40); ctx.closePath(); ctx.fill();
  r(x-8, y+38, w+16, 6, C.roofDark);
  // chimney
  r(x+w-36, y+2, 14, 22, '#b07a5c');
  r(x+w-36, y+2, 14, 5, '#8d5c42');
  // windows
  arch(x+30, y+82, 22, 26, '#7d6a52');
  arch(x+30, y+85, 15, 19, '#a9c4cc');
  arch(x+w-30, y+82, 22, 26, '#7d6a52');
  arch(x+w-30, y+85, 15, 19, '#a9c4cc');
  // door
  arch(x+w/2, base-6, 34, 52, '#6b4c31');
  arch(x+w/2, base-9, 26, 43, '#9a6f48');
  r(x+w/2+3, base-26, 3, 3, '#e0c88a');
  // step + mat
  r(x+w/2-22, base-6, 44, 6, '#bcae90');
  // flower boxes
  for(let i=0;i<4;i++){ r(x+16+i*20, base-30, 12, 7, '#8d6b4a'); r(x+19+i*20, base-34, 5, 5, '#e0b2c2'); }
}

function drawStall(){
  const {x,y,w,h} = SB, base = y+h;
  shadowEl(x+w/2, base+6, w*0.55, 9);
  // posts
  r(x+6, y+10, 6, h-6, C.woodDark);
  r(x+w-12, y+10, 6, h-6, C.woodDark);
  // counter
  r(x, y+h-22, w, 18, C.wood);
  r(x, y+h-22, w, 5, '#b9895c');
  r(x, y+h-6, w, 6, C.woodDark);
  // awning
  for(let i=0;i<7;i++){
    ctx.fillStyle = i%2 ? '#e8dcc0' : '#7d9a63';
    ctx.beginPath();
    ctx.moveTo(x-6 + i*(w+12)/7, y-2);
    ctx.lineTo(x-6 + (i+1)*(w+12)/7, y-2);
    ctx.lineTo(x-6 + (i+1)*(w+12)/7, y+26 + (i%2?6:0));
    ctx.lineTo(x-6 + i*(w+12)/7, y+26 + (i%2?6:0));
    ctx.closePath(); ctx.fill();
  }
  r(x-8, y-4, w+16, 6, '#6d5637');
  // crates and produce
  r(x+16, y+h-40, 26, 18, '#c9a06a'); r(x+16, y+h-40, 26, 4, '#e0bd8b');
  r(x+22, y+h-44, 5, 5, '#7fbf6a'); r(x+30, y+h-44, 5, 5, '#7fbf6a'); r(x+26, y+h-48, 5, 5, '#5f9a4d');
  r(x+w-46, y+h-38, 24, 16, '#c9a06a');
  r(x+w-40, y+h-44, 6, 6, '#c9503f'); r(x+w-30, y+h-44, 6, 6, '#c9503f');
}

function drawBoard(){
  shadowEl(BOARD.x+BOARD.w/2, BOARD.y+BOARD.h+2, 20, 5);
  r(BOARD.x+6, BOARD.y+18, 4, 14, C.woodDark);
  r(BOARD.x+24, BOARD.y+18, 4, 14, C.woodDark);
  r(BOARD.x, BOARD.y, BOARD.w, 22, C.wood);
  r(BOARD.x+3, BOARD.y+3, BOARD.w-6, 16, '#f4e8cd');
  r(BOARD.x+6, BOARD.y+7, 10, 2, '#8d6b4a');
  r(BOARD.x+6, BOARD.y+11, 16, 2, '#8d6b4a');
  r(BOARD.x+6, BOARD.y+15, 8, 2, '#8d6b4a');
}

function drawTree(t){
  const x = t.x, y = t.y;
  shadowEl(x, y, 22, 7);
  r(x-6, y-30, 12, 30, C.woodDark);
  r(x-4, y-30, 6, 30, C.wood);
  const s = t.r;
  ellipse(x, y-46, 24*s, 22*s, '#4f7a3f');
  ellipse(x-10*s, y-52, 18*s, 15*s, '#5b8a49');
  ellipse(x+11*s, y-50, 16*s, 14*s, '#456e37');
  ellipse(x-4, y-60, 14*s, 11*s, '#6c9c55');
  ellipse(x+14, y-56, 9*s, 8*s, '#77a95e');
}

function drawFence(){
  const fx0 = 4*TILE, fy0 = 10*TILE, fx1 = 11*TILE, fy1 = 16*TILE;
  ctx.fillStyle = C.wood;
  for(let x=fx0; x<fx1; x+=20){ r(x, fy0-16, 8, 20, C.wood); r(x, fy1-18, 8, 20, C.wood); }
  for(let y=fy0; y<fy1; y+=20){ r(fx0-16, y, 8, 20, C.wood); r(fx1-8, y, 8, 20, C.wood); }
  // rails
  r(fx0-16, fy0-10, fx1-fx0+24, 4, '#b98b5f');
  r(fx0-16, fy1-12, (fx1-fx0)/2-8, 4, '#b98b5f');
  r(fx0+ (fx1-fx0)/2 + 10, fy1-12, (fx1-fx0)/2-8, 4, '#b98b5f');
  // gate
  r(fx0+3*TILE, fy1-22, 6, 26, '#8d6b4a');
  r(fx0+4*TILE-6, fy1-22, 6, 26, '#8d6b4a');
}

function drawPlots(){
  state.plots.forEach(p => {
    const x = p.tx*TILE, y = p.ty*TILE;
    r(x+2, y+6, TILE-4, TILE-8, p.watered ? C.soilWet : C.soil);
    // furrows
    for(let i=0;i<3;i++) r(x+4, y+10+i*7, TILE-8, 2, p.watered ? '#4d3728' : '#8a6849');
    if(p.crop){
      const c = CROPS[p.crop], st = p.stage;
      const cx = x+TILE/2, by = y+TILE-6;
      if(st === 0){
        r(cx-2, by-8, 4, 8, c.leaf2); r(cx-8, by-10, 6, 4, c.leaf); r(cx+2, by-10, 6, 4, c.leaf);
      } else if(st === 1){
        r(cx-2, by-14, 4, 14, c.leaf2);
        r(cx-9, by-14, 8, 5, c.leaf); r(cx+2, by-12, 8, 5, c.leaf);
      } else if(st === 2){
        r(cx-2, by-20, 4, 20, c.leaf2);
        r(cx-11, by-20, 9, 6, c.leaf); r(cx+3, by-18, 9, 6, c.leaf);
        r(cx-7, by-25, 6, 5, c.leaf);
        if(c.fruit){ r(cx+4, by-24, 5, 5, c.fruit); }
      } else {
        // ready
        r(cx-2, by-26, 4, 26, c.leaf2);
        r(cx-12, by-26, 10, 7, c.leaf); r(cx+3, by-24, 10, 7, c.leaf);
        r(cx-9, by-32, 8, 6, c.leaf); r(cx+3, by-33, 8, 6, c.leaf);
        if(c.fruit === undefined){
          r(cx-6, by-20, 5, 4, c.leaf); r(cx+2, by-18, 5, 4, c.leaf);
        } else {
          r(cx-9, by-22, 7, 7, c.fruit); r(cx+4, by-20, 7, 7, c.fruit); r(cx-1, by-28, 6, 6, c.fruit);
        }
        // ready sparkle
        const t = performance.now()/420;
        ctx.globalAlpha = 0.55 + 0.45*Math.sin(t);
        r(x+TILE-9, y+8, 3, 3, '#fff6c9');
        ctx.globalAlpha = 1;
      }
    }
    // post marker
    r(x-1, y+4, 3, TILE-4, '#8d6b4a');
  });
}

/* ---------------- drawing: people ---------------- */
function drawPerson(px, py, o, dir, moving, frame, scale){
  scale = scale || 1;
  const x = Math.round(px), y = Math.round(py);
  const s = scale;
  const legSwing = moving ? Math.sin(frame) * 3 * s : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // shadow
  ellipse(0, 0, 11, 4, 'rgba(58,43,34,.22)');
  // legs
  r(-6, -13 + legSwing, 5, 13, '#4a3a30');
  r(1, -13 - legSwing, 5, 13, '#4a3a30');
  // robe
  ctx.fillStyle = o.outfit;
  ctx.beginPath();
  ctx.moveTo(-8, -24); ctx.lineTo(8, -24); ctx.lineTo(10, -8); ctx.lineTo(-10, -8);
  ctx.closePath(); ctx.fill();
  // robe outline / fold
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  ctx.fillRect(4, -24, 4, 16);
  ctx.fillStyle = 'rgba(255,255,255,.12)';
  ctx.fillRect(-7, -24, 3, 16);
  // arms
  const armSwing = moving ? Math.sin(frame) * 2 * s : 0;
  r(-10, -22 + armSwing, 3, 12, o.outfit);
  r(7, -22 - armSwing, 3, 12, o.outfit);
  // neck/head
  const hy = -40;
  r(-6, -30, 12, 6, o.skin);
  // head shape
  r(-7, hy, 14, 13, o.skin);
  r(-8, hy+2, 1, 9, o.skin);
  r(7, hy+2, 1, 9, o.skin);

  if(o.gender === 'girl'){
    // hijab: covers hair, frames face, drapes to shoulders
    const hj = o.hijab || o.outfit;
    r(-9, hy-3, 18, 12, hj);
    r(-10, hy+7, 20, 7, hj);
    r(-9, hy+2, 3, 8, hj);
    r(6, hy+2, 3, 8, hj);
    r(-8, hy+12, 16, 6, hj);
    // face opening
    r(-5, hy+2, 10, 10, o.skin);
    r(-5, hy+1, 10, 2, o.skin);
    // style accents
    if(o.hijabStyle === 2){ r(-9, hy+9, 3, 3, '#d8b25e'); }
    if(o.hijabStyle === 1){ r(-10, hy+11, 20, 3, hj); }
  } else {
    const cap = o.kufi || '#e8dcc0';
    // kufi / cap
    r(-8, hy-4, 16, 7, cap);
    r(-8, hy+1, 16, 2, 'rgba(0,0,0,.14)');
    if(o.kufiStyle === 1){ r(-8, hy-1, 16, 2, '#d8b25e'); }
    if(o.kufiStyle === 2){ r(-5, hy-3, 4, 4, '#d8b25e'); r(1, hy-3, 4, 4, '#d8b25e'); }
    if(o.beard){
      ctx.fillStyle = '#4b3a2c';
      ctx.beginPath(); ctx.moveTo(-7, hy+9); ctx.lineTo(7, hy+9); ctx.lineTo(4, hy+16); ctx.lineTo(-4, hy+16); ctx.closePath(); ctx.fill();
    }
  }
  // face
  if(dir !== 'up'){
    const ex = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
    // eyes
    if(dir === 'down'){
      r(-4, hy+5, 2, 3, '#2f251e'); r(2, hy+5, 2, 3, '#2f251e');
      r(-3, hy+5, 1, 1, '#fdf6e4'); r(3, hy+5, 1, 1, '#fdf6e4');
    } else {
      r(ex-3, hy+5, 2, 3, '#2f251e'); r(ex+1, hy+5, 2, 3, '#2f251e');
    }
    // mouth
    r(ex-1, hy+10, 3, 1, '#8a5a44');
    // brows
    ctx.fillStyle = '#3c2d23';
    if(dir === 'down'){ ctx.fillRect(-4, hy+3, 3, 1); ctx.fillRect(2, hy+3, 3, 1); }
  } else {
    // back of head only
  }
  ctx.restore();
}

function drawCat(){
  const c = state.cat;
  const x = Math.round(c.x), y = Math.round(c.y);
  const look = { amber:{body:'#d99a4e', dark:'#b97a35', patch:null},
                 layl:{body:'#3f3a45', dark:'#2e2a34', patch:null},
                 bayda:{body:'#efe6d6', dark:'#d6c9b4', patch:'#d99a4e'} }[state.catColor];
  ellipse(x, y, 9, 3, 'rgba(58,43,34,.22)');
  // body
  ellipse(x, y-7, 8, 6, look.body);
  ellipse(x+2, y-6, 5, 4, look.dark);
  if(look.patch) ellipse(x-3, y-8, 3, 3, look.patch);
  // head
  ellipse(x-7, y-11, 5.5, 5, look.body);
  // ears
  ctx.fillStyle = look.body;
  ctx.beginPath(); ctx.moveTo(x-11, y-15); ctx.lineTo(x-9.5, y-19); ctx.lineTo(x-7.5, y-15); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x-6, y-15); ctx.lineTo(x-4.5, y-19); ctx.lineTo(x-3, y-15); ctx.fill();
  // eyes
  const night = isNight();
  ctx.fillStyle = night ? '#ffe9a8' : '#3a4a35';
  ctx.fillRect(x-9, y-12, 1, 2); ctx.fillRect(x-6, y-12, 1, 2);
  // tail
  const wag = Math.sin(performance.now()/520) * 2;
  ctx.strokeStyle = look.dark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x+7, y-6); ctx.quadraticCurveTo(x+13, y-6+wag, x+12, y-13+wag); ctx.stroke();
}

function drawIdleMark(){}

/* ---------------- lighting ---------------- */
function dayFraction(){ return clamp((state.minute - 300) / (1170 - 300), 0, 1); }
function isNight(){ return state.minute >= 1120; }
function darkness(){
  const m = state.minute;
  if(m < 340) return 0.45 - (m-300)/40*0.25;
  if(m < 400) return 0.2 - (m-340)/60*0.2;
  if(m < 1020) return 0;
  if(m < 1095) return (m-1020)/75*0.35;
  if(m < 1140) return 0.35 + (m-1095)/45*0.25;
  return 0.62;
}

function drawLighting(){
  const dark = darkness();
  if(dark > 0.02){
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    const warm = state.minute >= 1020 && state.minute < 1140;
    ctx.fillStyle = warm ? `rgba(240,182,142,${1 - dark*0.55})` : `rgba(150,164,214,${1 - dark*0.62})`;
    ctx.fillRect(0,0,VW,VH);
    ctx.restore();
  }
  if(dark > 0.15){
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const spots = [[576,240],[928,300],[128,700],[800,440]];
    for(const [wx,wy] of spots){
      const sx = wx - state.cam.x, sy = wy - state.cam.y;
      if(sx < -120 || sx > VW+120 || sy < -120 || sy > VH+120) continue;
      const grd = ctx.createRadialGradient(sx, sy, 4, sx, sy, 96);
      grd.addColorStop(0, `rgba(255,206,128,${0.34*dark})`);
      grd.addColorStop(1, 'rgba(255,206,128,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(sx-96, sy-96, 192, 192);
    }
    ctx.restore();
  }
}
