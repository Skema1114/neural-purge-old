// ============================================================
// NEURAL PURGE - save.js
// Sistema de save, estado do jogo, variaveis de modo infinito, musica
// ============================================================

// === SAVE/LOAD ===
const SAVE_KEY = 'np_save_v2';
let save;

// === GRAPHICS QUALITY ===
// 0=minimo, 1=baixo, 2=medio, 3=alto
let gfxQuality=parseInt(localStorage.getItem('np_gfx')||'3');
const GFX_LABELS=['MINIMO','BAIXO','MEDIO','ALTO'];
const GFX_COLORS=['#ff2222','#ff6644','#ffaa44','#44ff88'];
function gfxParticleMult(){return[0,0.2,0.6,1][gfxQuality];}
function gfxHasGlow(){return gfxQuality>=2;}
function gfxHasChromatic(){return gfxQuality>=3;}
function gfxHasDissolve(){return gfxQuality>=3;}
function gfxHasAmbient(){return gfxQuality>=2;}
function gfxMaxParticles(){return[0,40,150,400][gfxQuality];}
function setGfxQuality(q){gfxQuality=clamp(q,0,3);localStorage.setItem('np_gfx',String(gfxQuality));}
function defaultSave() {
    return {
        coins:0, skin:'default', unlockedSkins:['default'],
        inventory:[], equipped:{cpu:null,gpu:null,ram:null,cooler:null,ssd:null,firewall:null,psu:null},
        permUpgrades:{}, achievements:[],
        dailyStreak:0, lastDaily:null, dailyCollected:false,
        worldProgress:[{unlocked:true,best:0},{unlocked:false,best:0},{unlocked:false,best:0},{unlocked:false,best:0},{unlocked:false,best:0},{unlocked:false,best:0},{unlocked:false,best:0},{unlocked:false,best:0}],
        selectedWorld:0,
        stats:{totalKills:0,totalRuns:0,bestWave:0,bestScore:0,bestCombo:0,bossKills:0,totalCoins:0,totalTime:0,perfectWaves:0,itemsFound:0,bestInfTime:0,bestLevel:0,perfectBossKills:0,achieveOpens:0,rapidClicks:0,fastDeaths:0},
        killsByType:{}, // {melee:5, ranged:12, ...} tracks kills per enemy type
        deathsByType:{}, // {melee:2, bomber:3, ...} tracks deaths caused by each type
        powerupsPicked:{}, // {damage:5, speed:3, ...} tracks powerup picks
        eventsTriggered:{}, // {data_rain:2, gold_rush:1, ...} tracks event occurrences
    };
}
function loadSave() {
    try { const d=JSON.parse(localStorage.getItem(SAVE_KEY)); save=d?{...defaultSave(),...d}:defaultSave(); }
    catch(e) { save=defaultSave(); }
    if (!save.stats) save.stats=defaultSave().stats;
    if (!save.permUpgrades) save.permUpgrades={};
    if (!save.inventory) save.inventory=[];
    if (!save.equipped) save.equipped=defaultSave().equipped;
    if (!save.worldProgress||save.worldProgress.length<8) save.worldProgress=defaultSave().worldProgress;
    if (save.selectedWorld===undefined) save.selectedWorld=0;
    if(!save.killsByType)save.killsByType={};
    if(!save.deathsByType)save.deathsByType={};
    if(!save.powerupsPicked)save.powerupsPicked={};
    if(!save.eventsTriggered)save.eventsTriggered={};
    if(!save.stats.bestLevel)save.stats.bestLevel=0;
    if(!save.stats.perfectBossKills)save.stats.perfectBossKills=0;
    if(!save.stats.achieveOpens)save.stats.achieveOpens=0;
    if(!save.stats.rapidClicks)save.stats.rapidClicks=0;
    if(!save.stats.fastDeaths)save.stats.fastDeaths=0;
    // Migrate old equipment format (add effect field)
    function _migrateEq(item){
        if(item&&!item.effect&&EQUIP_EFFECTS){
            const ri=RARITIES.indexOf(item.rarity)||0;
            item.tier=ri;
            const def=EQUIP_EFFECTS[item.slot]?.[ri];
            if(def)item.effect={type:def.type,label:def.label,params:{...def.params}};
        }
        return item;
    }
    if(save.inventory)save.inventory=save.inventory.map(_migrateEq);
    for(const sl of ['cpu','gpu','ram','cooler','ssd','firewall','psu']){
        if(save.equipped[sl])_migrateEq(save.equipped[sl]);
    }
}
function writeSave() { try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(e){} }
loadSave();
let _achieveSet=new Set(save.achievements);
function hasAchieve(id){return _achieveSet.has(id);}

// === GAME STATE ===
let state = 'menu';
let _stateChangeTime = 0; // timestamp da ultima mudanca de state
// states: menu, playing, waveIntro, powerup, gameover, inventory, shop, profile, achievements, dailyReward, lootPopup, paused, worldSelect
let pauseSubState = 'main'; // 'main', 'confirmQuit'
let wave=0, score=0, kills=0, gameTime=0;
let player, enemies, projectiles, enemyBullets, coins, buffs;
let xpOrbs=[], dmgTexts=[], lootDrops=[];
let particlePool = [];
let echoQueue = []; // {timer, dir, dmg, color, pierce}
let _afkTimer=0, _noKillTimer=0, _negEventsInRow=0, _edgeTimer=0;
let _rapidLastTime=0, _rapidCount=0;
let lastAtkTime=0;
let joystick={active:false,startX:0,startY:0,dx:0,dy:0};
let arena={x:0,y:0,w:0,h:0}, camera={x:0,y:0};
let selectedPowerUps=[], playerLevel=1, playerXP=0, xpToNext=XP_PER_LVL;
let waveIntroTimer=0, glitchTimer=0, scanY=0;
let comboCount=0, comboTimer=0;
let shake={x:0,y:0,i:0};
let upgrades;
let revivesLeft=0;
let waveDamageTaken=false;
let worldDamageTaken=false; // true if player took any damage in current world run
let pendingLoot=null; // for loot popup
let lootToasts=[]; // [{name,rarity,slot,timer}]
let achievePopups=[]; // [{text,timer}]
let activeBuffs=[]; // [{id,timer,maxTimer}]
let menuTab='main'; // main,inventory,shop,profile,achievements
let shopScroll=0, invScroll=0, invSelected=null, achieveScroll=0;
let bestiaryScroll=0;
let bestiarySelected=null; // enemy info object for modal
let bestiaryModalCooldown=0;
let bestiaryTab='virus'; // 'virus','powerups','events'
let puCatalogScroll=0, evCatalogScroll=0;
let invFilter='all'; // 'all','cpu','gpu','ram','cooler','ssd','firewall','psu'
let touchStartTime=0;
let showIAPShop = false;
let showCoinShop = false;
let _showResetConfirm=false;
let upgradeSpinning=false, upgradeSpinStart=0, upgradeSpinResult=null;
let portal = null; // {x, y, phase, active, radius}

let currentWorld = 0; // index into WORLDS
let worldWave = 0; // wave within current world

// === INFINITE PURGE MODE ===
let infiniteMode = false;
let infTime = 0; // seconds survived
let infSpawnTimer = 0;
let infDiffMult = 1; // difficulty multiplier
let infBossTimer = 0;
let infMiniBossTimer = 0;
let infEventTimer = 0;
let infKills = 0;
let infBestTime = 0; // best survival time
let infPhase = 0; // visual phase (increases glitch)
const INF_MAX_ENEMIES = 80;
const INF_MAX_BULLETS = 120;
const INF_MAX_PARTICLES = 200;
const INF_SPAWN_BASE = 1200; // ms between spawns at start
const INF_ALL_TYPES = ['melee','ranged','swarm','tanker','splitter','bomber','shield','healer',
    'necro','sniper','parasite','cloaker','tele','zapper','mortar',
    'wanna','zeus','crypter','trail','stux','emotet','ryuk','trick',
    'conficker','darkcomet','flamedot','hydra','nullbyte','echo','lagworm'];
const INF_ELITE_TYPES = ['zeusabyss','reaper','fwwarden','voidspawn','glitchph'];

// === MUSIC MANAGER ===
const MusicMgr={
    current:null,
    currentTrack:'',
    _disabled:false,
    _lastTrack:'',
    tracks:{menu:'music-menu.mp3',campaign:'music-campaign.mp3',infinite:'music-infinite.mp3'},
    vol:0.3,
    play(track){
        if(this._disabled){this._lastTrack=track;return;}
        if(this.currentTrack===track&&this.current&&!this.current.paused)return;
        this.stop();
        this.current=new Audio(this.tracks[track]);
        this.current.loop=true;this.current.volume=this.vol;
        this.current.play().catch(()=>{});
        this.currentTrack=track;this._lastTrack=track;
    },
    stop(){
        if(this.current){this.current.pause();this.current.currentTime=0;this.current=null;}
        this.currentTrack='';
    },
    setVol(v){this.vol=v;if(this.current)this.current.volume=v;},
    toggle(){
        this._disabled=!this._disabled;
        if(this._disabled)this.stop();
        else if(this._lastTrack)this.play(this._lastTrack);
    }
};
// Compat wrappers
function playInfMusic(){MusicMgr.play('infinite');}
function stopInfMusic(){MusicMgr.play('menu');}
