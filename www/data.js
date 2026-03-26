// ============================================================
// NEURAL PURGE - data.js
// Definicoes de dados: skins, achievements, upgrades, mundos, powerups
// ============================================================

// === SKIN DEFINITIONS ===
const SKINS = [
    {id:'default', name:'Default Core',  desc:'Nucleo padrao da IA', price:0,     color:'#00ffd0', glow:'#00ffe0', projColor:'#00ffe8', effect:'none'},
    {id:'quantum',  name:'Quantum Core',  desc:'Orbitas quanticas duplas',price:500,  color:'#4488ff', glow:'#66aaff', projColor:'#44aaff', effect:'quantum'},
    {id:'void',     name:'Void Walker',   desc:'Aura sombria pulsante',  price:500,  color:'#bb55ff', glow:'#dd88ff', projColor:'#cc66ff', effect:'void'},
    {id:'solar',    name:'Solar Flare',   desc:'Chamas solares orbitais', price:800,  color:'#ffcc00', glow:'#ffdd44', projColor:'#ffaa00', effect:'solar'},
    {id:'blood',    name:'Blood Protocol',desc:'Rastro vermelho sangrento',price:800, color:'#ff3344', glow:'#ff5566', projColor:'#ff2233', effect:'blood'},
    {id:'matrix',   name:'Matrix Shell',  desc:'Chuva de codigo digital', price:1200, color:'#00ff00', glow:'#44ff44', projColor:'#00ff00', effect:'matrix'},
    {id:'ice',      name:'Cryo Core',     desc:'Cristais de gelo girando',price:1200, color:'#88ddff', glow:'#aaeeff', projColor:'#66ccff', effect:'ice'},
    {id:'neon',     name:'Neon Punk',     desc:'Pulso neon com afterimage',price:1500, color:'#ff44aa', glow:'#ff66cc', projColor:'#ff44aa', effect:'neon'},
];

function getSkin() { return SKINS.find(s=>s.id===save.skin) || SKINS[0]; }

// Unique skin preview for shop/display
function drawSkinPreview(s, cx, cy, sz, t) {
    const r = sz;
    ctx.save(); ctx.translate(cx, cy);
    ctx.fillStyle = s.color; ctx.shadowColor = s.glow; ctx.shadowBlur = 10;

    if (s.effect === 'quantum') {
        // Dual orbiting hexagons
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = 1.047 * i - .524; ctx.lineTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); } ctx.closePath(); ctx.fill();
        ctx.strokeStyle = s.color + '40'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(0, 0, r * 1.1, r * 0.4, (t || 0) * 0.002, 0, 6.28); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, 0, r * 0.4, r * 1.1, -(t || 0) * 0.0015, 0, 6.28); ctx.stroke();
        for (let i = 0; i < 4; i++) { const a = (t || 0) * 0.003 + i * 1.57;
            ctx.fillStyle = s.color + '60'; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.3, 2, 0, 6.28); ctx.fill(); }
    } else if (s.effect === 'void') {
        // Dark orb with void aura
        const vp = 0.5 + Math.sin((t || 0) * 0.003) * 0.3;
        ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(0, 0, r * 0.65, 0, 6.28); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, 6.28); ctx.fill();
        ctx.strokeStyle = s.glow + Math.round(vp * 50 + 20).toString(16); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.9 + vp * 3, 0, 6.28); ctx.stroke();
        for (let i = 0; i < 3; i++) { const a = (t || 0) * 0.001 + i * 2.09;
            ctx.fillStyle = s.color + '20'; ctx.fillRect(Math.cos(a) * r - 1, Math.sin(a) * r - 1, 3, 3); }
    } else if (s.effect === 'solar') {
        // Sun with flame corona
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(-r * 0.15, -r * 0.15, r * 0.2, 0, 6.28); ctx.fill(); ctx.globalAlpha = 1;
        // Flame spikes
        for (let i = 0; i < 8; i++) { const a = (t || 0) * 0.002 + i * 0.785;
            const fl = r * (0.7 + Math.sin((t || 0) * 0.005 + i) * 0.15);
            ctx.fillStyle = s.color + '50'; ctx.beginPath();
            ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
            ctx.lineTo(Math.cos(a - 0.15) * fl, Math.sin(a - 0.15) * fl);
            ctx.lineTo(Math.cos(a + 0.15) * fl, Math.sin(a + 0.15) * fl); ctx.fill(); }
    } else if (s.effect === 'blood') {
        // Dripping skull shape
        ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = (6.28 / 10) * i;
            const dr = i > 5 ? r * (0.5 + Math.sin((t || 0) * 0.004 + i) * 0.15) : r * 0.7;
            ctx.lineTo(Math.cos(a) * dr, Math.sin(a) * dr); }
        ctx.closePath(); ctx.fill();
        // Drip effect
        for (let i = 0; i < 3; i++) { const dx2 = -r * 0.3 + i * r * 0.3;
            const dy2 = r * 0.5 + Math.sin((t || 0) * 0.003 + i) * 4;
            ctx.fillStyle = s.color + '60'; ctx.beginPath(); ctx.ellipse(dx2, dy2, 2, 3 + Math.sin((t || 0) * 0.004 + i) * 1.5, 0, 0, 6.28); ctx.fill(); }
    } else if (s.effect === 'matrix') {
        // Digital cube with code rain
        ctx.fillStyle = s.color; ctx.fillRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
        ctx.strokeStyle = s.glow; ctx.lineWidth = 1.5; ctx.strokeRect(-r * 0.55, -r * 0.55, r * 1.1, r * 1.1);
        // Code rain inside
        ctx.font = '6px "Courier New",monospace'; ctx.fillStyle = s.glow + '40';
        for (let i = 0; i < 4; i++) { const mx2 = -r * 0.35 + i * r * 0.25;
            const my2 = -r * 0.4 + (((t || 0) * 0.04 + i * 13) % (r * 1));
            ctx.fillText(String.fromCharCode(48 + (((t || 0) * 0.01 + i * 7) | 0) % 42), mx2, my2); }
        // Grid lines
        ctx.strokeStyle = s.color + '20'; ctx.lineWidth = 0.5;
        ctx.beginPath(); ctx.moveTo(-r * 0.55, 0); ctx.lineTo(r * 0.55, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -r * 0.55); ctx.lineTo(0, r * 0.55); ctx.stroke();
    } else if (s.effect === 'ice') {
        // Snowflake crystal
        ctx.fillStyle = s.color;
        for (let i = 0; i < 6; i++) { const a = i * 1.047;
            ctx.save(); ctx.rotate(a);
            ctx.fillRect(-1.5, 0, 3, r * 0.85);
            // Branch tips
            ctx.fillRect(-4, r * 0.5, 8, 2);
            ctx.fillRect(-3, r * 0.7, 6, 2);
            ctx.restore(); }
        ctx.beginPath(); ctx.arc(0, 0, r * 0.25, 0, 6.28); ctx.fill();
        // Frost shimmer
        ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.95 + Math.sin((t || 0) * 0.003) * 3, 0, 6.28); ctx.stroke();
    } else if (s.effect === 'neon') {
        // Neon sign hexagon with afterglow
        ctx.lineWidth = 3; ctx.strokeStyle = s.color;
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = 1.047 * i - .524; ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); }
        ctx.closePath(); ctx.stroke();
        // Inner smaller hex
        ctx.fillStyle = s.color + '15';
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = 1.047 * i - .524; ctx.lineTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); }
        ctx.closePath(); ctx.fill();
        // Afterglow echo
        ctx.globalAlpha = 0.15; ctx.strokeStyle = s.color; ctx.lineWidth = 2;
        const off = Math.sin((t || 0) * 0.004) * 3;
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = 1.047 * i - .524; ctx.lineTo(Math.cos(a) * r * 0.8 + off, Math.sin(a) * r * 0.8); }
        ctx.closePath(); ctx.stroke(); ctx.globalAlpha = 1;
        // Center dot
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, 6.28); ctx.fill();
    } else {
        // Default: simple hex
        ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = 1.047 * i - .524; ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); }
        ctx.closePath(); ctx.fill();
    }
    ctx.shadowBlur = 0; ctx.restore();
}

// === ACHIEVEMENT DEFINITIONS ===
const ACHIEVE_DEFS = [
    {id:'first_kill',   name:'Primeiro Expurgo',    desc:'Elimine seu primeiro virus',         check:()=>save.stats.totalKills>=1},
    {id:'kills_100',    name:'Exterminador',         desc:'Elimine 100 virus no total',         check:()=>save.stats.totalKills>=100},
    {id:'kills_1000',   name:'Purificador Supremo',  desc:'Elimine 1000 virus no total',        check:()=>save.stats.totalKills>=1000},
    {id:'sector_10',    name:'Veterano',             desc:'Alcance o Sector 10',                check:()=>save.stats.bestWave>=10},
    {id:'sector_25',    name:'Sobrevivente',         desc:'Alcance o Sector 25',                check:()=>save.stats.bestWave>=25},
    {id:'sector_50',    name:'Lenda',                desc:'Alcance o Sector 50',                check:()=>save.stats.bestWave>=50},
    {id:'boss_kill',    name:'Cthulhu Slayer',       desc:'Derrote seu primeiro boss',          check:()=>save.stats.bossKills>=1},
    {id:'boss_10',      name:'Boss Hunter',          desc:'Derrote 10 bosses',                  check:()=>save.stats.bossKills>=10},
    {id:'combo_10',     name:'Combo Master',         desc:'Alcance um combo de 10x',            check:()=>save.stats.bestCombo>=10},
    {id:'combo_25',     name:'Combo God',            desc:'Alcance um combo de 25x',            check:()=>save.stats.bestCombo>=25},
    {id:'coins_1000',   name:'Rico',                 desc:'Acumule 1000 moedas',                check:()=>save.coins>=1000},
    {id:'coins_10000',  name:'Magnata',              desc:'Acumule 10000 moedas',               check:()=>save.coins>=10000},
    {id:'equip_epic',   name:'Hardware Premium',     desc:'Equipe um item Epico',               check:()=>Object.values(save.equipped).some(e=>e&&e.rarity==='epic')},
    {id:'equip_legend', name:'Hardware Lendario',    desc:'Equipe um item Lendario',            check:()=>Object.values(save.equipped).some(e=>e&&e.rarity==='legendary')},
    {id:'full_equip',   name:'Fully Loaded',         desc:'Equipe todos os 7 slots',            check:()=>SLOT_NAMES.every(s=>save.equipped[s])},
    {id:'all_skins',    name:'Colecionador',         desc:'Desbloqueie todas as skins',         check:()=>SKINS.every(s=>save.unlockedSkins.includes(s.id))},
    {id:'daily_7',      name:'Dedicado',             desc:'Jogue por 7 dias seguidos',          check:()=>save.dailyStreak>=7},
    {id:'runs_50',      name:'Persistente',          desc:'Jogue 50 partidas',                  check:()=>save.stats.totalRuns>=50},
    {id:'score_5000',   name:'High Score',           desc:'Alcance 5000 pontos em uma partida', check:()=>save.stats.bestScore>=5000},
    {id:'nodmg_wave',   name:'Perfeito',             desc:'Complete uma wave sem tomar dano',    check:()=>save.stats.perfectWaves>=1},
    // --- COMBATE / SKILL ---
    {id:'kills_5000', name:'Massacre Digital',      desc:'Elimine 5000 virus no total',          check:()=>save.stats.totalKills>=5000},
    {id:'kills_10000',name:'Exterminio Total',      desc:'Elimine 10000 virus no total',         check:()=>save.stats.totalKills>=10000},
    {id:'combo_50',   name:'Processamento Maximo',  desc:'Alcance combo de 50x',                 check:()=>save.stats.bestCombo>=50},
    {id:'perfect_boss',name:'Execucao Perfeita',    desc:'Mate um boss com HP cheio',            check:()=>save.stats.perfectBossKills>=1},
    // --- PROGRESSAO ---
    {id:'runs_100',   name:'Farm Infinito',          desc:'Jogue 100 partidas',                   check:()=>save.stats.totalRuns>=100},
    {id:'level_20',   name:'IA Aprendendo',          desc:'Alcance nivel 20 em uma run',          check:()=>save.stats.bestLevel>=20},
    {id:'level_40',   name:'Overclockado',           desc:'Alcance nivel 40 em uma run',          check:()=>save.stats.bestLevel>=40},
    {id:'coins_50000',name:'Bilionario Digital',     desc:'Acumule 50.000 moedas',                check:()=>save.coins>=50000},
    {id:'all_worlds', name:'Mestre do Sistema',      desc:'Complete todos os 8 mundos',           check:()=>save.worldProgress.every(w=>w.best>0)},
    // --- INFINITE PURGE ---
    {id:'inf_5min',   name:'Sobrevivente Digital',   desc:'Sobreviva 5 min no infinito',          check:()=>(save.stats.bestInfTime||0)>=300},
    {id:'inf_10min',  name:'Nao Era Pra Chegar Aqui',desc:'Sobreviva 10 min no infinito',         check:()=>(save.stats.bestInfTime||0)>=600},
    {id:'inf_20min',  name:'Sistema Fora de Controle',desc:'Sobreviva 20 min no infinito',        check:()=>(save.stats.bestInfTime||0)>=1200},
    {id:'inf_30min',  name:'Voce E o Bug Agora',     desc:'Sobreviva 30 min no infinito',         check:()=>(save.stats.bestInfTime||0)>=1800},
    // --- DIFICEIS ---
    {id:'nodmg_world',name:'Imparavel',              desc:'Complete um mundo sem tomar dano',      check:()=>(save.stats._worldNoDmg||0)>=1},
    {id:'boss_1hp',   name:'Hardcore Kernel',         desc:'Chegue no boss com 10 HP ou menos',    check:()=>(save.stats._bossLowHp||0)>=1},
    // --- ZUEIRA ---
    {id:'afk_10s',    name:'Lagado',                  desc:'Fique parado 10s e sobreviva',          check:()=>(save.stats._afkSurvived||0)>=1},
    {id:'die_fast',   name:'Era So Desviar',          desc:'Morra em menos de 5 segundos',          check:()=>save.stats.fastDeaths>=1},
    {id:'afk_15s',    name:'AFK.exe',                 desc:'Fique 15 segundos sem mover',            check:()=>(save.stats._afk15||0)>=1},
    {id:'proj_10',    name:'Caos Total',              desc:'Tenha 10+ projeteis na tela',            check:()=>(save.stats._proj10||0)>=1},
    // --- SECRETAS ---
    {id:'no_kill_60s',name:'Ele Esta Observando',     desc:'Fique 60s sem matar ninguem',            check:()=>(save.stats._noKill60||0)>=1, secret:true},
    {id:'edge_10s',   name:'Toque o Vazio',           desc:'Encoste na borda do mapa por 10s',       check:()=>(save.stats._edge10||0)>=1, secret:true},
    {id:'neg_events_3',name:'Execucao Proibida',      desc:'Ative 3 eventos negativos seguidos',     check:()=>(save.stats._neg3||0)>=1, secret:true},
    {id:'pacifist_60',name:'Pacifista',               desc:'Sobreviva 60s sem atacar',               check:()=>(save.stats._pacifist60||0)>=1, secret:true},
    // --- QUARTA PAREDE ---
    {id:'achieve_10', name:'Voce Esta Lendo Isso?',   desc:'Abra as conquistas 10 vezes',            check:()=>save.stats.achieveOpens>=10, secret:true},
    {id:'rapid_20',   name:'Dev Mode?',               desc:'Clique rapido 20 vezes seguidas',        check:()=>save.stats.rapidClicks>=20, secret:true},
];

const ACHIEVE_REWARDS = { first_kill:50, kills_100:200, kills_1000:1000, sector_10:150, sector_25:500, sector_50:2000, boss_kill:100, boss_10:500, combo_10:100, combo_25:500, coins_1000:100, coins_10000:500, equip_epic:200, equip_legend:500, full_equip:1000, all_skins:2000, daily_7:300, runs_50:500, score_5000:300, nodmg_wave:200, kills_5000:1500, kills_10000:3000, combo_50:1200, perfect_boss:1000, runs_100:1500, level_20:800, level_40:1500, coins_50000:2000, all_worlds:5000, inf_5min:500, inf_10min:1000, inf_20min:2000, inf_30min:4000, nodmg_world:3000, boss_1hp:2000, afk_10s:200, die_fast:100, afk_15s:200, proj_10:800, no_kill_60s:1000, edge_10s:800, neg_events_3:1200, pacifist_60:1200, achieve_10:500, rapid_20:300 };

// === PERM UPGRADE DEFS ===
const PERM_UPGRADES = [
    {id:'pDmg',    name:'DANO',    desc:'+3% dano base',      icon:'0xFF', iconColor:'#ff4444', maxLv:15, apply:(lv)=>lv*0.03},
    {id:'pHp',     name:'HP',      desc:'+15 HP base',        icon:'+HP',  iconColor:'#44ff88', maxLv:10, apply:(lv)=>lv*15},
    {id:'pSpd',    name:'VELOC.',  desc:'+2% velocidade',     icon:'>>>',  iconColor:'#44ffdd', maxLv:10, apply:(lv)=>lv*0.02},
    {id:'pAtkSpd', name:'ATK SPD', desc:'+2% vel. ataque',    icon:'MHz',  iconColor:'#ffaa44', maxLv:10, apply:(lv)=>lv*0.02},
    {id:'pCoinMult',name:'MOEDAS', desc:'+5% moedas',         icon:'$$$',  iconColor:'#ffd700', maxLv:10, apply:(lv)=>lv*0.05},
    {id:'pXpMult', name:'XP',      desc:'+5% XP ganho',       icon:'XP+',  iconColor:'#44aaff', maxLv:10, apply:(lv)=>lv*0.05},
    {id:'pRevive', name:'REVIVE',  desc:'+1 revive por run',  icon:'<3>',  iconColor:'#ff44aa', maxLv:1,  apply:(lv)=>lv},
    {id:'pLoot',   name:'LOOT',    desc:'+8% chance loot',    icon:'[?]',  iconColor:'#bb44ff', maxLv:10, apply:(lv)=>lv*0.08},
];

// Global upgrade level = sum of all upgrade levels
function getTotalUpgradeLevel() {
    let total = 0;
    for (const u of PERM_UPGRADES) total += (save.permUpgrades[u.id] || 0);
    return total;
}
function getUpgradeCost() {
    const totalLv = getTotalUpgradeLevel();
    return Math.floor(80 * Math.pow(1.12, totalLv));
}
function allUpgradesMaxed() {
    return PERM_UPGRADES.every(u => (save.permUpgrades[u.id] || 0) >= u.maxLv);
}
function rollUpgrade() {
    const avail = PERM_UPGRADES.filter(u => (save.permUpgrades[u.id] || 0) < u.maxLv);
    if (avail.length === 0) return null;
    return avail[Math.floor(Math.random() * avail.length)];
}
// Legacy compat wrapper (used by some click handlers)
function getPermUpgradeCost(upg) {
    return getUpgradeCost();
}
function getPermVal(id) {
    const def = PERM_UPGRADES.find(u=>u.id===id);
    return def ? def.apply(save.permUpgrades[id]||0) : 0;
}

// Upgrade reveal animation state
let upgradeReveal = null; // {upgrade, timer, maxTimer, done}

// === DAILY REWARDS ===
const DAILY_REWARDS = [
    {day:1,reward:'coins',amount:30,  label:'30 Moedas'},
    {day:2,reward:'coins',amount:50,  label:'50 Moedas'},
    {day:3,reward:'coins',amount:80,  label:'80 Moedas'},
    {day:4,reward:'equip',rarity:'uncommon',label:'Equip Incomum'},
    {day:5,reward:'coins',amount:120, label:'120 Moedas'},
    {day:6,reward:'coins',amount:180, label:'180 Moedas'},
    {day:7,reward:'equip',rarity:'rare',label:'Equip Raro + 250'},
];

// === BUFF DEFINITIONS (temp drops) ===
const BUFF_TYPES = [
    {id:'shield',label:'SHIELD',dur:8000,color:C.buffShield,desc:'Escudo temporario',icon:'[#]'},
    {id:'dmgUp', label:'DMG x2', dur:6000,color:C.buffDmg,  desc:'Dano dobrado',     icon:'[!]'},
    {id:'spdUp', label:'SPD x2', dur:6000,color:C.buffSpd,  desc:'Velocidade dobrada',icon:'[>]'},
    {id:'atkUp', label:'ATK SPD',dur:6000,color:C.buffAtkSpd,desc:'Ataque rapido',    icon:'[~]'},
];

const WORLDS = [
    {id:1, name:'DATA CORE', desc:'Nucleo de dados - primeiros sinais de infeccao', waves:15, bossEvery:15,
     bg:['#0e0e1c','#060610'], grid:[0,220,180], border:[106,13,173], fog:null,
     enemyTypes:['melee','swarm','ranged','wanna','zeus','crypter','conficker'], enemyScale:1.0, maxEnemies:20, arenaScale:1.0,
     bossType:'worm_king', miniBossWave:8,
     waveDesign:{early:['melee','wanna'],mid:['melee','swarm','wanna','zeus'],late:['melee','swarm','ranged','zeus','crypter','conficker'],hordeWave:12}},

    {id:2, name:'FIREWALL BREACH', desc:'Firewall comprometido - inimigos com defesas', waves:18, bossEvery:18,
     bg:['#0f1a1a','#040e0e'], grid:[40,200,160], border:[0,180,140], fog:'rgba(0,60,40,0.02)',
     enemyTypes:['melee','ranged','shield','swarm','tanker','stux','emotet','ryuk'], enemyScale:1.3, maxEnemies:25, arenaScale:1.1,
     bossType:'firewall_sentinel', miniBossWave:[7,13],
     waveDesign:{early:['melee','ranged','stux'],mid:['ranged','shield','swarm','emotet'],late:['shield','tanker','swarm','ranged','ryuk','stux'],hordeWave:[10,15]}},

    {id:3, name:'MEMORY LEAK', desc:'Vazamento de memoria - entidades se multiplicam', waves:20, bossEvery:20,
     bg:['#1a0e0e','#100606'], grid:[220,80,40], border:[180,30,30], fog:'rgba(100,20,0,0.02)',
     enemyTypes:['melee','ranged','splitter','swarm','bomber','shield','zapper','trail','hydra','nullbyte','flamedot'], enemyScale:1.6, maxEnemies:32, arenaScale:1.2,
     bossType:'memory_hydra', miniBossWave:[8,14],
     waveDesign:{early:['melee','splitter','trail'],mid:['splitter','swarm','ranged','zapper','hydra'],late:['splitter','bomber','shield','zapper','swarm','nullbyte','flamedot'],hordeWave:[12,17]}},

    {id:4, name:'GLITCH ZONE', desc:'Zona instavel - realidade digital fragmentada', waves:22, bossEvery:22,
     bg:['#0a0a20','#02021a'], grid:[100,50,200], border:[80,0,160], fog:'rgba(40,0,80,0.04)',
     enemyTypes:['melee','ranged','tele','cloaker','swarm','splitter','bomber','zapper','mortar','trick','echo','darkcomet','lagworm'], enemyScale:2.0, maxEnemies:38, arenaScale:1.3,
     bossType:'glitch_phantom', miniBossWave:[8,15],
     waveDesign:{early:['melee','tele','ranged','trick'],mid:['tele','cloaker','splitter','echo','darkcomet'],late:['tele','cloaker','bomber','swarm','lagworm','darkcomet'],hordeWave:[13,19]}},

    {id:5, name:'QUARANTINE VOID', desc:'Zona de quarentena - escuridao total', waves:25, bossEvery:25,
     bg:['#0a0808','#030202'], grid:[120,30,30], border:[100,20,20], fog:'rgba(20,0,0,0.06)',
     enemyTypes:['tanker','healer','necro','shield','sniper','melee','ranged','zapper','mortar','wanna','zeus','crypter','stux','emotet','ryuk','trail','trick','conficker','darkcomet','flamedot','hydra','nullbyte','echo','lagworm','zeusabyss','reaper','fwwarden','voidspawn','glitchph'], enemyScale:2.4, maxEnemies:42, arenaScale:1.4,
     bossType:'quarantine_warden', miniBossWave:[9,17],
     waveDesign:{early:['tanker','melee','ranged','stux'],mid:['tanker','healer','shield','sniper','zeusabyss'],late:['tanker','necro','sniper','healer','shield','reaper','fwwarden'],hordeWave:[14,21]}},

    {id:6, name:'ELDRITCH NETWORK', desc:'Rede eldritch - entidades incompreensiveis', waves:28, bossEvery:28,
     bg:['#12051a','#08020e'], grid:[160,0,180], border:[130,0,150], fog:'rgba(60,0,80,0.05)',
     enemyTypes:['melee','ranged','tele','necro','parasite','cloaker','splitter','bomber','healer','zapper','mortar','wanna','zeus','crypter','stux','emotet','ryuk','trail','trick','conficker','darkcomet','flamedot','hydra','nullbyte','echo','lagworm','zeusabyss','reaper','fwwarden','voidspawn','glitchph'], enemyScale:2.8, maxEnemies:48, arenaScale:1.5,
     bossType:'nyarlathotep', miniBossWave:[10,19],
     waveDesign:{early:['melee','parasite','tele','flamedot'],mid:['necro','cloaker','parasite','healer','voidspawn','glitchph'],late:['necro','bomber','tele','cloaker','splitter','reaper','zeusabyss'],hordeWave:[16,24]}},

    {id:7, name:'MAINFRAME', desc:'Nucleo central do sistema - defesa maxima', waves:30, bossEvery:30,
     bg:['#1a1a05','#0a0a00'], grid:[200,180,40], border:[200,150,0], fog:'rgba(80,60,0,0.03)',
     enemyTypes:['melee','ranged','tanker','tele','swarm','splitter','shield','healer','bomber','necro','sniper','parasite','cloaker','zapper','mortar','wanna','zeus','crypter','stux','emotet','ryuk','trail','trick','conficker','darkcomet','flamedot','hydra','nullbyte','echo','lagworm','zeusabyss','reaper','fwwarden','voidspawn','glitchph'],
     enemyScale:3.2, maxEnemies:55, arenaScale:1.6,
     bossType:'azathoth', miniBossWave:[10,20],
     waveDesign:{early:['ranged','shield','tanker','stux','emotet'],mid:['sniper','healer','necro','shield','cloaker','zeusabyss','voidspawn'],late:['necro','sniper','bomber','cloaker','parasite','tele','reaper','glitchph','fwwarden'],hordeWave:[15,25]}},

    {id:8, name:'VOID ABYSS', desc:'Alem do sistema - o Vazio primordial', waves:35, bossEvery:35,
     bg:['#050005','#000000'], grid:[150,0,80], border:[120,0,60], fog:'rgba(60,0,30,0.06)',
     enemyTypes:['melee','ranged','tanker','tele','swarm','splitter','shield','healer','bomber','necro','sniper','parasite','cloaker','zapper','mortar','wanna','zeus','crypter','stux','emotet','ryuk','trail','trick','conficker','darkcomet','flamedot','hydra','nullbyte','echo','lagworm','zeusabyss','reaper','fwwarden','voidspawn','glitchph'],
     enemyScale:3.8, maxEnemies:60, arenaScale:1.8,
     bossType:'yog_sothoth', miniBossWave:[10,20,28],
     waveDesign:{early:['tele','necro','sniper','tanker','darkcomet','trail'],mid:['bomber','cloaker','healer','parasite','shield','zeusabyss','reaper','hydra'],late:['necro','bomber','sniper','cloaker','splitter','tele','glitchph','voidspawn','fwwarden','lagworm'],hordeWave:[15,25,32]}},
];

let activeEvent = null; // {id, name, timer, maxTimer}
let eventCooldown = 0;
const GAME_EVENTS = [
    // Positivos
    {id:'data_rain', name:'CHUVA DE DADOS', dur:10000, desc:'XP bonus!', neg:false},
    {id:'gold_rush', name:'GOLD RUSH', dur:12000, desc:'Moedas x3!', neg:false},
    {id:'overcharge', name:'SOBRECARGA', dur:8000, desc:'Ataque rapido!', neg:false},
    {id:'corruption', name:'SURTO', dur:12000, desc:'Inimigos +50% vel!', neg:false},
    {id:'emp', name:'PULSO EMP', dur:3000, desc:'Inimigos paralisados!', neg:false},
    {id:'eldritch_rift', name:'FENDA ELDRITCH', dur:8000, desc:'Mais inimigos surgem!', neg:false},
    // Negativos
    {id:'mem_corrupt', name:'MEMORY CORRUPTION', dur:6000, desc:'Controles invertidos!', neg:true},
    {id:'packet_loss', name:'PACKET LOSS', dur:8000, desc:'30% tiros falham!', neg:true},
    {id:'sys_lag', name:'SYSTEM LAG', dur:8000, desc:'-30% velocidade!', neg:true},
    {id:'dark_cache', name:'DARK CACHE', dur:10000, desc:'Visao reduzida!', neg:true},
    {id:'loop_glitch', name:'LOOP GLITCH', dur:6000, desc:'Movimento fantasma!', neg:true},
    {id:'overheat_fail', name:'OVERHEAT FAILURE', dur:5000, desc:'Atirar custa HP!', neg:true},
    {id:'malware_surge', name:'MALWARE SURGE', dur:10000, desc:'+50% inimigos, +50% XP!', neg:true},
    {id:'data_scatter', name:'DATA SCATTER', dur:10000, desc:'XP dropa mais longe!', neg:true},
    {id:'voltage_spike', name:'VOLTAGE SPIKE', dur:6000, desc:'Proximidade causa dano!', neg:true},
    {id:'desync_field', name:'DESYNC FIELD', dur:8000, desc:'Projeteis com delay!', neg:true},
    // Risk/Reward
    {id:'forbidden_exec', name:'FORBIDDEN EXEC', dur:10000, desc:'+100% dano, -50% HP max!', neg:true},
    {id:'chaos_proto', name:'CHAOS PROTOCOL', dur:8000, desc:'Efeitos aleatorios!', neg:true},
    {id:'greed_mode', name:'GREED MODE', dur:12000, desc:'Moedas x3, inimigos rapidos!', neg:true},
];
function triggerRandomEvent(){
    if(activeEvent||eventCooldown>0)return;
    const ev=GAME_EVENTS[Math.floor(Math.random()*GAME_EVENTS.length)];
    activeEvent={...ev,timer:ev.dur,maxTimer:ev.dur};
    save.eventsTriggered[ev.id]=(save.eventsTriggered[ev.id]||0)+1;writeSave();
    if(ev.neg){_negEventsInRow++;if(_negEventsInRow>=3){save.stats._neg3=(save.stats._neg3||0)+1;writeSave();}}
    else{_negEventsInRow=0;}
    eventCooldown=30000+Math.random()*20000;
}

// === POWERUP DEFS (in-run) ===
const POWERUP_DEFS = [
    {id:'damage',name:'OVERCLOCK',desc:'Aumenta poder dos pacotes',icon:'0xFF',color:'#ff4444',max:10,apply:()=>upgrades.damage++},
    {id:'speed',name:'TURBO CLOCK',desc:'Acelera movimentacao',icon:'>>>',color:'#44ffdd',max:5,apply:()=>upgrades.speed++},
    {id:'attackSpeed',name:'THREAD BOOST',desc:'Dispara mais rapido',icon:'MHz',color:'#ffaa44',max:5,apply:()=>upgrades.attackSpeed++},
    {id:'multishot',name:'FORK PROCESS',desc:'Dispara projeteis adicionais',icon:'|||',color:'#00ccff',max:3,apply:()=>upgrades.multishot++},
    {id:'diagonal',name:'BRANCH PRED',desc:'Pacotes em diagonal',icon:'/\\',color:'#bb44ff',max:1,apply:()=>upgrades.diagonal=true},
    {id:'rear',name:'STACK TRACE',desc:'Pacote para tras',icon:'<--',color:'#ff8844',max:1,apply:()=>upgrades.rear=true},
    {id:'pierce',name:'DEEP SCAN',desc:'Atravessa +1 inimigo',icon:'->>',color:'#44ff88',max:5,apply:()=>upgrades.pierce++},
    {id:'hpMax',name:'RAM EXPAND',desc:'+15 HP maximo',icon:'+GB',color:'#44aaff',max:5,apply:()=>{upgrades.hpMax++;player.maxHp+=15;player.hp=Math.min(player.hp+15,player.maxHp)}},
    {id:'heal',name:'HOTFIX',desc:'Restaura 30 HP',icon:'+++',color:'#44ff88',max:99,apply:()=>{player.hp=Math.min(player.hp+30,player.maxHp)}},
    {id:'regen',name:'AUTO REPAIR',desc:'Regeneracao lenta',icon:'~^^',color:'#88ffaa',max:3,apply:()=>upgrades.regen++},
    {id:'chain',name:'CHAIN LINK',desc:'Raio atinge inimigo proximo',icon:'ZZZ',color:'#88ddff',max:3,apply:()=>{if(!upgrades.chain)upgrades.chain=0;upgrades.chain++;}},
    {id:'ricochet',name:'RICOCHET',desc:'Tiro ricocheta em outro inimigo',icon:'<>',color:'#ffdd44',max:3,apply:()=>{if(!upgrades.ricochet)upgrades.ricochet=0;upgrades.ricochet++;}},
    {id:'splitshot',name:'SPLIT SHOT',desc:'Tiro se divide ao acertar',icon:'Y',color:'#ff66aa',max:2,apply:()=>{if(!upgrades.splitshot)upgrades.splitshot=0;upgrades.splitshot++;}},
    {id:'orbitShield',name:'FIREWALL ORB',desc:'Orbe giratoria que dá dano',icon:'(O)',color:'#4488ff',max:3,apply:()=>{if(!upgrades.orbitShield)upgrades.orbitShield=0;upgrades.orbitShield++;}},
    {id:'magnet',name:'DATA MAGNET',desc:'Atrai XP e moedas de longe',icon:'@>>',color:'#ffd700',max:2,apply:()=>{if(!upgrades.magnet)upgrades.magnet=0;upgrades.magnet++;}},
    // === ATTACK ===
    {id:'packetStorm',name:'PACKET STORM',desc:'Projeteis aleatorios ao redor',icon:'***',color:'#ff6644',max:3,apply:()=>{if(!upgrades.packetStorm)upgrades.packetStorm=0;upgrades.packetStorm++;}},
    {id:'targetLock',name:'TARGET LOCK',desc:'Projeteis rastreiam inimigos',icon:'[O]',color:'#44ffaa',max:1,apply:()=>upgrades.targetLock=true},
    {id:'fragmentCore',name:'FRAGMENT CORE',desc:'Kill explode em mini projeteis',icon:'<*>',color:'#ff4488',max:3,apply:()=>{if(!upgrades.fragmentCore)upgrades.fragmentCore=0;upgrades.fragmentCore++;}},
    {id:'voltStream',name:'VOLT STREAM',desc:'Disparo rapido continuo',icon:'===',color:'#ffee00',max:1,apply:()=>upgrades.voltStream=true},
    {id:'echoShot',name:'ECHO SHOT',desc:'Repete disparo apos 0.5s',icon:'(())',color:'#aa88ff',max:2,apply:()=>{if(!upgrades.echoShot)upgrades.echoShot=0;upgrades.echoShot++;}},
    // === SHOT MODIFIERS ===
    {id:'chaosVector',name:'CHAOS VECTOR',desc:'Tiros aleatorios +dano geral',icon:'~/>',color:'#ff8844',max:3,apply:()=>{if(!upgrades.chaosVector)upgrades.chaosVector=0;upgrades.chaosVector++;}},
    {id:'dataForkPlus',name:'DATA FORK+',desc:'Projeteis dividem em 3',icon:'Y+',color:'#00eeff',max:1,apply:()=>upgrades.dataForkPlus=true},
    {id:'gravityPacket',name:'GRAVITY PACKET',desc:'Projeteis puxam inimigos',icon:'{O}',color:'#8855ff',max:2,apply:()=>{if(!upgrades.gravityPacket)upgrades.gravityPacket=0;upgrades.gravityPacket++;}},
    {id:'mirrorCache',name:'MIRROR CACHE',desc:'Ricochete adicional (+stacks)',icon:'<><',color:'#ffcc44',max:3,apply:()=>{if(!upgrades.mirrorCache)upgrades.mirrorCache=0;upgrades.mirrorCache++;}},
    // === STATUS EFFECTS ===
    {id:'corruptStack',name:'CORRUPTION STACK',desc:'Corrupcao acumula e explode',icon:'{!}',color:'#aa00ff',max:3,apply:()=>{if(!upgrades.corruptStack)upgrades.corruptStack=0;upgrades.corruptStack++;}},
    {id:'freezeByte',name:'FREEZE BYTE',desc:'Chance de congelar inimigos',icon:'*.*',color:'#88ddff',max:3,apply:()=>{if(!upgrades.freezeByte)upgrades.freezeByte=0;upgrades.freezeByte++;}},
    {id:'overheat',name:'OVERHEAT',desc:'Dano continuo em atingidos',icon:'~!~',color:'#ff3300',max:3,apply:()=>{if(!upgrades.overheat)upgrades.overheat=0;upgrades.overheat++;}},
    {id:'memScramble',name:'MEMORY SCRAMBLE',desc:'Confunde inimigos por 2s',icon:'?!?',color:'#ddaa00',max:2,apply:()=>{if(!upgrades.memScramble)upgrades.memScramble=0;upgrades.memScramble++;}},
    // === DEFENSE ===
    {id:'fwCore',name:'FIREWALL CORE',desc:'Escudo que regenera',icon:'[=]',color:'#4488ff',max:3,apply:()=>{if(!upgrades.fwCore)upgrades.fwCore=0;upgrades.fwCore++;if(!player._shield)player._shield=0;player._shield+=20;player._shieldMax=(player._shieldMax||0)+20;}},
    {id:'selfPatch',name:'SELF PATCH',desc:'Cura 5 HP a cada 5s',icon:'{+}',color:'#55ff99',max:3,apply:()=>{if(!upgrades.selfPatch)upgrades.selfPatch=0;upgrades.selfPatch++;}},
    {id:'backupNode',name:'BACKUP NODE',desc:'Sobrevive a morte 1x',icon:'<3>',color:'#ff44aa',max:1,apply:()=>upgrades.backupNode=true},
    {id:'dmgBuffer',name:'DAMAGE BUFFER',desc:'Reduz dano recebido 8%',icon:'[-]',color:'#6688ff',max:5,apply:()=>{if(!upgrades.dmgBuffer)upgrades.dmgBuffer=0;upgrades.dmgBuffer++;}},
    // === MOVEMENT ===
    {id:'qDash',name:'QUANTUM DASH',desc:'Dash automatico ao tomar dano',icon:'>>!',color:'#44ffdd',max:1,apply:()=>upgrades.qDash=true},
    {id:'phaseShift',name:'PHASE SHIFT',desc:'Chance de evitar dano de contato',icon:'~/~',color:'#bb88ff',max:3,apply:()=>{if(!upgrades.phaseShift)upgrades.phaseShift=0;upgrades.phaseShift++;}},
    {id:'autoNav',name:'AUTO NAV',desc:'Repele levemente de inimigos',icon:'[>]',color:'#88ffcc',max:1,apply:()=>upgrades.autoNav=true},
    // === ECONOMY ===
    {id:'dataDup',name:'DATA DUPLICATOR',desc:'Chance de XP duplicado',icon:'x2!',color:'#44aaff',max:3,apply:()=>{if(!upgrades.dataDup)upgrades.dataDup=0;upgrades.dataDup++;}},
    {id:'magnetPlus',name:'MAGNET CORE+',desc:'Range de coleta massivo',icon:'@!@',color:'#ff88dd',max:2,apply:()=>{if(!upgrades.magnetPlus)upgrades.magnetPlus=0;upgrades.magnetPlus++;}},
    {id:'cryptoMiner',name:'CRYPTO MINER',desc:'Gera moedas passivamente',icon:'$>>',color:'#ffd700',max:3,apply:()=>{if(!upgrades.cryptoMiner)upgrades.cryptoMiner=0;upgrades.cryptoMiner++;}},
    // === HIGH TIER ===
    {id:'eldritchProto',name:'ELDRITCH PROTOCOL',desc:'Efeito aleatorio a cada 3s',icon:'???',color:'#9900ff',max:1,apply:()=>upgrades.eldritchProto=true},
    {id:'sysOverclockMax',name:'SYS OVERCLOCK MAX',desc:'+100% ataque, tiros caoticos',icon:'!!!',color:'#ff0044',max:1,apply:()=>upgrades.sysOverclockMax=true},
    {id:'voidLink',name:'VOID LINK',desc:'Dano compartilhado entre proximos',icon:'<=>',color:'#7700cc',max:2,apply:()=>{if(!upgrades.voidLink)upgrades.voidLink=0;upgrades.voidLink++;}},
    {id:'polyEngine',name:'POLYMORPH ENGINE',desc:'Tiros mudam tipo aleatoriamente',icon:'{?}',color:'#ff44ff',max:1,apply:()=>upgrades.polyEngine=true},
];

// Canvas icon drawer for in-run powerups
function drawPowerUpIcon(pu, cx, cy, sz, t) {
    ctx.save();
    ctx.translate(cx, cy);
    const c = pu.color;
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    const s = sz / 2;
    switch(pu.id) {
        case 'damage': // explosive crosshair
            ctx.beginPath(); ctx.arc(0, 0, s*.55, 0, 6.28); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,-s*.85); ctx.lineTo(0,-s*.35); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0,s*.85); ctx.lineTo(0,s*.35); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-s*.85,0); ctx.lineTo(-s*.35,0); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(s*.85,0); ctx.lineTo(s*.35,0); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, s*.12, 0, 6.28); ctx.fill();
            // sparks
            for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.6,Math.sin(a)*s*.6);
                ctx.lineTo(Math.cos(a)*s*.8,Math.sin(a)*s*.8);ctx.stroke();}
            break;
        case 'speed': // double chevron
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(-s*.3,-s*.5);ctx.lineTo(s*.2,0);ctx.lineTo(-s*.3,s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.1,-s*.5);ctx.lineTo(s*.6,0);ctx.lineTo(s*.1,s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.8,-s*.15);ctx.lineTo(-s*.4,-s*.15);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.7,s*.15);ctx.lineTo(-s*.3,s*.15);ctx.stroke();
            break;
        case 'attackSpeed': // rapid fire burst
            ctx.lineWidth=2;
            for(let i=0;i<3;i++){const y=(i-1)*s*.4;
                ctx.beginPath();ctx.moveTo(-s*.3,y);ctx.lineTo(s*.5,y);ctx.stroke();
                ctx.beginPath();ctx.moveTo(s*.5,y);ctx.lineTo(s*.3,y-s*.12);ctx.moveTo(s*.5,y);ctx.lineTo(s*.3,y+s*.12);ctx.stroke();}
            break;
        case 'multishot': // triple spread
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.2,0);ctx.lineTo(s*.6,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.2,0);ctx.lineTo(s*.5,-s*.4);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.2,0);ctx.lineTo(s*.5,s*.4);ctx.stroke();
            ctx.beginPath();ctx.arc(s*.6,0,s*.1,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.5,-s*.4,s*.08,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.5,s*.4,s*.08,0,6.28);ctx.fill();
            break;
        case 'diagonal': // X-fire pattern
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.5,-s*.5);ctx.lineTo(s*.5,s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.5,-s*.5);ctx.lineTo(-s*.5,s*.5);ctx.stroke();
            ctx.beginPath();ctx.arc(s*.5,s*.5,s*.1,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.5,-s*.5,s*.1,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(-s*.5,s*.5,s*.1,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(-s*.5,-s*.5,s*.1,0,6.28);ctx.fill();
            break;
        case 'rear': // backward arrow
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(s*.4,0);ctx.lineTo(-s*.5,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.5,0);ctx.lineTo(-s*.2,-s*.3);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.5,0);ctx.lineTo(-s*.2,s*.3);ctx.stroke();
            ctx.beginPath();ctx.arc(-s*.5,0,s*.08,0,6.28);ctx.fill();
            // forward reference
            ctx.globalAlpha=0.3;
            ctx.beginPath();ctx.moveTo(s*.2,-s*.15);ctx.lineTo(s*.6,0);ctx.lineTo(s*.2,s*.15);ctx.stroke();
            ctx.globalAlpha=1;
            break;
        case 'pierce': // arrow through walls
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.7,0);ctx.lineTo(s*.7,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.5,-s*.2);ctx.lineTo(s*.7,0);ctx.lineTo(s*.5,s*.2);ctx.stroke();
            // barriers being pierced
            ctx.strokeStyle=c+'60';ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(-s*.2,-s*.5);ctx.lineTo(-s*.2,s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.2,-s*.5);ctx.lineTo(s*.2,s*.5);ctx.stroke();
            ctx.strokeStyle=c;
            break;
        case 'hpMax': // expanding container
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.5,-s*.4);ctx.lineTo(-s*.5,s*.4);ctx.lineTo(s*.5,s*.4);ctx.lineTo(s*.5,-s*.4);ctx.stroke();
            // expand arrows
            ctx.beginPath();ctx.moveTo(-s*.7,0);ctx.lineTo(-s*.5,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.7,0);ctx.lineTo(s*.5,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.85,-s*.12);ctx.lineTo(-s*.7,0);ctx.lineTo(-s*.85,s*.12);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.85,-s*.12);ctx.lineTo(s*.7,0);ctx.lineTo(s*.85,s*.12);ctx.stroke();
            // + inside
            ctx.beginPath();ctx.moveTo(-s*.15,-s*.15);ctx.lineTo(s*.15,-s*.15);ctx.lineTo(s*.15,s*.15);ctx.lineTo(-s*.15,s*.15);ctx.closePath();ctx.fill();ctx.globalAlpha=.5;
            ctx.fillStyle='#000';ctx.fillRect(-s*.08,-s*.02,s*.16,s*.04);ctx.fillRect(-s*.02,-s*.08,s*.04,s*.16);
            ctx.globalAlpha=1;ctx.fillStyle=c;
            break;
        case 'heal': // medical cross
            ctx.fillRect(-s*.12,-s*.45,s*.24,s*.9);
            ctx.fillRect(-s*.45,-s*.12,s*.9,s*.24);
            // pulse dots
            ctx.globalAlpha=.4;
            ctx.beginPath();ctx.arc(-s*.6,-s*.3,s*.08,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.6,s*.3,s*.08,0,6.28);ctx.fill();
            ctx.globalAlpha=1;
            break;
        case 'regen': // circular heal with pulse
            ctx.beginPath();ctx.arc(0,0,s*.55,0,6.28);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,s*.15,0,6.28);ctx.fill();
            // pulse wave
            const wave2=((t||0)*0.003)%6.28;
            ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.arc(0,0,s*.35+Math.sin(wave2)*s*.15,0,6.28);ctx.stroke();
            ctx.globalAlpha=1;
            // small crosses
            ctx.lineWidth=1.5;
            for(let i=0;i<3;i++){const a=-1+i*1;
                const px2=Math.cos(a)*s*.55,py2=Math.sin(a)*s*.55;
                ctx.beginPath();ctx.moveTo(px2-s*.08,py2);ctx.lineTo(px2+s*.08,py2);ctx.stroke();
                ctx.beginPath();ctx.moveTo(px2,py2-s*.08);ctx.lineTo(px2,py2+s*.08);ctx.stroke();}
            break;
        case 'chain': // lightning chain
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.6,-s*.2);ctx.lineTo(-s*.2,s*.1);ctx.lineTo(s*.1,-s*.2);
            ctx.lineTo(s*.5,s*.2);ctx.stroke();
            ctx.beginPath();ctx.arc(s*.5,s*.2,s*.12,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(-s*.6,-s*.2,s*.1,0,6.28);ctx.fill();
            break;
        case 'ricochet': // bouncing arrow
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.5,s*.3);ctx.lineTo(0,-s*.1);ctx.lineTo(s*.5,s*.3);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,-s*.1);ctx.lineTo(0,-s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.15,-s*.5);ctx.lineTo(0,-s*.7);ctx.lineTo(s*.15,-s*.5);ctx.stroke();
            break;
        case 'splitshot': // Y split
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(0,s*.5);ctx.lineTo(0,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-s*.4,-s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.4,-s*.5);ctx.stroke();
            ctx.beginPath();ctx.arc(-s*.4,-s*.5,s*.08,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.4,-s*.5,s*.08,0,6.28);ctx.fill();
            break;
        case 'orbitShield': // orbiting circle
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(0,0,s*.25,0,6.28);ctx.stroke();
            const oa=t?t*0.003:0;
            for(let oi=0;oi<3;oi++){const oang=oa+oi*2.09;
                ctx.beginPath();ctx.arc(Math.cos(oang)*s*.55,Math.sin(oang)*s*.55,s*.12,0,6.28);ctx.fill();}
            break;
        case 'magnet': // magnet shape
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,-s*.1,s*.4,Math.PI,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.4,-s*.1);ctx.lineTo(-s*.4,s*.4);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.4,-s*.1);ctx.lineTo(s*.4,s*.4);ctx.stroke();
            ctx.fillRect(-s*.5,s*.3,s*.25,s*.15);
            ctx.fillRect(s*.25,s*.3,s*.25,s*.15);
            break;
        // === ATTACK ===
        case 'packetStorm': // burst of scattered dots
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(0,0,s*.25,0,6.28);ctx.fill();
            for(let i=0;i<6;i++){const a=i*1.047;const r2=s*.55+((i%2)*s*.15);
                ctx.beginPath();ctx.arc(Math.cos(a)*r2,Math.sin(a)*r2,s*.08,0,6.28);ctx.fill();}
            ctx.beginPath();ctx.arc(0,0,s*.7,0,6.28);ctx.stroke();
            break;
        case 'targetLock': // crosshair with lock brackets
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,0,s*.4,0,6.28);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,-s*.7);ctx.lineTo(0,-s*.2);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,s*.7);ctx.lineTo(0,s*.2);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.7,0);ctx.lineTo(-s*.2,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.7,0);ctx.lineTo(s*.2,0);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,s*.08,0,6.28);ctx.fill();
            // corner brackets
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(-s*.6,-s*.6);ctx.lineTo(-s*.6,-s*.35);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.6,-s*.6);ctx.lineTo(-s*.35,-s*.6);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.6,s*.6);ctx.lineTo(s*.6,s*.35);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.6,s*.6);ctx.lineTo(s*.35,s*.6);ctx.stroke();
            break;
        case 'fragmentCore': // shattering star
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,0,s*.25,0,6.28);ctx.fill();
            for(let i=0;i<5;i++){const a=i*1.257-1.57;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.3,Math.sin(a)*s*.3);
                ctx.lineTo(Math.cos(a)*s*.7,Math.sin(a)*s*.7);ctx.stroke();
                ctx.beginPath();ctx.arc(Math.cos(a)*s*.7,Math.sin(a)*s*.7,s*.06,0,6.28);ctx.fill();}
            break;
        case 'voltStream': // triple horizontal lightning
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(-s*.7,0);ctx.lineTo(-s*.3,-s*.15);ctx.lineTo(0,s*.15);ctx.lineTo(s*.3,-s*.15);ctx.lineTo(s*.7,0);ctx.stroke();
            ctx.lineWidth=1.5;ctx.globalAlpha=0.5;
            ctx.beginPath();ctx.moveTo(-s*.6,-s*.3);ctx.lineTo(-s*.2,-s*.4);ctx.lineTo(s*.1,-s*.15);ctx.lineTo(s*.5,-s*.35);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.6,s*.3);ctx.lineTo(-s*.2,s*.4);ctx.lineTo(s*.1,s*.15);ctx.lineTo(s*.5,s*.35);ctx.stroke();
            ctx.globalAlpha=1;
            break;
        case 'echoShot': // double concentric arcs
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,0,s*.3,-.5,2.5);ctx.stroke();
            ctx.globalAlpha=0.5;
            ctx.beginPath();ctx.arc(0,0,s*.55,-0.3,2.3);ctx.stroke();
            ctx.globalAlpha=0.25;
            ctx.beginPath();ctx.arc(0,0,s*.75,-0.1,2.1);ctx.stroke();
            ctx.globalAlpha=1;
            ctx.beginPath();ctx.arc(s*.1,0,s*.08,0,6.28);ctx.fill();
            break;
        // === SHOT MODIFIERS ===
        case 'chaosVector': // zigzag arrow
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.6,s*.2);ctx.lineTo(-s*.2,-s*.3);ctx.lineTo(s*.2,s*.3);ctx.lineTo(s*.6,-s*.2);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.4,-s*.4);ctx.lineTo(s*.6,-s*.2);ctx.lineTo(s*.4,0);ctx.stroke();
            break;
        case 'dataForkPlus': // Y with three endpoints + plus
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(0,s*.5);ctx.lineTo(0,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-s*.45,-s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(s*.45,-s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-s*.55);ctx.stroke();
            ctx.beginPath();ctx.arc(-s*.45,-s*.5,s*.07,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.45,-s*.5,s*.07,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(0,-s*.55,s*.07,0,6.28);ctx.fill();
            // plus sign
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(s*.55,s*.2);ctx.lineTo(s*.55,s*.5);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.4,s*.35);ctx.lineTo(s*.7,s*.35);ctx.stroke();
            break;
        case 'gravityPacket': // circle with inward arrows
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(0,0,s*.35,0,6.28);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,s*.1,0,6.28);ctx.fill();
            for(let i=0;i<4;i++){const a=i*1.571;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.7,Math.sin(a)*s*.7);
                ctx.lineTo(Math.cos(a)*s*.4,Math.sin(a)*s*.4);ctx.stroke();
                const ax=Math.cos(a)*s*.45,ay=Math.sin(a)*s*.45;
                ctx.beginPath();ctx.arc(ax,ay,s*.06,0,6.28);ctx.fill();}
            break;
        case 'mirrorCache': // bouncing angle brackets
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.5,s*.3);ctx.lineTo(0,-s*.1);ctx.lineTo(s*.5,s*.3);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.5,s*.3);ctx.lineTo(s*.2,s*.1);ctx.stroke();
            ctx.globalAlpha=0.5;
            ctx.beginPath();ctx.moveTo(-s*.3,s*.5);ctx.lineTo(s*.2,s*.1);ctx.lineTo(s*.7,s*.5);ctx.stroke();
            ctx.globalAlpha=1;
            ctx.beginPath();ctx.arc(0,-s*.1,s*.06,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.5,s*.3,s*.06,0,6.28);ctx.fill();
            break;
        // === STATUS EFFECTS ===
        case 'corruptStack': // stacked corruption bars
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(-s*.4,-s*.5);ctx.lineTo(s*.4,-s*.5);ctx.lineTo(s*.3,-s*.2);ctx.lineTo(-s*.3,-s*.2);ctx.closePath();ctx.fill();
            ctx.globalAlpha=0.7;
            ctx.beginPath();ctx.moveTo(-s*.3,-s*.15);ctx.lineTo(s*.3,-s*.15);ctx.lineTo(s*.2,s*.15);ctx.lineTo(-s*.2,s*.15);ctx.closePath();ctx.fill();
            ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.moveTo(-s*.2,s*.2);ctx.lineTo(s*.2,s*.2);ctx.lineTo(s*.1,s*.5);ctx.lineTo(-s*.1,s*.5);ctx.closePath();ctx.fill();
            ctx.globalAlpha=1;
            // exclamation
            ctx.fillStyle='#000';ctx.fillRect(-s*.04,-s*.42,s*.08,s*.2);
            ctx.fillRect(-s*.04,-s*.17,s*.08,s*.06);ctx.fillStyle=c;
            break;
        case 'freezeByte': // snowflake
            ctx.lineWidth=1.5;
            for(let i=0;i<3;i++){const a=i*1.047;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*-s*.6,Math.sin(a)*-s*.6);
                ctx.lineTo(Math.cos(a)*s*.6,Math.sin(a)*s*.6);ctx.stroke();
                // branches
                const bx1=Math.cos(a)*s*.35,by1=Math.sin(a)*s*.35;
                ctx.beginPath();ctx.moveTo(bx1,by1);ctx.lineTo(bx1+Math.cos(a+1)*s*.15,by1+Math.sin(a+1)*s*.15);ctx.stroke();
                ctx.beginPath();ctx.moveTo(bx1,by1);ctx.lineTo(bx1+Math.cos(a-1)*s*.15,by1+Math.sin(a-1)*s*.15);ctx.stroke();}
            ctx.beginPath();ctx.arc(0,0,s*.08,0,6.28);ctx.fill();
            break;
        case 'overheat': // flame with heat waves
            ctx.lineWidth=2;
            // flame shape
            ctx.beginPath();ctx.moveTo(0,-s*.6);ctx.quadraticCurveTo(s*.3,-s*.2,s*.2,s*.3);
            ctx.lineTo(0,s*.1);ctx.lineTo(-s*.2,s*.3);ctx.quadraticCurveTo(-s*.3,-s*.2,0,-s*.6);ctx.fill();
            // heat waves
            ctx.lineWidth=1;ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.arc(-s*.5,0,s*.15,-.8,.8);ctx.stroke();
            ctx.beginPath();ctx.arc(s*.5,0,s*.15,2.3,3.9);ctx.stroke();
            ctx.globalAlpha=1;
            break;
        case 'memScramble': // confused face / question marks
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,0,s*.45,0,6.28);ctx.stroke();
            // spiral inside
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(0,-s*.1,s*.2,0,4.5);ctx.stroke();
            ctx.beginPath();ctx.arc(0,s*.25,s*.04,0,6.28);ctx.fill();
            // ?
            ctx.font=`${s*.5}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText('?',s*.5,-s*.3);
            break;
        // === DEFENSE ===
        case 'fwCore': // hexagonal shield
            ctx.lineWidth=2;
            ctx.beginPath();for(let i=0;i<6;i++){const a=1.047*i-.524;
                const hx=Math.cos(a)*s*.6,hy=Math.sin(a)*s*.6;
                i===0?ctx.moveTo(hx,hy):ctx.lineTo(hx,hy);}ctx.closePath();ctx.stroke();
            // inner bar
            ctx.fillRect(-s*.3,-s*.06,s*.6,s*.12);
            // regen arrows
            ctx.lineWidth=1.2;ctx.globalAlpha=0.5;
            ctx.beginPath();ctx.moveTo(-s*.15,-s*.35);ctx.lineTo(0,-s*.25);ctx.lineTo(s*.15,-s*.35);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.15,s*.35);ctx.lineTo(0,s*.25);ctx.lineTo(s*.15,s*.35);ctx.stroke();
            ctx.globalAlpha=1;
            break;
        case 'selfPatch': // wrench + heart/plus
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(-s*.1,-s*.5);ctx.lineTo(-s*.1,s*.2);ctx.lineTo(-s*.25,s*.4);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.1,-s*.5);ctx.lineTo(s*.1,s*.2);ctx.lineTo(s*.25,s*.4);ctx.stroke();
            // plus
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(0,-s*.35);ctx.lineTo(0,-s*.05);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.15,-s*.2);ctx.lineTo(s*.15,-s*.2);ctx.stroke();
            ctx.beginPath();ctx.arc(0,s*.5,s*.06,0,6.28);ctx.fill();
            break;
        case 'backupNode': // heart with circuit
            ctx.lineWidth=2;
            // heart shape
            ctx.beginPath();ctx.moveTo(0,s*.5);ctx.quadraticCurveTo(-s*.7,0,-s*.35,-s*.3);
            ctx.quadraticCurveTo(0,-s*.7,0,-s*.2);ctx.quadraticCurveTo(0,-s*.7,s*.35,-s*.3);
            ctx.quadraticCurveTo(s*.7,0,0,s*.5);ctx.fill();
            // inner circuit
            ctx.strokeStyle='#000';ctx.lineWidth=1;
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-s*.1);ctx.lineTo(s*.1,-s*.1);ctx.stroke();
            ctx.strokeStyle=c;
            break;
        case 'dmgBuffer': // layered shield bars
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(0,-s*.6);ctx.lineTo(-s*.5,0);ctx.lineTo(0,s*.6);ctx.lineTo(s*.5,0);ctx.closePath();ctx.stroke();
            ctx.lineWidth=1.2;ctx.globalAlpha=0.5;
            ctx.beginPath();ctx.moveTo(0,-s*.35);ctx.lineTo(-s*.3,0);ctx.lineTo(0,s*.35);ctx.lineTo(s*.3,0);ctx.closePath();ctx.stroke();
            ctx.globalAlpha=1;
            // minus inside
            ctx.beginPath();ctx.moveTo(-s*.12,0);ctx.lineTo(s*.12,0);ctx.stroke();
            break;
        // === MOVEMENT ===
        case 'qDash': // speed burst arrows
            ctx.lineWidth=2.5;
            ctx.beginPath();ctx.moveTo(s*.2,-s*.4);ctx.lineTo(s*.6,0);ctx.lineTo(s*.2,s*.4);ctx.stroke();
            ctx.globalAlpha=0.6;
            ctx.beginPath();ctx.moveTo(-s*.1,-s*.35);ctx.lineTo(s*.3,0);ctx.lineTo(-s*.1,s*.35);ctx.stroke();
            ctx.globalAlpha=0.3;
            ctx.beginPath();ctx.moveTo(-s*.4,-s*.3);ctx.lineTo(0,0);ctx.lineTo(-s*.4,s*.3);ctx.stroke();
            ctx.globalAlpha=1;
            // exclamation
            ctx.fillRect(s*.65,-s*.2,s*.06,s*.25);ctx.fillRect(s*.65,s*.1,s*.06,s*.08);
            break;
        case 'phaseShift': // ghost/phase outline
            ctx.lineWidth=1.5;
            ctx.setLineDash([3,3]);
            ctx.beginPath();ctx.arc(0,0,s*.45,0,6.28);ctx.stroke();
            ctx.setLineDash([]);
            ctx.globalAlpha=0.3;
            ctx.beginPath();ctx.arc(s*.1,0,s*.35,0,6.28);ctx.fill();
            ctx.globalAlpha=1;
            ctx.beginPath();ctx.arc(-s*.1,0,s*.15,0,6.28);ctx.fill();
            break;
        case 'autoNav': // compass arrow
            ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(0,-s*.6);ctx.lineTo(s*.2,s*.1);ctx.lineTo(0,-s*.1);ctx.lineTo(-s*.2,s*.1);ctx.closePath();ctx.fill();
            ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.moveTo(0,s*.6);ctx.lineTo(s*.2,-s*.1);ctx.lineTo(0,s*.1);ctx.lineTo(-s*.2,-s*.1);ctx.closePath();ctx.fill();
            ctx.globalAlpha=1;
            ctx.beginPath();ctx.arc(0,0,s*.08,0,6.28);ctx.fill();
            break;
        // === ECONOMY ===
        case 'dataDup': // x2 with sparkles
            ctx.font=`bold ${s*.65}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText('x2',0,s*.05);
            ctx.lineWidth=1;
            for(let i=0;i<4;i++){const a=i*1.571+.785;const r2=s*.6;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*r2-s*.06,Math.sin(a)*r2);
                ctx.lineTo(Math.cos(a)*r2+s*.06,Math.sin(a)*r2);ctx.stroke();
                ctx.beginPath();ctx.moveTo(Math.cos(a)*r2,Math.sin(a)*r2-s*.06);
                ctx.lineTo(Math.cos(a)*r2,Math.sin(a)*r2+s*.06);ctx.stroke();}
            break;
        case 'magnetPlus': // strong magnet with field lines
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,-s*.1,s*.4,Math.PI,0);ctx.stroke();
            ctx.beginPath();ctx.moveTo(-s*.4,-s*.1);ctx.lineTo(-s*.4,s*.35);ctx.stroke();
            ctx.beginPath();ctx.moveTo(s*.4,-s*.1);ctx.lineTo(s*.4,s*.35);ctx.stroke();
            ctx.fillRect(-s*.5,s*.25,s*.25,s*.15);ctx.fillRect(s*.25,s*.25,s*.25,s*.15);
            // field lines
            ctx.lineWidth=1;ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.arc(0,-s*.1,s*.6,Math.PI+.3,-0.3);ctx.stroke();
            ctx.beginPath();ctx.arc(0,-s*.1,s*.75,Math.PI+.5,-0.5);ctx.stroke();
            ctx.globalAlpha=1;
            break;
        case 'cryptoMiner': // coin with dollar
            ctx.lineWidth=2;
            ctx.beginPath();ctx.arc(0,0,s*.5,0,6.28);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,s*.4,0,6.28);ctx.stroke();
            ctx.font=`bold ${s*.55}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText('$',0,s*.05);
            break;
        // === HIGH TIER ===
        case 'eldritchProto': // eldritch eye
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(-s*.7,0);ctx.quadraticCurveTo(0,-s*.6,s*.7,0);
            ctx.quadraticCurveTo(0,s*.6,-s*.7,0);ctx.stroke();
            ctx.beginPath();ctx.arc(0,0,s*.2,0,6.28);ctx.fill();
            ctx.fillStyle='#000';ctx.beginPath();ctx.arc(0,0,s*.08,0,6.28);ctx.fill();ctx.fillStyle=c;
            // tentacle lines
            ctx.lineWidth=1;ctx.globalAlpha=0.4;
            for(let i=0;i<3;i++){const a=-1+i*1;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.65,Math.sin(a)*s*.65);
                ctx.quadraticCurveTo(Math.cos(a+.3)*s*.85,Math.sin(a+.3)*s*.85,Math.cos(a+.5)*s*.7,Math.sin(a+.5)*s*.7);ctx.stroke();}
            ctx.globalAlpha=1;
            break;
        case 'sysOverclockMax': // exploding exclamation marks
            ctx.lineWidth=2.5;
            ctx.font=`bold ${s*.7}px monospace`;ctx.textAlign='center';ctx.textBaseline='middle';
            ctx.fillText('!!',0,0);
            // explosion rays
            ctx.lineWidth=1.5;
            for(let i=0;i<6;i++){const a=i*1.047;
                ctx.beginPath();ctx.moveTo(Math.cos(a)*s*.45,Math.sin(a)*s*.45);
                ctx.lineTo(Math.cos(a)*s*.7,Math.sin(a)*s*.7);ctx.stroke();}
            break;
        case 'voidLink': // connected nodes
            ctx.lineWidth=1.5;
            ctx.beginPath();ctx.moveTo(-s*.4,0);ctx.lineTo(s*.4,0);ctx.stroke();
            ctx.beginPath();ctx.arc(-s*.4,0,s*.15,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(s*.4,0,s*.15,0,6.28);ctx.fill();
            // link pulse
            ctx.globalAlpha=0.4;
            ctx.beginPath();ctx.arc(-s*.4,0,s*.25,0,6.28);ctx.stroke();
            ctx.beginPath();ctx.arc(s*.4,0,s*.25,0,6.28);ctx.stroke();
            ctx.globalAlpha=1;
            // arrow
            ctx.beginPath();ctx.moveTo(-s*.1,-s*.06);ctx.lineTo(s*.1,0);ctx.lineTo(-s*.1,s*.06);ctx.closePath();ctx.fill();
            break;
        case 'polyEngine': // morphing shapes
            ctx.lineWidth=1.5;
            // circle
            ctx.beginPath();ctx.arc(-s*.3,-s*.2,s*.2,0,6.28);ctx.stroke();
            // square
            ctx.strokeRect(s*.1,-s*.4,s*.35,s*.35);
            // triangle
            ctx.beginPath();ctx.moveTo(-s*.1,s*.5);ctx.lineTo(s*.15,s*.15);ctx.lineTo(s*.4,s*.5);ctx.closePath();ctx.stroke();
            // question mark center
            ctx.beginPath();ctx.arc(0,0,s*.06,0,6.28);ctx.fill();
            break;
    }
    ctx.restore();
}
