// ============================================================
// NEURAL PURGE - config.js
// Configuracoes, utilitarios, cores, constantes, equipamentos
// ============================================================

// ============================================================
// NEURAL PURGE - GUIA DE EXPANSAO
// ============================================================
// Para adicionar NOVO INIMIGO:
//   1. Cores: adicionar bodyColor/glowColor no objeto C (linha ~72)
//   2. createEnemy(): novo case no switch (linha ~1358)
//   3. AI: adicionar comportamento no loop de enemies em update() (linha ~2329)
//   4. Visual: adicionar forma no drawEnemy() (linha ~3583)
//   5. Maps: adicionar em bodyMap, glowMap, enemyNames (linha ~3490)
//   6. XP: adicionar no xpTable em killEnemy() (linha ~2750)
//   7. Mundos: adicionar no enemyTypes e waveDesign dos WORLDS (linha ~800)
//   8. Infinito: adicionar em INF_ALL_TYPES ou INF_ELITE_TYPES (linha ~651)
//   9. Dev/Bestiary: adicionar no allTypes array (linha ~4978 e ~6430)
//
// Para adicionar NOVO POWERUP:
//   1. POWERUP_DEFS: adicionar definicao com apply() (linha ~870)
//   2. drawPowerUpIcon(): adicionar icone no switch (linha ~889)
//   3. upgrades object: adicionar campo em initGame() (linha ~1346)
//   4. Implementar efeito no shoot() ou update() conforme tipo
//
// Para adicionar NOVO MUNDO:
//   1. WORLDS[]: adicionar objeto com bg/grid/border/fog/enemyTypes/waveDesign (linha ~800)
//   2. worldProgress: aumentar array em defaultSave() (linha ~484)
//   3. loadSave(): ajustar check de length (linha ~496)
//   4. drawArena(): adicionar atmosfera visual (linha ~3034)
//   5. drawBiomePreview(): adicionar preview (linha ~6480)
//   6. Boss names: adicionar no bossNames lookup em drawEnemy (linha ~3869)
//
// Para adicionar NOVA SKIN:
//   1. SKINS[]: adicionar objeto com effect/color/glow/projColor (linha ~375)
//   2. drawSkinPreview(): adicionar preview visual (linha ~389)
//   3. Efeito no player: adicionar no bloco skinFx em drawPlayer_game (linha ~3035)
//   4. Projetil: adicionar forma no drawProjectiles skinFx3 switch (linha ~3714)
//   5. Mecanica: adicionar efeito de hit no loop de projeteis (linha ~2189)
//
// Para adicionar NOVO EVENTO:
//   1. GAME_EVENTS[]: adicionar objeto com id/name/dur/desc (linha ~725)
//   2. Implementar efeito: checar activeEvent.id nos locais relevantes
//      - Shooting: shoot() para atkspd/damage
//      - Coins: killEnemy() para multiplicador
//      - Enemy speed: loop de enemies para speed mult
//
// Para adicionar NOVO EQUIPAMENTO:
//   1. SLOT_NAMES/SLOT_LABELS: so se for novo slot (linha ~141)
//   2. EQUIP_NAMES: adicionar nomes por raridade (linha ~272)
//   3. generateEquip(): adicionar stats no switch (linha ~278)
//   4. getEquipStats(): ja soma automaticamente
//   5. Visual no player: adicionar no drawPlayer_game se desejado
//
// ============================================================
// NEURAL PURGE - IA vs Eldritch Virus
// Mobile Action Game - HTML5 Canvas + JavaScript
// ~7000 linhas | 37 inimigos | 8 mundos | 2 modos de jogo
// Veja GUIA DE EXPANSAO abaixo para adicionar conteudo
// ============================================================

// === SVG IMAGE LOADER ===
const svgImages = {};
function loadSVG(key, path) {
    const img = new Image();
    img.src = path;
    img.onload = () => { svgImages[key] = img; };
}
// Equipment slot icons
['cpu','gpu','ram','cooler','ssd','firewall','psu'].forEach(s => loadSVG('slot_'+s, 'icons/slots/'+s+'.svg'));
// Upgrade icons
const UPGRADE_SVG_MAP = {pDmg:'dano',pHp:'hp',pSpd:'velocidade',pAtkSpd:'atkspd',pCoinMult:'moedas',pXpMult:'xp',pRevive:'revive',pLoot:'loot'};
Object.entries(UPGRADE_SVG_MAP).forEach(([id,f]) => loadSVG('upg_'+id, 'icons/upgrades/'+f+'.svg'));

function drawSVG(key, x, y, w, h) {
    const img = svgImages[key];
    if (img) { ctx.drawImage(img, x - w/2, y - h/2, w, h); return true; }
    return false;
}

// === CANVAS & RESPONSIVE ===
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let dpr = Math.min(window.devicePixelRatio || 1, 2);
let W, H, S; // S = UI scale factor (1.0 at 390px width)
function resize() {
    W = window.innerWidth; H = window.innerHeight;
    S = Math.max(0.7, Math.min(1.4, W / 390)); // scale: 0.7 (tiny) to 1.4 (tablet)
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();
// Responsive helpers
function fs(px){return Math.round(px*S);} // font size
function sp(px){return Math.round(px*S);} // spacing

// === UTILITY ===
function dist(a,b,c,d){const dx=c-a,dy=d-b;return Math.sqrt(dx*dx+dy*dy)}
function norm(x,y){const l=Math.sqrt(x*x+y*y);return l<.001?{x:0,y:0}:{x:x/l,y:y/l}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function rF(a,b){return a+Math.random()*(b-a)}
// Predictive aim: calculate where player will be when bullet arrives
function predictAim(ex,ey,bulletSpeed){
    if(!player)return norm(0,-1);
    const d=dist(ex,ey,player.x,player.y);
    const timeToHit=d/(bulletSpeed*16); // frames to reach player
    // Player velocity from actual movement (trailX/Y gives real velocity)
    let pvx=0,pvy=0;
    if(player.trailX&&player.trailX.length>=2){
        const n=player.trailX.length;
        pvx=player.trailX[n-1]-player.trailX[n-2];
        pvy=player.trailY[n-1]-player.trailY[n-2];
    }
    // Predict future position
    const acc=infiniteMode?0.8:0.9; // 80% infinite, 90% campaign
    const predX=player.x+pvx*timeToHit*acc;
    const predY=player.y+pvy*timeToHit*acc;
    return norm(predX-ex,predY-ey);
}
function rI(a,b){return a+(Math.random()*(b-a+1)|0)}
function rgba(r,g,b,a){return`rgba(${r},${g},${b},${a})`}
function pick(arr){return arr[rI(0,arr.length-1)]}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}

// === COLORS ===
const C = {
    void:'#06060f', arena:'#0b0b18',
    gridDim:'rgba(0,220,180,0.025)', gridBright:'rgba(0,220,180,0.06)', gridNode:'rgba(0,255,200,0.12)',
    borderCorrupt:[106,13,173], borderClean:[0,255,200],
    ai:'#00ffd0', aiDark:'#00886a', aiGlow:'#00ffe0', aiBright:'#80fff0', aiCore:'#fff',
    proj:'#00ffe8', projGlow:'#00ffd0',
    meleeBody:'#7a1590', meleeGlow:'#a020d0',
    rangedBody:'#2a8518', rangedGlow:'#50cc30',
    bossBody:'#b01535', bossDark:'#700a20', bossGlow:'#ff2050',
    tankerBody:'#555588', tankerGlow:'#8888bb',
    swarmBody:'#aa4400', swarmGlow:'#ff6600',
    teleBody:'#2080aa', teleGlow:'#40ccff',
    tentacle:'#5a1280', tentGreen:'#1f6a10',
    eye:'#aaff00', eyeDark:'#88dd00', pupil:'#100020',
    eBullet:'#ff4422', eBulletGlow:'#ff2200',
    bossBullet:'#ff3060', bossBulletGlow:'#ff2050',
    hpBar:'#00ffc8', hpLow:'#ff3355', hpBg:'#151525',
    xpBar:'#00aaff',
    text:'#b0ffe8', textDim:'rgba(170,255,230,0.5)', textBright:'#00ffd0',
    danger:'#ff3366', gold:'#ffd700', coin:'#ffd700', coinGlow:'#ffaa00',
    card:'#0c1520', cardBorder:'#00ffc8',
    dmgText:'#ff5588', healText:'#00ffa0', dataFrag:'#00ccff',
    corrupt:'#6a0dad', corruptGlow:'#8a20e0',
    // Rarities
    common:'#aaaaaa', uncommon:'#44dd44', rare:'#4488ff', epic:'#bb44ff', legendary:'#ffaa00',
    // Buff colors
    buffShield:'#4488ff', buffDmg:'#ff4444', buffSpd:'#44ffaa', buffAtkSpd:'#ffff44',
    splitterBody:'#cc6600',splitterGlow:'#ff8800',
    shieldBody:'#3366aa',shieldGlow:'#5599ff',
    healerBody:'#22aa66',healerGlow:'#44ff88',
    bomberBody:'#cc2200',bomberGlow:'#ff4400',
    necroBody:'#440066',necroGlow:'#8800cc',
    sniperBody:'#888844',sniperGlow:'#cccc66',
    parasiteBody:'#446622',parasiteGlow:'#88cc44',
    cloakerBody:'#333355',cloakerGlow:'#6666aa',
    miniBossBody:'#cc4488',miniBossGlow:'#ff66aa',
    zapperBody:'#2288cc',zapperGlow:'#44ccff',
    mortarBody:'#aa5522',mortarGlow:'#ff8844',
    wannaBody:'#ff9f1c',wannaGlow:'#ffe66d',
    zeusBody:'#9d4edd',zeusGlow:'#c77dff',
    crypterBody:'#38b000',crypterGlow:'#70e000',
    trailBody:'#00d4ff',trailGlow:'#48cae4',
    stuxBody:'#6c757d',stuxGlow:'#adb5bd',
    emotetBody:'#e63946',emotetGlow:'#ff6b6b',
    ryukBody:'#ff006e',ryukGlow:'#ff4d6d',
    trickBody:'#555577',trickGlow:'#8888aa',
    confickerBody:'#7b2d8e',confickerGlow:'#b05ce6',
    darkCometBody:'#1a1a2e',darkCometGlow:'#4a4e69',
    flameDotBody:'#ff4500',flameDotGlow:'#ff6a33',
    hydraBody:'#2d6a4f',hydraGlow:'#52b788',
    nullByteBody:'#d00000',nullByteGlow:'#ff4444',
    echoBody:'#0077b6',echoGlow:'#00b4d8',
    lagBody:'#606060',lagGlow:'#909090',
    zeusAbyssBody:'#7209b7',zeusAbyssGlow:'#00f5d4',
    reaperBody:'#ff006e',reaperGlow:'#ff4d6d',
    wardenBody:'#0466c8',wardenGlow:'#4cc9f0',
    voidSpawnBody:'#5a189a',voidSpawnGlow:'#9d4edd',
    glitchPhBody:'#333366',glitchPhGlow:'#7777cc',
};

// === CONSTANTS ===
const PLAYER_RADIUS = 20, PLAYER_SPEED = 3.2, PLAYER_MAX_HP = 100;
const PROJ_SPEED = 8, PROJ_DAMAGE = 1, PROJ_RADIUS = 5;
const PERCEPTION_RADIUS = 380; // player perception range — projectiles die beyond this, enemies outside aren't targeted
const ATTACK_CD = 550, ENEMY_RADIUS = 17;
const JOY_OUTER = 55, JOY_INNER = 22, JOY_DEAD = 6;
const XP_RADIUS = 7, XP_PER_LVL = 8;
const COIN_RADIUS = 6;

// === EQUIPMENT DEFINITIONS ===
const SLOT_NAMES = ['cpu','gpu','ram','cooler','ssd','firewall','psu'];
const SLOT_LABELS = {cpu:'CPU',gpu:'GPU',ram:'RAM',cooler:'COOL',ssd:'SSD',firewall:'FW',psu:'PSU'};
const SLOT_ICON_COLORS = {cpu:'#ff4444',gpu:'#44ff88',ram:'#44aaff',cooler:'#44ffdd',ssd:'#ffaa44',firewall:'#4488ff',psu:'#ffdd44'};

// Canvas icon drawers for equipment slots
function drawSlotIcon(slot, cx, cy, sz, t) {
    // Try SVG first
    if (drawSVG('slot_'+slot, cx, cy, sz*1.4, sz*1.4)) return;
    const c = SLOT_ICON_COLORS[slot];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    const s = sz / 2;
    switch(slot) {
        case 'cpu': // chip with pins
            ctx.strokeRect(-s*.6, -s*.6, s*1.2, s*1.2);
            ctx.fillRect(-s*.35, -s*.35, s*.7, s*.7);
            for (let i = -1; i <= 1; i++) { // pins
                ctx.beginPath(); ctx.moveTo(i*s*.35, -s*.6); ctx.lineTo(i*s*.35, -s*.85); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(i*s*.35, s*.6); ctx.lineTo(i*s*.35, s*.85); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(-s*.6, i*s*.35); ctx.lineTo(-s*.85, i*s*.35); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(s*.6, i*s*.35); ctx.lineTo(s*.85, i*s*.35); ctx.stroke();
            }
            break;
        case 'gpu': // graphics card with fan
            ctx.strokeRect(-s*.8, -s*.45, s*1.6, s*.9);
            ctx.beginPath(); ctx.arc(-s*.2, 0, s*.28, 0, 6.28); ctx.stroke();
            ctx.beginPath(); ctx.arc(s*.35, 0, s*.2, 0, 6.28); ctx.stroke();
            // fan blades
            for (let i = 0; i < 3; i++) {
                const a = (t||0)*0.003 + i*2.09;
                ctx.beginPath(); ctx.moveTo(-s*.2, 0);
                ctx.lineTo(-s*.2+Math.cos(a)*s*.22, Math.sin(a)*s*.22); ctx.stroke();
            }
            break;
        case 'ram': // memory stick
            ctx.strokeRect(-s*.8, -s*.3, s*1.6, s*.6);
            for (let i = 0; i < 4; i++) { // chips on stick
                const rx = -s*.6 + i*s*.4;
                ctx.fillRect(rx, -s*.15, s*.25, s*.3);
            }
            ctx.beginPath(); ctx.moveTo(-s*.2, s*.3); ctx.lineTo(-s*.2, s*.45); ctx.stroke(); // notch
            break;
        case 'cooler': // fan with blades
            ctx.beginPath(); ctx.arc(0, 0, s*.7, 0, 6.28); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, s*.15, 0, 6.28); ctx.fill();
            for (let i = 0; i < 5; i++) {
                const a = (t||0)*0.004 + i*1.257;
                ctx.beginPath(); ctx.moveTo(Math.cos(a)*s*.15, Math.sin(a)*s*.15);
                ctx.quadraticCurveTo(Math.cos(a+.4)*s*.5, Math.sin(a+.4)*s*.5,
                    Math.cos(a+.3)*s*.6, Math.sin(a+.3)*s*.6); ctx.stroke();
            }
            break;
        case 'ssd': // drive with lightning
            ctx.strokeRect(-s*.6, -s*.5, s*1.2, s*1);
            ctx.beginPath(); // lightning bolt
            ctx.moveTo(s*.1, -s*.3); ctx.lineTo(-s*.15, s*.05); ctx.lineTo(s*.1, s*.05);
            ctx.lineTo(-s*.1, s*.35); ctx.stroke();
            break;
        case 'firewall': // shield with lock
            ctx.beginPath();
            ctx.moveTo(0, -s*.8); ctx.lineTo(s*.65, -s*.4); ctx.lineTo(s*.55, s*.3);
            ctx.lineTo(0, s*.7); ctx.lineTo(-s*.55, s*.3); ctx.lineTo(-s*.65, -s*.4);
            ctx.closePath(); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, -s*.05, s*.2, 0, 6.28); ctx.stroke();
            ctx.fillRect(-s*.1, s*.05, s*.2, s*.25);
            break;
        case 'psu': // power supply with bolt
            ctx.strokeRect(-s*.65, -s*.55, s*1.3, s*1.1);
            ctx.beginPath(); ctx.arc(s*.25, -s*.2, s*.18, 0, 6.28); ctx.stroke(); // fan hole
            ctx.beginPath(); // power bolt
            ctx.moveTo(-s*.25, -s*.25); ctx.lineTo(-s*.4, s*.1); ctx.lineTo(-s*.15, s*.1);
            ctx.lineTo(-s*.3, s*.4); ctx.stroke();
            break;
    }
    ctx.restore();
}

// Canvas icon drawers for upgrade cards
function drawUpgradeIcon(u, cx, cy, sz, t) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = u.iconColor; ctx.fillStyle = u.iconColor;
    ctx.lineWidth = 1.5; ctx.lineCap = 'round';
    const s = sz / 2;
    switch(u.id) {
        case 'pDmg': // crosshair with explosion
            ctx.beginPath(); ctx.arc(0, 0, s*.5, 0, 6.28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,-s*.8); ctx.lineTo(0,-s*.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,s*.8); ctx.lineTo(0,s*.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.8,0); ctx.lineTo(-s*.3,0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(s*.8,0); ctx.lineTo(s*.3,0); ctx.stroke();
            ctx.beginPath(); ctx.arc(0,0,s*.12,0,6.28); ctx.fill();
            break;
        case 'pHp': // heart
            ctx.beginPath();
            ctx.moveTo(0, s*.6);
            ctx.bezierCurveTo(-s*.8, s*.1, -s*.8, -s*.5, -s*.2, -s*.55);
            ctx.bezierCurveTo(0, -s*.65, 0, -s*.35, 0, -s*.15);
            ctx.bezierCurveTo(0, -s*.35, 0, -s*.65, s*.2, -s*.55);
            ctx.bezierCurveTo(s*.8, -s*.5, s*.8, s*.1, 0, s*.6);
            ctx.fill();
            break;
        case 'pSpd': // double arrow / speed lines
            ctx.beginPath(); ctx.moveTo(-s*.4,-s*.3); ctx.lineTo(s*.3,-s*.3); ctx.lineTo(s*.6,0);
            ctx.lineTo(s*.3,s*.3); ctx.lineTo(-s*.4,s*.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.7,0); ctx.lineTo(-s*.2,0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.6,-s*.5); ctx.lineTo(-s*.1,-s*.5); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.6,s*.5); ctx.lineTo(-s*.1,s*.5); ctx.stroke();
            break;
        case 'pAtkSpd': // rapid fire / clock
            ctx.beginPath(); ctx.arc(0, 0, s*.6, 0, 6.28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(0,-s*.45); ctx.stroke(); // minute
            ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(s*.3,s*.1); ctx.stroke(); // hour
            ctx.beginPath(); ctx.arc(0,0,s*.06,0,6.28); ctx.fill();
            // lightning accent
            ctx.beginPath(); ctx.moveTo(s*.55,-s*.35); ctx.lineTo(s*.4,0); ctx.lineTo(s*.6,0); ctx.lineTo(s*.45,s*.35); ctx.stroke();
            break;
        case 'pCoinMult': // coin stack
            for (let i = 0; i < 3; i++) {
                const y = s*.3 - i*s*.3;
                ctx.beginPath(); ctx.ellipse(0, y, s*.5, s*.2, 0, 0, 6.28); ctx.stroke();
            }
            ctx.font = `bold ${sz*.3}px "Courier New",monospace`; ctx.textAlign='center';
            ctx.fillText('$', 0, s*.15);
            break;
        case 'pXpMult': // star / XP orb
            for (let i = 0; i < 5; i++) {
                const a = -Math.PI/2 + i*1.257;
                const a2 = a + 0.628;
                ctx.beginPath();
                ctx.moveTo(Math.cos(a)*s*.7, Math.sin(a)*s*.7);
                ctx.lineTo(Math.cos(a2)*s*.3, Math.sin(a2)*s*.3);
                ctx.stroke();
            }
            ctx.beginPath(); ctx.arc(0, 0, s*.15, 0, 6.28); ctx.fill();
            break;
        case 'pRevive': // phoenix / respawn arrows
            ctx.beginPath(); ctx.arc(0, 0, s*.5, -2.5, 0.8); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(s*.35, s*.35); ctx.lineTo(s*.5, s*.15); ctx.lineTo(s*.2, s*.2); ctx.fill();
            ctx.beginPath(); ctx.arc(0, 0, s*.5, 0.6, 3.9); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.35,-s*.35); ctx.lineTo(-s*.5,-s*.15); ctx.lineTo(-s*.2,-s*.2); ctx.fill();
            ctx.font = `bold ${sz*.25}px "Courier New",monospace`; ctx.textAlign='center';
            ctx.fillText('+', 0, s*.12);
            break;
        case 'pLoot': // treasure chest
            ctx.strokeRect(-s*.6, -s*.15, s*1.2, s*.65);
            ctx.beginPath(); // lid
            ctx.moveTo(-s*.65,-s*.15); ctx.lineTo(-s*.5,-s*.5);
            ctx.lineTo(s*.5,-s*.5); ctx.lineTo(s*.65,-s*.15); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, s*.15, s*.12, 0, 6.28); ctx.fill(); // lock
            ctx.fillStyle = u.iconColor+'60';
            ctx.beginPath(); ctx.moveTo(0,-s*.7);
            ctx.lineTo(s*.15,-s*.55); ctx.lineTo(-s*.15,-s*.55); ctx.fill(); // sparkle
            break;
    }
    ctx.restore();
}
const SLOT_DESC = {
    cpu:'Processador - Aumenta dano',
    gpu:'Placa de Video - Efeitos de projetil',
    ram:'Memoria RAM - Aumenta HP maximo',
    cooler:'Cooler - Aumenta velocidade',
    ssd:'Armazenamento - Aumenta velocidade de ataque',
    firewall:'Firewall - Reduz dano recebido',
    psu:'Fonte - Aumenta todos os stats levemente',
};
const RARITIES = ['common','uncommon','rare','epic','legendary'];
const RARITY_LABELS = {common:'Comum',uncommon:'Incomum',rare:'Raro',epic:'Epico',legendary:'Lendario'};
const RARITY_COLORS = {common:C.common,uncommon:C.uncommon,rare:C.rare,epic:C.epic,legendary:C.legendary};
const RARITY_MULT = {common:1,uncommon:1.4,rare:2,epic:3,legendary:4.5};
const RARITY_DROP = {common:0.45,uncommon:0.30,rare:0.16,epic:0.07,legendary:0.02};

const EQUIP_NAMES = {
    cpu:['Calc-o-Matic','HexCore 5','NeuroByte 7','SynaptiX 9','OmniThread X'],
    gpu:['PixelPush 1K','RenderBot 3K','HoloVis 4K','NeuraVis 9K','QuantumRay X'],
    ram:['4GB FlashRam','8GB ByteWave','16GB DataStorm','32GB MindStream','128GB CortexFlow'],
    cooler:['TinFan Basic','TurboBreeze','AquaChill 240','CryoVortex 360','AbsoluteZero X'],
    ssd:['RustDisk 500','FlashByte SSD','LightDrive G3','WarpDrive G4','VoidDrive QX'],
    firewall:['BasicWall v1','NetGuard Pro','IronGate Elite','FortressAI Max','NeuralShield X'],
    psu:['PowerCell 400','VoltStream 550','ArcReactor 750','FusionCore 1K','DarkEnergy QX'],
};

const EQUIP_EFFECTS = {
    cpu:[
        {type:'single',label:'Tiro unico',params:{}},
        {type:'double',label:'Tiro duplo',params:{count:2,spread:0.15}},
        {type:'burst',label:'Rajada x3',params:{count:3,delay:120}},
        {type:'spread',label:'Leque x3',params:{count:3,angle:0.35}},
        {type:'plasma',label:'Feixe plasma',params:{range:130,dps:8,width:6}}
    ],
    gpu:[
        {type:'arrow',label:'Flecha basica',params:{}},
        {type:'energy',label:'Bola energia',params:{dmgBonus:0.05}},
        {type:'lightning',label:'Relampago',params:{pierce:1}},
        {type:'void_orb',label:'Orbe vazio',params:{knockback:15}},
        {type:'quantum',label:'Quantica',params:{homing:0.06}}
    ],
    ram:[
        {type:'hp20',label:'+20 HP',params:{maxHp:20}},
        {type:'hp35',label:'+35 HP',params:{maxHp:35}},
        {type:'barrier',label:'+50 HP Barreira',params:{maxHp:50,barrier:15}},
        {type:'regen',label:'+70 HP Regen',params:{maxHp:70,regenRate:3}},
        {type:'revive',label:'+100 HP Reviver',params:{maxHp:100,revive:true}}
    ],
    cooler:[
        {type:'none',label:'+5% Vel',params:{speed:0.05}},
        {type:'data',label:'Rastro dados',params:{speed:0.08}},
        {type:'ice',label:'Rastro gelo',params:{speed:0.10,slow:0.3}},
        {type:'fire',label:'Rastro fogo',params:{speed:0.12,dps:4}},
        {type:'void',label:'Rastro vazio',params:{speed:0.15,pull:35}}
    ],
    ssd:[
        {type:'normal',label:'Normal',params:{atkSpd:0}},
        {type:'fast',label:'+10% Cadencia',params:{atkSpd:0.10}},
        {type:'burst5',label:'+15% Rajada5',params:{atkSpd:0.15,burstEvery:6}},
        {type:'chain',label:'+20% Cadeia',params:{atkSpd:0.20,chainInterval:4000,chainDur:600}},
        {type:'overclock',label:'+30% Overclock',params:{atkSpd:0.30,noCdInterval:6000,noCdDur:800}}
    ],
    firewall:[
        {type:'reduce5',label:'-5% Dano',params:{defense:0.05}},
        {type:'thorn',label:'-10% Espinhos',params:{defense:0.10,reflect:0.05}},
        {type:'hex',label:'Escudo hex',params:{defense:0.05,blockCd:4000}},
        {type:'field',label:'Campo energia',params:{defense:0.08,slowRange:90,slowAmt:0.2}},
        {type:'dome',label:'Domo barreira',params:{defense:0.05,domeDur:600,domeCd:8000}}
    ],
    psu:[
        {type:'coins',label:'+3 moedas',params:{coinBonus:3}},
        {type:'xp',label:'+8% XP',params:{xpBonus:0.08}},
        {type:'aura',label:'Aura dano',params:{auraDps:5,auraRange:70}},
        {type:'magnet',label:'Aura magnet',params:{magnetBonus:120}},
        {type:'over',label:'Sobrecarga',params:{allBonus:0.10}}
    ]
};

function generateEquip(slot, rarity) {
    const ri = RARITIES.indexOf(rarity);
    const names = EQUIP_NAMES[slot];
    const name = names[ri] || names[names.length-1];
    const eDef = EQUIP_EFFECTS[slot][ri];
    const stats = {};
    if(eDef.params.maxHp) stats.maxHp = eDef.params.maxHp;
    if(eDef.params.speed) stats.speed = eDef.params.speed;
    if(eDef.params.atkSpd) stats.atkSpeed = eDef.params.atkSpd;
    if(eDef.params.defense) stats.defense = eDef.params.defense;
    if(eDef.params.dmgBonus) stats.damage = eDef.params.dmgBonus;
    return { id:uid(), slot, rarity, name, tier:ri, stats,
             effect:{type:eDef.type, label:eDef.label, params:{...eDef.params}} };
}

function rollLoot(enemyType) {
    // Drop chance by enemy type (very rare)
    const dropChances = {boss:0.50, tanker:0.02, tele:0.015, ranged:0.01, melee:0.008, swarm:0.003};
    let chance = dropChances[enemyType] || 0.008;
    const waveBonus = Math.min(wave * 0.0005, 0.02);
    chance += waveBonus;
    if (Math.random() > chance) return null;
    const slot = pick(SLOT_NAMES);
    // Roll rarity — harder to get good items
    let r = Math.random();
    let rarity = 'common';
    const bossMult = enemyType==='boss' ? 3.0 : enemyType==='tanker' ? 1.3 : 1;
    const waveMult = 1 + Math.min(wave * 0.008, 0.3);
    const effMult = bossMult * waveMult;
    if (r < 0.002 * effMult) rarity='legendary';
    else if (r < 0.02 * effMult) rarity='epic';
    else if (r < 0.10 * effMult) rarity='rare';
    else if (r < 0.35 * effMult) rarity='uncommon';
    return generateEquip(slot, rarity);
}

function getEquipStats() {
    const s = {damage:0,speed:0,atkSpeed:0,maxHp:0,defense:0};
    const fx = {};
    for (const slot of SLOT_NAMES) {
        const eq = save.equipped[slot];
        if (!eq) continue;
        for (const k in eq.stats) { if(s[k]!==undefined) s[k]+=eq.stats[k]; }
        if(eq.effect) fx[slot] = eq.effect;
        if(slot==='psu'&&eq.effect&&eq.effect.params.allBonus){
            const b=eq.effect.params.allBonus;
            s.damage+=b;s.speed+=b;s.atkSpeed+=b;
        }
    }
    s.fx = fx;
    return s;
}
