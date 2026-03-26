// ============================================================
// NEURAL PURGE - enemies.js
// Criacao, spawn, e renderizacao de inimigos
// ============================================================

// === ENEMIES ===
function createEnemy(type,x,y){
    const base={x,y,radius:ENEMY_RADIUS,type,kb:0,kbX:0,kbY:0,flash:0,
        phase:rF(0,6.28),tentPhase:rF(0,6.28),blink:200+rF(0,300),blinking:false,spawnAnim:1};
    const s = 1 + wave*0.06; // scaling
    switch(type){
        case 'melee':return{...base,hp:3+Math.floor(wave*0.6),maxHp:3+Math.floor(wave*0.6),speed:1.5+wave*0.05,damage:25,tentacles:4+rI(0,2),
            shootTimer:0,shootCD:Math.max(1800,3000-wave*60)};
        case 'ranged':return{...base,hp:2+Math.floor(wave*0.4),maxHp:2+Math.floor(wave*0.4),speed:1.0+wave*0.04,damage:25,shootTimer:0,shootCD:Math.max(1200,2200-wave*55),spores:3+rI(0,2)};
        case 'tanker':return{...base,hp:6+Math.floor(wave*0.8),maxHp:6+Math.floor(wave*0.8),speed:0.8+wave*0.03,damage:40,radius:24,tentacles:5};
        case 'swarm':return{...base,hp:1,maxHp:1,speed:1.5+wave*0.03,damage:15,radius:10,tentacles:2};
        case 'tele':return{...base,hp:2+Math.floor(wave*0.3),maxHp:2+Math.floor(wave*0.3),speed:1.0,damage:15,shootTimer:0,shootCD:Math.max(1500,2500-wave*50),teleTimer:0,teleCD:3000+rF(0,2000)};
        case 'boss':return{...base,hp:50+wave*12,maxHp:50+wave*12,speed:1.0+wave*0.02,damage:30,radius:38,
            shootTimer:0,shootCD:1400,isBoss:true,tentacles:8+rI(0,3),eyes:5+rI(0,3),atkPattern:0};
        case 'splitter':{
            const e={...base,hp:3+Math.floor(wave*0.5),speed:1.2+wave*0.05,damage:15,radius:20,eyes:4,splitOnDeath:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(12,18),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'shield':{
            const e={...base,hp:2+Math.floor(wave*0.5),speed:0.8+wave*0.03,damage:15,radius:18,eyes:2,shieldHp:3+Math.floor(wave*0.3),shieldRegen:0};
            e.maxHp=e.hp;e.shieldMax=e.shieldHp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,15),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'healer':{
            const e={...base,hp:2+Math.floor(wave*0.4),speed:1.0+wave*0.04,damage:8,radius:16,eyes:3,healTimer:0,healCD:3000};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<6;t2++)e.tentacles.push({len:rF(14,22),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
        case 'bomber':{
            const e={...base,hp:1+Math.floor(wave*0.2),speed:2.0+wave*0.08,damage:50,radius:15,eyes:1,fuseTimer:0,fusing:false};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<2;t2++)e.tentacles.push({len:rF(8,12),phase:rF(0,6.28),spd:rF(.02,.04)});
            return e;}
        case 'necro':{
            const e={...base,hp:4+Math.floor(wave*0.6),speed:0.7+wave*0.03,damage:15,radius:22,eyes:5,summonTimer:0,summonCD:5000};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<7;t2++)e.tentacles.push({len:rF(16,25),phase:rF(0,6.28),spd:rF(.006,.015)});
            return e;}
        case 'sniper':{
            const e={...base,hp:1+Math.floor(wave*0.3),speed:0.5+wave*0.02,damage:30,radius:16,eyes:1,shootTimer:0,shootCD:3000-Math.min(wave*30,1500)};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.01,.02)});
            return e;}
        case 'parasite':{
            const e={...base,hp:2+Math.floor(wave*0.4),speed:1.5+wave*0.06,damage:8,radius:14,eyes:2};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<6;t2++)e.tentacles.push({len:rF(12,20),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'cloaker':{
            const e={...base,hp:2+Math.floor(wave*0.4),speed:1.3+wave*0.05,damage:25,radius:16,eyes:1,cloakTimer:0,cloakCD:3000,visible:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,15),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'zapper':{
            const e={...base,hp:2+Math.floor(wave*0.4),speed:0.9+wave*0.03,damage:30,radius:17,eyes:3,
                zapTimer:0,zapCD:Math.max(1500,2800-wave*50),zapRange:130+wave*3};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.015,.035)});
            return e;}
        case 'mortar':{
            const e={...base,hp:3+Math.floor(wave*0.5),speed:0.6+wave*0.02,damage:30,radius:20,eyes:2,
                mortarTimer:0,mortarCD:Math.max(2000,3500-wave*50)};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(12,18),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
        // --- NEW COMMONS ---
        case 'wanna':{
            const e={...base,hp:1,maxHp:1,speed:1.6+wave*0.03,damage:12,radius:8,eyes:1};
            e.tentacles=[];for(let t2=0;t2<2;t2++)e.tentacles.push({len:rF(5,8),phase:rF(0,6.28),spd:rF(.02,.04)});
            return e;}
        case 'zeus':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.2+wave*0.03,damage:15,radius:15,eyes:2,
                shootTimer:0,shootCD:Math.max(1000,1800-wave*40)};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.01,.025)});
            return e;}
        case 'crypter':{
            const e={...base,hp:3+Math.floor(wave*0.4),speed:1.0+wave*0.03,damage:12,radius:18,eyes:2,splitOnDeath:true,splitCount:2};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
        case 'trail':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.6+wave*0.04,damage:15,radius:14,eyes:1,trailTimer:0};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.015,.03)});
            return e;}
        case 'stux':{
            const e={...base,hp:6+Math.floor(wave*0.7),speed:0.7+wave*0.02,damage:20,radius:22,eyes:2,frontArmor:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.005,.015)});
            return e;}
        case 'emotet':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.1+wave*0.03,damage:15,radius:15,eyes:2,
                shootTimer:0,shootCD:Math.max(800,1500-wave*35),burstCount:3};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.01,.025)});
            return e;}
        case 'ryuk':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.5+wave*0.03,damage:25,radius:13,eyes:1};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<2;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.02,.04)});
            return e;}
        case 'trick':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.3+wave*0.04,damage:15,radius:15,eyes:1,
                cloakTimer:0,cloakCD:2500,visible:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'conficker':{
            const e={...base,hp:1+Math.floor(wave*0.2),speed:1.4+wave*0.04,damage:12,radius:10,eyes:1};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<2;t2++)e.tentacles.push({len:rF(6,10),phase:rF(0,6.28),spd:rF(.015,.03)});
            return e;}
        case 'darkcomet':{
            const e={...base,hp:3+Math.floor(wave*0.4),speed:0.8+wave*0.03,damage:15,radius:16,eyes:3,
                shootTimer:0,shootCD:Math.max(1500,2500-wave*45)};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
        case 'flamedot':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.2+wave*0.03,damage:8,radius:14,eyes:2,dotTimer:0};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.01,.025)});
            return e;}
        case 'hydra':{
            const e={...base,hp:3+Math.floor(wave*0.4),speed:0.9+wave*0.03,damage:12,radius:18,eyes:3,duplicateTimer:0,duplicateCD:8000};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<5;t2++)e.tentacles.push({len:rF(12,20),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
        case 'nullbyte':{
            const e={...base,hp:1+Math.floor(wave*0.2),speed:1.8+wave*0.06,damage:30,radius:13,eyes:1,fuseTimer:0,fusing:false,explodeOnDeath:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<2;t2++)e.tentacles.push({len:rF(6,10),phase:rF(0,6.28),spd:rF(.02,.04)});
            return e;}
        case 'echo':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.4+wave*0.04,damage:15,radius:14,eyes:2,echoTimer:0};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(8,14),phase:rF(0,6.28),spd:rF(.01,.03)});
            return e;}
        case 'lagworm':{
            const e={...base,hp:2+Math.floor(wave*0.3),speed:1.0+wave*0.03,damage:8,radius:16,eyes:2,slowAura:true};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.006,.015)});
            return e;}
        // --- NEW ELITES ---
        case 'zeusabyss':{
            const e={...base,hp:12+Math.floor(wave*1.5),speed:1.0+wave*0.02,damage:30,radius:24,eyes:4,isMiniBoss:false,
                shootTimer:0,shootCD:Math.max(1200,2000-wave*30),teleTimer:0,teleCD:4000};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<5;t2++)e.tentacles.push({len:rF(14,22),phase:rF(0,6.28),spd:rF(.01,.025)});
            return e;}
        case 'reaper':{
            const e={...base,hp:8+Math.floor(wave*1.0),speed:2.0+wave*0.04,damage:55,radius:18,eyes:2,
                dashTimer:0,dashCD:3000,dashing:false,dashVx:0,dashVy:0};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,18),phase:rF(0,6.28),spd:rF(.02,.04)});
            return e;}
        case 'fwwarden':{
            const e={...base,hp:15+Math.floor(wave*2),speed:0.6+wave*0.02,damage:30,radius:26,eyes:2,
                shieldHp:8+Math.floor(wave*0.5),shieldRegen:0};
            e.maxHp=e.hp;e.shieldMax=e.shieldHp;e.tentacles=[];for(let t2=0;t2<4;t2++)e.tentacles.push({len:rF(14,22),phase:rF(0,6.28),spd:rF(.005,.015)});
            return e;}
        case 'voidspawn':{
            const e={...base,hp:10+Math.floor(wave*1.2),speed:0.7+wave*0.02,damage:15,radius:22,eyes:5,
                summonTimer:0,summonCD:5000};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<7;t2++)e.tentacles.push({len:rF(16,26),phase:rF(0,6.28),spd:rF(.006,.015)});
            return e;}
        case 'glitchph':{
            const e={...base,hp:8+Math.floor(wave*1.0),speed:1.3+wave*0.03,damage:30,radius:18,eyes:1,
                cloakTimer:0,cloakCD:2000,visible:true,
                shootTimer:0,shootCD:Math.max(1200,2000-wave*30)};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<3;t2++)e.tentacles.push({len:rF(10,16),phase:rF(0,6.28),spd:rF(.015,.03)});
            return e;}
        case 'miniboss':{
            const e={...base,hp:15+Math.floor(wave*3),speed:1.1+wave*0.02,damage:30,radius:30,isBoss:false,isMiniBoss:true,eyes:4,shootTimer:0,shootCD:2000-Math.min(wave*20,1000),atkPattern:0};
            e.maxHp=e.hp;e.tentacles=[];for(let t2=0;t2<6;t2++)e.tentacles.push({len:rF(18,28),phase:rF(0,6.28),spd:rF(.008,.02)});
            return e;}
    }
}

// === ENEMY SPAWNING ===
function _getFirepowerMult(){
    // Scale enemy HP based on player's offensive power (more shots = tougher enemies)
    const shots=1+(upgrades.multishot||0)+(upgrades.diagonal?2:0)+(upgrades.rear?1:0);
    const dmgBoost=1+(upgrades.damage||0)*0.15;
    const raw=shots*dmgBoost;
    return Math.max(1,1+(raw-1)*0.4); // 40% of firepower increase converts to enemy HP
}
function spawnEnemies(){
    enemies=[];enemyBullets=[];
    const world=WORLDS[currentWorld];
    if(!world) return;
    const fpMult=_getFirepowerMult();
    const scale=world.enemyScale;
    const maxE=world.maxEnemies;
    const design=world.waveDesign;
    const isBossWave=worldWave===world.waves; // boss on LAST wave only
    const isMiniBoss=world.miniBossWave&&(Array.isArray(world.miniBossWave)?world.miniBossWave.includes(worldWave):worldWave===world.miniBossWave);
    const isHordeWave=design.hordeWave&&(Array.isArray(design.hordeWave)?design.hordeWave.includes(worldWave):worldWave===design.hordeWave);

    // Wave progression: early (1-33%), mid (34-66%), late (67-100%)
    const prog=worldWave/world.waves;
    let pool;
    if(prog<=0.33) pool=design.early;
    else if(prog<=0.66) pool=design.mid;
    else pool=design.late;

    // Enemy count scales with wave progress
    let count=Math.min(Math.floor(6+worldWave*2.2+(currentWorld*3)),maxE);
    if(isHordeWave) count=Math.min(Math.floor(count*1.8),maxE);

    // Boss wave: boss + support enemies
    if(isBossWave){
        const bx=arena.w/2+rF(-80,80),by=arena.h/2+rF(-80,80);
        const boss=createEnemy('boss',bx,by);
        // Scale boss by world
        boss.hp=Math.floor((30+worldWave*4+currentWorld*15)*scale*fpMult);boss.maxHp=boss.hp;
        boss.damage=Math.min(30+currentWorld*5,65); // cap at 65 (never one-shot base 100 HP)
        boss.speed=0.8+currentWorld*0.08+worldWave*0.01;
        boss.radius=35+currentWorld*3;
        boss.bossId=world.bossType;
        enemies.push(boss);
        if(player&&player.hp<=10){save.stats._bossLowHp=(save.stats._bossLowHp||0)+1;writeSave();}
        // Boss support: add some regular enemies
        count=Math.floor(count*0.4);
    }

    // Mini-boss
    if(isMiniBoss&&!isBossWave){
        const mx=rF(150,arena.w-150),my=rF(150,arena.h-150);
        const mb=createEnemy('miniboss',mx,my);
        mb.hp=Math.ceil(mb.hp*scale*1.2*fpMult);mb.maxHp=mb.hp;
        mb.damage=Math.min(Math.ceil(mb.damage*scale),65);
        enemies.push(mb);
        count=Math.max(count-3,2);
    }

    // Spawn regular enemies
    for(let i=0;i<count;i++){
        let sx=rF(80,arena.w-80),sy=rF(80,arena.h-80);
        // Avoid spawning on player
        let tries=0;
        while(dist(sx,sy,player.x,player.y)<220&&tries<10){sx=rF(80,arena.w-80);sy=rF(80,arena.h-80);tries++;}
        if(tries>=10)continue;

        const type=pool[Math.floor(Math.random()*pool.length)];
        if(type==='swarm'){
            const groupSize=3+rI(0,3)+(isHordeWave?rI(1,3):0);
            for(let s=0;s<groupSize;s++){
                const e=createEnemy('swarm',sx+rF(-25,25),sy+rF(-25,25));
                e.hp=Math.ceil(e.hp*scale*fpMult);e.speed*=(1+scale*0.08);
                enemies.push(e);
            }
        }else{
            const e=createEnemy(type,sx,sy);
            e.hp=Math.ceil(e.hp*scale*fpMult);e.maxHp=e.hp;
            e.speed*=(1+scale*0.04);
            e.damage=Math.min(Math.ceil(e.damage*scale),65); // scale directly, cap at 65
            enemies.push(e);
        }
    }
}

// --- Enemies ---
function drawEnemies(t){
    const lodThreshold=gfxQuality<=1?0:gfxQuality===2?40:60;
    const manyEnemies=gfxQuality<=1||(infiniteMode&&enemies.length>lodThreshold);
    // Ground glow pass (skip when many enemies or low gfx)
    if(!manyEnemies&&gfxHasGlow()){
        for(const e of enemies){
            if(e.spawnAnim>0.5)continue;
            if(e.x<camera.x-60||e.x>camera.x+W+60||e.y<camera.y-60||e.y>camera.y+H+60)continue;
            const gm=glowMap[e.type]||C.bossGlow;
            const gr=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,e.radius*2);
            gr.addColorStop(0,gm+'18');gr.addColorStop(1,'transparent');
            ctx.fillStyle=gr;ctx.fillRect(e.x-e.radius*2,e.y-e.radius*2,e.radius*4,e.radius*4);
        }
    }
    // Draw enemies visible on screen — distance-based LOD
    for(const e of enemies){
        if(e.x<camera.x-60||e.x>camera.x+W+60||e.y<camera.y-60||e.y>camera.y+H+60)continue;
        // LOD: far enemies get simple rendering, near enemies keep detail
        const distToPlayer=player?dist(e.x,e.y,player.x,player.y):0;
        const farAway=manyEnemies&&distToPlayer>W*0.45;
        drawEnemy(e,t,farAway||gfxQuality<=1);
    }
}
// Enemy color maps (shared)
const bodyMap={melee:C.meleeBody,ranged:C.rangedBody,tanker:C.tankerBody,swarm:C.swarmBody,tele:C.teleBody,boss:C.bossBody,
    splitter:C.splitterBody,shield:C.shieldBody,healer:C.healerBody,bomber:C.bomberBody,necro:C.necroBody,
    sniper:C.sniperBody,parasite:C.parasiteBody,cloaker:C.cloakerBody,miniboss:C.miniBossBody,
    zapper:C.zapperBody,mortar:C.mortarBody,
    wanna:C.wannaBody,zeus:C.zeusBody,crypter:C.crypterBody,trail:C.trailBody,stux:C.stuxBody,
    emotet:C.emotetBody,ryuk:C.ryukBody,trick:C.trickBody,conficker:C.confickerBody,
    darkcomet:C.darkCometBody,flamedot:C.flameDotBody,hydra:C.hydraBody,nullbyte:C.nullByteBody,
    echo:C.echoBody,lagworm:C.lagBody,zeusabyss:C.zeusAbyssBody,reaper:C.reaperBody,
    fwwarden:C.wardenBody,voidspawn:C.voidSpawnBody,glitchph:C.glitchPhBody};
// Enemy display names
const enemyNames={
    melee:'Trojan.Crawler',ranged:'Spyware.Spore',tanker:'Bloatware.Tank',swarm:'Adware.Swarm',
    tele:'Glitch.Phase',splitter:'Worm.Fork',shield:'Crypto.Guard',healer:'Restore.Bak',
    bomber:'Payload.Boom',necro:'Necro.Spawn',sniper:'Longshot.Sys',parasite:'Hook.Leech',
    cloaker:'Stealth.Ghost',zapper:'Tesla.Surge',mortar:'Artillery.Lob',
    wanna:'WannaShade',zeus:'Zeus.Bit',crypter:'Crypter-Larva',trail:'Mirai.Trace',
    stux:'StuxFragment',emotet:'Emotet.Pulse',ryuk:'Ryuk.Spark',trick:'TrickShade',
    conficker:'Conficker.Node',darkcomet:'DarkComet',flamedot:'Flame.Dot',hydra:'Hydra.Packet',
    nullbyte:'NullByte',echo:'EchoBug',lagworm:'LagWorm',
    zeusabyss:'Zeus.Abyss',reaper:'CryptoReaper',fwwarden:'FW.Warden',voidspawn:'VoidSpawner',glitchph:'GlitchPhantom',
    miniboss:'Elite.Sentinel',boss:'Root.Overlord'
};
const glowMap={melee:C.meleeGlow,ranged:C.rangedGlow,tanker:C.tankerGlow,swarm:C.swarmGlow,tele:C.teleGlow,boss:C.bossGlow,
    splitter:C.splitterGlow,shield:C.shieldGlow,healer:C.healerGlow,bomber:C.bomberGlow,necro:C.necroGlow,
    sniper:C.sniperGlow,parasite:C.parasiteGlow,cloaker:C.cloakerGlow,miniboss:C.miniBossGlow,
    zapper:C.zapperGlow,mortar:C.mortarGlow,
    wanna:C.wannaGlow,zeus:C.zeusGlow,crypter:C.crypterGlow,trail:C.trailGlow,stux:C.stuxGlow,
    emotet:C.emotetGlow,ryuk:C.ryukGlow,trick:C.trickGlow,conficker:C.confickerGlow,
    darkcomet:C.darkCometGlow,flamedot:C.flameDotGlow,hydra:C.hydraGlow,nullbyte:C.nullByteGlow,
    echo:C.echoGlow,lagworm:C.lagGlow,zeusabyss:C.zeusAbyssGlow,reaper:C.reaperGlow,
    fwwarden:C.wardenGlow,voidspawn:C.voidSpawnGlow,glitchph:C.glitchPhGlow};

function drawEnemy(e,t,loDetail){
    const scale=1-e.spawnAnim;if(scale<.05)return;
    const hitScale = e.flash > 0 ? 1 + e.flash * 0.015 : 1;
    ctx.save();ctx.translate(e.x,e.y);ctx.scale(scale*hitScale,scale*hitScale);

    // LOW DETAIL MODE: simple colored circle, no tentacles/effects
    if(loDetail&&!e.isBoss&&!e.isMiniBoss){
        const bc2=bodyMap[e.type]||C.meleeBody;
        ctx.fillStyle=e.flash>0?'#fff':bc2;
        if(gfxQuality===0){
            // Ultra low: rectangle instead of arc
            const s=e.radius*0.7;ctx.fillRect(-s,-s,s*2,s*2);
            ctx.fillStyle=C.eye;ctx.fillRect(-2,-e.radius*0.2,4,4);
        }else{
            ctx.beginPath();ctx.arc(0,0,e.radius*0.85,0,6.28);ctx.fill();
            ctx.fillStyle=C.eye;ctx.beginPath();ctx.arc(0,-e.radius*0.1,e.radius*0.15,0,6.28);ctx.fill();
        }
        ctx.restore();
        if(e.hp<e.maxHp){const bw=e.radius*2,bh=3,bx=e.x-bw/2,by=e.y-e.radius-6;
            ctx.fillStyle=C.hpBg;ctx.fillRect(bx,by,bw,bh);
            ctx.fillStyle=C.eye;ctx.fillRect(bx,by,bw*(e.hp/e.maxHp),bh);}
        return;
    }
    const r=e.radius;
    const body=e.flash>0?'#fff':(bodyMap[e.type]||C.bossBody);
    const glow=glowMap[e.type]||C.bossGlow;
    const tentColMap={ranged:C.tentGreen,tele:'#1560aa',healer:'#22aa66',necro:'#440066',parasite:'#446622',
        bomber:'#cc2200',shield:'#3366aa',cloaker:'#333355',splitter:'#996633',sniper:'#888844',
        zapper:'#2288cc',mortar:'#aa5522',
        wanna:'#ff9f1c',zeus:'#9d4edd',crypter:'#38b000',trail:'#00d4ff',stux:'#6c757d',
        emotet:'#e63946',ryuk:'#ff006e',trick:'#555577',conficker:'#7b2d8e',
        darkcomet:'#4a4e69',flamedot:'#ff4500',hydra:'#2d6a4f',nullbyte:'#d00000',
        echo:'#0077b6',lagworm:'#606060',zeusabyss:'#7209b7',reaper:'#ff006e',
        fwwarden:'#0466c8',voidspawn:'#5a189a',glitchph:'#333366'};
    const tentCol=e.flash>0?'#fff':(tentColMap[e.type]||C.tentacle);

    // Tentacles
    const tentReduced={sniper:2,bomber:2,shield:2,cloaker:2,zapper:3,mortar:2,
wanna:1,zeus:2,ryuk:1,conficker:1,nullbyte:1,echo:2};
    const tc=tentReduced[e.type]||(Array.isArray(e.tentacles)?e.tentacles.length:(e.tentacles||3));ctx.lineCap='round';
    for(let i=0;i<tc;i++){
        const a=(6.28/tc)*i+e.tentPhase*.4;const len=r*(e.isBoss?2:1.5);
        const s1=a+Math.sin(e.tentPhase+i*1.7)*.7;const s2=s1+Math.sin(e.tentPhase*1.2+i*2.3)*.5;
        ctx.strokeStyle=tentCol;ctx.lineWidth=e.isBoss?4.5:e.type==='swarm'?1.5:3;
        ctx.beginPath();ctx.moveTo(Math.cos(a)*r*.5,Math.sin(a)*r*.5);
        ctx.quadraticCurveTo(Math.cos(s1)*len*.65,Math.sin(s1)*len*.65,Math.cos(s2)*len,Math.sin(s2)*len);ctx.stroke();
        ctx.fillStyle=e.flash>0?'#fff':C.eye;ctx.beginPath();ctx.arc(Math.cos(s2)*len,Math.sin(s2)*len,e.isBoss?3:1.5,0,6.28);ctx.fill();
    }

    // Corruption aura particles (drifting off body)
    if(!e.type.includes('swarm')){
        const auraCount=e.isBoss?4:2;
        for(let i=0;i<auraCount;i++){
            const aa=t*0.001+i*2.1+e.phase;const ar2=r*(1.2+Math.sin(aa*2)*0.3);
            ctx.globalAlpha=0.12+Math.sin(aa*3)*0.06;
            ctx.fillStyle=glow;
            ctx.fillRect(Math.cos(aa)*ar2-1,Math.sin(aa)*ar2-1,2+Math.random(),2);
        }
        ctx.globalAlpha=1;
    }

    // === TYPE-SPECIFIC BODY SHAPES ===
    const bodyGlow=e.flash>0?20:e.isBoss?16:10;
    ctx.shadowColor=e.flash>0?'#fff':glow;ctx.shadowBlur=gfxQuality>0?bodyGlow:0;ctx.fillStyle=body;

    if(e.type==='swarm'||e.type==='wanna'||e.type==='conficker'){
        // Rotating triangle with pulsing core
        ctx.beginPath();const sa=e.phase*3;
        for(let i=0;i<3;i++){const a=sa+i*2.094;ctx.lineTo(Math.cos(a)*r*(0.85+Math.sin(e.phase*4+i)*0.1),Math.sin(a)*r*(0.85+Math.sin(e.phase*4+i)*0.1));}
        ctx.closePath();ctx.fill();
        ctx.fillStyle=glow+'30';ctx.beginPath();ctx.arc(0,0,r*0.3,0,6.28);ctx.fill();
    } else if(e.type==='tanker'||e.type==='stux'){
        // Heavy hexagon with rotating armor plates
        ctx.beginPath();for(let i=0;i<6;i++){const a=(6.28/6)*i+0.524;const rr=r*(0.95+Math.sin(e.phase*0.5+i)*0.03);
            i===0?ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr):ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        ctx.strokeStyle=glow+'50';ctx.lineWidth=2.5;ctx.stroke();
        // Rotating armor arcs
        ctx.strokeStyle=glow+'25';ctx.lineWidth=2;
        for(let i=0;i<3;i++){const a=(6.28/3)*i+e.phase*0.15;
            ctx.beginPath();ctx.arc(0,0,r*0.75,a-0.5,a+0.5);ctx.stroke();}
        // Inner core
        ctx.fillStyle=glow+'15';ctx.beginPath();ctx.arc(0,0,r*0.4,0,6.28);ctx.fill();
    } else if(e.type==='splitter'||e.type==='crypter'){
        // Two-lobed blob with pulsing split line
        ctx.beginPath();
        for(let i=0;i<16;i++){const a=(6.28/16)*i;
            const pinch=1-Math.abs(Math.sin(a))*(0.2+Math.sin(e.phase*2)*0.08);
            const rr=r*(0.8+Math.sin(e.phase*2+i*.8)*.1)*pinch;
            i===0?ctx.moveTo(Math.cos(a)*rr,Math.sin(a)*rr):ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Animated split line
        const splitGlow=0.3+Math.sin(e.phase*3)*0.2;
        ctx.strokeStyle=glow+Math.round(splitGlow*99+20).toString(16);ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(0,-r*0.65);ctx.lineTo(0,r*0.65);ctx.stroke();
    } else if(e.type==='shield'||e.type==='fwwarden'){
        // Diamond crystal with facet lines and inner shimmer
        const sr2=r*(0.92+Math.sin(e.phase)*0.05);
        ctx.beginPath();ctx.moveTo(0,-sr2*1.1);ctx.lineTo(sr2*0.85,0);ctx.lineTo(0,sr2*1.1);ctx.lineTo(-sr2*0.85,0);ctx.closePath();ctx.fill();
        // Facet reflections
        ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(-sr2*0.3,-sr2*0.35);ctx.lineTo(sr2*0.3,-sr2*0.35);ctx.stroke();
        ctx.beginPath();ctx.moveTo(-sr2*0.25,sr2*0.35);ctx.lineTo(sr2*0.25,sr2*0.35);ctx.stroke();
        // Inner shimmer
        ctx.fillStyle='rgba(255,255,255,'+(.05+Math.sin(e.phase*2)*.03)+')';
        ctx.beginPath();ctx.moveTo(0,-sr2*0.5);ctx.lineTo(sr2*0.3,0);ctx.lineTo(0,sr2*0.3);ctx.lineTo(-sr2*0.3,0);ctx.closePath();ctx.fill();
    } else if(e.type==='healer'||e.type==='echo'){
        // Soft circle with animated cross and pulse ring
        const hr=r*(0.85+Math.sin(e.phase)*0.06);
        ctx.beginPath();ctx.arc(0,0,hr,0,6.28);ctx.fill();
        // Pulse ring
        const pr2=hr+4+Math.sin(e.phase*2)*3;
        ctx.strokeStyle=glow+'20';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,pr2,0,6.28);ctx.stroke();
        // Animated cross
        ctx.strokeStyle=glow;ctx.lineWidth=2;ctx.globalAlpha=0.5+Math.sin(t*0.005)*0.2;
        const cr2=r*0.28;ctx.beginPath();ctx.moveTo(-cr2,0);ctx.lineTo(cr2,0);ctx.stroke();
        ctx.beginPath();ctx.moveTo(0,-cr2);ctx.lineTo(0,cr2);ctx.stroke();
        ctx.globalAlpha=1;
    } else if(e.type==='bomber'||e.type==='nullbyte'){
        // Spiky star with pulsing danger core
        ctx.beginPath();
        const spikes=e.type==='nullbyte'?6:8;
        for(let i=0;i<spikes*2;i++){const a=(6.28/(spikes*2))*i;
            const sp2=i%2===0?1:0.55+Math.sin(e.phase*4+i)*0.08;
            const rr=r*sp2;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Danger core pulse
        const dp=0.3+Math.sin(e.phase*3)*0.2;
        ctx.fillStyle=C.danger+Math.round(dp*80+20).toString(16);
        ctx.beginPath();ctx.arc(0,0,r*0.35,0,6.28);ctx.fill();
        if(e.fusing){ctx.fillStyle=`rgba(255,60,0,${e.fuseTimer/1500*0.4})`;ctx.beginPath();ctx.arc(0,0,r+e.fuseTimer/1500*15,0,6.28);ctx.fill();}
    } else if(e.type==='necro'||e.type==='voidspawn'){
        // Irregular skull with orbiting rune particles
        ctx.beginPath();
        for(let i=0;i<16;i++){const a=(6.28/16)*i;
            const rr=r*(0.75+Math.sin(e.phase+i*1.3)*0.18+Math.sin(e.phase*2.5+i*0.6)*0.06);
            ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Orbiting rune squares
        ctx.fillStyle=glow+'50';
        for(let i=0;i<4;i++){const a=t*0.0015+i*1.57;const or2=r*1.15;
            ctx.save();ctx.translate(Math.cos(a)*or2,Math.sin(a)*or2);ctx.rotate(a*2);
            ctx.fillRect(-2.5,-2.5,5,5);ctx.restore();}
        // Dark void center
        ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.arc(0,0,r*0.3,0,6.28);ctx.fill();
    } else if(e.type==='sniper'||e.type==='ryuk'){
        // Elongated blade pointing at player
        ctx.save();
        const aimAng=player?Math.atan2(player.y-e.y,player.x-e.x):0;
        ctx.rotate(aimAng);
        ctx.beginPath();ctx.moveTo(r*1.2,0);ctx.lineTo(0,-r*0.55);ctx.lineTo(-r*0.6,0);ctx.lineTo(0,r*0.55);ctx.closePath();ctx.fill();
        // Scope laser
        ctx.strokeStyle=glow+'40';ctx.lineWidth=1;ctx.setLineDash([3,5]);
        ctx.beginPath();ctx.moveTo(r*0.8,0);ctx.lineTo(r*2.2,0);ctx.stroke();ctx.setLineDash([]);
        ctx.fillStyle=glow+'60';ctx.beginPath();ctx.arc(r*2.2,0,2,0,6.28);ctx.fill();
        ctx.restore();
    } else if(e.type==='parasite'||e.type==='lagworm'){
        // Worm shape with segmented body
        ctx.beginPath();
        for(let i=0;i<16;i++){const a=(6.28/16)*i;
            const seg=Math.sin(a*3+e.phase*2)*0.15;
            const wave3=Math.sin(e.phase*3+i*0.5)*0.12;
            const rr=r*(0.65+seg+wave3+Math.sin(a*2)*0.2);
            ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Segment lines
        ctx.strokeStyle=glow+'25';ctx.lineWidth=1;
        for(let i=0;i<4;i++){const sa2=e.phase*0.5+i*1.57;
            ctx.beginPath();ctx.moveTo(Math.cos(sa2)*r*0.3,Math.sin(sa2)*r*0.3);
            ctx.lineTo(Math.cos(sa2)*r*0.7,Math.sin(sa2)*r*0.7);ctx.stroke();}
        if(e.type==='lagworm'){// Slow aura
            ctx.strokeStyle=glow+'15';ctx.setLineDash([2,3]);ctx.lineWidth=1;
            ctx.beginPath();ctx.arc(0,0,r*1.3,0,6.28);ctx.stroke();ctx.setLineDash([]);}
    } else if(e.type==='cloaker'||e.type==='trick'||e.type==='glitchph'){
        // Wispy ghost with flickering edges
        ctx.globalAlpha=e.visible!==false?0.85:0.25;
        ctx.beginPath();
        for(let i=0;i<12;i++){const a=(6.28/12)*i;
            const wisp=i>6?0.6+Math.sin(e.phase*3+i)*0.15:0.9+Math.sin(e.phase*2+i)*0.05;
            ctx.lineTo(Math.cos(a)*r*wisp,Math.sin(a)*r*wisp);}
        ctx.closePath();ctx.fill();
        // Shimmer flicker
        if(e.visible!==false&&Math.random()>0.7){
            ctx.strokeStyle='rgba(255,255,255,0.08)';ctx.lineWidth=1;
            ctx.beginPath();ctx.arc(0,0,r+rF(-3,5),rF(0,3),rF(3,6.28));ctx.stroke();}
        ctx.globalAlpha=1;
    } else if(e.type==='tele'){
        // Glitchy displaced square
        const gOff=Math.sin(t*0.012)*3;
        ctx.beginPath();ctx.moveTo(-r*0.7+gOff,-r*0.7);ctx.lineTo(r*0.7,-r*0.7+gOff);
        ctx.lineTo(r*0.7-gOff,r*0.7);ctx.lineTo(-r*0.7,r*0.7-gOff);ctx.closePath();ctx.fill();
        // Glitch scan lines
        ctx.strokeStyle=glow+'30';ctx.lineWidth=1;
        for(let i=0;i<3;i++){const gy2=-r*0.4+i*r*0.4;
            ctx.beginPath();ctx.moveTo(-r*0.6,gy2);ctx.lineTo(r*0.6,gy2+(Math.random()-0.5)*3);ctx.stroke();}
        // Displaced echo
        ctx.globalAlpha=0.1;ctx.fillStyle=glow;
        ctx.beginPath();ctx.moveTo(-r*0.6+gOff*2,-r*0.6);ctx.lineTo(r*0.6,-r*0.6+gOff*2);
        ctx.lineTo(r*0.6-gOff*2,r*0.6);ctx.lineTo(-r*0.6,r*0.6-gOff*2);ctx.closePath();ctx.fill();
        ctx.globalAlpha=1;
    } else if(e.type==='ranged'||e.type==='zeus'||e.type==='emotet'){
        // Organic bulb with spore dots and inner nucleus
        ctx.beginPath();
        for(let i=0;i<14;i++){const a=(6.28/14)*i;
            const bulge=Math.sin(a*3)*0.1+Math.sin(e.phase*1.5+i*0.7)*0.06;
            ctx.lineTo(Math.cos(a)*r*(0.85+bulge),Math.sin(a)*r*(0.85+bulge));}
        ctx.closePath();ctx.fill();
        // Spore orbits
        ctx.fillStyle=glow+'50';
        for(let i=0;i<(e.spores||4);i++){const a=e.phase*0.8+i*(6.28/(e.spores||4));const sr3=r*0.55;
            ctx.beginPath();ctx.arc(Math.cos(a)*sr3,Math.sin(a)*sr3,2+Math.sin(t*0.005+i)*0.5,0,6.28);ctx.fill();}
        // Bright nucleus
        ctx.fillStyle=glow+'20';ctx.beginPath();ctx.arc(0,0,r*0.35,0,6.28);ctx.fill();
    } else if(e.type==='zapper'||e.type==='zeusabyss'){
        // Tesla sphere with animated prongs and arcs
        ctx.beginPath();ctx.arc(0,0,r*0.7,0,6.28);ctx.fill();
        // Rotating prongs
        const prongs=e.type==='zeusabyss'?5:3;
        ctx.strokeStyle=glow;ctx.lineWidth=2;
        for(let i=0;i<prongs;i++){
            const a=e.phase*2+i*(6.28/prongs);
            ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.7,Math.sin(a)*r*0.7);
            ctx.lineTo(Math.cos(a)*r*1.15,Math.sin(a)*r*1.15);ctx.stroke();
            // Spark ball at tip
            ctx.fillStyle=glow;const sp3=2+Math.sin(t*0.01+i)*1.5;
            ctx.beginPath();ctx.arc(Math.cos(a)*r*1.15,Math.sin(a)*r*1.15,sp3,0,6.28);ctx.fill();}
        // Random electric arcs
        if(Math.random()>0.4){ctx.strokeStyle=glow+'50';ctx.lineWidth=1;
            const a1=e.phase*2,a2=a1+6.28/prongs;
            ctx.beginPath();ctx.moveTo(Math.cos(a1)*r,Math.sin(a1)*r);
            ctx.quadraticCurveTo((Math.random()-.5)*r*0.6,(Math.random()-.5)*r*0.6,Math.cos(a2)*r,Math.sin(a2)*r);ctx.stroke();}
        // Zap line to player
        if(e._zapTarget&&e._zapTarget.life>0){
            e._zapTarget.life--;
            ctx.restore();ctx.strokeStyle=`rgba(68,204,255,${e._zapTarget.life/12})`;ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(e.x,e.y);
            const tx=e._zapTarget.x,ty=e._zapTarget.y;
            for(let s=1;s<=5;s++){const t2=s/5;ctx.lineTo(lerp(e.x,tx,t2)+(s<5?(Math.random()-.5)*20:0),lerp(e.y,ty,t2)+(s<5?(Math.random()-.5)*20:0));}
            ctx.stroke();ctx.save();ctx.translate(e.x,e.y);ctx.scale(scale*hitScale,scale*hitScale);}
    } else if(e.type==='mortar'){
        // Cannon turret pointing at player
        ctx.beginPath();for(let i=0;i<8;i++){const a=(6.28/8)*i+0.39;
            ctx.lineTo(Math.cos(a)*r*0.85,Math.sin(a)*r*0.85);}
        ctx.closePath();ctx.fill();
        // Barrel
        const bAng=player?Math.atan2(player.y-e.y,player.x-e.x):0;
        ctx.save();ctx.rotate(bAng);
        ctx.fillStyle=glow+'70';ctx.fillRect(r*0.3,-r*0.18,r*0.7,r*0.36);
        ctx.fillStyle=e.flash>0?'#fff':glow;ctx.beginPath();ctx.arc(r*1.0,0,r*0.2,0,6.28);ctx.fill();
        ctx.restore();
    } else if(e.type==='trail'||e.type==='flamedot'){
        // Teardrop/comet shape moving toward player
        ctx.save();const tAng=player?Math.atan2(player.y-e.y,player.x-e.x):0;ctx.rotate(tAng);
        ctx.beginPath();ctx.moveTo(r*0.9,0);
        ctx.quadraticCurveTo(r*0.3,-r*0.7,-r*0.8,-r*0.15);
        ctx.quadraticCurveTo(-r*0.9,0,-r*0.8,r*0.15);
        ctx.quadraticCurveTo(r*0.3,r*0.7,r*0.9,0);ctx.fill();
        // Trail sparks behind
        ctx.fillStyle=glow+'30';for(let i=1;i<4;i++){
            ctx.beginPath();ctx.arc(-r*0.5-i*5,(Math.random()-.5)*4,2-i*0.4,0,6.28);ctx.fill();}
        ctx.restore();
    } else if(e.type==='hydra'){
        // Multi-headed blob with budding extensions
        ctx.beginPath();ctx.arc(0,0,r*0.7,0,6.28);ctx.fill();
        // Budding heads
        for(let i=0;i<3;i++){const a=e.phase*0.5+i*2.09;const bd=r*0.55;
            ctx.beginPath();ctx.arc(Math.cos(a)*bd,Math.sin(a)*bd,r*0.35,0,6.28);ctx.fill();
            ctx.fillStyle=glow+'30';ctx.beginPath();ctx.arc(Math.cos(a)*bd,Math.sin(a)*bd,r*0.15,0,6.28);ctx.fill();
            ctx.fillStyle=body;}
    } else if(e.type==='darkcomet'){
        // Dark sphere with orbital ring
        ctx.beginPath();ctx.arc(0,0,r*0.7,0,6.28);ctx.fill();
        ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.arc(0,0,r*0.4,0,6.28);ctx.fill();
        // Orbital ring
        ctx.save();ctx.rotate(e.phase*0.5);
        ctx.strokeStyle=glow+'40';ctx.lineWidth=2;
        ctx.beginPath();ctx.ellipse(0,0,r*1.1,r*0.35,0,0,6.28);ctx.stroke();
        // Orbital dots
        for(let i=0;i<4;i++){const a=i*1.57;ctx.fillStyle=glow+'60';
            ctx.beginPath();ctx.arc(Math.cos(a)*r*1.1,Math.sin(a)*r*0.35,2.5,0,6.28);ctx.fill();}
        ctx.restore();
    } else if(e.type==='reaper'){
        // Sharp scythe blade
        ctx.save();const rAng=player?Math.atan2(player.y-e.y,player.x-e.x):0;ctx.rotate(rAng);
        ctx.beginPath();ctx.moveTo(r*1.3,0);ctx.lineTo(r*0.2,-r*0.8);ctx.lineTo(-r*0.7,-r*0.2);
        ctx.lineTo(-r*0.5,0);ctx.lineTo(-r*0.7,r*0.2);ctx.lineTo(r*0.2,r*0.8);ctx.closePath();ctx.fill();
        if(e.dashing){ctx.fillStyle=glow+'30';ctx.fillRect(-r*1.5,-r*0.1,r*2,r*0.2);} // dash trail
        ctx.restore();
    } else if(e.isMiniBoss){
        // Crown shape with inner energy
        ctx.beginPath();for(let i=0;i<10;i++){const a=(6.28/10)*i;const sp4=i%2===0?1.15:0.8;
            ctx.lineTo(Math.cos(a)*r*sp4*(0.92+Math.sin(e.phase+i)*0.05),Math.sin(a)*r*sp4*(0.92+Math.sin(e.phase+i)*0.05));}
        ctx.closePath();ctx.fill();
        ctx.strokeStyle=glow+'50';ctx.lineWidth=2;ctx.stroke();
        // Inner energy orb
        const eP=0.4+Math.sin(e.phase*2)*0.2;
        ctx.fillStyle=glow+Math.round(eP*60+20).toString(16);ctx.beginPath();ctx.arc(0,0,r*0.4,0,6.28);ctx.fill();
    } else if(e.isBoss){
        // Large mass with veins and inner pattern
        ctx.beginPath();for(let i=0;i<20;i++){const a=(6.28/20)*i;
            const rr=r*(0.82+Math.sin(e.phase*2+i*.85)*.14+Math.sin(e.phase*3.5+i*1.5)*.06);
            ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Pulsing veins
        ctx.strokeStyle=glow+'30';ctx.lineWidth=2;
        for(let i=0;i<5;i++){const a=e.phase*0.4+i*1.257;
            ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(Math.cos(a+.3)*r*0.5,Math.sin(a+.3)*r*0.5,Math.cos(a)*r*0.85,Math.sin(a)*r*0.85);ctx.stroke();}
        // Inner core
        ctx.fillStyle=glow+'12';ctx.beginPath();
        for(let i=0;i<20;i++){const a=(6.28/20)*i;const rr2=r*0.5*(0.9+Math.sin(e.phase*3+i)*0.1);ctx.lineTo(Math.cos(a)*rr2,Math.sin(a)*rr2);}
        ctx.closePath();ctx.fill();
    } else {
        // Default melee - organic amoeba blob
        ctx.beginPath();
        for(let i=0;i<12;i++){const a=(6.28/12)*i;
            const rr=r*(0.8+Math.sin(e.phase*2+i*.9)*.15+Math.sin(e.phase*4+i*1.3)*.05);
            ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}
        ctx.closePath();ctx.fill();
        // Subtle inner membrane
        ctx.fillStyle=glow+'10';ctx.beginPath();
        for(let i=0;i<8;i++){const a=(6.28/8)*i;ctx.lineTo(Math.cos(a)*r*0.45,Math.sin(a)*r*0.45);}
        ctx.closePath();ctx.fill();
    }
    ctx.shadowBlur=0;

    // Inner glow layer (skip for some types)
    if(e.type!=='swarm'&&e.type!=='cloaker'){
        ctx.fillStyle=glow+'15';
        ctx.beginPath();ctx.arc(0,0,r*0.4+Math.sin(e.phase)*r*0.05,0,6.28);ctx.fill();
    }

    // Eyes — reduce alpha for cloaked enemies
    const _isCloaked=(e.type==='cloaker'||e.type==='trick'||e.type==='glitchph')&&e.visible===false;
    if(_isCloaked)ctx.globalAlpha=0.3;
    const ec=e.eyes||(e.isBoss?5:e.type==='swarm'?1:e.type==='tanker'?2:e.type==='tele'?1:e.type==='ranged'?3:2);
    const look=player?norm(player.x-e.x,player.y-e.y):{x:0,y:-1};
    for(let i=0;i<ec;i++){
        let ex,ey,er;
        if(e.isBoss){const a=(6.28/ec)*i;const d=r*(.25+(i%2)*.2);ex=Math.cos(a)*d;ey=Math.sin(a)*d;er=i===0?5.5:4;}
        else if(ec===1){ex=look.x*2;ey=look.y*2;er=e.type==='swarm'?3:4;}
        else if(ec===3){const pos=[{x:-5,y:-5},{x:5,y:-5},{x:0,y:4}];ex=pos[i].x;ey=pos[i].y;er=3;}
        else{const s=i===0?-1:1;ex=look.x*3+(-look.y)*5.5*s;ey=look.y*3+look.x*5.5*s;er=3.5;}
        if(!e.blinking){ctx.fillStyle=C.eye;ctx.shadowColor=C.eye;ctx.shadowBlur=gfxQuality>0?5:0;ctx.beginPath();ctx.arc(ex,ey,er,0,6.28);ctx.fill();ctx.shadowBlur=0;
            ctx.fillStyle=C.pupil;ctx.beginPath();ctx.ellipse(ex+look.x*1.2,ey+look.y*1.2,er*.3,er*.65,Math.atan2(look.y,look.x),0,6.28);ctx.fill();}
        else{ctx.strokeStyle=C.eyeDark;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(ex-er,ey);ctx.lineTo(ex+er,ey);ctx.stroke();}
    }
    if(_isCloaked)ctx.globalAlpha=1;
    // Shield enemy - draw shield bubble
    if(e.type==='shield'&&e.shieldHp>0){
        ctx.strokeStyle=rgba(51,102,170,.3+Math.sin(t*.004)*.15);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(0,0,r+8,0,6.28);ctx.stroke();
        ctx.fillStyle=rgba(85,153,255,.08);ctx.beginPath();ctx.arc(0,0,r+8,0,6.28);ctx.fill();
    }
    // Healer - draw healing aura
    if(e.type==='healer'){
        ctx.strokeStyle=rgba(34,170,102,.2+Math.sin(t*.003)*.1);ctx.lineWidth=1;ctx.setLineDash([3,3]);
        ctx.beginPath();ctx.arc(0,0,60,0,6.28);ctx.stroke();ctx.setLineDash([]);
    }
    // Bomber - fuse glow
    if(e.type==='bomber'&&e.fusing){
        const fp=e.fuseTimer/1500;
        ctx.fillStyle=rgba(255,50,0,.1+fp*.3);ctx.beginPath();ctx.arc(0,0,r+20*fp,0,6.28);ctx.fill();
    }
    // Necro - dark aura
    if(e.type==='necro'){
        ctx.fillStyle=rgba(68,0,102,.1+Math.sin(t*.002)*.05);ctx.beginPath();ctx.arc(0,0,r+15,0,6.28);ctx.fill();
    }
    // Cloaker - shimmer outline when invisible
    if((e.type==='cloaker'||e.type==='trick'||e.type==='glitchph')&&!e.visible){
        ctx.strokeStyle=glow+'30';ctx.lineWidth=1;ctx.setLineDash([3,4]);
        ctx.beginPath();ctx.arc(0,0,r+3,0,6.28);ctx.stroke();ctx.setLineDash([]);
    }
    // MiniBoss - extra glow
    if(e.isMiniBoss){
        ctx.shadowColor=C.miniBossGlow;ctx.shadowBlur=gfxQuality>0?20:0;
        ctx.strokeStyle=C.miniBossGlow+'60';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(0,0,r+6,0,6.28);ctx.stroke();ctx.shadowBlur=0;
    }
    // Skin status effects on enemy
    if(e._burnTimer>0){
        ctx.fillStyle='rgba(255,100,30,0.15)';ctx.beginPath();ctx.arc(0,0,r+4,0,6.28);ctx.fill();
        ctx.strokeStyle='#ff6622';ctx.lineWidth=1;ctx.setLineDash([3,3]);ctx.lineDashOffset=-t*0.05;
        ctx.beginPath();ctx.arc(0,0,r+3,0,6.28);ctx.stroke();ctx.setLineDash([]);
    }
    if(e._iceSlowed){
        ctx.strokeStyle='rgba(136,221,255,0.3)';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(0,0,r+3,0,6.28);ctx.stroke();
        ctx.fillStyle='rgba(136,221,255,0.08)';ctx.beginPath();ctx.arc(0,0,r+3,0,6.28);ctx.fill();
    }
    ctx.restore();

    // HP bar
    if(e.hp<e.maxHp&&e.spawnAnim<.3){
        const bw=e.radius*2.2,bh=e.isBoss?6:4,bx=e.x-bw/2,by=e.y-e.radius*1.3-(e.isBoss?8:4);
        ctx.fillStyle=C.hpBg;roundRect(bx,by,bw,bh,2);ctx.fill();
        ctx.fillStyle=e.isBoss?C.bossGlow:C.eye;const hw=bw*(e.hp/e.maxHp);if(hw>0){roundRect(bx,by,hw,bh,2);ctx.fill();}
    }
    if(e.isBoss&&e.spawnAnim<.3&&!e._noLabel){
        const bossNames={worm_king:'WORM KING',firewall_sentinel:'FIREWALL SENTINEL',memory_hydra:'MEMORY HYDRA',
            glitch_phantom:'GLITCH PHANTOM',quarantine_warden:'QUARANTINE WARDEN',nyarlathotep:'NYARLATHOTEP',
            azathoth:'AZATHOTH',yog_sothoth:'YOG-SOTHOTH'};
        const bName=bossNames[e.bossId]||'ROOT.OVERLORD';
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.bossGlow;ctx.textAlign='center';ctx.fillText(bName,e.x,e.y-e.radius-16);
    }
    if(e.isMiniBoss&&e.spawnAnim<.3&&!e._noLabel){
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.miniBossGlow;ctx.textAlign='center';
        ctx.fillText('ELITE.SENTINEL',e.x,e.y-e.radius-12);
    }
}
