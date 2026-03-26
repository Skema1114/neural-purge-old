// ============================================================
// NEURAL PURGE - game.js (core)
// Canvas, init, update loop, draw orchestrator, input, gameLoop
// ============================================================

// canvas and ctx are declared in config.js

// Per-frame caches (set at start of update, used in hot paths)
let _frameEqS=null;
let _frameSkin=null;
let _frameTime=0; // performance.now() cached at frame start


function initInfiniteMode(){
    infiniteMode=true;
    arena={x:0,y:0,w:Math.floor(W*6),h:Math.floor(H*6)};
    const eqStats=getEquipStats();
    const baseHp=PLAYER_MAX_HP+Math.floor(getPermVal('pHp'))+(eqStats.maxHp||0);
    player={x:arena.w/2,y:arena.h/2,radius:PLAYER_RADIUS,hp:baseHp,maxHp:baseHp,speed:PLAYER_SPEED,
        facing:{x:0,y:-1},invincible:0,regenTimer:0,pulse:0,orbit:0,charge:0,trailX:[],trailY:[]};
    enemies=[];projectiles=[];enemyBullets=[];coins=[];xpOrbs=[];
    dmgTexts=[];lootDrops=[];particlePool=[];activeBuffs=[];echoQueue=[];
    wave=0;score=0;kills=0;gameTime=0;infTime=0;infKills=0;
    infSpawnTimer=0;infDiffMult=1;infBossTimer=0;infMiniBossTimer=0;infEventTimer=0;infPhase=0;
    playerLevel=1;playerXP=0;xpToNext=XP_PER_LVL;
    lastAtkTime=0;comboCount=0;comboTimer=0;waveDamageTaken=false;worldDamageTaken=false;
    revivesLeft=Math.floor(getPermVal('pRevive'));window._adReviveUsed=false;window._adBonusUsed=false;
    upgrades={damage:0,speed:0,attackSpeed:0,multishot:0,diagonal:false,rear:false,pierce:0,hpMax:0,regen:0,chain:0,ricochet:0,splitshot:0,orbitShield:0,magnet:0,packetStorm:0,targetLock:false,fragmentCore:0,voltStream:false,echoShot:0,chaosVector:0,dataForkPlus:false,gravityPacket:0,mirrorCache:0,corruptStack:0,freezeByte:0,overheat:0,memScramble:0,fwCore:0,selfPatch:0,backupNode:false,dmgBuffer:0,qDash:false,phaseShift:0,autoNav:false,dataDup:0,magnetPlus:0,cryptoMiner:0,eldritchProto:false,sysOverclockMax:false,voidLink:0,polyEngine:false};
    shake={x:0,y:0,i:0};portal=null;lastKilledBy='';lastKilledByType='';runLootFound=[];worldCompleted=false;
    VFX.timeScale=1;VFX.chromatic=0;VFX.flashAlpha=0;VFX.freezeTimer=0;VFX.hitStopTimer=0;VFX.zoomPulse=0;
    VFX.impactFlashes=[];VFX.dissolveFrags=[];VFX.initAmbient();activeEvent=null;eventCooldown=0;
    player._stormTimer=0;player._patchTimer=0;player._minerTimer=0;player._eldTimer=0;player._shield=0;player._shieldMax=0;player._shieldRegen=0;
    player._trailEntities=[];player._fwHexCd=0;player._fwDomeCd=0;player._fwDomeActive=0;
    player._ssdBurst=0;player._ssdChainTimer=0;player._ssdChainActive=0;player._ssdNoCdTimer=0;player._ssdNoCdActive=0;
    player._ramBarrier=0;player._ramBarrierMax=0;player._ramRegenTimer=0;player._ramRevive=false;
    player._psuAuraTimer=0;player._trailSpawnT=0;
    const eqFx=getEquipStats().fx||{};
    if(eqFx.ram){
        if(eqFx.ram.params.barrier){player._ramBarrier=eqFx.ram.params.barrier;player._ramBarrierMax=eqFx.ram.params.barrier;}
        if(eqFx.ram.params.revive)player._ramRevive=true;
    }
    _afkTimer=0;_noKillTimer=0;_negEventsInRow=0;_edgeTimer=0;
    save.stats.totalRuns++;writeSave();
    state='playing';AudioEngine.waveStart();
    // music is started from click handler (needs user gesture)
}

function updateInfiniteSpawn(dt){
    if(!infiniteMode||state!=='playing')return;
    infTime+=dt/1000;
    infPhase+=dt*0.0001;

    // Difficulty scales with time + player firepower
    infDiffMult=1+infTime/45;
    const infFpMult=_getFirepowerMult();

    // Spawn timer — gentle start, scales gradually
    const currentCap=Math.min(40,10+Math.floor(infTime/15));
    const spawnInterval=Math.max(700,INF_SPAWN_BASE-infTime*3);
    infSpawnTimer+=dt;
    if(infSpawnTimer>=spawnInterval&&enemies.length<currentCap){
        infSpawnTimer=0;
        const count=Math.min(Math.floor(1+infTime/40),3);
        for(let i=0;i<count;i++){
            if(enemies.length>=currentCap)break;
            const spawnDist=W*0.4+Math.random()*W*0.2; // spawn just outside visible area
            const spawnAng=Math.random()*6.28;
            let sx=player.x+Math.cos(spawnAng)*spawnDist;
            let sy=player.y+Math.sin(spawnAng)*spawnDist;
            sx=clamp(sx,50,arena.w-50);sy=clamp(sy,50,arena.h-50);

            // Pick type based on time
            let type;
            if(infTime<30) type=pick(['melee','swarm','wanna','conficker','ranged']);
            else if(infTime<90) type=pick(['melee','ranged','swarm','splitter','bomber','zeus','emotet','stux','tanker']);
            else if(infTime<180) type=pick(INF_ALL_TYPES);
            else type=pick([...INF_ALL_TYPES,...INF_ALL_TYPES.slice(5)]); // bias toward harder types

            if(type==='swarm'){
                const grp=3+rI(0,Math.min(5,Math.floor(infTime/30)));
                for(let s=0;s<grp;s++){
                    const ne=createEnemy('swarm',sx+rF(-20,20),sy+rF(-20,20));
                    ne.hp=Math.ceil(ne.hp*infDiffMult*infFpMult);ne.speed*=(1+infDiffMult*0.03);
                    enemies.push(ne);
                }
            } else {
                const ne=createEnemy(type,sx,sy);
                ne.hp=Math.ceil(ne.hp*infDiffMult*infFpMult);ne.maxHp=ne.hp;
                ne.speed*=(1+infDiffMult*0.02);
                ne.damage=Math.min(Math.ceil(ne.damage*Math.min(infDiffMult,2)),65);
                enemies.push(ne);
            }
        }
    }

    // Mini-boss: starts at 30s, gets more frequent
    const mbInterval=Math.max(20000,45000-infTime*50); // 45s→20s over time
    infMiniBossTimer+=dt;
    if(infMiniBossTimer>=mbInterval&&enemies.length<currentCap-3){
        infMiniBossTimer=0;
        const mbAng=Math.random()*6.28,mbDist=W*0.45+50;
        const mb=createEnemy('miniboss',clamp(player.x+Math.cos(mbAng)*mbDist,60,arena.w-60),clamp(player.y+Math.sin(mbAng)*mbDist,60,arena.h-60));
        mb.hp=Math.ceil(mb.hp*infDiffMult*infFpMult);mb.maxHp=mb.hp;
        mb.damage=Math.min(Math.ceil(mb.damage*Math.min(infDiffMult,2.5)),65);
        enemies.push(mb);
        spawnRing(mb.x,mb.y,C.miniBossGlow,12,5,20);
        VFX.flash(C.danger,0.08);
    }

    // Boss: appears after 2min, every 90s (gets faster)
    if(infTime>120){
        if(!infBossTimer)infBossTimer=0;
        infBossTimer+=dt;
        const bossInterval=Math.max(45000,90000-infTime*80);
        if(infBossTimer>=bossInterval&&enemies.length<currentCap-5){
            infBossTimer=0;
            const bAng=Math.random()*6.28,bDist=W*0.45+100;
            const boss=createEnemy('boss',clamp(player.x+Math.cos(bAng)*bDist,80,arena.w-80),clamp(player.y+Math.sin(bAng)*bDist,80,arena.h-80));
            boss.hp=Math.ceil((60+infTime*1.5)*infDiffMult*infFpMult);boss.maxHp=boss.hp;
            boss.damage=Math.min(Math.ceil(30*Math.min(infDiffMult,2.5)),65);
            boss.radius=35+Math.min(Math.floor(infTime/60)*3,15);
            boss.isBoss=true;boss.bossId='inf_boss';
            enemies.push(boss);
            spawnRing(boss.x,boss.y,C.bossGlow,16,6,25);
            VFX.flash('#ff2244',0.15);VFX.chromaticPulse(0.2);
        }
    }

    // Elite spawn after 3 min, every 60s
    if(infTime>180){
        if(!infBossTimer)infBossTimer=0;
        let _eliteTimer=(infBossTimer||0); // reuse timing
        infBossTimer+=0; // already incremented above
        // Use separate counter
        if(!window._infEliteTimer)window._infEliteTimer=0;
        window._infEliteTimer+=dt;
        if(window._infEliteTimer>=60000&&enemies.length<currentCap-3){
            window._infEliteTimer=0;
            const et=pick(INF_ELITE_TYPES);
            const elAng=Math.random()*6.28,elDist=W*0.45+80;
            const el=createEnemy(et,clamp(player.x+Math.cos(elAng)*elDist,60,arena.w-60),clamp(player.y+Math.sin(elAng)*elDist,60,arena.h-60));
            el.hp=Math.ceil(el.hp*infDiffMult*infFpMult);el.maxHp=el.hp;
            el.damage=Math.min(Math.ceil(el.damage*Math.min(infDiffMult,2)),65);
            enemies.push(el);
            VFX.flash('#bb44ff',0.1);VFX.chromaticPulse(0.15);
        }
    }

    // Random events every ~40s
    infEventTimer+=dt;
    if(infEventTimer>=40000+Math.random()*20000){
        infEventTimer=0;
        triggerRandomEvent();
    }

    // Cull enemies too far from player (performance)
    for(let i=enemies.length-1;i>=0;i--){
        const e=enemies[i];
        if(dist(e.x,e.y,player.x,player.y)>W*2){enemies.splice(i,1);}
    }
}

// === INIT GAME ===
function initGame() {
    currentWorld=save.selectedWorld||0;worldWave=0;
    const world=WORLDS[currentWorld];
    const aScale=world?world.arenaScale||1:1;
    arena={x:0,y:0,w:Math.floor(W*1.6*aScale),h:Math.floor(H*1.6*aScale)};
    const eqStats = getEquipStats();
    const baseHp = PLAYER_MAX_HP + Math.floor(getPermVal('pHp')) + (eqStats.maxHp||0);
    player = {
        x:arena.w/2, y:arena.h/2, radius:PLAYER_RADIUS,
        hp:baseHp, maxHp:baseHp, speed:PLAYER_SPEED,
        facing:{x:0,y:-1}, invincible:0, regenTimer:0,
        pulse:0, orbit:0, charge:0, trailX:[], trailY:[],
    };
    enemies=[]; projectiles=[]; enemyBullets=[]; coins=[]; xpOrbs=[];
    dmgTexts=[]; lootDrops=[]; particlePool=[]; activeBuffs=[];
    wave=0; score=0; kills=0; gameTime=0;
    playerLevel=1; playerXP=0; xpToNext=XP_PER_LVL;
    lastAtkTime=0; comboCount=0; comboTimer=0;
    waveDamageTaken=false;worldDamageTaken=false;
    revivesLeft = Math.floor(getPermVal('pRevive'));
    upgrades={damage:0,speed:0,attackSpeed:0,multishot:0,diagonal:false,rear:false,pierce:0,hpMax:0,regen:0,chain:0,ricochet:0,splitshot:0,orbitShield:0,magnet:0,packetStorm:0,targetLock:false,fragmentCore:0,voltStream:false,echoShot:0,chaosVector:0,dataForkPlus:false,gravityPacket:0,mirrorCache:0,corruptStack:0,freezeByte:0,overheat:0,memScramble:0,fwCore:0,selfPatch:0,backupNode:false,dmgBuffer:0,qDash:false,phaseShift:0,autoNav:false,dataDup:0,magnetPlus:0,cryptoMiner:0,eldritchProto:false,sysOverclockMax:false,voidLink:0,polyEngine:false};
    shake={x:0,y:0,i:0};
    portal=null;lastKilledBy='';lastKilledByType='';runLootFound=[];worldCompleted=false;
    VFX.timeScale=1;VFX.chromatic=0;VFX.flashAlpha=0;VFX.freezeTimer=0;VFX.hitStopTimer=0;VFX.zoomPulse=0;
    VFX.impactFlashes=[];VFX.dissolveFrags=[];VFX.initAmbient();activeEvent=null;eventCooldown=0;
    player._stormTimer=0;player._patchTimer=0;player._minerTimer=0;player._eldTimer=0;player._shield=0;player._shieldMax=0;player._shieldRegen=0;
    player._trailEntities=[];player._fwHexCd=0;player._fwDomeCd=0;player._fwDomeActive=0;
    player._ssdBurst=0;player._ssdChainTimer=0;player._ssdChainActive=0;player._ssdNoCdTimer=0;player._ssdNoCdActive=0;
    player._ramBarrier=0;player._ramBarrierMax=0;player._ramRegenTimer=0;player._ramRevive=false;
    player._psuAuraTimer=0;player._trailSpawnT=0;
    const eqFx=getEquipStats().fx||{};
    if(eqFx.ram){
        if(eqFx.ram.params.barrier){player._ramBarrier=eqFx.ram.params.barrier;player._ramBarrierMax=eqFx.ram.params.barrier;}
        if(eqFx.ram.params.revive)player._ramRevive=true;
    }
    _afkTimer=0;_noKillTimer=0;_negEventsInRow=0;_edgeTimer=0;
    save.stats.totalRuns++;
    writeSave();
    startWave();
}

// === WAVE MANAGEMENT ===
function startWave(){
    const world=WORLDS[currentWorld];
    wave++;worldWave++;
    // Check world complete (after boss wave)
    if(world&&worldWave>world.waves){
        // Save world progress
        save.worldProgress[currentWorld]={unlocked:true,best:world.waves};
        // UNLOCK next world
        if(currentWorld+1<WORLDS.length){
            save.worldProgress[currentWorld+1]={unlocked:true,best:save.worldProgress[currentWorld+1]?.best||0};
        }
        // Victory
        worldCompleted=true;
        lastKilledBy='';lastKilledByType='';
        goCoinsEarned=Math.floor(kills*1.5)+score;
        // Save best stats
        if(wave>save.stats.bestWave)save.stats.bestWave=wave;
        if(score>save.stats.bestScore)save.stats.bestScore=score;
        if(comboCount>save.stats.bestCombo)save.stats.bestCombo=comboCount;
        writeSave();checkAchievements();
        // Clean up game state
        enemies=[];enemyBullets=[];portal=null;
        VFX.timeScale=1;VFX.hitStopTimer=0;VFX.freezeTimer=0;
        joystick.active=false;joystick.dx=joystick.dy=0;
        state='gameover';_stateChangeTime=performance.now();return;
    }
    state='waveIntro';waveIntroTimer=1600;waveDamageTaken=false;
    // Clear leftover bullets from previous wave
    enemyBullets=[];
    spawnEnemies();AudioEngine.waveStart();
}

// === INPUT ===
function touchPos(e){if(e.touches&&e.touches.length)return{x:e.touches[0].clientX,y:e.touches[0].clientY};return{x:e.clientX,y:e.clientY}}
canvas.addEventListener('touchstart',onStart,{passive:false});
canvas.addEventListener('touchmove',onMove,{passive:false});
canvas.addEventListener('touchend',onEnd,{passive:false});
canvas.addEventListener('touchcancel',onEnd,{passive:false});
canvas.addEventListener('mousedown',onStart);
canvas.addEventListener('mousemove',onMove);
canvas.addEventListener('mouseup',onEnd);

let _lastTouchPos={x:0,y:0}; // store last known touch position for touchend

function onStart(e){
    e.preventDefault();
    // Start music FIRST (before AudioEngine consumes user gesture)
    if(!MusicMgr._disabled&&(!MusicMgr.current||MusicMgr.current.paused)){
        if(state==='playing'&&infiniteMode)MusicMgr.play('infinite');
        else if(state==='playing')MusicMgr.play('campaign');
        else MusicMgr.play('menu');
    }
    AudioEngine.init();
    touchStartTime=performance.now();
    // Rapid click tracking
    const now2=performance.now();
    if(now2-(_rapidLastTime||0)<200){_rapidCount=(_rapidCount||0)+1;
        if(_rapidCount>=20){save.stats.rapidClicks=Math.max(save.stats.rapidClicks||0,_rapidCount);writeSave();checkAchievements();}}
    else{_rapidCount=0;}
    _rapidLastTime=now2;
    const p=touchPos(e);
    _lastTouchPos=p;

    // Block clicks for 400ms after screen transition (prevents click-through)
    if(performance.now()-_stateChangeTime<400)return;

    // === INSTANT ACTIONS (onStart) — only modal dismiss, non-scrollable screens ===
    if(state==='powerup') { clickPowerUp(p); return; }
    if(state==='dailyReward') { collectDaily(); return; }
    if(state==='paused') { handlePauseClick(p); return; }
    if(state==='waveIntro') { if(waveIntroTimer<1200) waveIntroTimer=0; return; }

    // === MODAL DISMISS (onStart for responsiveness) ===
    if(state==='bestiary'&&bestiarySelected){bestiarySelected=null;bestiaryModalCooldown=300;AudioEngine.menuClick();return;}
    if(state==='bestiary'&&bestiaryModalCooldown>0)return;
    if(state==='devPanel'&&devSelectedEnemy){devSelectedEnemy=null;devModalCooldown=300;AudioEngine.menuClick();return;}
    if(state==='devPanel'&&devModal){devModal=null;devModalCooldown=300;AudioEngine.menuClick();return;}
    if(state==='devPanel'&&devModalCooldown>0)return;

    // === ALL SCROLLABLE/MENU SCREENS — only init scroll, clicks go to onEnd ===
    if(state==='menu'||state==='gameover'||state==='settings'||state==='inventory'||state==='shop'||state==='bestiary'||state==='profile'||state==='devPanel'||state==='achievements'||state==='worldSelect'){
        joystick.active=true;joystick.startY=p.y;joystick._scrolling=false;return;
    }

    // Pause button hit detection
    const pad=12,pbSize=30,pbX=W-pad-pbSize,pbY=pad+48;
    if(p.x>=pbX&&p.x<=pbX+pbSize&&p.y>=pbY&&p.y<=pbY+pbSize){
        state='paused';pauseSubState='main';AudioEngine.menuClick();joystick.active=false;joystick.dx=joystick.dy=0;return;
    }

    joystick.active=true;joystick.startX=p.x;joystick.startY=p.y;joystick.dx=joystick.dy=0;
}
function onMove(e){
    e.preventDefault();
    const p2=touchPos(e);
    _lastTouchPos=p2;
    // All menu screens — detect drag to distinguish tap vs scroll
    if(state==='menu'||state==='gameover'||state==='settings'||state==='inventory'||state==='achievements'||state==='worldSelect'||state==='devPanel'||state==='bestiary'||state==='shop'||state==='profile'){
        if(!joystick.active)return;
        const dy2=p2.y-joystick.startY;
        if(Math.abs(dy2)>4){
            joystick._scrolling=true;
            if(state==='inventory')invScroll=Math.max(0,invScroll-dy2*0.8);
            else if(state==='achievements')achieveScroll=Math.max(0,achieveScroll-dy2*0.6);
            else if(state==='worldSelect')worldSelectScroll=Math.max(0,worldSelectScroll-dy2*0.6);
            else if(state==='devPanel')devScroll=Math.max(0,devScroll-dy2*0.6);
            else if(state==='bestiary'){
                if(bestiaryTab==='powerups')puCatalogScroll=Math.max(0,puCatalogScroll-dy2*0.6);
                else if(bestiaryTab==='events')evCatalogScroll=Math.max(0,evCatalogScroll-dy2*0.6);
                else bestiaryScroll=Math.max(0,bestiaryScroll-dy2*0.6);
            }
            else if(state==='shop')shopScroll=Math.max(0,shopScroll-dy2*0.6);
            else if(state==='profile'&&profileTab==='achievements')achieveScroll=Math.max(0,achieveScroll-dy2*0.6);
            joystick.startY=p2.y;
        }
        return;
    }
    if(!joystick.active||state!=='playing')return;
    joystick.dx=p2.x-joystick.startX;joystick.dy=p2.y-joystick.startY;
    const d=Math.hypot(joystick.dx,joystick.dy);
    if(d>JOY_OUTER){joystick.dx=joystick.dx/d*JOY_OUTER;joystick.dy=joystick.dy/d*JOY_OUTER;}
}
function onEnd(e){
    e.preventDefault();
    const wasScrolling=joystick._scrolling;
    joystick.active=false;joystick.dx=joystick.dy=0;joystick._scrolling=false;
    // Use stored touch position (touchend has no touches on mobile)
    const p=_lastTouchPos;
    const isTap=!wasScrolling&&touchStartTime>0&&(performance.now()-touchStartTime)<350;
    if(isTap&&p){
        // Block clicks for 400ms after screen transition
        if(performance.now()-_stateChangeTime<400)return;
        // Coin shop modal takes priority over everything
        if(showCoinShop){
            const mw=Math.min(280,W-30),mx=W/2-mw/2,my=H/2-160;
            const products=IAPSystem.getProducts();
            const pkgKeys=['coins_500','coins_1500','coins_5000','coins_15000','remove_ads','starter_pack'];
            let py=my+45;
            let handled=false;
            for(const key of pkgKeys){
                if(!products[key]){continue;}
                if(p.y>=py&&p.y<=py+38&&p.x>=mx+10&&p.x<=mx+mw-10){
                    IAPSystem.purchase(key,function(prod){
                        if(prod.reward&&prod.reward.coins){save.coins+=prod.reward.coins;writeSave();}
                    });
                    showCoinShop=false;handled=true;break;
                }
                py+=42;
            }
            if(!handled){showCoinShop=false;AudioEngine.menuClick();}
            return;
        }
        // Coin area and settings gear take priority on all menu screens
        if(checkCoinClick(p)){}
        else if(checkSettingsClick(p)){}
        else if(handleNavBarClick(p)){}
        else if(state==='menu')handleMenuClick(p);
        else if(state==='gameover')handleGameOverClick(p);
        else if(state==='settings')handleSettingsClick(p);
        else if(state==='inventory')handleInventoryClick(p);
        else if(state==='shop')handleShopClick(p);
        else if(state==='devPanel'&&!devSelectedEnemy&&!devModal&&devModalCooldown<=0)handleDevClick(p);
        else if(state==='bestiary'&&!bestiarySelected&&bestiaryModalCooldown<=0)handleBestiaryClick(p);
        else if(state==='worldSelect')handleWorldSelectClick(p);
        else if(state==='profile')handleBackClick(p);
    }
}

function clickPowerUp(p){
    const cardCount=selectedPowerUps.length;
    const cw=Math.min(Math.floor((W-20)/cardCount)-6, 130);
    const ch=Math.min(sp(280), H*0.72);
    const gap=sp(8);
    const totalW=cardCount*cw+(cardCount-1)*gap;
    const sx=(W-totalW)/2, sy=Math.max(H*.12, (H-ch)/2-10);
    for(let i=0;i<cardCount;i++){
        if(p.x>=sx+i*(cw+gap)&&p.x<=sx+i*(cw+gap)+cw&&p.y>=sy&&p.y<=sy+ch){
            selectedPowerUps[i].apply(); AudioEngine.powerUp();
            save.powerupsPicked[selectedPowerUps[i].id]=(save.powerupsPicked[selectedPowerUps[i].id]||0)+1;writeSave();
            state='playing';
            return;
        }
    }
}


// ============================================================
// PORTAL & WAVE CLEAR (runs even during VFX freeze)
// ============================================================
function updatePortalAndWaveClear(dt, rawDt){
    if(state!=='playing')return;
    // Wave clear -> spawn portal
    if(enemies.length===0&&!portal){
        VFX.timeScale=1;VFX.hitStopTimer=0;VFX.freezeTimer=0;
        if(!waveDamageTaken){save.stats.perfectWaves++;checkAchievements();}
        enemyBullets=[];
        const px=arena.w/2+rF(-100,100),py=arena.h/2+rF(-100,100);
        portal={x:px,y:py,phase:0,radius:30,spawnAnim:0.6};
        spawnRing(px,py,C.ai,16,5,25);
        spawnP(px,py,C.corrupt,12,4,30);
    }
    // Portal update (always uses rawDt to avoid slow-mo stall)
    if(portal){
        portal.phase+=rawDt*0.004;
        if(portal.spawnAnim>0)portal.spawnAnim=Math.max(0,portal.spawnAnim-rawDt*0.004);
        if(portal.spawnAnim<=0&&dist(player.x,player.y,portal.x,portal.y)<portal.radius+player.radius){
            spawnP(portal.x,portal.y,C.ai,20,6,30);
            spawnRing(portal.x,portal.y,C.aiGlow,20,7,20);
            shake.i=Math.min(shake.i+5,15);
            portal=null;
            VFX.timeScale=1;VFX.hitStopTimer=0;VFX.freezeTimer=0;
            startWave();
        }
    }
    // Loot toasts handled in draw (no state change needed)
}

// ============================================================
// UPDATE
// ============================================================
function update(rawDt){
    _killsThisFrame=0;
    _frameEqS=getEquipStats();
    _frameSkin=getSkin();
    const _now=performance.now();
    scanY=(rawDt*.06)%6;
    if(devModalCooldown>0)devModalCooldown-=rawDt;
    if(bestiaryModalCooldown>0)bestiaryModalCooldown-=rawDt;
    // VFX update
    const vfxOk = VFX.update(rawDt);
    const vfxFrozen = !vfxOk && state === 'playing';
    const dt = rawDt * VFX.timeScale;
    if(state==='paused') return;
    gameTime+=dt;

    // Achievement popups
    for(let i=achievePopups.length-1;i>=0;i--){achievePopups[i].timer-=dt;if(achievePopups[i].timer<=0)achievePopups.splice(i,1);}

    // Random events
    if(state==='playing'){
        eventCooldown=Math.max(0,eventCooldown-dt);
        if(!activeEvent&&eventCooldown<=0&&wave>3&&Math.random()<0.0005*dt)triggerRandomEvent();
        if(activeEvent){
            activeEvent.timer-=dt;
            // Chaos Protocol - random effect every 1s
            if(activeEvent.id==='chaos_proto'){
                if(!activeEvent._tick)activeEvent._tick=0;
                activeEvent._tick+=dt;
                if(activeEvent._tick>=1000){activeEvent._tick=0;
                    const r=Math.floor(Math.random()*4);
                    if(r===0){player.hp=Math.min(player.hp+10,player.maxHp);spawnDmg(player.x,player.y-30,'+10','#44ff88');}
                    else if(r===1){shake.i=Math.min(shake.i+8,15);VFX.chromaticPulse(0.2);}
                    else if(r===2){player.invincible=Math.max(player.invincible,600);}
                    else{if(player.hp>15){player.hp-=5;spawnDmg(player.x,player.y-30,'-5',C.danger);}}
                }
            }
            // Malware Surge - spawn extra enemies periodically
            if(activeEvent.id==='malware_surge'){
                if(!activeEvent._spawnT)activeEvent._spawnT=0;
                activeEvent._spawnT+=dt;
                if(activeEvent._spawnT>=2000&&enemies.length<(infiniteMode?50:40)){
                    activeEvent._spawnT=0;
                    const sx=player.x+(Math.random()>.5?1:-1)*(W*0.5+50),sy=player.y+(Math.random()>.5?1:-1)*(H*0.5+50);
                    const ne=createEnemy('swarm',clamp(sx,50,arena.w-50),clamp(sy,50,arena.h-50));
                    enemies.push(ne);
                }
            }
            // Loop Glitch - store ghost position
            if(activeEvent.id==='loop_glitch'){
                if(!activeEvent._ghostX)activeEvent._ghostX=player.x;
                if(!activeEvent._ghostY)activeEvent._ghostY=player.y;
                if(!activeEvent._ghostT)activeEvent._ghostT=0;
                activeEvent._ghostT+=dt;
                if(activeEvent._ghostT>=1000){
                    // Pull player slightly toward ghost position
                    player.x=lerp(player.x,activeEvent._ghostX,0.15);
                    player.y=lerp(player.y,activeEvent._ghostY,0.15);
                    activeEvent._ghostX=player.x;activeEvent._ghostY=player.y;
                    activeEvent._ghostT=0;
                }
            }
            // Voltage Spike - proximity damage
            if(activeEvent.id==='voltage_spike'&&player.invincible<=0){
                for(const e of enemies){
                    if(dist(player.x,player.y,e.x,e.y)<e.radius+player.radius+25){
                        hurtPlayer(3,'Voltage Spike','voltage');break;
                    }
                }
            }
            // Forbidden Exec - apply/cleanup HP reduction
            if(activeEvent.id==='forbidden_exec'&&!activeEvent._applied){
                activeEvent._applied=true;
                activeEvent._oldMaxHp=player.maxHp;
                player.maxHp=Math.ceil(player.maxHp*0.5);
                player.hp=Math.min(player.hp,player.maxHp);
            }
            if(activeEvent.timer<=0){
                // Cleanup on event end
                if(activeEvent.id==='forbidden_exec'&&activeEvent._oldMaxHp){
                    player.maxHp=activeEvent._oldMaxHp;
                }
                activeEvent=null;
            }
        }
    }

    if(state==='waveIntro'){
        waveIntroTimer-=dt;
        for(const e of enemies)e.spawnAnim=Math.max(0,e.spawnAnim-dt*.002);
        if(waveIntroTimer<=0){state='playing';joystick.active=false;joystick.dx=joystick.dy=0;}
        camera.x=lerp(camera.x,clamp(player.x-W/2,0,arena.w-W),.15);
        camera.y=lerp(camera.y,clamp(player.y-H/2,0,arena.h-H),.15);
        return;
    }
    if(state!=='playing')return;

    // === ALWAYS-RUN SECTION ===
    if(infiniteMode) updateInfiniteSpawn(dt);
    else updatePortalAndWaveClear(dt, rawDt);

    // VFX freeze/hitstop: skip gameplay (movement, shooting, enemies) but keep particles alive
    if(vfxFrozen){
        // Still update particles and dmg texts during freeze
        for(let i=particlePool.length-1;i>=0;i--){const p2=particlePool[i];p2.x+=p2.vx;p2.y+=p2.vy;p2.vx*=.94;p2.vy*=.94;p2.life--;if(p2.life<=0)particlePool.splice(i,1);}
        for(let i=dmgTexts.length-1;i>=0;i--){const t2=dmgTexts[i];t2.y+=t2.vy;t2.vy*=.97;t2.life--;if(t2.life<=0)dmgTexts.splice(i,1);}
        // Camera still tracks
        camera.x=lerp(camera.x,clamp(player.x-W/2,0,arena.w-W),.15);
        camera.y=lerp(camera.y,clamp(player.y-H/2,0,arena.h-H),.15);
        {const shakeMult=Math.max(0.15,0.6-playerLevel*0.015);
        if(shake.i>.5){shake.x=(Math.random()-.5)*shake.i*2*shakeMult;shake.y=(Math.random()-.5)*shake.i*2*shakeMult;shake.i*=.9;}
        else shake.x=shake.y=shake.i=0;}
        return;
    }

    const eqS=_frameEqS;
    const spdMult=1+getPermVal('pSpd')+(eqS.speed||0);
    const lagMult=(activeEvent&&activeEvent.id==='sys_lag')?0.7:(activeEvent&&(activeEvent.id==='greed_mode'))?1:1;
    const spd=(player.speed+upgrades.speed*.3)*spdMult*lagMult*(activeBuffs.some(b=>b.id==='spdUp')?1.6:1);
    const moving=joystick.active&&Math.hypot(joystick.dx,joystick.dy)>JOY_DEAD;
    // Memory Corruption - invert controls
    if(activeEvent&&activeEvent.id==='mem_corrupt'&&moving){joystick.dx=-joystick.dx;joystick.dy=-joystick.dy;}

    // Reset lagworm slow effect each frame
    player.speed=PLAYER_SPEED;
    player.pulse+=dt*.004;player.orbit+=dt*.002;
    // Orbit shield damage
    if(upgrades.orbitShield>0){
        for(let oi=0;oi<upgrades.orbitShield;oi++){
            const oa=player.orbit*3+oi*(6.28/upgrades.orbitShield);
            const ox=player.x+Math.cos(oa)*65,oy=player.y+Math.sin(oa)*65;
            for(let ei=enemies.length-1;ei>=0;ei--){
                const en=enemies[ei];if(en.spawnAnim>0)continue;
                if(dist(ox,oy,en.x,en.y)<12+en.radius){
                    en.hp-=0.5+upgrades.damage*0.2;en.flash=3;
                    if(en.hp<=0)killEnemy(en,ei);
                    break;
                }
            }
        }
    }
    if(player.charge>0)player.charge=Math.max(0,player.charge-dt*.008);

    if(moving){
        const d=norm(joystick.dx,joystick.dy);
        player.x+=d.x*spd;player.y+=d.y*spd;player.facing=d;
        player.trailX.push(player.x);player.trailY.push(player.y);
        if(player.trailX.length>12){player.trailX.shift();player.trailY.shift();}
    }else{player.trailX.length=player.trailY.length=0;}

    player.x=clamp(player.x,player.radius,arena.w-player.radius);
    player.y=clamp(player.y,player.radius,arena.h-player.radius);

    // AFK tracking
    if(!moving){
        _afkTimer+=dt;
        if(_afkTimer>=10000&&player.hp>0&&!hasAchieve('afk_10s')){save.stats._afkSurvived=(save.stats._afkSurvived||0)+1;writeSave();checkAchievements();}
        if(_afkTimer>=15000&&!hasAchieve('afk_15s')){save.stats._afk15=(save.stats._afk15||0)+1;writeSave();checkAchievements();}
    }else{_afkTimer=0;}

    // No-kill timer
    _noKillTimer+=dt;
    if(_noKillTimer>=60000&&!hasAchieve('no_kill_60s')){save.stats._noKill60=(save.stats._noKill60||0)+1;writeSave();checkAchievements();}

    // Edge timer
    const atEdge=player.x<=player.radius+5||player.x>=arena.w-player.radius-5||player.y<=player.radius+5||player.y>=arena.h-player.radius-5;
    if(atEdge){_edgeTimer+=dt;if(_edgeTimer>=10000&&!hasAchieve('edge_10s')){save.stats._edge10=(save.stats._edge10||0)+1;writeSave();checkAchievements();}}
    else{_edgeTimer=0;}

    // Pacifist 60s
    if(_now-lastAtkTime>=60000&&state==='playing'&&enemies.length>0&&!hasAchieve('pacifist_60')){save.stats._pacifist60=(save.stats._pacifist60||0)+1;writeSave();checkAchievements();}

    if(!moving&&enemies.length>0)shoot();

    // Regen
    if(upgrades.regen>0){player.regenTimer+=dt;
        if(player.regenTimer>=3500){player.regenTimer=0;
            if(player.hp<player.maxHp){const regenAmt=upgrades.regen*4;player.hp=Math.min(player.hp+regenAmt,player.maxHp);
                spawnDmg(player.x,player.y-35,`+${regenAmt}`,C.healText);spawnP(player.x,player.y,C.healText,4,2,15);}}}

    if(player.invincible>0)player.invincible-=dt;
    if(comboTimer>0){comboTimer-=dt;if(comboTimer<=0)comboCount=0;}

    // Echo Shot queue (only fires when not moving)
    for(let ei=echoQueue.length-1;ei>=0;ei--){
        echoQueue[ei].timer-=dt;
        if(echoQueue[ei].timer<=0&&!moving){
            const eq=echoQueue[ei];
            projectiles.push({x:player.x+eq.dir.x*10,y:player.y+eq.dir.y*10,vx:eq.dir.x*PROJ_SPEED,vy:eq.dir.y*PROJ_SPEED,
                dmg:eq.dmg,radius:PROJ_RADIUS,pierce:eq.pierce,hit:new Set(),trail:[],life:80,color:eq.color});
            echoQueue.splice(ei,1);
        }
    }
    // Packet Storm - periodic random shots
    if(upgrades.packetStorm>0&&!moving){
        if(!player._stormTimer)player._stormTimer=0;
        player._stormTimer+=dt;
        if(player._stormTimer>=Math.max(600,1800-upgrades.packetStorm*400)){
            player._stormTimer=0;
            const skin=_frameSkin;
            for(let ps=0;ps<upgrades.packetStorm+1;ps++){
                const a=Math.random()*6.28;
                projectiles.push({x:player.x,y:player.y,vx:Math.cos(a)*PROJ_SPEED,vy:Math.sin(a)*PROJ_SPEED,
                    dmg:PROJ_DAMAGE*(1+getPermVal('pDmg'))+upgrades.damage*0.3,radius:PROJ_RADIUS,pierce:0,hit:new Set(),trail:[],life:60,color:skin.projColor});
            }
        }
    }
    // Self Patch - periodic small heal
    if(upgrades.selfPatch>0){
        if(!player._patchTimer)player._patchTimer=0;
        player._patchTimer+=dt;
        if(player._patchTimer>=5000){
            player._patchTimer=0;
            if(player.hp<player.maxHp){
                const amt=upgrades.selfPatch*5;
                player.hp=Math.min(player.hp+amt,player.maxHp);
                spawnDmg(player.x,player.y-35,`+${amt}`,C.healText);
                spawnP(player.x,player.y,'#55ff99',2,2,8);
            }
        }
    }
    // Crypto Miner - passive coins
    if(upgrades.cryptoMiner>0){
        if(!player._minerTimer)player._minerTimer=0;
        player._minerTimer+=dt;
        if(player._minerTimer>=4000){
            player._minerTimer=0;
            const amt=upgrades.cryptoMiner;
            save.coins+=amt;score+=amt;
            spawnDmg(player.x,player.y-40,`+$${amt}`,'#ffd700');
        }
    }
    // Auto Nav - repel from nearest enemy
    if(upgrades.autoNav&&enemies.length>0){
        let nearest=null,nd=Infinity;
        for(const e of enemies){const dd=dist(player.x,player.y,e.x,e.y);if(dd<nd){nd=dd;nearest=e;}}
        if(nearest&&nd<80){
            const repel=norm(player.x-nearest.x,player.y-nearest.y);
            player.x+=repel.x*1.2;player.y+=repel.y*1.2;
        }
    }
    // Eldritch Protocol - random effect every 3s
    if(upgrades.eldritchProto){
        if(!player._eldTimer)player._eldTimer=0;
        player._eldTimer+=dt;
        if(player._eldTimer>=3000){
            player._eldTimer=0;
            const fx=Math.floor(Math.random()*5);
            if(fx===0){player.hp=Math.min(player.hp+15,player.maxHp);spawnDmg(player.x,player.y-30,'+15','#9900ff');}
            else if(fx===1){activeBuffs.push({id:'dmgUp',timer:2000,maxTimer:2000,label:'DMG',color:'#ff4444'});}
            else if(fx===2){activeBuffs.push({id:'spdUp',timer:2000,maxTimer:2000,label:'SPD',color:'#44ffdd'});}
            else if(fx===3){shake.i=Math.min(shake.i+5,15);VFX.chromaticPulse(0.15);}
            else{for(const e of enemies){if(dist(player.x,player.y,e.x,e.y)<120){e.hp-=10;e.flash=4;}}}
            spawnP(player.x,player.y,'#9900ff',5,3,15);
        }
    }
    // Firewall Core shield regen
    if(upgrades.fwCore>0){
        if(!player._shieldMax)player._shieldMax=upgrades.fwCore*20;
        if(!player._shield)player._shield=0;
        if(!player._shieldRegen)player._shieldRegen=0;
        player._shieldRegen+=dt;
        if(player._shieldRegen>=2000&&player._shield<player._shieldMax){
            player._shieldRegen=0;
            player._shield=Math.min(player._shield+3,player._shieldMax);
        }
    }

    // === EQUIPMENT EFFECT SYSTEMS ===
    // Cooler trail entities
    const coolerFx=eqS.fx&&eqS.fx.cooler;
    if(coolerFx&&(coolerFx.type==='ice'||coolerFx.type==='fire'||coolerFx.type==='void')&&moving){
        if(!player._trailSpawnT)player._trailSpawnT=0;
        player._trailSpawnT+=dt;
        if(player._trailSpawnT>=200){player._trailSpawnT=0;
            if(!player._trailEntities)player._trailEntities=[];
            player._trailEntities.push({x:player.x,y:player.y,life:180,type:coolerFx.type});
            if(player._trailEntities.length>25)player._trailEntities.shift();
        }
    }
    // Update trail entities
    if(player._trailEntities){
        for(let ti=player._trailEntities.length-1;ti>=0;ti--){
            const tr=player._trailEntities[ti];tr.life-=dt/16.67;
            if(tr.life<=0){player._trailEntities.splice(ti,1);continue;}
            for(const e of enemies){
                if(e.spawnAnim>0||dist(tr.x,tr.y,e.x,e.y)>25)continue;
                if(tr.type==='ice'&&!e._iceSlowed){e._iceSlowed=true;e._iceTimer=2000;e.speed*=0.7;}
                if(tr.type==='fire'){e.hp-=(coolerFx?coolerFx.params.dps:4)*dt*0.001;if(e.hp<=0){killEnemy(e,enemies.indexOf(e));break;}}
                if(tr.type==='void'){const pn=norm(tr.x-e.x,tr.y-e.y);e.x+=pn.x*1.5;e.y+=pn.y*1.5;}
            }
        }
    }
    // SSD chain/overclock timers
    const ssdFx2=eqS.fx&&eqS.fx.ssd;
    if(ssdFx2&&ssdFx2.type==='chain'){
        player._ssdChainTimer=(player._ssdChainTimer||0)+dt;
        if(player._ssdChainTimer>=ssdFx2.params.chainInterval){player._ssdChainTimer=0;player._ssdChainActive=ssdFx2.params.chainDur;}
        if(player._ssdChainActive>0)player._ssdChainActive-=dt;
    }
    if(ssdFx2&&ssdFx2.type==='overclock'){
        player._ssdNoCdTimer=(player._ssdNoCdTimer||0)+dt;
        if(player._ssdNoCdTimer>=ssdFx2.params.noCdInterval){player._ssdNoCdTimer=0;player._ssdNoCdActive=ssdFx2.params.noCdDur;}
        if(player._ssdNoCdActive>0)player._ssdNoCdActive-=dt;
    }
    // Firewall timers
    const fwFx3=eqS.fx&&eqS.fx.firewall;
    if(fwFx3){
        if(player._fwHexCd>0)player._fwHexCd-=dt;
        if(fwFx3.type==='dome'){
            player._fwDomeCd=(player._fwDomeCd||0)-dt;
            if(player._fwDomeCd<=0){player._fwDomeCd=fwFx3.params.domeCd;player._fwDomeActive=fwFx3.params.domeDur;}
            if(player._fwDomeActive>0)player._fwDomeActive-=dt;
        }
        if(fwFx3.type==='field'){
            for(const e of enemies){if(dist(player.x,player.y,e.x,e.y)<fwFx3.params.slowRange){e.speed*=(1-fwFx3.params.slowAmt);}}
        }
    }
    // RAM barrier regen
    const ramFx=eqS.fx&&eqS.fx.ram;
    if(ramFx&&ramFx.params.regenRate){
        player._ramRegenTimer=(player._ramRegenTimer||0)+dt;
        if(player._ramRegenTimer>=1000){player._ramRegenTimer=0;
            if(player.hp<player.maxHp){player.hp=Math.min(player.hp+ramFx.params.regenRate,player.maxHp);}
        }
    }
    if(ramFx&&ramFx.params.barrier&&player._ramBarrier<player._ramBarrierMax){
        player._ramBarrier=Math.min(player._ramBarrier+dt*0.003,player._ramBarrierMax);
    }
    // PSU damage aura
    const psuFx3=eqS.fx&&eqS.fx.psu;
    if(psuFx3&&psuFx3.type==='aura'){
        player._psuAuraTimer=(player._psuAuraTimer||0)+dt;
        if(player._psuAuraTimer>=500){player._psuAuraTimer=0;
            for(let ei2=enemies.length-1;ei2>=0;ei2--){const e=enemies[ei2];if(dist(player.x,player.y,e.x,e.y)<psuFx3.params.auraRange){
                e.hp-=psuFx3.params.auraDps;e.flash=2;if(e.hp<=0){killEnemy(e,ei2);}}}
        }
    }

    // Buffs
    for(let i=activeBuffs.length-1;i>=0;i--){activeBuffs[i].timer-=dt;if(activeBuffs[i].timer<=0)activeBuffs.splice(i,1);}

    // Projectiles (hard cap prevents cascade explosion)
    if(projectiles.length>60){projectiles.length=60;}
    for(let i=projectiles.length-1;i>=0;i--){
        const p=projectiles[i];
        if(!p.trail)p.trail=[];p.trail.push([p.x,p.y]);if(p.trail.length>10)p.trail.shift();
        // Target Lock - homing projectiles
        if(upgrades.targetLock&&enemies.length>0&&!p._split){
            let nt=null,ntd=Infinity;
            for(const e of enemies){if(e.spawnAnim>0.5)continue;const dd=dist(p.x,p.y,e.x,e.y);if(dd<ntd){ntd=dd;nt=e;}}
            if(nt&&ntd<250){const tDir=norm(nt.x-p.x,nt.y-p.y);const str=0.12;
                p.vx+=(tDir.x*PROJ_SPEED-p.vx)*str;p.vy+=(tDir.y*PROJ_SPEED-p.vy)*str;
                const spd=Math.hypot(p.vx,p.vy);if(spd>0){p.vx=p.vx/spd*PROJ_SPEED;p.vy=p.vy/spd*PROJ_SPEED;}}
        }
        // GPU quantum homing (weaker than targetLock)
        if(p.gpuType==='quantum'&&enemies.length>0&&!p._split){
            let qnt=null,qntd=Infinity;
            for(const e of enemies){if(e.spawnAnim>0.5)continue;const dd=dist(p.x,p.y,e.x,e.y);if(dd<qntd){qntd=dd;qnt=e;}}
            if(qnt&&qntd<200){const tDir=norm(qnt.x-p.x,qnt.y-p.y);
                p.vx+=(tDir.x*PROJ_SPEED-p.vx)*0.06;p.vy+=(tDir.y*PROJ_SPEED-p.vy)*0.06;
                const spd2=Math.hypot(p.vx,p.vy);if(spd2>0){p.vx=p.vx/spd2*PROJ_SPEED;p.vy=p.vy/spd2*PROJ_SPEED;}}
        }
        p.x+=p.vx;p.y+=p.vy;p.life--;
        if(p.life<=0||p.x<-60||p.x>arena.w+60||p.y<-60||p.y>arena.h+60){projectiles.splice(i,1);continue;}
        for(let j=enemies.length-1;j>=0;j--){
            const e=enemies[j];if(p.hit.has(j)||e.spawnAnim>0.5)continue;
            if(e.type==='cloaker'&&!e.visible)continue;
            if(dist(p.x,p.y,e.x,e.y)<p.radius+e.radius*(1-e.spawnAnim)){
                const def=eqS.defense||0;
                if(e.shieldHp&&e.shieldHp>0){e.shieldHp=Math.max(0,e.shieldHp-p.dmg);e.shieldRegen=0;e.flash=4;
                    spawnDmg(e.x,e.y-e.radius-8,'SHIELD',C.shieldGlow);spawnP(e.x,e.y,C.shieldGlow,3,2,8);
                    if(e.shieldHp>0){p.hit.add(j);if(p.pierce<=0){projectiles.splice(i,1);break;}else p.pierce--;continue;}}
                e.hp-=p.dmg;e.flash=8;e.kb=10;
                const k=norm(e.x-player.x,e.y-player.y);e.kbX=k.x;e.kbY=k.y;
                // GPU hit effects
                if(p.gpuType==='void_orb'){e.kb=15;}
                spawnDmg(e.x,e.y-e.radius-5,(p.dmg*10|0)/10,C.dmgText);
                AudioEngine.hit();
                // Skin hit effects
                const _sk2=_frameSkin||getSkin();
                const skinFx2=_sk2.effect||'none';
                if(skinFx2==='ice'&&e.speed>0.3){e._iceSlowed=true;e._iceTimer=2000;e.speed*=0.7;} // ice slows 30%
                if(skinFx2==='solar'||skinFx2==='blood'){
                    if(!e._burnTimer){e._burnTimer=0;e._burnDmg=p.dmg*0.08;e._burnDur=2000;} // burn 8% dmg/tick
                    e._burnTimer=e._burnDur; // refresh burn
                }
                if(skinFx2==='void'){e.kb=15;} // void = extra knockback
                if(skinFx2==='neon'){spawnP(e.x,e.y,_sk2.color,3,3,8);} // neon = extra particles
                // Corruption Stack
                if(upgrades.corruptStack>0){
                    if(!e._corrupt)e._corrupt=0;
                    e._corrupt+=upgrades.corruptStack;
                    if(e._corrupt>=5+upgrades.corruptStack*2){
                        e._corrupt=0;e.hp-=20*upgrades.corruptStack;
                        spawnRing(e.x,e.y,'#aa00ff',10,4,15);
                        spawnP(e.x,e.y,'#aa00ff',8,4,12);
                        for(const ne of enemies){if(ne!==e&&dist(ne.x,ne.y,e.x,e.y)<60){ne.hp-=10*upgrades.corruptStack;ne.flash=4;}}
                    }
                }
                // Freeze Byte
                if(upgrades.freezeByte>0&&Math.random()<0.1*upgrades.freezeByte){
                    e._frozen=true;e._freezeTimer=2000;
                    spawnP(e.x,e.y,'#88ddff',4,3,10);
                }
                // Overheat DOT
                if(upgrades.overheat>0){
                    if(!e._overheat)e._overheat=0;
                    e._overheat=3000;e._overheatDmg=upgrades.overheat*2;
                }
                // Memory Scramble
                if(upgrades.memScramble>0&&Math.random()<0.15*upgrades.memScramble){
                    e._confused=true;e._confuseTimer=2000;
                }
                // Gravity Packet - pull nearby enemies
                if(upgrades.gravityPacket>0){
                    for(const ne of enemies){
                        if(ne!==e){const gd=dist(ne.x,ne.y,e.x,e.y);
                            if(gd<80+upgrades.gravityPacket*30&&gd>1){
                                const gn=norm(e.x-ne.x,e.y-ne.y);
                                ne.x+=gn.x*2*upgrades.gravityPacket;ne.y+=gn.y*2*upgrades.gravityPacket;
                            }
                        }
                    }
                }
                // Void Link - shared damage
                if(upgrades.voidLink>0){
                    const linkDmg=p.dmg*0.15*upgrades.voidLink;
                    for(const ne of enemies){if(ne!==e&&dist(ne.x,ne.y,e.x,e.y)<80){ne.hp-=linkDmg;ne.flash=3;}}
                }
                // Polymorph Engine - random bonus effects
                if(upgrades.polyEngine&&Math.random()<0.4){
                    const roll=Math.floor(Math.random()*4);
                    if(roll===0)p.pierce=Math.max(p.pierce,1);
                    else if(roll===1){p._chained=false;}
                    else if(roll===2&&!p._split&&projectiles.length<40){
                        for(let sk=0;sk<2;sk++){const sa=Math.atan2(p.vy,p.vx)+(sk===0?0.4:-0.4);
                            projectiles.push({x:e.x,y:e.y,vx:Math.cos(sa)*PROJ_SPEED*0.7,vy:Math.sin(sa)*PROJ_SPEED*0.7,
                                dmg:p.dmg*0.3,radius:p.radius*0.7,pierce:0,hit:new Set(),trail:[],life:30,color:p.color,_split:true});}
                    }
                    else if(roll===3){const bn=norm(p.vx,p.vy);p.vx=bn.x*PROJ_SPEED;p.vy=bn.y*PROJ_SPEED;p.hit=new Set();p.trail=[];}
                }
                // Glitch hit particles
                spawnP(p.x,p.y,p.color||C.proj,4,4,12,'sq');
                spawnP(e.x+rF(-8,8),e.y+rF(-8,8),'#fff',2,2,8,'sq');
                shake.i=Math.min(shake.i+2,15);
                VFX.spawnImpact(e.x, e.y, p.color || '#fff', 10);
                if(e.hp<=0){ VFX.chromaticPulse(0.08); shake.i=Math.min(shake.i+4,15); }
                if(e.hp<=0)killEnemy(e,j);
                // Chain lightning: zap nearby enemy
                if(upgrades.chain>0&&!p._chained){
                    let chainTarget=null,chainDist=999;
                    for(let ck=0;ck<enemies.length;ck++){
                        if(ck===j||p.hit.has(ck))continue;
                        const cd2=dist(e.x,e.y,enemies[ck].x,enemies[ck].y);
                        if(cd2<120+upgrades.chain*40&&cd2<chainDist){chainDist=cd2;chainTarget=enemies[ck];}
                    }
                    if(chainTarget){
                        const chainDmg=p.dmg*0.4*upgrades.chain;
                        chainTarget.hp-=chainDmg;chainTarget.flash=6;
                        spawnDmg(chainTarget.x,chainTarget.y-chainTarget.radius-5,(chainDmg*10|0)/10,'#88ddff');
                        if(!p._chains)p._chains=[];
                        p._chains.push({x1:e.x,y1:e.y,x2:chainTarget.x,y2:chainTarget.y,life:8});
                        spawnP(chainTarget.x,chainTarget.y,'#88ddff',3,3,8);
                        if(chainTarget.hp<=0){const ci2=enemies.indexOf(chainTarget);if(ci2>=0)killEnemy(chainTarget,ci2);}
                    }
                }
                // Ricochet: bounce to another enemy
                if((upgrades.ricochet>0||upgrades.mirrorCache>0)&&(p._bounces||0)<(upgrades.ricochet||0)+(upgrades.mirrorCache||0)){
                    let ricTarget=null,ricDist=999;
                    for(let rk=0;rk<enemies.length;rk++){
                        if(rk===j||p.hit.has(rk))continue;
                        const rd2=dist(e.x,e.y,enemies[rk].x,enemies[rk].y);
                        if(rd2<200&&rd2<ricDist){ricDist=rd2;ricTarget=enemies[rk];}
                    }
                    if(ricTarget){
                        const rDir=norm(ricTarget.x-e.x,ricTarget.y-e.y);
                        p.x=e.x;p.y=e.y;p.vx=rDir.x*PROJ_SPEED;p.vy=rDir.y*PROJ_SPEED;
                        p._bounces=(p._bounces||0)+1;p.trail=[];
                        p.hit=new Set();p._bounced=true;
                        spawnP(e.x,e.y,'#ffdd44',3,3,8);
                    }
                }
                // Split shot: create 2 new projectiles
                if(upgrades.splitshot>0&&!p._split&&projectiles.length<40){
                    const skin2=_frameSkin||getSkin();
                    const splitCount=upgrades.dataForkPlus?3:2;
                    for(let sk=0;sk<splitCount;sk++){
                        const sa=Math.atan2(p.vy,p.vx)+((sk-(splitCount-1)/2)*0.4);
                        projectiles.push({x:e.x,y:e.y,vx:Math.cos(sa)*PROJ_SPEED*0.8,vy:Math.sin(sa)*PROJ_SPEED*0.8,
                            dmg:p.dmg*0.3*upgrades.splitshot,radius:p.radius*0.7,pierce:0,hit:new Set(),trail:[],life:40,
                            color:skin2.projColor,_split:true});
                    }
                    spawnP(e.x,e.y,'#ff66aa',4,3,10);
                }
                p.hit.add(j);
                if(p._bounced){p._bounced=false;break;}
                if(p.pierce<=0){projectiles.splice(i,1);break;}else p.pierce--;
            }
        }
    }

    // Projectiles 10+ achievement
    if(projectiles.length>=10&&!hasAchieve('proj_10')){save.stats._proj10=(save.stats._proj10||0)+1;writeSave();checkAchievements();}

    // Performance caps (critical for infinite mode)
    if(infiniteMode){
        if(enemyBullets.length>INF_MAX_BULLETS){enemyBullets.length=INF_MAX_BULLETS;}
        const maxP=Math.min(INF_MAX_PARTICLES,gfxMaxParticles());
        if(particlePool.length>maxP){particlePool.splice(0,particlePool.length-maxP);}
        // projectile cap handled by perception radius
        if(xpOrbs.length>150){// merge excess into direct XP
            const excess=xpOrbs.splice(0,xpOrbs.length-80);
            let totalXp=0;for(const o of excess)totalXp+=o.val||1;
            playerXP+=totalXp;
        }
        if(coins.length>100){// give excess directly
            const excess=coins.splice(0,coins.length-60);
            let totalC=0;for(const c of excess)totalC+=c.val||1;
            save.coins+=totalC;save.stats.totalCoins+=totalC;
        }
        if(dmgTexts.length>30)dmgTexts.splice(0,dmgTexts.length-15);
        if(lootDrops.length>40)lootDrops.splice(0,lootDrops.length-20);
    }
    // Remove projectiles outside perception radius (replaces hard cap)
    for(let pi=projectiles.length-1;pi>=0;pi--){
        if(dist(projectiles[pi].x,projectiles[pi].y,player.x,player.y)>PERCEPTION_RADIUS){projectiles.splice(pi,1);}
    }
    if(particlePool.length>gfxMaxParticles()){particlePool.splice(0,particlePool.length-gfxMaxParticles());}
    const canShoot=!infiniteMode||enemyBullets.length<INF_MAX_BULLETS-10;

    // === ENEMY AI & PHYSICS ===
    const eventSpdMult=(activeEvent&&activeEvent.id==='corruption')?1.3:(activeEvent&&activeEvent.id==='greed_mode')?1.3:1;
    const eventStun=(activeEvent&&activeEvent.id==='emp');
    for(let i=enemies.length-1;i>=0;i--){
        const e=enemies[i];
        e.phase+=dt*.003;e.tentPhase+=dt*.005;
        e.blink-=dt;if(e.blink<=0){e.blinking=!e.blinking;e.blink=e.blinking?120:200+rF(0,400);}
        if(e.spawnAnim>0){e.spawnAnim=Math.max(0,e.spawnAnim-dt*.003);continue;}
        // Freeze effect
        if(e._frozen){e._freezeTimer-=dt;if(e._freezeTimer<=0){e._frozen=false;}else continue;}
        // Overheat DOT
        if(e._overheat>0){e._overheat-=dt;e.hp-=e._overheatDmg*dt*0.001;
            if(Math.random()>0.9)spawnP(e.x+rF(-5,5),e.y+rF(-5,5),'#ff3300',1,2,6);
            if(e.hp<=0){killEnemy(e,i);continue;}}
        // Confusion - reverse direction
        if(e._confused){e._confuseTimer-=dt;if(e._confuseTimer<=0)e._confused=false;}
        // Skin effects: burn damage over time
        if(e._burnTimer>0){
            e._burnTimer-=dt;
            if(((e._burnTimer/300)|0)%2===0){e.hp-=e._burnDmg*dt*0.002;
                if(Math.random()>0.8)spawnP(e.x+rF(-5,5),e.y+rF(-5,5),'#ff6622',1,2,8);}
            if(e.hp<=0){killEnemy(e,i);continue;}
        }
        // Skin effects: ice slow recovery
        if(e._iceSlowed){e._iceTimer-=dt;if(e._iceTimer<=0){e._iceSlowed=false;}}
        if(eventStun&&!e.isBoss){e.x=clamp(e.x,e.radius,arena.w-e.radius);e.y=clamp(e.y,e.radius,arena.h-e.radius);if(e.flash>0)e.flash--;continue;}
        const origSpd=e.speed;e.speed*=eventSpdMult;
        if(e._iceSlowed)e.speed*=0.7; // ice slow stacks with speed
        const dx=player.x-e.x,dy=player.y-e.y,d=Math.max(0.1,dist(e.x,e.y,player.x,player.y));
        if(e.kb>0){e.x+=e.kbX*e.kb*.5;e.y+=e.kbY*e.kb*.5;e.kb-=1;
            if(e._confused){e.x-=dx/d*e.speed*0.5;e.y-=dy/d*e.speed*0.5;}
        }else{
            // === SMART MOVEMENT AI ===
            const dir=norm(dx,dy);
            // Dodge: check nearby projectiles and strafe away
            let dodgeX=0,dodgeY=0;
            if(e.type!=='swarm'&&e.type!=='bomber'){
                for(let pi=0;pi<projectiles.length&&pi<8;pi++){
                    const pr=projectiles[pi];const pd=dist(pr.x,pr.y,e.x,e.y);
                    if(pd<80+e.radius){
                        const pdir=norm(e.x-pr.x,e.y-pr.y);
                        dodgeX+=pdir.x*(1-pd/100)*0.6;dodgeY+=pdir.y*(1-pd/100)*0.6;
                    }
                }
            }

            if(e.type==='melee'||e.isBoss){
                // Melee: zigzag chase with dodge + flanking
                if(d>e.radius+player.radius){
                    const w=Math.sin(e.phase*3)*.35;
                    const flank=Math.sin(e.phase*1.5)*.2; // slight flanking
                    e.x+=(dir.x+dir.y*(w+flank)+dodgeX)*e.speed;
                    e.y+=(dir.y-dir.x*(w+flank)+dodgeY)*e.speed;
                }
                // Melee shooting
                if(e.type==='melee'&&e.shootTimer!==undefined&&canShoot){
                    e.shootTimer+=dt;
                    if(e.shootTimer>=e.shootCD&&d<250){e.shootTimer=0;
                        const ldir=predictAim(e.x,e.y,2.8);
                        enemyBullets.push({x:e.x,y:e.y,vx:ldir.x*2.8,vy:ldir.y*2.8,radius:4,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});
                        AudioEngine.enemyShoot();}
                }
            }else if(e.type==='tanker'){
                // Tanker: slow charge, speed burst when close
                const chargeMult=d<120?1.6:1;
                if(d>e.radius+player.radius+10){
                    e.x+=(dir.x+dodgeX)*e.speed*chargeMult;e.y+=(dir.y+dodgeY)*e.speed*chargeMult;}
            }else if(e.type==='swarm'){
                // Swarm: group behavior - follow nearest ally or player
                if(d>e.radius+player.radius){
                    const w=Math.sin(e.phase*5)*.4;
                    // Slight separation from other swarm
                    let sepX=0,sepY=0;
                    for(const other of enemies){
                        if(other===e||other.type!=='swarm')continue;
                        const sd=dist(e.x,e.y,other.x,other.y);
                        if(sd<25&&sd>1){const sn=norm(e.x-other.x,e.y-other.y);sepX+=sn.x*0.3;sepY+=sn.y*0.3;}
                    }
                    e.x+=(dir.x+dir.y*w+sepX)*e.speed;e.y+=(dir.y-dir.x*w+sepY)*e.speed;
                }
            }else if(e.type==='tele'){
                // Tele: teleport to flanking position, shoot immediately after
                e.teleTimer=(e.teleTimer||0)+dt;
                if(e.teleTimer>=e.teleCD){
                    e.teleTimer=0;
                    // Teleport to BEHIND player (flanking)
                    const behindAngle=Math.atan2(-player.facing.y,-player.facing.x)+rF(-0.8,0.8);
                    const td=70+Math.random()*50;
                    e.x=clamp(player.x+Math.cos(behindAngle)*td,e.radius,arena.w-e.radius);
                    e.y=clamp(player.y+Math.sin(behindAngle)*td,e.radius,arena.h-e.radius);
                    spawnP(e.x,e.y,C.teleGlow,10,4,15);AudioEngine.teleport();spawnRing(e.x,e.y,C.teleGlow,8,3,12);
                    // Instant shot after teleport
                    if(e.shootTimer!==undefined){e.shootTimer=e.shootCD-100;}
                }
                if(d>150){e.x+=(dir.x+dodgeX)*e.speed;e.y+=(dir.y+dodgeY)*e.speed;}
                if(e.shootTimer!==undefined){e.shootTimer+=dt;
                    if(e.shootTimer>=e.shootCD){e.shootTimer=0;const sd=predictAim(e.x,e.y,4.5);
                        enemyBullets.push({x:e.x,y:e.y,vx:sd.x*4.5,vy:sd.y*4.5,radius:5,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});
                        AudioEngine.enemyShoot();}}
            }else if(e.type==='ranged'){
                // Ranged: smart kiting with strafing, backs into walls awareness
                const ideal=170;
                const nearWall=e.x<80||e.x>arena.w-80||e.y<80||e.y>arena.h-80;
                if(d>ideal+40){e.x+=(dir.x+dodgeX)*e.speed;e.y+=(dir.y+dodgeY)*e.speed;}
                else if(d<ideal-40||nearWall){
                    // Strafe away at angle instead of straight back
                    const fleeAng=Math.atan2(-dy,-dx)+(nearWall?Math.sin(e.phase)*1.2:Math.sin(e.phase)*0.5);
                    e.x+=Math.cos(fleeAng)*e.speed*0.8;e.y+=Math.sin(fleeAng)*e.speed*0.8;
                }else{
                    const strafeDir=Math.sin(e.phase*2)>0?1:-1;
                    e.x+=(dir.y*strafeDir+dodgeX)*e.speed*.5;e.y+=(-dir.x*strafeDir+dodgeY)*e.speed*.5;
                }
            }
            // Shooting for ranged/boss (with prediction)
            if((e.type==='ranged'||e.isBoss)&&e.shootTimer!==undefined&&canShoot){
                e.shootTimer+=dt;
                if(e.shootTimer>=e.shootCD){e.shootTimer=0;
                    const pdir=predictAim(e.x,e.y,e.isBoss?4.5:3.8);
                    if(e.isBoss){
                        const bpDmg=Math.max(10,Math.ceil(e.damage*0.6));
                        e.atkPattern=(e.atkPattern+1)%3;
                        const ba2=Math.atan2(pdir.y,pdir.x);
                        if(e.atkPattern===0){for(let a=-2;a<=2;a++){const ang=ba2+a*.3;
                            enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang)*4.5,vy:Math.sin(ang)*4.5,radius:7,dmg:bpDmg,boss:true,phase:rF(0,6.28)});}}
                        else if(e.atkPattern===1){for(let a=0;a<8;a++){const ang=(6.28/8)*a+e.phase;
                            enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang)*3.5,vy:Math.sin(ang)*3.5,radius:6,dmg:bpDmg,boss:true,phase:rF(0,6.28)});}}
                        else{for(let a=-1;a<=1;a++){const ang=ba2+a*.15;
                            enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang)*5.5,vy:Math.sin(ang)*5.5,radius:8,dmg:bpDmg,boss:true,phase:rF(0,6.28)});}}
                        shake.i=Math.min(shake.i+3,15);
                    }else{AudioEngine.enemyShoot();
                        enemyBullets.push({x:e.x,y:e.y,vx:pdir.x*3.8,vy:pdir.y*3.8,radius:5,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});}
                }
            }
        }
        // === SPECIAL ENEMY AIs ===
        if(e.type==='splitter'){
            // Zigzag rush, speeds up when low HP
            const hpPct=e.hp/e.maxHp;const rushMult=hpPct<0.4?1.5:1;
            e.x+=dx/d*e.speed*rushMult*(1+Math.sin(e.phase*2)*.3);
            e.y+=dy/d*e.speed*rushMult*(1+Math.cos(e.phase*2)*.3);
        }
        if(e.type==='shield'){
            // Orbit player and block projectiles for allies
            const idealD=130;const ang=Math.atan2(dy,dx);
            // Try to position between player and nearest low-hp ally
            let guardX=0,guardY=0;
            for(const ally of enemies){
                if(ally===e||ally.type==='shield'||ally.type==='swarm')continue;
                if(ally.hp<ally.maxHp*0.5&&dist(e.x,e.y,ally.x,ally.y)<150){
                    const toAlly=norm(ally.x-e.x,ally.y-e.y);
                    guardX-=toAlly.x*0.3;guardY-=toAlly.y*0.3;break;
                }
            }
            if(d>idealD+30){e.x+=(dx/d+guardX)*e.speed;e.y+=(dy/d+guardY)*e.speed;}
            else if(d<idealD-30){e.x+=(-dx/d+guardX)*e.speed;e.y+=(-dy/d+guardY)*e.speed;}
            else{e.x+=(Math.cos(ang+1.57)+guardX)*e.speed*.7;e.y+=(Math.sin(ang+1.57)+guardY)*e.speed*.7;}
            e.shieldRegen+=dt;if(e.shieldRegen>5000&&e.shieldHp<e.shieldMax){e.shieldHp++;e.shieldRegen=0;}
        }
        if(e.type==='healer'){
            // Flee from player, move toward most wounded ally
            let targetAlly=null,worstHp=1;
            for(const ally of enemies){
                if(ally===e)continue;const hpR=ally.hp/ally.maxHp;
                if(hpR<worstHp&&dist(e.x,e.y,ally.x,ally.y)<200){worstHp=hpR;targetAlly=ally;}
            }
            if(d<150){e.x-=dx/d*e.speed;e.y-=dy/d*e.speed;}
            else if(targetAlly){const td2=norm(targetAlly.x-e.x,targetAlly.y-e.y);
                e.x+=td2.x*e.speed*0.6;e.y+=td2.y*e.speed*0.6;}
            else{e.x+=Math.cos(e.phase)*e.speed*.3;e.y+=Math.sin(e.phase)*e.speed*.3;}
            e.healTimer+=dt;
            if(e.healTimer>=e.healCD){e.healTimer=0;
                for(const ally of enemies){if(ally!==e&&dist(e.x,e.y,ally.x,ally.y)<120&&ally.hp<ally.maxHp){
                    ally.hp=Math.min(ally.hp+1,ally.maxHp);spawnP(ally.x,ally.y,C.healerGlow,3,2,10);}}}
        }
        if(e.type==='bomber'){
            // Rush with slight prediction of player movement
            const predX2=player.x+(joystick.active?joystick.dx*0.2:0);
            const predY2=player.y+(joystick.active?joystick.dy*0.2:0);
            const bdir=norm(predX2-e.x,predY2-e.y);
            e.x+=bdir.x*e.speed;e.y+=bdir.y*e.speed;
            if(d<55&&!e.fusing){e.fusing=true;e.fuseTimer=0;}
            if(e.fusing){e.fuseTimer+=dt;e.flash=(e.fuseTimer/100|0)%2;
                if(e.fuseTimer>1200){
                    spawnRing(e.x,e.y,C.bomberGlow,16,6,20);spawnP(e.x,e.y,C.danger,20,5,25);shake.i=10;
                    if(dist(e.x,e.y,player.x,player.y)<80&&player.invincible<=0)hurtPlayer(e.damage,'Bomber (explosao)','bomber');
                    e.speed=origSpd;enemies.splice(i,1);AudioEngine.bossKill();continue;}}
        }
        if(e.type==='necro'){
            // Stay at medium range, summon when safe, retreat when pressured
            const pressured=d<100;
            if(pressured){e.x-=dx/d*e.speed*1.2;e.y-=dy/d*e.speed*1.2;}
            else if(d>220){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            else{const sa=Math.atan2(dy,dx);e.x+=Math.cos(sa+1.57)*e.speed*.4;e.y+=Math.sin(sa+1.57)*e.speed*.4;}
            e.summonTimer+=dt;
            if(e.summonTimer>=e.summonCD&&enemies.length<60&&!pressured){e.summonTimer=0;
                for(let ns=0;ns<2;ns++){const ne=createEnemy('swarm',e.x+rF(-30,30),e.y+rF(-30,30));enemies.push(ne);}
                spawnRing(e.x,e.y,C.necroGlow,8,3,15);}
        }
        if(e.type==='sniper'){
            // Flee to max range, reposition if cornered, lead targeting
            const nearWall2=e.x<60||e.x>arena.w-60||e.y<60||e.y>arena.h-60;
            if(d<200||nearWall2){
                const fleeAng2=Math.atan2(-dy,-dx)+(nearWall2?Math.sin(e.phase*2)*1.5:0);
                e.x+=Math.cos(fleeAng2)*e.speed*1.3;e.y+=Math.sin(fleeAng2)*e.speed*1.3;
            }
            e.shootTimer+=dt;
            if(e.shootTimer>=e.shootCD){e.shootTimer=0;
                const sdir=predictAim(e.x,e.y,7);
                enemyBullets.push({x:e.x,y:e.y,vx:sdir.x*7,vy:sdir.y*7,radius:4,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});
                AudioEngine.enemyShoot();}
        }
        if(e.type==='parasite'){
            // Fast flanking approach, tries to circle behind player
            const behindAng=Math.atan2(-player.facing.y,-player.facing.x);
            const targetX=player.x+Math.cos(behindAng)*60;
            const targetY=player.y+Math.sin(behindAng)*60;
            const td3=norm(targetX-e.x,targetY-e.y);
            e.x+=td3.x*e.speed*(1+Math.sin(e.phase*3)*.2);
            e.y+=td3.y*e.speed*(1+Math.cos(e.phase*3)*.2);
        }
        if(e.type==='cloaker'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.cloakTimer+=dt;
            if(e.visible&&e.cloakTimer>e.cloakCD){e.visible=false;e.cloakTimer=0;}
            if(!e.visible&&e.cloakTimer>1500){e.visible=true;e.cloakTimer=0;}
        }
        // --- NEW ENEMY AIs ---
        if(e.type==='wanna'){
            // Swarm chase, speed boost near allies
            let nearAllies=0;for(const o of enemies){if(o!==e&&o.type==='wanna'&&dist(e.x,e.y,o.x,o.y)<60)nearAllies++;}
            const spdBoost=1+nearAllies*0.15;
            e.x+=dx/d*e.speed*spdBoost;e.y+=dy/d*e.speed*spdBoost;
        }
        if(e.type==='zeus'){
            // Orbit player and shoot
            const ideal2=150;const ang2=Math.atan2(dy,dx);
            if(d>ideal2+30){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            else if(d<ideal2-30){e.x-=dx/d*e.speed;e.y-=dy/d*e.speed;}
            else{e.x+=Math.cos(ang2+1.57)*e.speed*.6;e.y+=Math.sin(ang2+1.57)*e.speed*.6;}
            e.shootTimer+=dt;if(e.shootTimer>=e.shootCD){e.shootTimer=0;const sd=predictAim(e.x,e.y,3);
                enemyBullets.push({x:e.x,y:e.y,vx:sd.x*3,vy:sd.y*3,radius:4,dmg:e.damage,boss:false,src:'zeus',phase:rF(0,6.28)});AudioEngine.enemyShoot();}
        }
        if(e.type==='crypter'){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
        if(e.type==='trail'){
            e.x+=dx/d*e.speed*(1+Math.sin(e.phase*4)*0.2);e.y+=dy/d*e.speed*(1+Math.cos(e.phase*4)*0.2);
            e.trailTimer+=dt;if(e.trailTimer>500){e.trailTimer=0;
                lootDrops.push({x:e.x,y:e.y,type:'damageZone',phase:0,life:180,dmg:5});}
        }
        if(e.type==='stux'){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
        if(e.type==='emotet'){
            const ideal3=140;if(d>ideal3+30){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            else if(d<ideal3-20){e.x-=dx/d*e.speed*.6;e.y-=dy/d*e.speed*.6;}
            e.shootTimer+=dt;if(e.shootTimer>=e.shootCD){e.shootTimer=0;
                const sd=predictAim(e.x,e.y,4);for(let bi=0;bi<3;bi++){
                    const delay=bi*80;setTimeout(()=>{if(!e||e.hp<=0)return;
                        enemyBullets.push({x:e.x,y:e.y,vx:sd.x*4,vy:sd.y*4,radius:4,dmg:e.damage,boss:false,src:'emotet',phase:rF(0,6.28)});},delay);}
                AudioEngine.enemyShoot();}
        }
        if(e.type==='ryuk'){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
        if(e.type==='trick'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.cloakTimer+=dt;if(e.visible&&e.cloakTimer>e.cloakCD){e.visible=false;e.cloakTimer=0;}
            if(!e.visible&&e.cloakTimer>1200){e.visible=true;e.cloakTimer=0;}
        }
        if(e.type==='conficker'){
            let sepX2=0,sepY2=0;for(const o of enemies){if(o!==e&&o.type==='conficker'&&dist(e.x,e.y,o.x,o.y)<30){const sn=norm(e.x-o.x,e.y-o.y);sepX2+=sn.x*0.3;sepY2+=sn.y*0.3;}}
            e.x+=(dx/d+sepX2)*e.speed;e.y+=(dy/d+sepY2)*e.speed;
        }
        if(e.type==='darkcomet'){
            const ang3=Math.atan2(dy,dx);e.x+=Math.cos(ang3+1.57)*e.speed*.5;e.y+=Math.sin(ang3+1.57)*e.speed*.5;
            if(d>200){e.x+=dx/d*e.speed*.3;e.y+=dy/d*e.speed*.3;}
            e.shootTimer+=dt;if(e.shootTimer>=e.shootCD){e.shootTimer=0;
                for(let a3=0;a3<6;a3++){const ang4=(6.28/6)*a3+e.phase;
                    enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang4)*3,vy:Math.sin(ang4)*3,radius:4,dmg:e.damage,boss:false,src:'darkcomet',phase:rF(0,6.28)});}AudioEngine.enemyShoot();}
        }
        if(e.type==='flamedot'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            if(d<player.radius+e.radius+20&&player.invincible<=0){e.dotTimer+=dt;
                if(e.dotTimer>500){e.dotTimer=0;hurtPlayer(5,'Flame.Dot (queimadura)','flamedot');spawnP(player.x,player.y,'#ff4500',2,2,6);}}
        }
        if(e.type==='hydra'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.duplicateTimer+=dt;if(e.duplicateTimer>=e.duplicateCD&&enemies.length<50){e.duplicateTimer=0;
                const ne=createEnemy('hydra',e.x+rF(-20,20),e.y+rF(-20,20));ne.hp=Math.ceil(e.hp*0.5);ne.maxHp=ne.hp;ne.duplicateCD=e.duplicateCD*1.5;
                enemies.push(ne);spawnRing(e.x,e.y,C.hydraGlow,6,3,10);}
        }
        if(e.type==='nullbyte'){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
        if(e.type==='echo'){
            // Mirror player movement direction
            const pdir2=player.facing||{x:0,y:-1};
            e.x+=pdir2.x*e.speed*0.7+dx/d*e.speed*0.3;e.y+=pdir2.y*e.speed*0.7+dy/d*e.speed*0.3;
        }
        if(e.type==='lagworm'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            // Slow aura: if player is within range, reduce speed
            if(e.slowAura&&d<80&&player.invincible<=0){player.speed=Math.max(1.5,PLAYER_SPEED*0.6);}
        }
        // Elite AIs
        if(e.type==='zeusabyss'){
            const ang5=Math.atan2(dy,dx);e.x+=Math.cos(ang5+1.57)*e.speed*.5;e.y+=Math.sin(ang5+1.57)*e.speed*.5;
            e.teleTimer+=dt;if(e.teleTimer>=e.teleCD){e.teleTimer=0;
                const ta=Math.random()*6.28,td2=80+Math.random()*50;
                e.x=clamp(player.x+Math.cos(ta)*td2,e.radius,arena.w-e.radius);
                e.y=clamp(player.y+Math.sin(ta)*td2,e.radius,arena.h-e.radius);
                spawnP(e.x,e.y,C.zeusAbyssGlow,8,4,12);AudioEngine.teleport();}
            e.shootTimer+=dt;if(e.shootTimer>=e.shootCD){e.shootTimer=0;
                for(let a5=0;a5<8;a5++){const ang6=(6.28/8)*a5+e.phase;
                    enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang6)*3.5,vy:Math.sin(ang6)*3.5,radius:5,dmg:e.damage,boss:false,src:'zeusabyss',phase:rF(0,6.28)});}AudioEngine.enemyShoot();}
        }
        if(e.type==='reaper'){
            e.dashTimer+=dt;
            if(e.dashing){e.x+=e.dashVx;e.y+=e.dashVy;e.dashTimer+=dt;
                if(e.dashTimer>200){e.dashing=false;e.dashTimer=0;}}
            else{e.x+=dx/d*e.speed*0.5;e.y+=dy/d*e.speed*0.5;
                if(e.dashTimer>=e.dashCD&&d<200){e.dashing=true;e.dashTimer=0;
                    const dd=norm(dx,dy);e.dashVx=dd.x*8;e.dashVy=dd.y*8;
                    spawnP(e.x,e.y,C.reaperGlow,6,4,10);}}
        }
        if(e.type==='fwwarden'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.shieldRegen+=dt;if(e.shieldRegen>4000&&e.shieldHp<e.shieldMax){e.shieldHp++;e.shieldRegen=0;}
        }
        if(e.type==='voidspawn'){
            if(d<130){e.x-=dx/d*e.speed*.5;e.y-=dy/d*e.speed*.5;}
            else if(d>200){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            e.summonTimer+=dt;if(e.summonTimer>=e.summonCD&&enemies.length<55){e.summonTimer=0;
                for(let ns2=0;ns2<2;ns2++){enemies.push(createEnemy('wanna',e.x+rF(-30,30),e.y+rF(-30,30)));}
                spawnRing(e.x,e.y,C.voidSpawnGlow,6,3,10);}
        }
        if(e.type==='glitchph'){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.cloakTimer+=dt;if(e.visible&&e.cloakTimer>e.cloakCD){e.visible=false;e.cloakTimer=0;}
            if(!e.visible&&e.cloakTimer>1000){e.visible=true;e.cloakTimer=0;
                // Attack on uncloak
                e.shootTimer=e.shootCD-50;}
            e.shootTimer+=dt;if(e.shootTimer>=e.shootCD&&e.visible){e.shootTimer=0;const sd=predictAim(e.x,e.y,4);
                enemyBullets.push({x:e.x,y:e.y,vx:sd.x*4,vy:sd.y*4,radius:5,dmg:e.damage,boss:false,src:'glitchph',phase:rF(0,6.28)});AudioEngine.enemyShoot();}
        }
        // Zapper: maintains distance, zaps player with lightning chain
        if(e.type==='zapper'){
            const idealD2=160;
            if(d>idealD2+40){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            else if(d<idealD2-40){e.x-=dx/d*e.speed;e.y-=dy/d*e.speed;}
            else{const sa=Math.atan2(dy,dx);e.x+=Math.cos(sa+1.57)*e.speed*.6;e.y+=Math.sin(sa+1.57)*e.speed*.6;}
            e.zapTimer+=dt;
            if(e.zapTimer>=e.zapCD&&d<e.zapRange){
                e.zapTimer=0;e.flash=4;
                // Store zap line for visual
                e._zapTarget={x:player.x,y:player.y,life:12};
                if(player.invincible<=0)hurtPlayer(e.damage,'Zapper (raio)','zapper');
                spawnP(player.x,player.y,'#44ccff',5,3,10);
                spawnP(e.x,e.y,'#44ccff',3,2,8);
                AudioEngine.enemyShoot();
                if(player.hp<=0)return;
            }
        }
        // Mortar: stays far, lobs explosive bombs at player position
        if(e.type==='mortar'){
            if(d<200){e.x-=dx/d*e.speed*1.2;e.y-=dy/d*e.speed*1.2;}
            else if(d>350){e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;}
            e.mortarTimer+=dt;
            if(e.mortarTimer>=e.mortarCD){
                e.mortarTimer=0;e.flash=3;
                // Lob bomb toward predicted player position
                const mAim=predictAim(e.x,e.y,2);const md2=dist(e.x,e.y,player.x,player.y);
                const bx=player.x+mAim.x*md2*0.15+rF(-15,15),by=player.y+mAim.y*md2*0.15+rF(-15,15);
                lootDrops.push({x:e.x,y:e.y,type:'mortarBomb',targetX:bx,targetY:by,
                    phase:0,life:60,speed:0,progress:0});
                AudioEngine.enemyShoot();
            }
        }
        if(e.type==='miniboss'||e.isMiniBoss){
            e.x+=dx/d*e.speed;e.y+=dy/d*e.speed;
            e.shootTimer+=dt;
            if(e.shootTimer>=e.shootCD){e.shootTimer=0;e.atkPattern=(e.atkPattern+1)%2;
                const mbdir=predictAim(e.x,e.y,4);const ba=Math.atan2(mbdir.y,mbdir.x);
                if(e.atkPattern===0){for(let a=-1;a<=1;a++){const ang=ba+a*.25;
                    enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang)*4,vy:Math.sin(ang)*4,radius:6,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});}}
                else{for(let a=0;a<6;a++){const ang=(6.28/6)*a;
                    enemyBullets.push({x:e.x,y:e.y,vx:Math.cos(ang)*3.5,vy:Math.sin(ang)*3.5,radius:5,dmg:e.damage,boss:false,src:e.type||'enemy',phase:rF(0,6.28)});}}
                shake.i=Math.min(shake.i+2,10);AudioEngine.enemyShoot();}
        }
        // Confused enemies drift away from player
        if(e._confused){e.x-=dx/d*e.speed*0.5;e.y-=dy/d*e.speed*0.5;}
        e.speed=origSpd;
        e.x=clamp(e.x,e.radius,arena.w-e.radius);e.y=clamp(e.y,e.radius,arena.h-e.radius);
        if(e.flash>0)e.flash--;
        // Push enemies out if overlapping player (prevents getting stuck inside)
        const eDist=dist(e.x,e.y,player.x,player.y);
        const minSep=e.radius+player.radius;
        if(e.spawnAnim<=0&&eDist<minSep&&eDist>0.1){
            const pushStr=Math.max(2,(minSep-eDist)*0.4);
            const pn=norm(e.x-player.x,e.y-player.y);
            e.x+=pn.x*pushStr;e.y+=pn.y*pushStr;
        }
        // Contact damage
        if(e.spawnAnim<=0&&eDist<minSep+2&&player.invincible<=0){
            const eName=enemyNames[e.type]||(e.isBoss?'Boss':e.isMiniBoss?'Mini-Boss':e.type);
            hurtPlayer(e.damage,eName+' (contato)',e.type);if(player.hp<=0)return;}
    }

    // Enemy bullets
    for(let i=enemyBullets.length-1;i>=0;i--){
        const b=enemyBullets[i];b.x+=b.vx;b.y+=b.vy;b.phase+=dt*.008;
        if(b.x<-60||b.x>arena.w+60||b.y<-60||b.y>arena.h+60){enemyBullets.splice(i,1);continue;}
        if(dist(b.x,b.y,player.x,player.y)<b.radius+player.radius&&player.invincible<=0){
            const bDmg=b.boss?b.dmg:b.dmg*0.6; // non-boss bullets do 60% damage (boss already reduced at spawn)
            hurtPlayer(bDmg,b.boss?'Boss (projetil)':(b.src||'projetil'),b.boss?'boss':(b.src||'melee'));enemyBullets.splice(i,1);if(player.hp<=0)return;}
    }

    // Coins
    for(let i=coins.length-1;i>=0;i--){
        const c=coins[i];c.phase+=dt*.006;c.age=(c.age||0)+dt;
        if(!c.grounded){c.vy+=c.grav;c.y+=c.vy;if(c.vy>0&&c.vy<.5){c.grounded=true;c.vy=0;}}
        const d=dist(c.x,c.y,player.x,player.y);
            const _psuMag1=(_frameEqS.fx&&_frameEqS.fx.psu&&_frameEqS.fx.psu.params.magnetBonus)||0;
            const coinMagnet=130+(upgrades.magnet||0)*70+(upgrades.magnetPlus||0)*100+_psuMag1;
            if(d<coinMagnet)c.magnet=true;
        if(c.magnet){const dir=norm(player.x-c.x,player.y-c.y);const s=Math.max(3,10-d*.04);c.x+=dir.x*s;c.y+=dir.y*s;}
        if(d<player.radius+COIN_RADIUS){
            const mult=1+getPermVal('pCoinMult');
            const gained=Math.ceil(c.val*mult);
            save.coins+=gained;save.stats.totalCoins+=gained;
            coins.splice(i,1);spawnP(player.x,player.y,C.coin,3,2,8);
            AudioEngine.coin();
        }
    }

    // XP orbs
    for(let i=xpOrbs.length-1;i>=0;i--){
        const o=xpOrbs[i];o.phase+=dt*.006;o.age=(o.age||0)+dt;
        if(!o.grounded){o.vy+=o.grav;o.y+=o.vy;if(o.vy>0&&o.vy<.5){o.grounded=true;o.vy=0;}}
        const d=dist(o.x,o.y,player.x,player.y);
            const _psuMag2=(_frameEqS.fx&&_frameEqS.fx.psu&&_frameEqS.fx.psu.params.magnetBonus)||0;
            const magnetRange=120+(upgrades.magnet||0)*80+(upgrades.magnetPlus||0)*120+_psuMag2;
            if(d<magnetRange)o.magnet=true;
        // Data Scatter - repel XP orbs
        if(activeEvent&&activeEvent.id==='data_scatter'&&d<100){
            const repDir=norm(o.x-player.x,o.y-player.y);o.x+=repDir.x*1.5;o.y+=repDir.y*1.5;
        }
        if(o.magnet){const dir=norm(player.x-o.x,player.y-o.y);const s=Math.max(3,10-d*.05);o.x+=dir.x*s;o.y+=dir.y*s;}
        if(d<player.radius+o.radius){
            xpOrbs.splice(i,1);
            const xpMult=1+getPermVal('pXpMult');
            let gained=Math.ceil((o.val||1)*xpMult);
            // PSU XP bonus
            const psuFx2=_frameEqS.fx&&_frameEqS.fx.psu;
            if(psuFx2&&psuFx2.params.xpBonus)gained=Math.ceil(gained*(1+psuFx2.params.xpBonus));
            // Malware Surge +50% XP
            if(activeEvent&&activeEvent.id==='malware_surge')gained=Math.ceil(gained*1.5);
            if(upgrades.dataDup>0&&Math.random()<0.15*upgrades.dataDup){gained*=2;spawnDmg(player.x,player.y-20,'x2!','#44aaff');}
            playerXP+=gained;
            // Visual feedback scales with value
            const tier=o.tier||0;
            const pColor=tier>=2?'#ffd700':tier>=1?'#44aaff':'#44aa66';
            spawnP(player.x,player.y,pColor,2+tier,2+tier,8+tier*4,'sq');
            if(tier>=2)spawnDmg(player.x,player.y-25,`+${gained}XP`,'#44ddff');
            AudioEngine.xpPickup();
            if(playerXP>=xpToNext){playerXP=0;playerLevel++;xpToNext=Math.floor(XP_PER_LVL+playerLevel*6+playerLevel*playerLevel*1.5);showPowerUps();return;}
        }
    }

    // Loot drops & buffs on ground
    for(let i=lootDrops.length-1;i>=0;i--){
        const l=lootDrops[i];l.phase+=dt*.005;l.life-=dt/16.67;
        // Mortar bomb: flies to target then explodes
        if(l.type==='mortarBomb'){
            l.progress=Math.min(1,l.progress+dt*0.003);
            l.x=lerp(l.x,l.targetX,l.progress*0.1);
            l.y=lerp(l.y,l.targetY,l.progress*0.1);
            if(l.progress>=1||l.life<=0){
                // Explode!
                const exR=70;
                spawnRing(l.targetX,l.targetY,C.mortarGlow,12,5,18);
                spawnP(l.targetX,l.targetY,C.mortarGlow,10,4,15);
                spawnP(l.targetX,l.targetY,'#ff4400',6,3,12);
                shake.i=Math.min(shake.i+4,12);
                if(dist(l.targetX,l.targetY,player.x,player.y)<exR&&player.invincible<=0){
                    hurtPlayer(30,'Mortar (bomba)','mortar');if(player.hp<=0){lootDrops.splice(i,1);return;}
                }
                lootDrops.splice(i,1);continue;
            }
            continue;
        }
        if(l.type==='damageZone'){
            l.life-=dt/16.67; // decrement life so zones expire
            if(l.life<=0){lootDrops.splice(i,1);continue;}
            l.progress=(l.progress||0)+dt*0.001;
            if(dist(l.x,l.y,player.x,player.y)<25&&player.invincible<=0){
                hurtPlayer(l.dmg||5,'Trail (rastro)','trail');
            }
            continue;
        }
        if(l.life<=0){lootDrops.splice(i,1);continue;}
        if(dist(l.x,l.y,player.x,player.y)<player.radius+15){
            if(l.type==='buff'){
                activeBuffs=activeBuffs.filter(b=>b.id!==l.buff.id);
                activeBuffs.push({id:l.buff.id,timer:l.buff.dur,maxTimer:l.buff.dur,label:l.buff.label,color:l.buff.color});
                AudioEngine.buffPickup();
                spawnDmg(player.x,player.y-35,l.buff.label,l.buff.color,true);
            }
            lootDrops.splice(i,1);
        }
    }

    // Particles
    for(let i=particlePool.length-1;i>=0;i--){
        const p=particlePool[i];p.x+=p.vx;p.y+=p.vy;p.vx*=.94;p.vy*=.94;p.life--;
        if(p.life<=0)particlePool.splice(i,1);
    }
    // Dmg texts
    for(let i=dmgTexts.length-1;i>=0;i--){const t=dmgTexts[i];t.y+=t.vy;t.vy*=.97;t.life--;if(t.life<=0)dmgTexts.splice(i,1);}

    if(glitchTimer>0)glitchTimer-=dt;

    // Camera
    camera.x=lerp(camera.x,clamp(player.x-W/2,0,arena.w-W),.15);
    camera.y=lerp(camera.y,clamp(player.y-H/2,0,arena.h-H),.15);

    // Shake
    {const shakeMult=Math.max(0.15,0.6-playerLevel*0.015);
    if(shake.i>.5){shake.x=(Math.random()-.5)*shake.i*2*shakeMult;shake.y=(Math.random()-.5)*shake.i*2*shakeMult;shake.i*=.9;}
    else shake.x=shake.y=shake.i=0;}
}

let lastKilledBy=''; // track what killed the player
let lastKilledByType=''; // enemy type for drawing
function hurtPlayer(dmg,source,sourceType){
    // Phase Shift - chance to dodge
    if(upgrades.phaseShift>0&&Math.random()<0.08*upgrades.phaseShift){
        spawnDmg(player.x,player.y-30,'PHASE!','#bb88ff');spawnP(player.x,player.y,'#bb88ff',5,3,12);
        player.invincible=Math.max(player.invincible,300);return;
    }
    // Firewall equipment effects
    const _eqH=_frameEqS||getEquipStats();
    const fwFx=_eqH.fx&&_eqH.fx.firewall;
    // Firewall hex shield - block 1 hit
    if(fwFx&&fwFx.type==='hex'&&player._fwHexCd<=0){
        player._fwHexCd=fwFx.params.blockCd;
        spawnDmg(player.x,player.y-30,'BLOQUEADO!','#4488ff');spawnRing(player.x,player.y,'#4488ff',8,4,10);
        player.invincible=Math.max(player.invincible,400);return;
    }
    // Firewall dome - absorb all damage
    if(fwFx&&fwFx.type==='dome'&&player._fwDomeActive>0){
        spawnDmg(player.x,player.y-25,'DOME!','#44aaff');player.invincible=200;return;
    }
    // Firewall thorn - reflect damage
    if(fwFx&&fwFx.type==='thorn'&&sourceType){
        const reflectDmg=dmg*fwFx.params.reflect;
        for(const e of enemies){if(dist(player.x,player.y,e.x,e.y)<80){e.hp-=reflectDmg;e.flash=4;break;}}
    }
    // RAM barrier
    if(player._ramBarrier>0){
        const absorbed2=Math.min(player._ramBarrier,dmg);
        player._ramBarrier-=absorbed2;dmg-=absorbed2;
        spawnDmg(player.x,player.y-25,'BARRIER','#44aaff');
        if(dmg<=0){player.invincible=300;return;}
    }
    // Firewall Core shield
    if(player._shield>0){
        const absorbed=Math.min(player._shield,dmg);
        player._shield-=absorbed;dmg-=absorbed;
        spawnDmg(player.x,player.y-25,'SHIELD','#4488ff');
        player._shieldRegen=0;
        if(dmg<=0){player.invincible=300;return;}
    }
    // Damage Buffer
    if(upgrades.dmgBuffer>0)dmg*=(1-upgrades.dmgBuffer*0.08);
    const def=_eqH.defense||0;
    const hasShield=activeBuffs.some(b=>b.id==='shield');
    const rawDmg=Math.max(8,dmg*(1-def)*(hasShield?0.3:1));
    const finalDmg=Math.min(rawDmg,player.maxHp*0.7);
    player.hp-=finalDmg;player.invincible=900;waveDamageTaken=true;worldDamageTaken=true;
    // Quantum Dash - auto dash away
    if(upgrades.qDash&&sourceType){
        player.x+=Math.cos(Math.random()*6.28)*40;player.y+=Math.sin(Math.random()*6.28)*40;
        player.x=clamp(player.x,player.radius,arena.w-player.radius);
        player.y=clamp(player.y,player.radius,arena.h-player.radius);
        spawnP(player.x,player.y,'#44ffdd',6,3,15);
        player.invincible=Math.max(player.invincible,500);
    }
    // Backup Node - survive death
    if(player.hp<=0&&upgrades.backupNode){
        player.hp=Math.ceil(player.maxHp*0.3);
        upgrades.backupNode=false;
        player.invincible=2000;
        spawnRing(player.x,player.y,'#ff44aa',20,8,25);
        spawnDmg(player.x,player.y-40,'BACKUP!','#ff44aa');
        VFX.flash('#ff44aa',0.2);
        AudioEngine.revive();
        return;
    }
    // RAM revive - survive death (equipment)
    if(player.hp<=0&&player._ramRevive){
        player.hp=Math.ceil(player.maxHp*0.3);player._ramRevive=false;
        player.invincible=2000;spawnRing(player.x,player.y,'#44ff88',16,6,20);
        spawnDmg(player.x,player.y-40,'REVIVE!','#44ff88');VFX.flash('#44ff88',0.2);AudioEngine.revive();return;
    }
    if(source&&player.hp<=0){lastKilledBy=source;if(sourceType)lastKilledByType=sourceType;}
    if(player.hp<=0&&sourceType){save.deathsByType[sourceType]=(save.deathsByType[sourceType]||0)+1;}
    comboCount=0;comboTimer=0; // reset combo on damage
    spawnDmg(player.x,player.y-35,Math.round(finalDmg*10)/10,C.danger,true);
    spawnP(player.x,player.y,C.danger,10,4,20);spawnRing(player.x,player.y,C.danger,12,5,15);
    shake.i=Math.min(shake.i+6,15);glitchTimer=250;
    VFX.chromaticPulse(0.25);
    VFX.flash(C.danger, 0.15);
    VFX.hitStop(40);
    AudioEngine.playerHit();
    if(player.hp<=0){
        save.stats.bestLevel=Math.max(save.stats.bestLevel||0,playerLevel);
        if(gameTime<5000){save.stats.fastDeaths=(save.stats.fastDeaths||0)+1;}
        AudioEngine.playerDeath();AdSystem.showInterstitial();MusicMgr.play('menu');
        state='gameover';_stateChangeTime=performance.now();
        goCoinsEarned=Math.floor(kills*1.5)+(infiniteMode?Math.floor(infTime*2):0);
        if(wave>save.stats.bestWave){save.stats.bestWave=wave;}
        if(score>save.stats.bestScore){save.stats.bestScore=score;}
        if(comboCount>save.stats.bestCombo){save.stats.bestCombo=comboCount;}
        if(infiniteMode&&infTime>(save.stats.bestInfTime||0)){save.stats.bestInfTime=infTime;}
        if(!infiniteMode){
            if(save.worldProgress[currentWorld]&&worldWave>save.worldProgress[currentWorld].best){
                save.worldProgress[currentWorld].best=worldWave;
            }
        }
        // Give coins earned
        save.coins+=goCoinsEarned;save.stats.totalCoins+=goCoinsEarned;
        writeSave();checkAchievements();
        spawnP(player.x,player.y,C.ai,30,6,40);spawnRing(player.x,player.y,C.ai,20,8,30);shake.i=12;
    }
}

let _killsThisFrame=0; // reset each frame for VFX throttle
function killEnemy(e,idx){
    _killsThisFrame++;
    const col=glowMap[e.type]||C.bossGlow;
    const lite=infiniteMode&&enemies.length>30;
    const ultraLite=_killsThisFrame>5||particlePool.length>gfxMaxParticles()*0.8; // heavy throttle
    if(e.isBoss){
        VFX.flash('#fff', 0.25);VFX.chromaticPulse(0.4);VFX.zoomPunch(0.06);
        VFX.spawnDissolve(e.x,e.y,e.radius,col,ultraLite?6:lite?12:25);
        VFX.spawnImpact(e.x,e.y,'#fff',e.radius*2);
        spawnP(e.x,e.y,col,ultraLite?4:lite?8:15,6,30);spawnRing(e.x,e.y,col,ultraLite?3:lite?6:12,5,20);
    } else if(e.isMiniBoss){
        if(!ultraLite){VFX.flash('#fff', 0.15);VFX.chromaticPulse(0.2);}
        if(!lite&&!ultraLite)VFX.spawnDissolve(e.x,e.y,e.radius,col,12);
        if(!ultraLite)VFX.spawnImpact(e.x,e.y,col,e.radius*1.5);
        spawnP(e.x,e.y,col,ultraLite?2:lite?6:12,5,25);
    } else if(e.type==='swarm'||e.type==='wanna'||e.type==='conficker'){
        if(!ultraLite&&!lite)VFX.spawnImpact(e.x,e.y,col,6);
        if(!ultraLite)spawnP(e.x,e.y,col,lite?1:4,3,12);
    } else {
        if(!lite&&!ultraLite){VFX.hitStop(15);VFX.flash('#fff', 0.06);}
        if(!lite&&!ultraLite)VFX.spawnDissolve(e.x,e.y,e.radius,col,8);
        if(!ultraLite)VFX.spawnImpact(e.x,e.y,col,e.radius);
        spawnP(e.x,e.y,col,ultraLite?2:8,4,20);if(!ultraLite)spawnRing(e.x,e.y,C.eye,6,3,12);
    }

    // Splitter spawns swarm on death
    if(e.splitOnDeath){
        for(let ss=0;ss<3;ss++){
            const ne=createEnemy('swarm',e.x+rF(-20,20),e.y+rF(-20,20));
            ne.hp=1;ne.maxHp=1;enemies.push(ne);
        }
        spawnRing(e.x,e.y,C.splitterGlow,10,4,15);
    }
    // NullByte explodes on death
    if(e.explodeOnDeath){
        spawnRing(e.x,e.y,C.nullByteGlow,12,5,15);spawnP(e.x,e.y,C.danger,15,4,20);shake.i=Math.min(shake.i+5,12);
        if(dist(e.x,e.y,player.x,player.y)<70&&player.invincible<=0)hurtPlayer(25,'NullByte (explosao)','nullbyte');
    }
    // Crypter splits into smaller versions
    if(e.splitCount&&e.splitCount>0){
        for(let sc=0;sc<e.splitCount;sc++){
            const ne2=createEnemy(e.type,e.x+rF(-15,15),e.y+rF(-15,15));
            ne2.hp=Math.ceil(e.maxHp*0.3);ne2.maxHp=ne2.hp;ne2.radius=Math.max(8,e.radius-4);ne2.splitCount=0;ne2.splitOnDeath=false;
            enemies.push(ne2);
        }
        spawnRing(e.x,e.y,glowMap[e.type]||C.ai,8,3,12);
    }
    // Fragment Core - kill spawns mini projectiles (skip if too many projectiles)
    if(upgrades.fragmentCore>0&&projectiles.length<35){
        const skin=_frameSkin||getSkin();
        const fc=2+upgrades.fragmentCore;
        for(let fi=0;fi<fc;fi++){
            const fa=6.28*fi/fc;
            projectiles.push({x:e.x,y:e.y,vx:Math.cos(fa)*PROJ_SPEED*0.7,vy:Math.sin(fa)*PROJ_SPEED*0.7,
                dmg:PROJ_DAMAGE*(1+getPermVal('pDmg'))*0.4*upgrades.fragmentCore,radius:3,pierce:0,hit:new Set(),trail:[],life:40,color:skin.projColor,_split:true});
        }
        spawnRing(e.x,e.y,'#ff4488',6,3,10);
    }

    // XP
    // XP per enemy type (base value per orb + orb count)
    const xpTable={
        swarm:{orbs:1,val:1},melee:{orbs:2,val:1},ranged:{orbs:2,val:2},
        splitter:{orbs:2,val:2},parasite:{orbs:2,val:2},cloaker:{orbs:3,val:2},
        tele:{orbs:3,val:2},bomber:{orbs:2,val:3},shield:{orbs:3,val:2},
        sniper:{orbs:2,val:3},healer:{orbs:3,val:3},necro:{orbs:4,val:3},
        tanker:{orbs:3,val:3},zapper:{orbs:3,val:3},mortar:{orbs:3,val:3},
        wanna:{orbs:1,val:1},zeus:{orbs:2,val:2},crypter:{orbs:2,val:3},trail:{orbs:2,val:2},
        stux:{orbs:3,val:3},emotet:{orbs:2,val:2},ryuk:{orbs:2,val:2},trick:{orbs:2,val:2},
        conficker:{orbs:1,val:1},darkcomet:{orbs:3,val:3},flamedot:{orbs:2,val:2},
        hydra:{orbs:3,val:3},nullbyte:{orbs:2,val:2},echo:{orbs:2,val:2},lagworm:{orbs:2,val:2},
        zeusabyss:{orbs:5,val:4},reaper:{orbs:4,val:4},fwwarden:{orbs:5,val:4},
        voidspawn:{orbs:5,val:4},glitchph:{orbs:4,val:3},
        miniboss:{orbs:5,val:5},boss:{orbs:8,val:8},
    };
    const xpDef=xpTable[e.isBoss?'boss':e.isMiniBoss?'miniboss':e.type]||{orbs:2,val:1};
    // XP tier by progression: early=small, mid=medium, late=large
    const prog=infiniteMode?infTime/60:(currentWorld*30+worldWave);
    let xpTier=0;
    if(prog>120||(infiniteMode&&infTime>180)) xpTier=Math.random()<0.15?2:Math.random()<0.5?1:0;
    else if(prog>40||(infiniteMode&&infTime>60)) xpTier=Math.random()<0.03?2:Math.random()<0.3?1:0;
    else xpTier=Math.random()<0.005?1:0;
    const tierMult=[1,2,4][xpTier];
    const worldXpMult=(1+currentWorld*0.10)*(infiniteMode?1.3+infTime*0.003:1); // infinito: base 1.3x, cresce com tempo
    // Single XP orb with total value (cleaner visuals)
    const totalXpVal=Math.ceil(xpDef.val*xpDef.orbs*worldXpMult*tierMult);
    {
        xpOrbs.push({x:e.x+rF(-5,5),y:e.y+rF(-5,5),radius:XP_RADIUS,magnet:false,
            phase:rF(0,6.28),vy:-2-Math.random()*1.5,grav:.08,grounded:false,
            val:totalXpVal,tier:xpTier,age:0});
    }

    // Coins
    const coinMult=1+getPermVal('pCoinMult');
    const _eqK=_frameEqS||getEquipStats();
    const psuFx=_eqK.fx&&_eqK.fx.psu;
    const psuCoinBonus=(psuFx&&psuFx.params.coinBonus)||0;
    const coinAmt=Math.ceil((e.isBoss?rI(15,25):e.type==='tanker'?rI(3,6):e.type==='swarm'?rI(0,1):rI(1,3))*coinMult*(activeEvent&&(activeEvent.id==='gold_rush'||activeEvent.id==='greed_mode')?3:1))+psuCoinBonus;
    // If too many coins on ground, give directly instead of spawning
    if(coins.length>80){save.coins+=coinAmt;save.stats.totalCoins+=coinAmt;score+=coinAmt;}
    else if(coinAmt>0)spawnCoins(e.x,e.y,coinAmt);

    // Loot
    const lootMult=1+getPermVal('pLoot');
    const loot=rollLoot(e.isBoss?'boss':e.type);
    if(loot&&Math.random()<lootMult){
        save.inventory.push(loot);save.stats.itemsFound++;writeSave();
        lootToasts.push({name:loot.name,rarity:loot.rarity,slot:loot.slot,timer:3000});
        runLootFound.push({name:loot.name,rarity:loot.rarity,slot:loot.slot});
        AudioEngine.lootDrop();
    }

    // Buff drop
    spawnBuff(e.x,e.y);

    score+=e.isBoss?150:e.type==='tanker'?30:e.type==='swarm'?5:10;
    kills++;save.stats.totalKills++;if(infiniteMode)infKills++;_noKillTimer=0;
    // Track kills per type for bestiary
    const kType=e.isBoss?'boss':e.isMiniBoss?'miniboss':e.type;
    save.killsByType[kType]=(save.killsByType[kType]||0)+1;
    if(e.isBoss)save.stats.bossKills++;
    comboCount++;comboTimer=1500;
    if(comboCount>save.stats.bestCombo){save.stats.bestCombo=comboCount;}
    if(comboCount>1){score+=comboCount*5;spawnDmg(e.x,e.y-e.radius-20,`${comboCount}x`,C.gold,true);}
    shake.i=Math.min(shake.i+(e.isBoss?8:3),15);
    // Remove this enemy safely
    const eidx=enemies.indexOf(e);
    if(eidx>=0)enemies.splice(eidx,1);
    if(e.isBoss){
        if(player.hp>=player.maxHp){save.stats.perfectBossKills=(save.stats.perfectBossKills||0)+1;}
        save.stats.bestLevel=Math.max(save.stats.bestLevel||0,playerLevel);
        AudioEngine.bossKill();
        // === BOSS KILL = INSTANT VICTORY ===
        MusicMgr.play('menu');
        worldCompleted=true;
        if(!worldDamageTaken){save.stats._worldNoDmg=(save.stats._worldNoDmg||0)+1;}
        lastKilledBy='';lastKilledByType='';
        goCoinsEarned=Math.floor(kills*1.5)+score;
        const bWorld=WORLDS[currentWorld];
        if(bWorld){
            save.worldProgress[currentWorld]={unlocked:true,best:bWorld.waves};
            if(currentWorld+1<WORLDS.length)save.worldProgress[currentWorld+1]={unlocked:true,best:save.worldProgress[currentWorld+1]?.best||0};
        }
        if(wave>save.stats.bestWave)save.stats.bestWave=wave;
        if(score>save.stats.bestScore)save.stats.bestScore=score;
        if(comboCount>save.stats.bestCombo)save.stats.bestCombo=comboCount;
        writeSave();checkAchievements();
        // Clean up and go directly to victory screen
        enemies.length=0;
        enemyBullets.length=0;
        projectiles.length=0;
        portal=null;
        VFX.timeScale=1;VFX.hitStopTimer=0;VFX.freezeTimer=0;
        player.hp=Math.max(player.hp,1);
        state='gameover'; // worldCompleted=true makes this show victory
    } else AudioEngine.kill();

    checkAchievements();
}

function showPowerUps(){
    VFX.freeze(120);
    VFX.flash(C.ai, 0.2);
    VFX.chromaticPulse(0.3);
    VFX.zoomPunch(0.04);
    spawnRing(player.x,player.y,C.ai,24,8,30);
    spawnP(player.x,player.y,C.ai,20,5,25);
    AudioEngine.levelUp();
    state='powerup';
    const avail=POWERUP_DEFS.filter(p=>{
        if(p.max===1&&upgrades[p.id]===true)return false;
        return(upgrades[p.id]||0)<p.max||p.id==='heal';
    });
    selectedPowerUps=[];
    const shuf=[...avail].sort(()=>Math.random()-.5);
    for(let i=0;i<Math.min(3,shuf.length);i++)selectedPowerUps.push(shuf[i]);
}

// ============================================================
// DRAWING
// ============================================================
function draw(){
    const t=performance.now();_frameTime=t;
    // Always reset transform at start of frame
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);

    if(state==='menu'){drawMenu(t);return;}
    if(state==='worldSelect'){drawWorldSelect(t);return;}
    if(state==='inventory'){drawInventory(t);return;}
    if(state==='shop'){drawShop(t);return;}
    if(state==='profile'){drawProfile(t);return;}
    if(state==='devPanel'){drawDevPanel(t);return;}
    if(state==='achievements'){drawAchievementsScreen(t);return;}
    if(state==='bestiary'){drawBestiary(t);return;}
    if(state==='settings'){drawSettings(t);return;}
    if(state==='gameover'){drawGameOver(t);return;}
    if(state==='dailyReward'){drawDailyReward(t);return;}

    ctx.save();
    const zm=1+VFX.zoomPulse;
    if(zm>1.001){ctx.translate(W/2,H/2);ctx.scale(zm,zm);ctx.translate(-W/2,-H/2);}
    ctx.translate(-camera.x+shake.x,-camera.y+shake.y);
    drawArena(t);
    VFX.drawAmbient(t);
    drawPortal(t);
    drawLootDrops(t);
    drawCoins(t);drawXPOrbs(t);
    drawProjectiles(t);drawEnemyBullets(t);
    drawEnemies(t);drawPlayer_game(t);
    drawParticles();drawDmgTexts();
    VFX.drawImpacts();VFX.drawDissolve();
    ctx.restore();

    if(glitchTimer>0)drawGlitch();
    drawScanlines();drawHUD(t);drawEventBanner(t);drawMinimap();drawBuffBar();
    // Dark Cache vignette
    if(activeEvent&&activeEvent.id==='dark_cache'){
        const vAlpha=Math.min(0.85,(activeEvent.maxTimer-activeEvent.timer)/1000*0.85);
        const vg=ctx.createRadialGradient(W/2,H/2,W*0.15,W/2,H/2,W*0.55);
        vg.addColorStop(0,'transparent');vg.addColorStop(1,`rgba(0,0,0,${vAlpha})`);
        ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
    }
    if(joystick.active&&state==='playing')drawJoystick();
    if(state==='waveIntro')drawWaveIntro(t);
    if(state==='powerup')drawPowerUpScreen(t);
    drawLootToasts(t);
    if(state==='paused')drawPauseScreen(t);
    if(comboCount>1&&comboTimer>0)drawCombo();
    drawAchievePopups();
    VFX.drawFlash();
    VFX.drawGlitchOverlay(t);
    // Infinite mode: progressive glitch intensity
    if(infiniteMode&&state==='playing'){
        const iGlitch=Math.min(0.6,infTime*0.001);
        if(iGlitch>0.05){
            ctx.fillStyle=`rgba(255,0,80,${iGlitch*0.02})`;ctx.fillRect(0,0,W,H);
            if(Math.random()<iGlitch*0.3){
                const gy=Math.random()*H;const gh=2+Math.random()*4;
                ctx.drawImage(canvas,0,gy*dpr,W*dpr,gh*dpr,(Math.random()-.5)*iGlitch*15,gy,W,gh);
            }
        }
    }
    VFX.drawChromatic();
}

// --- Arena ---
function drawArena(t){
    const world=WORLDS[currentWorld];const gc=world?world.grid:[0,220,180];
    const bgColors=world?world.bg:['#0e0e1c','#060610'];
    const bc=world?world.border:C.borderCorrupt;
    if(gfxQuality>0){
    const grd=ctx.createRadialGradient(arena.w/2,arena.h/2,0,arena.w/2,arena.h/2,arena.w*.6);
    grd.addColorStop(0,bgColors[0]);grd.addColorStop(1,bgColors[1]);
    ctx.fillStyle=grd;ctx.fillRect(0,0,arena.w,arena.h);
    }else{ctx.fillStyle=bgColors[0];ctx.fillRect(0,0,arena.w,arena.h);}

    // Animated grid with pulse waves
    const tile=50;
    const combatIntensity=Math.min(1,enemies.length*0.03+shake.i*0.05); // reactive to combat
    const gridPulse=Math.sin(t*0.002)*0.5+0.5;
    const gridBase=0.02+combatIntensity*0.015;
    const gridHigh=0.05+combatIntensity*0.03;
    ctx.lineWidth=1;
    for(let x=0;x<=arena.w;x+=tile){
        const isMajor=x%(tile*4)===0;
        const pulseA=isMajor?Math.sin(t*0.003+x*0.005)*0.015:0;
        ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${(isMajor?gridHigh:gridBase)+pulseA})`;
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,arena.h);ctx.stroke();
    }
    for(let y=0;y<=arena.h;y+=tile){
        const isMajor=y%(tile*4)===0;
        const pulseA=isMajor?Math.sin(t*0.003+y*0.005)*0.015:0;
        ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${(isMajor?gridHigh:gridBase)+pulseA})`;
        ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(arena.w,y);ctx.stroke();
    }

    // Grid nodes with glow pulsing
    const nodeAlpha=0.1+gridPulse*0.06+combatIntensity*0.05;
    ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${nodeAlpha})`;
    for(let x=0;x<=arena.w;x+=tile*4)for(let y=0;y<=arena.h;y+=tile*4){
        ctx.fillRect(x-1.5,y-1.5,3,3);
        // Subtle glow on nodes during combat
        if(combatIntensity>0.3){
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${combatIntensity*0.03})`;
            ctx.fillRect(x-4,y-4,8,8);
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${nodeAlpha})`;
        }
    }

    // Combat pulse wave (expands from player position)
    if(combatIntensity>0.2&&player){
        const pulseR=(t*0.15)%300;
        ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${Math.max(0,0.04-pulseR*0.00015)*combatIntensity})`;
        ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(player.x,player.y,pulseR,0,6.28);ctx.stroke();
    }

    // === WORLD-SPECIFIC ATMOSPHERE ===
    const wid=world?world.id:1;
    if(wid===2){
        // FIREWALL BREACH: vertical shield barriers that pulse
        for(let i=0;i<5;i++){
            const bx=arena.w*0.15+i*(arena.w*0.7/4);
            const ba2=0.3+Math.sin(t*0.002+i)*0.15;
            ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${ba2*0.15})`;ctx.lineWidth=2;
            ctx.beginPath();ctx.moveTo(bx,50);ctx.lineTo(bx,arena.h-50);ctx.stroke();
            // Shield nodes on barrier
            for(let j=0;j<3;j++){const ny=arena.h*0.25+j*(arena.h*0.25);
                ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${ba2*0.12})`;
                ctx.beginPath();ctx.arc(bx,ny,8+Math.sin(t*0.003+i+j)*3,0,6.28);ctx.fill();}
        }
    }
    if(wid===3){
        // MEMORY LEAK: data fragments floating, memory addresses
        for(let i=0;i<8;i++){
            const fx=((t*0.02+i*200)%arena.w);const fy=((t*0.015+i*170)%arena.h);
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.06)`;
            ctx.fillRect(fx,fy,rF(20,60),rF(8,16));
            ctx.font='7px "Courier New",monospace';ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.08)`;
            ctx.fillText('0x'+((t*0.01+i*99)|0).toString(16).toUpperCase(),fx+2,fy+10);
        }
    }
    if(wid===4){
        // GLITCH ZONE: displaced rectangles and scan lines
        if(Math.random()<0.15){
            const gx3=Math.random()*arena.w;const gy3=Math.random()*arena.h;
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},${0.03+Math.random()*0.04})`;
            ctx.fillRect(gx3,gy3,rF(30,120),rF(2,6));
        }
        // Persistent glitch bands
        for(let i=0;i<3;i++){
            const by3=arena.h*0.2+i*(arena.h*0.3)+Math.sin(t*0.001+i)*50;
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.015)`;
            ctx.fillRect(0,by3,arena.w,rF(15,40));
        }
    }
    if(wid===5&&gfxQuality>0){
        // QUARANTINE VOID: darkness patches and warning signs
        for(let i=0;i<4;i++){
            const dx3=arena.w*0.2+i*(arena.w*0.6/3);const dy3=arena.h*0.2+((i*1.5)%3)*(arena.h*0.3);
            const dr3=60+Math.sin(t*0.001+i)*20;
            const dgr=ctx.createRadialGradient(dx3,dy3,0,dx3,dy3,dr3);
            dgr.addColorStop(0,'rgba(0,0,0,0.15)');dgr.addColorStop(1,'transparent');
            ctx.fillStyle=dgr;ctx.fillRect(dx3-dr3,dy3-dr3,dr3*2,dr3*2);
        }
    }
    if(wid===6){
        // ELDRITCH NETWORK: tentacle paths across the arena
        ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.04)`;ctx.lineWidth=3;
        for(let i=0;i<4;i++){
            ctx.beginPath();
            const sx3=rF(0,arena.w*0.3);const sy3=rF(0,arena.h);
            ctx.moveTo(sx3,sy3);
            for(let j=0;j<5;j++){
                const cx3=sx3+(j+1)*(arena.w*0.7/5)+Math.sin(t*0.001+i+j)*40;
                const cy3=sy3+Math.sin(t*0.0008+i*2+j)*100;
                ctx.lineTo(cx3,cy3);
            }
            ctx.stroke();
        }
    }
    if(wid===7){
        // MAINFRAME: circuit board traces with data flow
        ctx.strokeStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.04)`;ctx.lineWidth=2;
        for(let i=0;i<6;i++){
            const ty3=arena.h*0.1+i*(arena.h*0.8/5);
            ctx.beginPath();ctx.moveTo(0,ty3);
            for(let j=0;j<8;j++){const nx=j*(arena.w/7);const ny=ty3+((j%2)*2-1)*20;ctx.lineTo(nx,ny);}
            ctx.lineTo(arena.w,ty3);ctx.stroke();
            // Data pulse moving along trace
            const dpx=(t*0.08+i*100)%arena.w;
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.15)`;
            ctx.beginPath();ctx.arc(dpx,ty3+Math.sin(dpx*0.05)*15,3,0,6.28);ctx.fill();
        }
    }
    if(wid===8){
        // VOID ABYSS: swirling void center and edge corruption
        const vcx=arena.w/2,vcy=arena.h/2;
        if(gfxQuality>0){
        const vr3=150+Math.sin(t*0.001)*30;
        const vgr2=ctx.createRadialGradient(vcx,vcy,0,vcx,vcy,vr3);
        vgr2.addColorStop(0,'rgba(60,0,30,0.08)');vgr2.addColorStop(0.7,'rgba(30,0,15,0.03)');vgr2.addColorStop(1,'transparent');
        ctx.fillStyle=vgr2;ctx.fillRect(vcx-vr3,vcy-vr3,vr3*2,vr3*2);
        }
        // Swirl particles
        for(let i=0;i<8;i++){
            const sa3=t*0.0006+i*0.785;const sr3=80+i*15+Math.sin(t*0.002+i)*20;
            ctx.fillStyle=`rgba(${gc[0]},${gc[1]},${gc[2]},0.06)`;
            ctx.beginPath();ctx.arc(vcx+Math.cos(sa3)*sr3,vcy+Math.sin(sa3)*sr3,2,0,6.28);ctx.fill();
        }
    }

    // Border
    const p=.4+Math.sin(t*.002)*.25;
    ctx.strokeStyle=rgba(bc[0],bc[1],bc[2],p);
    ctx.lineWidth=5;ctx.setLineDash([15,8]);ctx.lineDashOffset=-t*.03;
    ctx.strokeRect(0,0,arena.w,arena.h);ctx.setLineDash([]);

    // Border corruption particles
    if(gfxQuality>0){
    if(Math.random()<0.15){
        const side=Math.floor(Math.random()*4);
        const bx=side===0?0:side===1?arena.w:Math.random()*arena.w;
        const by=side===2?0:side===3?arena.h:Math.random()*arena.h;
        spawnP(bx,by,`rgba(${bc[0]},${bc[1]},${bc[2]},0.6)`,1,1.5,20,'sq');
    }

    if(world&&world.fog){ctx.fillStyle=world.fog;ctx.fillRect(0,0,arena.w,arena.h);}
    }
}

// --- Portal ---
function drawPortal(t){
    if(!portal)return;
    const p=portal;const s=1-p.spawnAnim;if(s<0.05)return;
    const r=p.radius*s;const pulse=0.6+Math.sin(p.phase*2)*0.4;

    if(gfxQuality===0){
    // Simplified portal for low quality
    ctx.fillStyle=C.ai;ctx.beginPath();ctx.arc(p.x,p.y,r,0,6.28);ctx.fill();
    ctx.strokeStyle=C.corrupt;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p.x,p.y,r+6,0,6.28);ctx.stroke();
    } else {
    // Outer corruption ring (spinning)
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.phase);
    ctx.strokeStyle=rgba(C.borderCorrupt[0],C.borderCorrupt[1],C.borderCorrupt[2],0.4*pulse);
    ctx.lineWidth=3;ctx.setLineDash([8,6]);
    ctx.beginPath();ctx.arc(0,0,r+15,0,6.28);ctx.stroke();
    ctx.setLineDash([]);

    // Middle ring (counter-spinning)
    ctx.rotate(-p.phase*2);
    ctx.strokeStyle=rgba(0,255,200,0.3*pulse);ctx.lineWidth=2;ctx.setLineDash([5,5]);
    ctx.beginPath();ctx.arc(0,0,r+8,0,6.28);ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Core glow gradient
    const grd=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,r+20);
    grd.addColorStop(0,'rgba(106,13,173,'+0.25*pulse+')');
    grd.addColorStop(0.4,'rgba(0,255,200,'+0.15*pulse+')');
    grd.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=grd;ctx.fillRect(p.x-r-25,p.y-r-25,(r+25)*2,(r+25)*2);

    // Inner portal (swirling void)
    ctx.save();ctx.translate(p.x,p.y);
    ctx.fillStyle=C.corrupt;ctx.shadowColor=C.corruptGlow;ctx.shadowBlur=20*pulse;
    ctx.beginPath();ctx.arc(0,0,r,0,6.28);ctx.fill();
    ctx.shadowBlur=0;

    // Spiral arms inside
    for(let i=0;i<5;i++){
        const a=p.phase*3+i*(6.28/5);
        const ax=Math.cos(a)*r*0.7,ay=Math.sin(a)*r*0.7;
        ctx.strokeStyle=rgba(0,255,200,0.3);ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(0,0);
        ctx.quadraticCurveTo(Math.cos(a+0.8)*r*0.4,Math.sin(a+0.8)*r*0.4,ax,ay);
        ctx.stroke();
    }

    // Center bright spot
    const cg=ctx.createRadialGradient(0,0,0,0,0,r*0.4);
    cg.addColorStop(0,'rgba(255,255,255,'+0.4*pulse+')');
    cg.addColorStop(1,'rgba(0,255,200,0)');
    ctx.fillStyle=cg;ctx.beginPath();ctx.arc(0,0,r*0.4,0,6.28);ctx.fill();
    ctx.restore();

    // Floating particles around portal
    for(let i=0;i<8;i++){
        const a=p.phase*1.5+i*(6.28/8);
        const d=r+10+Math.sin(p.phase*2+i)*8;
        const fx=p.x+Math.cos(a)*d,fy=p.y+Math.sin(a)*d;
        ctx.fillStyle=rgba(0,255,200,0.4+Math.sin(p.phase*3+i)*0.3);
        ctx.fillRect(fx-1.5,fy-1.5,3,3);
    }
    }

    // Text hint
    if(p.spawnAnim<=0){
        const ta=0.4+Math.sin(t*0.004)*0.3;
        ctx.globalAlpha=ta;ctx.font='bold 12px "Courier New",monospace';
        ctx.fillStyle=C.textBright;ctx.textAlign='center';
        ctx.fillText('ENTRAR',p.x,p.y-r-22);
        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText('>> PROXIMO SECTOR >>',p.x,p.y+r+30);
        ctx.globalAlpha=1;
    }
}


// ============================================================
// GAME LOOP
// ============================================================
let lastTime=0;
let _fpsFrames=0,_fpsLast=0,_fpsDisplay=0,_fpsLowCount=0;
function gameLoop(ts){
    const dt=Math.min(ts-lastTime,50);lastTime=ts;
    _fpsFrames++;if(ts-_fpsLast>=1000){_fpsDisplay=_fpsFrames;_fpsFrames=0;_fpsLast=ts;
        // Auto-downgrade quality if FPS stays low
        if(_fpsDisplay<25&&state==='playing'){_fpsLowCount++;if(_fpsLowCount>=3&&gfxQuality>0){setGfxQuality(gfxQuality-1);_fpsLowCount=0;}}
        else _fpsLowCount=0;
    }
    try{update(dt);draw();}
    catch(err){console.error('GAME ERROR:',err.message,err.stack);
        // Recover: if error during playing, force to menu
        if(state==='playing'||state==='lootPopup'||state==='powerup'){
            enemies=[];enemyBullets=[];portal=null;pendingLoot=null;
            VFX.timeScale=1;VFX.hitStopTimer=0;VFX.freezeTimer=0;
            // Calculate coins so player doesn't lose progress
            goCoinsEarned=Math.floor(kills*1.5)+(infiniteMode?Math.floor(infTime*2):0);
            save.coins+=goCoinsEarned;save.stats.totalCoins+=goCoinsEarned;
            save.stats.bestLevel=Math.max(save.stats.bestLevel||0,playerLevel);
            if(infiniteMode&&infTime>(save.stats.bestInfTime||0))save.stats.bestInfTime=infTime;
            writeSave();
            state='gameover';_stateChangeTime=performance.now();
        }
    }
    requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// Check daily on load
setTimeout(()=>{if(state==='menu')checkDailyReward();},500);
