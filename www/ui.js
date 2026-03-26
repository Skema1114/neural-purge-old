// ============================================================
// NEURAL PURGE - ui.js
// Toda a interface: menus, HUD, telas, handlers de click
// ============================================================

// === MENU NAV ===
function handleMenuClick(p) {
    // Settings gear (top-right)
    if(checkSettingsClick(p))return;
    // World selector button
    const wsW2=Math.min(260,W*.65),wsH2=55,wsX2=W/2-wsW2/2,wsY2=H*.50;
    if(p.x>=wsX2&&p.x<=wsX2+wsW2&&p.y>=wsY2&&p.y<=wsY2+wsH2){
        state='worldSelect';worldSelectScroll=0;AudioEngine.menuClick();return;
    }
    // Play buttons (staged + infinite, same width)
    const btnW3=Math.min(260,W*.65),btnH3b=sp(46),btnY3=H*.33;
    const btnX3c=W/2-btnW3/2;
    // Staged purge
    if(p.x>=btnX3c&&p.x<=btnX3c+btnW3&&p.y>=btnY3&&p.y<=btnY3+btnH3b){
        AudioEngine.menuClick();MusicMgr.play('campaign');infiniteMode=false;initGame();return;}
    // Infinite purge
    const infY3b=btnY3+btnH3b+sp(10);
    if(p.x>=btnX3c&&p.x<=btnX3c+btnW3&&p.y>=infY3b&&p.y<=infY3b+btnH3b){
        AudioEngine.menuClick();MusicMgr.play('infinite');initInfiniteMode();return;}
    // Nav bar handles tab navigation
    if(handleNavBarClick(p))return;
    // Check daily reward
    checkDailyReward();
}

function handleGameOverClick(p){
    const world=WORLDS[currentWorld];
    const isVictory=worldCompleted;
    const btnW=Math.min(260,W*.65),btnH=42;
    const cx=W/2-btnW/2;
    const earnedCoins=goCoinsEarned||Math.floor(kills*1.5);

    // Buttons are anchored from bottom - always accessible
    const menuBtnY=H-60;
    const adBtnY=menuBtnY-btnH-8;
    const reviveBtnY=adBtnY-btnH-8;

    // Menu button — locked for 3s to give time for ad/revive decision
    const timeSinceDeath=performance.now()-_stateChangeTime;
    if(p.x>=cx&&p.x<=cx+btnW&&p.y>=menuBtnY&&p.y<=menuBtnY+btnH&&timeSinceDeath>3000){
        state='menu';_stateChangeTime=performance.now();AudioEngine.menuClick();MusicMgr.play('menu');infiniteMode=false;return;
    }
    // Ad bonus button (1x only)
    if(!window._adBonusUsed&&p.x>=cx&&p.x<=cx+btnW&&p.y>=adBtnY&&p.y<=adBtnY+btnH){
        window._adBonusUsed=true;
        AdSystem.showRewarded(()=>{
            save.coins+=earnedCoins;save.stats.totalCoins+=earnedCoins;
            writeSave();AudioEngine.purchase();
        });
        return;
    }
    // Revive via ad (defeat only, 1x per run)
    if(!isVictory&&!window._adReviveUsed){
        if(p.x>=cx&&p.x<=cx+btnW&&p.y>=reviveBtnY&&p.y<=reviveBtnY+btnH){
            AdSystem.showRewarded(()=>{
                window._adReviveUsed=true;
                player.hp=Math.ceil(player.maxHp/2);player.invincible=2000;
                state='playing';_stateChangeTime=performance.now();
                AudioEngine.revive();
                spawnRing(player.x,player.y,'#44ff88',16,6,20);
                VFX.flash('#44ff88',0.15);
            });
            return;
        }
    }
}

function handleBackClick(p){
    if(checkSettingsClick(p))return;
    if(handleNavBarClick(p))return;
    // Profile tabs
    if(state==='profile'){
        const tabW3=(W-30)/2,tabH3=28,tabY3=36;
        if(p.y>=tabY3&&p.y<=tabY3+tabH3){
            if(p.x>=10&&p.x<=10+tabW3){profileTab='stats';achieveScroll=0;AudioEngine.menuClick();return;}
            if(p.x>=20+tabW3&&p.x<=20+tabW3*2){profileTab='achievements';achieveScroll=0;save.stats.achieveOpens=(save.stats.achieveOpens||0)+1;writeSave();AudioEngine.menuClick();return;}
        }
    }
}

function handleInventoryClick(p){
    if(checkSettingsClick(p))return;
    if(handleNavBarClick(p)){invSelected=null;invFilter='all';return;}

    // Unequip slots (top row)
    const slotW=Math.floor((W-20)/7);
    const slotH=40;
    const slotY=34;
    for(let i=0;i<SLOT_NAMES.length;i++){
        const sx2=10+i*(slotW+1);
        if(p.y>=slotY&&p.y<=slotY+slotH&&p.x>=sx2&&p.x<=sx2+slotW){
            const slot=SLOT_NAMES[i];
            if(save.equipped[slot]){
                save.inventory.push(save.equipped[slot]);
                save.equipped[slot]=null;
                AudioEngine.menuClick();
                writeSave(); return;
            }
        }
    }

    // Filter buttons
    const filterY2 = slotY + slotH + 4 + 20;
    if (p.y >= filterY2 && p.y <= filterY2 + 18) {
        const filters2 = ['all','cpu','gpu','ram','cooler','ssd','firewall','psu'];
        const fBtnW2 = Math.floor((W - 16) / filters2.length);
        for (let fi = 0; fi < filters2.length; fi++) {
            const fx = 8 + fi * fBtnW2;
            if (p.x >= fx && p.x <= fx + fBtnW2) {
                invFilter = filters2[fi]; invScroll = 0; invSelected = null;
                AudioEngine.menuClick(); return;
            }
        }
        return;
    }

    // Sell inferior button
    const gridStartY2 = filterY2 + 46;
    const sellInfW2 = 85, sellInfX2 = W - sellInfW2 - 10, sellInfY2 = gridStartY2 - 17;
    if (p.x >= sellInfX2 && p.x <= sellInfX2 + sellInfW2 && p.y >= sellInfY2 && p.y <= sellInfY2 + 16) {
        const sellPrices = {common:10,uncommon:25,rare:60,epic:150,legendary:400};
        const rarityOrder = ['common','uncommon','rare','epic','legendary'];
        let totalSold = 0;
        for (let si = save.inventory.length - 1; si >= 0; si--) {
            const item = save.inventory[si];
            const equipped = save.equipped[item.slot];
            if (equipped) {
                const eqRank = rarityOrder.indexOf(equipped.rarity);
                const itemRank = rarityOrder.indexOf(item.rarity);
                if (itemRank < eqRank) {
                    save.coins += sellPrices[item.rarity] || 10;
                    save.inventory.splice(si, 1);
                    totalSold++;
                }
            }
        }
        if (totalSold > 0) { writeSave(); AudioEngine.coin(); invSelected = null; }
        return;
    }

    // Action buttons (if selected, side by side)
    if(invSelected!==null&&invSelected<save.inventory.length){
        const panelY=H-130;
        const btnW2=(W-40)/2;
        const eqBtnX=16,sellBtnX=24+btnW2;
        const btnY=panelY+22;
        const btnH2=28;
        if(p.y>=btnY&&p.y<=btnY+btnH2){
            if(p.x>=eqBtnX&&p.x<=eqBtnX+btnW2){
                // Equip
                const item=save.inventory[invSelected];
                const old=save.equipped[item.slot];
                if(old)save.inventory.push(old);
                save.equipped[item.slot]=item;
                AudioEngine.equipItem();
                save.inventory.splice(invSelected,1);
                invSelected=null; writeSave(); checkAchievements(); return;
            }
            if(p.x>=sellBtnX&&p.x<=sellBtnX+btnW2){
                // Sell
                const item=save.inventory[invSelected];
                const sellPrice={common:10,uncommon:25,rare:60,epic:150,legendary:400}[item.rarity]||10;
                save.coins+=sellPrice;
                AudioEngine.coin();
                save.inventory.splice(invSelected,1);
                invSelected=null; writeSave(); return;
            }
        }
    }

    // Items grid
    const cols2=4,iw2=Math.floor((W-20-(cols2-1)*6)/cols2),ih2=85;
    const filteredInv2=invFilter==='all'?save.inventory:save.inventory.filter(it=>it.slot===invFilter);
    for(let i=0;i<filteredInv2.length;i++){
        const col2=i%cols2,row2=Math.floor(i/cols2);
        const ix2=10+col2*(iw2+6),iy2=gridStartY2+row2*(ih2+6)-invScroll;
        if(p.x>=ix2&&p.x<=ix2+iw2&&p.y>=iy2&&p.y<=iy2+ih2){
            const realIdx2=save.inventory.indexOf(filteredInv2[i]);
            invSelected=(invSelected===realIdx2)?null:realIdx2; return;
        }
    }

    // Click elsewhere deselects
    invSelected=null;
}

function handleShopTabClick(p){
    const tabW=(W-30)/2,tabH=28,tabY=50;
    if(p.y>=tabY&&p.y<=tabY+tabH){
        if(p.x>=10&&p.x<=10+tabW){shopTab='upgrades';shopScroll=0;upgradeReveal=null;AudioEngine.menuClick();return true;}
        if(p.x>=20+tabW&&p.x<=20+tabW*2){shopTab='skins';shopScroll=0;upgradeReveal=null;AudioEngine.menuClick();return true;}
    }
    return false;
}
function handleShopClick(p){
    if(checkSettingsClick(p))return;
    if(handleNavBarClick(p)){shopScroll=0;upgradeReveal=null;return;}
    if(handleShopTabClick(p))return;

    if(shopTab==='upgrades'){
        // Dismiss spin result modal
        if(upgradeSpinning){
            const spinElapsed=performance.now()-upgradeSpinStart;
            if(spinElapsed>=1200){upgradeSpinning=false;upgradeSpinResult=null;AudioEngine.menuClick();}
            return;
        }
        // Upgrade button (account for scroll offset)
        const cost=getUpgradeCost();
        const canBuy=save.coins>=cost&&!allUpgradesMaxed();
        const cols=2,pad=6;
        const cardH=95;
        const startY=88;
        const totalLv=getTotalUpgradeLevel();
        const infoY=startY+Math.ceil(PERM_UPGRADES.length/cols)*(cardH+pad)+4-shopScroll;
        const btnW=Math.min(260,W-40),btnH=48;
        const btnX=W/2-btnW/2,btnY2=infoY+12;

        if(p.x>=btnX&&p.x<=btnX+btnW&&p.y>=btnY2&&p.y<=btnY2+btnH&&canBuy){
            if(!upgradeSpinning){
                const rolled=rollUpgrade();
                if(rolled&&save.coins>=cost){
                    upgradeSpinResult=rolled;
                    upgradeSpinning=true;
                    upgradeSpinStart=performance.now();
                    AudioEngine.menuClick();
                }
            }
            return;
        }

        // IAP clicks (account for scroll offset)
        const iapStartY=btnY2+btnH+18;
        const products2=IAPSystem.getProducts();const prodKeys2=Object.keys(products2);
        for(let i=0;i<prodKeys2.length;i++){
            const pk=prodKeys2[i];const iy=iapStartY+12+i*50;
            if(p.y>=iy&&p.y<=iy+44){
                const bought=(pk==='remove_ads'&&AdSystem.hasRemovedAds())||(pk==='starter_pack'&&IAPSystem.hasStarterPack());
                if(!bought){
                    IAPSystem.purchase(pk,(product)=>{
                        AudioEngine.purchase();
                        if(product.reward){
                            if(product.reward.coins){save.coins+=product.reward.coins;save.stats.totalCoins+=product.reward.coins;}
                            if(product.reward.equip){const slot=SLOT_NAMES[Math.floor(Math.random()*SLOT_NAMES.length)];save.inventory.push(generateEquip(slot,product.reward.equip));}
                        }
                        writeSave();
                    });
                }
                return;
            }
        }
    } else {
        // Skins tab clicks
        const skinPad=8,skinCols=2;
        const skinW2=Math.floor((W-skinPad*3)/skinCols),skinH2=120;
        const skinStartY=88-shopScroll;
        for(let i=0;i<SKINS.length;i++){
            const col=i%skinCols,row=Math.floor(i/skinCols);
            const sx=skinPad+col*(skinW2+skinPad);
            const sy=skinStartY+row*(skinH2+skinPad);
            if(p.x>=sx&&p.x<=sx+skinW2&&p.y>=sy&&p.y<=sy+skinH2){
                const s=SKINS[i];
                if(save.unlockedSkins.includes(s.id)){save.skin=s.id;AudioEngine.menuClick();writeSave();return;}
                else if(save.coins>=s.price&&s.price>0){
                    save.coins-=s.price;save.unlockedSkins.push(s.id);save.skin=s.id;
                    AudioEngine.purchase();writeSave();checkAchievements();return;
                }
                return;
            }
        }
    }
}

function checkDailyReward(){
    const today=new Date().toDateString();
    if(save.lastDaily===today&&save.dailyCollected)return;
    if(save.lastDaily!==today){
        const yesterday=new Date(Date.now()-86400000).toDateString();
        if(save.lastDaily===yesterday)save.dailyStreak++;
        else save.dailyStreak=1;
        save.lastDaily=today;save.dailyCollected=false;writeSave();
    }
    if(!save.dailyCollected){state='dailyReward';}
}

function collectDaily(){
    const dayIdx=((save.dailyStreak-1)%7);
    const reward=DAILY_REWARDS[dayIdx];
    if(reward.reward==='coins'){save.coins+=reward.amount;}
    else if(reward.reward==='equip'){
        const slot=pick(SLOT_NAMES);
        const item=generateEquip(slot,reward.rarity);
        save.inventory.push(item);
        if(dayIdx===6)save.coins+=250;
    }
    save.dailyCollected=true;writeSave();checkAchievements();
    AudioEngine.purchase();
    state='menu';
}

// === ACHIEVEMENTS ===
function checkAchievements(){
    for(const a of ACHIEVE_DEFS){
        if(!hasAchieve(a.id)&&a.check()){
            save.achievements.push(a.id);_achieveSet.add(a.id);
            const reward=ACHIEVE_REWARDS[a.id]||0;
            if(reward)save.coins+=reward;
            achievePopups.push({text:`${a.name} (+${reward})`,timer:3000});
            AudioEngine.achievement();
            writeSave();
        }
    }
}

function drawCoins(t){
    if(gfxQuality<=1){ctx.fillStyle=C.coin;for(const c of coins){ctx.fillRect(c.x-3,c.y-3,6,6);}return;}
    for(const c of coins){const p=.7+Math.sin(c.phase)*.3;
        ctx.fillStyle=C.coin;ctx.globalAlpha=p;
        ctx.beginPath();ctx.arc(c.x,c.y,COIN_RADIUS,0,6.28);ctx.fill();
        ctx.fillStyle='#aa7700';ctx.beginPath();ctx.arc(c.x,c.y,COIN_RADIUS*.5,0,6.28);ctx.fill();
        ctx.globalAlpha=1;
    }
}

function drawXPOrbs(t){
    // Ultra low: colored rectangles
    if(gfxQuality<=1){
        for(const o of xpOrbs){const tier=o.tier||0;
            ctx.fillStyle=tier>=2?'#ffd700':tier>=1?'#44aaff':'#55cc77';
            ctx.fillRect(o.x-3,o.y-3,6,6);}
        return;
    }
    for(const o of xpOrbs){
        const tier=o.tier||0;
        const p=.7+Math.sin(o.phase)*.3;
        const sz=XP_RADIUS*(tier===2?1.8:tier>=1?1.4:1.1);
        const color=tier>=2?'#ffd700':tier>=1?'#44aaff':'#55cc77';
        ctx.save();ctx.translate(o.x,o.y);ctx.rotate(o.phase*.4);ctx.globalAlpha=p;
        // Glow circle behind
        if(gfxQuality>0){ctx.fillStyle=color+'30';
        ctx.beginPath();ctx.arc(0,0,sz+3,0,6.28);ctx.fill();}
        // Diamond shape
        ctx.fillStyle=color;
        ctx.beginPath();ctx.moveTo(0,-sz);ctx.lineTo(sz*.6,0);ctx.lineTo(0,sz);ctx.lineTo(-sz*.6,0);ctx.closePath();ctx.fill();
        // Inner bright core (all tiers)
        ctx.fillStyle=tier>=2?'rgba(255,255,200,0.6)':tier>=1?'rgba(255,255,255,0.4)':'rgba(255,255,255,0.25)';
        ctx.beginPath();ctx.moveTo(0,-sz*.4);ctx.lineTo(sz*.25,0);ctx.lineTo(0,sz*.4);ctx.lineTo(-sz*.25,0);ctx.closePath();ctx.fill();
        ctx.globalAlpha=1;ctx.restore();
    }
}

function drawLootDrops(t){
    for(const l of lootDrops){
        const bob=Math.sin(l.phase*2)*3;const a=clamp(l.life/60,0,1);
        ctx.globalAlpha=a;
        if(l.type==='mortarBomb'){
            // Mortar bomb in flight - red pulsing sphere with arc shadow
            const prog=l.progress||0;
            const height=Math.sin(prog*Math.PI)*40; // arc trajectory
            const bx=l.x,by=l.y-height;
            // Shadow on ground
            ctx.fillStyle='rgba(0,0,0,0.2)';ctx.beginPath();ctx.ellipse(l.x,l.y,8+prog*4,4+prog*2,0,0,6.28);ctx.fill();
            // Bomb
            ctx.fillStyle=C.mortarGlow;
            ctx.beginPath();ctx.arc(bx,by,5+prog*3,0,6.28);ctx.fill();
            ctx.fillStyle='#ffcc44';ctx.beginPath();ctx.arc(bx,by,2+prog,0,6.28);ctx.fill();
            ctx.shadowBlur=0;
            // Warning circle on ground when close to landing
            if(prog>0.5){
                ctx.strokeStyle=`rgba(255,80,0,${(prog-0.5)*0.6})`;ctx.lineWidth=1.5;
                ctx.setLineDash([4,4]);ctx.lineDashOffset=-t*0.05;
                ctx.beginPath();ctx.arc(l.targetX,l.targetY,35+prog*35,0,6.28);ctx.stroke();
                ctx.setLineDash([]);
            }
        } else if(l.type==='damageZone'){
            const za=clamp(l.life/60,0,1);const pulse=Math.sin((l.progress||0)*8)*0.15;
            ctx.globalAlpha=za*0.6;ctx.fillStyle=C.trailGlow;
            ctx.beginPath();ctx.arc(l.x,l.y,14+pulse*4,0,6.28);ctx.fill();
            ctx.strokeStyle=C.trailGlow;ctx.lineWidth=1.5;ctx.globalAlpha=za*0.4;
            ctx.beginPath();ctx.arc(l.x,l.y,20+pulse*3,0,6.28);ctx.stroke();
            ctx.globalAlpha=za*0.25;ctx.fillStyle='#fff';
            ctx.beginPath();ctx.arc(l.x,l.y,6,0,6.28);ctx.fill();
        } else if(l.type==='buff'){
            ctx.fillStyle=l.buff.color;ctx.shadowColor=l.buff.color;ctx.shadowBlur=gfxQuality>0?10:0;
            ctx.beginPath();ctx.arc(l.x,l.y+bob,12,0,6.28);ctx.fill();
            ctx.shadowBlur=0;ctx.fillStyle='#fff';ctx.font='bold 12px "Courier New",monospace';ctx.textAlign='center';
            ctx.fillText(l.buff.icon,l.x,l.y+bob+3);
        }
        ctx.globalAlpha=1;ctx.shadowBlur=0;
    }
}

function drawParticles(){
    if(gfxQuality===0)return; // MINIMO: no particles
    for(const p of particlePool){
        const a=p.life/p.maxLife;const s=p.r*a;
        ctx.globalAlpha=a;ctx.fillStyle=p.color;
        if(p.type==='sq'){
            // Glitchy rotation for square particles
            ctx.save();ctx.translate(p.x,p.y);
            ctx.rotate(p.life*0.1);
            ctx.fillRect(-s/2,-s/2,s,s*0.7);
            // White flicker on some particles
            if(a>0.5&&Math.random()>0.8){ctx.fillStyle='#fff';ctx.fillRect(-s/4,-s/4,s/2,s/3);}
            ctx.restore();
        }else{
            ctx.beginPath();ctx.arc(p.x,p.y,s,0,6.28);ctx.fill();
            // Glow on larger particles
            if(s>2){ctx.globalAlpha=a*0.3;ctx.beginPath();ctx.arc(p.x,p.y,s*2,0,6.28);ctx.fill();}
        }
    }
    ctx.globalAlpha=1;
}
function drawDmgTexts(){
    if(gfxQuality===0)return; // MINIMO: no damage texts
    for(const t of dmgTexts){
        const a=clamp(t.life/20,0,1);
        ctx.globalAlpha=a;
        // Scale punch on damage text
        const sc=t.life>35?1+(45-t.life)*0.02:1;
        ctx.save();ctx.translate(t.x,t.y);ctx.scale(sc,sc);
        ctx.font=`bold ${t.big?20:14}px "Courier New",monospace`;
        ctx.fillStyle=t.color;ctx.strokeStyle='rgba(0,0,0,.7)';ctx.lineWidth=3;ctx.textAlign='center';
        ctx.strokeText(t.text,0,0);ctx.fillText(t.text,0,0);
        // Glow on big hits
        if(t.big){ctx.shadowColor=t.color;ctx.shadowBlur=gfxQuality>0?8:0;ctx.fillText(t.text,0,0);ctx.shadowBlur=0;}
        ctx.restore();
    }
    ctx.globalAlpha=1;
}

// --- HUD ---
function drawHUD(t){
    const pad=sp(8);
    const barW=Math.min(sp(160),W*.38),barH=sp(12);
    const row1=pad,row2=pad+barH+sp(3),row3=row2+barH;

    // Dark bg
    ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(0,0,W,row3+sp(10));

    // HP bar (row 1, left)
    const hpR=player.hp/player.maxHp;const hpCol=hpR>.3?C.hpBar:C.hpLow;
    ctx.fillStyle=C.hpBg;roundRect(pad,row1,barW,barH,3);ctx.fill();
    if(hpR>0){ctx.fillStyle=hpCol;roundRect(pad,row1,barW*hpR,barH,3);ctx.fill();}
    ctx.strokeStyle='rgba(0,255,200,.25)';ctx.lineWidth=1;roundRect(pad,row1,barW,barH,3);ctx.stroke();
    ctx.font=`bold ${fs(9)}px "Courier New",monospace`;ctx.textAlign='center';
    ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillText(`${Math.ceil(player.hp)}/${player.maxHp}`,pad+barW/2+1,row1+sp(9)+1);
    ctx.fillStyle='#fff';ctx.fillText(`${Math.ceil(player.hp)}/${player.maxHp}`,pad+barW/2,row1+sp(9));

    // XP bar (row 2, left)
    const xpProg=playerXP/xpToNext;
    ctx.fillStyle='rgba(10,10,25,.8)';roundRect(pad,row2,barW,barH-1,3);ctx.fill();
    if(playerXP>0){ctx.fillStyle=C.xpBar;roundRect(pad,row2,barW*xpProg,barH-1,3);ctx.fill();}
    ctx.strokeStyle='rgba(0,170,255,.12)';ctx.lineWidth=1;roundRect(pad,row2,barW,barH-1,3);ctx.stroke();
    ctx.font=`bold ${fs(8)}px "Courier New",monospace`;ctx.textAlign='center';
    ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillText(`Lv${playerLevel} ${playerXP}/${xpToNext}`,pad+barW/2+1,row2+sp(9)+1);
    ctx.fillStyle='#ddeeff';ctx.fillText(`Lv${playerLevel} ${playerXP}/${xpToNext}`,pad+barW/2,row2+sp(9));

    // Coins (row 3, left)
    ctx.textAlign='left';ctx.font=`bold ${fs(9)}px "Courier New",monospace`;ctx.fillStyle=C.coin;
    ctx.fillText(`$${save.coins}`,pad,row3+sp(9));

    // Right side info — FPS + world/time
    ctx.textAlign='right';ctx.font=`bold ${fs(11)}px "Courier New",monospace`;
    if(infiniteMode){
        const mins=Math.floor(infTime/60);const secs=Math.floor(infTime%60);
        const tStr=`${mins}:${secs<10?'0':''}${secs}`;
        ctx.fillStyle=C.gold;ctx.fillText(_fpsDisplay+'fps ',W-pad-ctx.measureText(tStr).width,row1+sp(10));
        ctx.fillStyle=C.danger;ctx.fillText(tStr,W-pad,row1+sp(10));
        ctx.font=`${fs(8)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
        ctx.fillText(`${infKills} kills`,W-pad,row2+sp(9));
        ctx.fillStyle=C.gold;ctx.fillText(`x${infDiffMult.toFixed(1)}`,W-pad,row3+sp(9));
    } else {
        const wStr=`W${currentWorld+1}-${worldWave}`;
        ctx.fillStyle=C.gold;ctx.fillText(_fpsDisplay+'fps ',W-pad-ctx.measureText(wStr).width,row1+sp(10));
        ctx.fillStyle=C.textBright;ctx.fillText(wStr,W-pad,row1+sp(10));
        ctx.font=`${fs(8)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
        ctx.fillText(`${score}pts`,W-pad,row2+sp(9));
        ctx.fillText(`${kills} kills`,W-pad,row3+sp(9));
    }

    // Threats (center, row 1)
    ctx.textAlign='center';ctx.font=`${fs(8)}px "Courier New",monospace`;
    ctx.fillStyle=rgba(255,50,100,.4+Math.sin(t*.004)*.15);
    ctx.fillText(`${enemies.length}`,W/2,row1+sp(10));

    // Pause button
    const pbSize=sp(30),pbX=W-pad-pbSize,pbY=pad+48;
    ctx.fillStyle='rgba(0,0,0,0.3)';
    roundRect(pbX,pbY,pbSize,pbSize,4);ctx.fill();
    ctx.strokeStyle='rgba(0,255,200,0.3)';ctx.lineWidth=1;
    roundRect(pbX,pbY,pbSize,pbSize,4);ctx.stroke();
    ctx.fillStyle='rgba(0,255,200,0.7)';
    ctx.fillRect(pbX+9,pbY+7,4,16);
    ctx.fillRect(pbX+17,pbY+7,4,16);
}

function drawBuffBar(){
    if(activeBuffs.length===0||gfxQuality<=1)return;
    const y=sp(58);
    for(let i=0;i<activeBuffs.length;i++){
        const b=activeBuffs[i];const x=sp(10)+i*sp(52);const pct=b.timer/b.maxTimer;
        ctx.fillStyle='rgba(0,0,0,0.4)';roundRect(x,y,sp(48),sp(16),3);ctx.fill();
        ctx.fillStyle=b.color+'50';roundRect(x,y,sp(48)*pct,sp(16),3);ctx.fill();
        ctx.strokeStyle=b.color+'40';ctx.lineWidth=1;roundRect(x,y,sp(48),sp(16),3);ctx.stroke();
        ctx.font=`bold ${fs(9)}px "Courier New",monospace`;ctx.fillStyle='#fff';ctx.textAlign='center';
        ctx.fillText(b.label,x+sp(24),y+sp(12));
    }
}

function drawMinimap(){
    if(gfxQuality<=1)return;
    const sz=Math.min(65,W*.13),mx=W-sz-8,my=H-sz-8;
    const sx=sz/arena.w,sy=sz/arena.h;
    ctx.fillStyle='rgba(5,5,20,.7)';ctx.strokeStyle='rgba(0,255,200,.2)';ctx.lineWidth=1;
    ctx.fillRect(mx,my,sz,sz);ctx.strokeRect(mx,my,sz,sz);
    ctx.fillStyle=C.ai;ctx.fillRect(mx+player.x*sx-2,my+player.y*sy-2,4,4);
    for(const e of enemies){ctx.fillStyle=e.isBoss?C.bossGlow:C.meleeGlow;const s=e.isBoss?3:1.5;
        ctx.fillRect(mx+e.x*sx-s/2,my+e.y*sy-s/2,s,s);}
    // Portal on minimap
    if(portal){const pp=0.5+Math.sin(_frameTime*0.005)*0.5;
        ctx.fillStyle=rgba(106,13,173,pp);ctx.beginPath();
        ctx.arc(mx+portal.x*sx,my+portal.y*sy,3,0,6.28);ctx.fill();}
}

function drawJoystick(){
    ctx.fillStyle='rgba(0,255,200,.08)';ctx.strokeStyle='rgba(0,255,200,.18)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(joystick.startX,joystick.startY,JOY_OUTER,0,6.28);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(0,255,200,.25)';ctx.shadowColor=C.aiGlow;ctx.shadowBlur=gfxQuality>0?10:0;
    ctx.beginPath();ctx.arc(joystick.startX+joystick.dx,joystick.startY+joystick.dy,JOY_INNER,0,6.28);ctx.fill();ctx.shadowBlur=0;
}

// --- Wave Intro ---
function drawWaveIntro(t){
    const prog=1-waveIntroTimer/1600;const a=prog<.2?prog/.2:prog>.7?(1-prog)/.3:1;
    ctx.fillStyle=rgba(5,0,15,a*.6);ctx.fillRect(0,0,W,H);ctx.globalAlpha=a;ctx.textAlign='center';
    ctx.font=`bold ${fs(36)}px "Courier New",monospace`;ctx.fillStyle=C.textBright;ctx.shadowColor=C.aiGlow;ctx.shadowBlur=gfxQuality>0?20:0;
    const wn=WORLDS[currentWorld];
    ctx.fillText(wn?wn.name:'SECTOR '+wave,W/2,H*.35);ctx.shadowBlur=0;
    ctx.font='bold 20px "Courier New",monospace';ctx.fillStyle=C.textBright;ctx.fillText('WAVE '+worldWave,W/2,H*.42);
    ctx.font='14px "Courier New",monospace';
    const isMiniBossWave=wn&&wn.miniBossWave&&(Array.isArray(wn.miniBossWave)?wn.miniBossWave.includes(worldWave):worldWave===wn.miniBossWave);
    if(wn&&worldWave===wn.waves){ctx.fillStyle=C.danger;ctx.shadowColor=C.danger;ctx.shadowBlur=gfxQuality>0?10:0;ctx.fillText('>> BOSS DETECTADO <<',W/2,H*.42+35);ctx.shadowBlur=0;}
    else if(isMiniBossWave){ctx.fillStyle=C.gold;ctx.fillText('! MINI-BOSS !',W/2,H*.42+35);}
    else{ctx.fillStyle=C.textDim;ctx.fillText(enemies.length+' ameacas detectadas',W/2,H*.42+35);}
    ctx.globalAlpha=1;
}

function drawCombo(){const a=clamp(comboTimer/500,0,1);ctx.globalAlpha=a;ctx.textAlign='center';
    ctx.font=`bold ${fs(20)}px "Courier New",monospace`;ctx.fillStyle=C.gold;ctx.shadowColor=C.gold;ctx.shadowBlur=gfxQuality>0?8:0;
    ctx.fillText(`${comboCount}x COMBO`,W/2,H-55);ctx.shadowBlur=0;ctx.globalAlpha=1;}

function drawGlitch(){
    const i=clamp(glitchTimer/250,0,1);if(i<0.01)return;
    // Horizontal slice displacement
    const sliceCount=Math.floor(3+i*6);
    for(let s=0;s<sliceCount;s++){
        const sy2=Math.random()*H;const sh=2+Math.random()*8;
        const sx2=(Math.random()-0.5)*20*i;
        ctx.drawImage(canvas,0,sy2*dpr,W*dpr,sh*dpr,sx2,sy2,W,sh);
    }
    // Color channel split
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=i*0.08;
    ctx.drawImage(canvas,i*3,0);
    ctx.drawImage(canvas,-i*3,0);
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
    // Red tint
    ctx.fillStyle=`rgba(255,0,80,${0.06*i})`;ctx.fillRect(0,0,W,H);
    // Static noise lines
    ctx.fillStyle=`rgba(255,255,255,${0.03*i})`;
    for(let n=0;n<Math.floor(i*10);n++){
        ctx.fillRect(Math.random()*W,Math.random()*H,Math.random()*40+10,1);
    }
}
function drawScanlines(){
    if(gfxQuality<=1)return; // skip all post-fx on low/minimo
    // Scanlines with subtle animation
    const scanAlpha=0.02+Math.sin(_frameTime*0.001)*0.005;
    ctx.fillStyle=`rgba(0,0,0,${scanAlpha})`;
    const step=gfxQuality>=2?4:8; // less scanlines on medium
    for(let y=scanY;y<H;y+=step)ctx.fillRect(0,y,W,1);

    // Vignette
    const v=ctx.createRadialGradient(W/2,H/2,W*.3,W/2,H/2,W*.75);
    v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.35)');
    ctx.fillStyle=v;ctx.fillRect(0,0,W,H);

    // Progressive HUD flicker (intensity grows with wave)
    const flickerChance=Math.min(0.08,wave*0.002);
    if(state==='playing'&&Math.random()<flickerChance){
        // Brief horizontal displacement of a HUD strip
        const fy=Math.random()*60;const fh=2+Math.random()*4;
        ctx.drawImage(canvas,0,fy*dpr,W*dpr,fh*dpr,(Math.random()-0.5)*6,fy,W,fh);
    }

    // Subtle scan beam (bright line that moves down the screen)
    const beamY=(_frameTime*0.08)%H;
    ctx.fillStyle='rgba(0,255,200,0.012)';
    ctx.fillRect(0,beamY,W,2);
    ctx.fillStyle='rgba(0,255,200,0.005)';
    ctx.fillRect(0,beamY-8,W,20);
}

function drawEventBanner(t){
    if(!activeEvent)return;
    const pct=activeEvent.timer/activeEvent.maxTimer;
    const fadeIn=Math.min(1,(activeEvent.maxTimer-activeEvent.timer)/500);
    const fadeOut=Math.min(1,activeEvent.timer/500);
    const alpha=Math.min(fadeIn,fadeOut);
    ctx.globalAlpha=alpha;
    // Banner at top-center, below HUD
    const bw=Math.min(sp(200),W*.48),bh=sp(32),bx=W/2-bw/2,by=sp(78);
    const isNeg=activeEvent.neg;
    ctx.fillStyle=isNeg?'rgba(20,0,0,0.7)':'rgba(0,0,0,0.6)';roundRect(bx,by,bw,bh,5);ctx.fill();
    ctx.strokeStyle=isNeg?C.danger+'60':C.gold+'60';ctx.lineWidth=1;roundRect(bx,by,bw,bh,5);ctx.stroke();
    // Timer bar
    ctx.fillStyle=(isNeg?C.danger:C.gold)+'35';roundRect(bx+3,by+bh-5,Math.max(0,(bw-6)*pct),3,2);ctx.fill();
    // Text (single line, compact)
    const evCol=isNeg?C.danger:C.gold;
    ctx.font=`bold ${fs(10)}px "Courier New",monospace`;ctx.fillStyle=evCol;ctx.textAlign='center';
    ctx.fillText((isNeg?'! ':'')+activeEvent.name+' - '+activeEvent.desc,W/2,by+bh/2+3);
    ctx.globalAlpha=1;
}

function drawAchievePopups(){
    for(let i=0;i<achievePopups.length;i++){
        const ap=achievePopups[i];const a=clamp(ap.timer/500,0,1);
        const y=H*.15+i*35;
        ctx.globalAlpha=a;ctx.fillStyle='rgba(0,40,30,.85)';roundRect(W/2-130,y,260,28,4);ctx.fill();
        ctx.strokeStyle=C.gold;ctx.lineWidth=1;roundRect(W/2-130,y,260,28,4);ctx.stroke();
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.gold;ctx.textAlign='center';
        ctx.fillText(ap.text,W/2,y+18);ctx.globalAlpha=1;
    }
}

// --- Loot Popup ---
// Loot toast notification (non-blocking)
function drawLootToasts(t){
    if(lootToasts.length===0)return;
    // Keep only latest toast (max 1 visible)
    while(lootToasts.length>2)lootToasts.shift();
    const toastW=Math.min(sp(220),W-20),toastH=sp(36);
    const startX=W/2-toastW/2;

    for(let i=lootToasts.length-1;i>=0;i--){
        const lt=lootToasts[i];
        lt.timer-=16.67;
        if(lt.timer<=0){lootToasts.splice(i,1);continue;}

        const idx=lootToasts.length-1-i;
        const baseY=activeEvent?sp(115):sp(80); // below event banner if active
        const targetY=baseY+idx*(toastH+sp(4));
        const fadeIn=Math.min(1,(3000-lt.timer)/300);
        const fadeOut=Math.min(1,lt.timer/400);
        const alpha=Math.min(fadeIn,fadeOut);
        const slideX=(1-fadeIn)*30; // slide in from right

        ctx.globalAlpha=alpha;
        const rc=RARITY_COLORS[lt.rarity]||C.common;

        // Toast bg
        roundRect(startX+slideX,targetY,toastW,toastH,6);
        ctx.fillStyle='rgba(8,10,18,0.92)';ctx.fill();
        // Rarity left bar
        ctx.fillStyle=rc;roundRect(startX+slideX,targetY,4,toastH,2);ctx.fill();
        // Border
        ctx.strokeStyle=rc+'50';ctx.lineWidth=1;
        roundRect(startX+slideX,targetY,toastW,toastH,6);ctx.stroke();

        // Slot icon
        drawSlotIcon(lt.slot,startX+slideX+20,targetY+toastH/2,12,t);

        // Text
        ctx.textAlign='left';
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=rc;
        ctx.fillText(RARITY_LABELS[lt.rarity].toUpperCase(),startX+slideX+34,targetY+15);
        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.text;
        ctx.fillText(lt.name,startX+slideX+34,targetY+30);

        // Slot label right
        ctx.textAlign='right';ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=rc+'80';
        ctx.fillText(SLOT_LABELS[lt.slot],startX+slideX+toastW-8,targetY+22);

        ctx.textAlign='center';
    }
    ctx.globalAlpha=1;
}

// ============================================================
// MENU SCREENS
// ============================================================
function drawMenu(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);

    // (gear icon now in drawTopBar)

    // Animated grid bg
    for(let x=0;x<W;x+=45){ctx.strokeStyle=rgba(0,255,200,.012+Math.sin(t*.0008+x*.01)*.008);ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();}
    for(let y=0;y<H;y+=45){ctx.strokeStyle=rgba(0,255,200,.012+Math.sin(t*.0008+y*.01)*.008);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}

    ctx.textAlign='center';

    // Title with glitch effect
    const titleY=H*.13;
    const titleSize=Math.min(36,W*.08);
    // Glitch: random offset occasionally
    const glitchX=(Math.sin(t*0.05)>0.95)?(Math.random()-0.5)*8:0;
    const glitchY=(Math.sin(t*0.07)>0.96)?(Math.random()-0.5)*4:0;
    // Shadow layers for depth
    ctx.font=`bold ${titleSize}px "Courier New",monospace`;
    ctx.fillStyle='rgba(106,13,173,0.3)';ctx.fillText('NEURAL PURGE',W/2+2+glitchX,titleY+2+glitchY);
    ctx.fillStyle=C.ai;ctx.shadowColor=C.aiGlow;ctx.shadowBlur=25;
    ctx.fillText('NEURAL PURGE',W/2+glitchX,titleY+glitchY);
    ctx.shadowBlur=0;
    // RGB split on glitch
    if(Math.abs(glitchX)>1){
        ctx.globalAlpha=0.15;ctx.fillStyle='#ff0040';ctx.fillText('NEURAL PURGE',W/2+glitchX+2,titleY+glitchY);
        ctx.fillStyle='#0040ff';ctx.fillText('NEURAL PURGE',W/2+glitchX-2,titleY+glitchY);
        ctx.globalAlpha=1;
    }

    // Subtitle
    ctx.font=`bold ${Math.min(12,W*.028)}px "Courier New",monospace`;
    ctx.fillStyle=C.corrupt;ctx.fillText('IA vs ELDRITCH VIRUS',W/2,titleY+24);

    // Quick stats row
    const bInfT=save.stats.bestInfTime||0;const bInfM=Math.floor(bInfT/60);const bInfS=Math.floor(bInfT%60);
    ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
    ctx.fillText(`W${save.stats.bestWave||0} | ${save.stats.bestScore||0}pts | ${bInfM}:${bInfS<10?'0':''}${bInfS} surv`,W/2,H*.21);

    // Equipped items preview (compact)
    const slotGap=sp(4);
    const slotW2=Math.floor((W-sp(20)-slotGap*6)/7);const slotY3=H*.24;
    const slotStartX=W/2-(7*slotW2+6*slotGap)/2;
    for(let i=0;i<SLOT_NAMES.length;i++){
        const s2=SLOT_NAMES[i],eq2=save.equipped[s2];
        const sx2=slotStartX+i*(slotW2+slotGap);
        ctx.fillStyle=eq2?RARITY_COLORS[eq2.rarity]+'20':'rgba(255,255,255,.03)';
        roundRect(sx2,slotY3,slotW2,sp(22),3);ctx.fill();
        ctx.strokeStyle=eq2?RARITY_COLORS[eq2.rarity]+'60':'rgba(255,255,255,.06)';ctx.lineWidth=1;
        roundRect(sx2,slotY3,slotW2,sp(22),3);ctx.stroke();
        ctx.font=`bold ${fs(7)}px "Courier New",monospace`;ctx.fillStyle=eq2?RARITY_COLORS[eq2.rarity]:C.textDim;
        ctx.textAlign='center';ctx.fillText(SLOT_LABELS[s2],sx2+slotW2/2,slotY3+sp(10));
        if(eq2){ctx.font=`${fs(5)}px "Courier New",monospace`;ctx.fillStyle=C.text;ctx.fillText(eq2.name.substring(0,4),sx2+slotW2/2,slotY3+sp(18));}
    }

    // === PLAY BUTTONS ===
    const btnW3=Math.min(sp(260),W*.65),btnH3=sp(46),btnX3=W/2-btnW3/2,btnY3=H*.33;
    const bp=0.5+Math.sin(t*.003)*.5;

    // --- STAGED PURGE (main) ---
    ctx.shadowColor=C.aiGlow;ctx.shadowBlur=8+bp*12;
    ctx.fillStyle=`rgba(0,255,200,${0.03+bp*0.03})`;
    roundRect(btnX3-3,btnY3-3,btnW3+6,btnH3+6,10);ctx.fill();ctx.shadowBlur=0;
    roundRect(btnX3,btnY3,btnW3,btnH3,8);ctx.fillStyle='rgba(0,255,200,0.08)';ctx.fill();
    ctx.strokeStyle=`rgba(0,255,200,${0.4+bp*0.4})`;ctx.lineWidth=2;
    roundRect(btnX3,btnY3,btnW3,btnH3,8);ctx.stroke();
    drawCorners(btnX3+3,btnY3+3,btnW3-6,btnH3-6,10,`rgba(0,255,200,${0.3+bp*0.4})`,1.5);
    ctx.font=`bold ${Math.min(17,W*.042)}px "Courier New",monospace`;
    ctx.fillStyle=C.textBright;ctx.shadowColor=C.aiGlow;ctx.shadowBlur=10;
    const gx1=(Math.sin(t*0.05)>0.92)?(Math.random()-.5)*6:0;
    ctx.fillText('> RUN: INITIAL_PURGE.exe',W/2+gx1,btnY3+btnH3/2+6);
    // Glitch echo
    if(Math.abs(gx1)>1){ctx.globalAlpha=0.12;ctx.fillStyle='#00ffaa';
        ctx.fillText('> RUN: INITIAL_PURGE.exe',W/2+gx1+3,btnY3+btnH3/2+6);
        ctx.fillStyle='#0088ff';ctx.fillText('> RUN: INITIAL_PURGE.exe',W/2+gx1-3,btnY3+btnH3/2+6);ctx.globalAlpha=1;}
    ctx.shadowBlur=0;
    const scanBtn=(t*0.05)%(btnH3);
    ctx.fillStyle='rgba(0,255,200,0.05)';ctx.fillRect(btnX3,btnY3+scanBtn,btnW3,2);

    // --- INFINITE PURGE ---
    const infY3=btnY3+btnH3+sp(10);
    const ipPulse=0.5+Math.sin(t*.004+1)*.5;
    ctx.shadowColor='#ffcc00';ctx.shadowBlur=8+ipPulse*10;
    ctx.fillStyle=`rgba(255,200,0,${0.03+ipPulse*0.03})`;
    roundRect(btnX3-3,infY3-3,btnW3+6,btnH3+6,10);ctx.fill();ctx.shadowBlur=0;
    roundRect(btnX3,infY3,btnW3,btnH3,8);ctx.fillStyle='rgba(255,200,0,0.08)';ctx.fill();
    ctx.strokeStyle=`rgba(255,200,0,${0.4+ipPulse*0.4})`;ctx.lineWidth=2;
    roundRect(btnX3,infY3,btnW3,btnH3,8);ctx.stroke();
    drawCorners(btnX3+3,infY3+3,btnW3-6,btnH3-6,10,`rgba(255,200,0,${0.3+ipPulse*0.4})`,1.5);
    ctx.font=`bold ${Math.min(17,W*.042)}px "Courier New",monospace`;
    ctx.fillStyle=C.gold;ctx.shadowColor='#ffcc00';ctx.shadowBlur=10;
    const gx2=(Math.sin(t*0.04+2)>0.9)?(Math.random()-.5)*6:0;
    ctx.fillText('> RUN: INFINITE_PURGE.exe',W/2+gx2,infY3+btnH3/2+6);
    if(Math.abs(gx2)>1){ctx.globalAlpha=0.12;ctx.fillStyle='#ff4400';
        ctx.fillText('> RUN: INFINITE_PURGE.exe',W/2+gx2+3,infY3+btnH3/2+6);
        ctx.fillStyle='#ffaa00';ctx.fillText('> RUN: INFINITE_PURGE.exe',W/2+gx2-3,infY3+btnH3/2+6);ctx.globalAlpha=1;}
    ctx.shadowBlur=0;
    const scanInf=(t*0.04+20)%(btnH3);
    ctx.fillStyle='rgba(255,200,0,0.05)';ctx.fillRect(btnX3,infY3+scanInf,btnW3,2);

    // === WORLD SELECTOR (opens full screen) ===
    const wn=WORLDS[currentWorld];
    const wsY=H*.50;
    const wsW=Math.min(260,W*.65),wsH=55,wsX=W/2-wsW/2;
    const gc2=wn?wn.grid:[0,220,180];
    // Preview card button
    const wsGrad=ctx.createLinearGradient(wsX,wsY,wsX+wsW,wsY);
    wsGrad.addColorStop(0,`rgba(${gc2[0]},${gc2[1]},${gc2[2]},0.08)`);
    wsGrad.addColorStop(1,`rgba(${gc2[0]},${gc2[1]},${gc2[2]},0.02)`);
    roundRect(wsX,wsY,wsW,wsH,6);ctx.fillStyle=wsGrad;ctx.fill();
    ctx.strokeStyle=`rgba(${gc2[0]},${gc2[1]},${gc2[2]},0.25)`;ctx.lineWidth=1;
    roundRect(wsX,wsY,wsW,wsH,6);ctx.stroke();
    // Mini preview
    if(wn)drawBiomePreview(wn,wsX+6,wsY+6,40,wsH-12,t);
    // Text
    ctx.textAlign='left';
    ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=`rgb(${gc2[0]},${gc2[1]},${gc2[2]})`;
    ctx.fillText(wn?wn.name:'???',wsX+52,wsY+18);
    ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
    ctx.fillText(wn?`${wn.waves} waves | Dific. ${(wn.enemyScale*10)|0}/40`:'',wsX+52,wsY+30);
    const bestW2=(save.worldProgress[currentWorld]&&save.worldProgress[currentWorld].best)||0;
    ctx.fillText(`Progresso: ${bestW2}/${wn?wn.waves:0}`,wsX+52,wsY+42);
    // Arrow indicator
    ctx.textAlign='right';ctx.font='bold 12px "Courier New",monospace';
    ctx.fillStyle='rgba(255,255,255,0.2)';ctx.fillText('>',wsX+wsW-8,wsY+wsH/2+4);
    ctx.textAlign='center';

    // Instructions with glitch
    ctx.font=`bold ${Math.min(12,W*.03)}px "Courier New",monospace`;
    const instrGx=(Math.sin(t*0.06+1)>0.93)?(Math.random()-.5)*4:0;
    ctx.fillStyle='rgba(170,255,230,0.6)';
    ctx.fillText('Arraste para mover | Auto-ataque parado',W/2+instrGx,H*.65);
    if(Math.abs(instrGx)>1){ctx.globalAlpha=0.1;ctx.fillStyle='#00ffaa';
        ctx.fillText('Arraste para mover | Auto-ataque parado',W/2+instrGx+2,H*.65);ctx.globalAlpha=1;}

    // Daily streak
    if(save.dailyStreak>0){ctx.fillStyle=C.gold;ctx.font='12px "Courier New",monospace';
        ctx.fillText(`Login: ${save.dailyStreak} dias`,W/2,H*.68);}

    // Navigation bar (global, replaces old tab buttons)
    drawNavBar(t);drawTopBar(t);drawScanlines();
}

// --- Inventory ---
const STAT_LABELS={damage:'DMG',speed:'SPD',atkSpeed:'ATK',maxHp:'HP',defense:'DEF',projEffect:'FX'};
const STAT_COLORS={damage:'#ff4444',speed:'#44ffdd',atkSpeed:'#ffaa44',maxHp:'#44ff88',defense:'#4488ff',projEffect:'#bb44ff'};

function drawEquipSlot(s, eq, sx, sy2, slotW, slotH, t) {
    const rc = eq ? RARITY_COLORS[eq.rarity] : null;
    const pulse = Math.sin(t * 0.003 + SLOT_NAMES.indexOf(s)) * 0.5 + 0.5;

    // Slot bg
    const grad = ctx.createLinearGradient(sx, sy2, sx, sy2 + slotH);
    if (eq) {
        grad.addColorStop(0, rc + '25');
        grad.addColorStop(1, rc + '08');
    } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.05)');
        grad.addColorStop(1, 'rgba(255,255,255,0.01)');
    }
    roundRect(sx, sy2, slotW, slotH, 4); ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = eq ? rc + 'aa' : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = eq ? 1.5 : 1;
    roundRect(sx, sy2, slotW, slotH, 4); ctx.stroke();

    // Slot label
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.fillStyle = eq ? rc : C.textDim;
    ctx.textAlign = 'center';
    ctx.fillText(SLOT_LABELS[s], sx + slotW / 2, sy2 + 12);

    if (eq) {
        // Rarity bar at top
        ctx.fillStyle = rc;
        roundRect(sx + 2, sy2 + 1, slotW - 4, 2, 1); ctx.fill();

        // Item name
        ctx.font = '12px "Courier New",monospace';
        ctx.fillStyle = C.text;
        ctx.fillText(eq.name.substring(0, 5), sx + slotW / 2, sy2 + 24);

        // Effect label or mini stat
        if (eq.effect && eq.effect.label) {
            ctx.font = 'bold 6px "Courier New",monospace';
            ctx.fillStyle = rc;
            const lbl = eq.effect.label.length > 8 ? eq.effect.label.substring(0, 8) : eq.effect.label;
            ctx.fillText(lbl, sx + slotW / 2, sy2 + 34);
        } else {
            const mainStat = Object.entries(eq.stats)[0];
            if (mainStat) {
                ctx.font = 'bold 7px "Courier New",monospace';
                ctx.fillStyle = STAT_COLORS[mainStat[0]] || C.textBright;
                ctx.fillText(`+${mainStat[1]}`, sx + slotW / 2, sy2 + 34);
            }
        }
    } else {
        // Empty slot icon (below label)
        drawSlotIcon(s, sx + slotW / 2, sy2 + slotH / 2 + 5, 14, t);
    }
}

function drawItemCard(item, ix, iy, iw, ih, selected, t) {
    const rc = RARITY_COLORS[item.rarity];

    // Card bg - clean dark
    roundRect(ix, iy, iw, ih, 6);
    ctx.fillStyle = selected ? rc + '18' : 'rgba(10,12,20,0.9)';
    ctx.fill();

    // Border - rarity color
    ctx.strokeStyle = selected ? rc : rc + '40';
    ctx.lineWidth = selected ? 2 : 1;
    roundRect(ix, iy, iw, ih, 6); ctx.stroke();

    // Left rarity bar (vertical accent)
    ctx.fillStyle = rc;
    roundRect(ix + 2, iy + 4, 3, ih - 8, 2); ctx.fill();

    // Slot icon (top center, small)
    drawSlotIcon(item.slot, ix + iw / 2, iy + 14, 12, t);

    // Item name (main text, prominent)
    ctx.font = `bold ${fs(8)}px "Courier New",monospace`;
    ctx.fillStyle = C.text;
    ctx.textAlign = 'center';
    ctx.fillText(item.name.substring(0, 9), ix + iw / 2, iy + 30);

    // Effect label (new system) or fallback to stats
    if (item.effect && item.effect.label) {
        ctx.font = `bold ${fs(9)}px "Courier New",monospace`;
        ctx.fillStyle = RARITY_COLORS[item.rarity] || C.textBright;
        ctx.fillText(item.effect.label, ix + iw / 2, iy + 46);
        // Show main stat below if any
        const mainStat = Object.entries(item.stats)[0];
        if (mainStat) {
            ctx.font = `${fs(6)}px "Courier New",monospace`;
            ctx.fillStyle = C.textDim;
            ctx.fillText(`${STAT_LABELS[mainStat[0]] || mainStat[0]}+${mainStat[1]}`, ix + iw / 2, iy + 58);
        }
    } else {
        const mainStat = Object.entries(item.stats).filter(([k]) => k !== 'projEffect')[0];
        if (mainStat) {
            ctx.font = `bold ${fs(10)}px "Courier New",monospace`;
            ctx.fillStyle = STAT_COLORS[mainStat[0]] || C.textBright;
            ctx.fillText(`+${mainStat[1]}`, ix + iw / 2, iy + 46);
            ctx.font = `${fs(6)}px "Courier New",monospace`;
            ctx.fillStyle = C.textDim;
            ctx.fillText(STAT_LABELS[mainStat[0]] || mainStat[0], ix + iw / 2, iy + 55);
        }
    }

    // Rarity badge (bottom)
    const rarLbl = RARITY_LABELS[item.rarity];
    ctx.font = `bold ${fs(7)}px "Courier New",monospace`;
    ctx.fillStyle = rc;
    ctx.fillText(rarLbl, ix + iw / 2, iy + ih - 6);
}

function drawInventory(t) {
    ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);

    // Header
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.fillStyle = C.textBright;
    ctx.fillText('INVENTARIO', W / 2, 24);

    // Equipped slots
    const slotW = Math.floor((W - 20) / 7);
    const slotH = sp(36);
    const slotY2 = sp(34);
    for (let i = 0; i < SLOT_NAMES.length; i++) {
        const s = SLOT_NAMES[i], eq = save.equipped[s];
        const sx = 10 + i * (slotW + 1);
        drawEquipSlot(s, eq, sx, slotY2, slotW, slotH, t);
    }

    // Stats summary bar
    const eqS = getEquipStats();
    const statsBarY = slotY2 + slotH + 4;
    ctx.fillStyle = 'rgba(0,255,200,0.04)';
    roundRect(10, statsBarY, W - 20, 16, 3); ctx.fill();
    ctx.font = 'bold 8px "Courier New",monospace';
    ctx.textAlign = 'center';
    const statsText = [];
    if (eqS.damage) statsText.push(`DMG+${+eqS.damage.toFixed(1)}`);
    if (eqS.maxHp) statsText.push(`HP+${eqS.maxHp}`);
    if (eqS.speed) statsText.push(`SPD+${+eqS.speed.toFixed(1)}`);
    if (eqS.atkSpeed) statsText.push(`ATK+${+eqS.atkSpeed.toFixed(1)}`);
    if (eqS.defense) statsText.push(`DEF+${+eqS.defense.toFixed(1)}`);
    ctx.fillStyle = C.textBright;
    ctx.fillText(statsText.length ? statsText.join('  ') : 'Nenhum equipamento', W / 2, statsBarY + 11);

    // Filter buttons
    const filterY = statsBarY + 22;
    const filters = ['all','cpu','gpu','ram','cooler','ssd','firewall','psu'];
    const fLabels = {all:'TODOS',cpu:'CPU',gpu:'GPU',ram:'RAM',cooler:'COOL',ssd:'SSD',firewall:'FW',psu:'PSU'};
    const fBtnW = Math.floor((W - 16) / filters.length);
    for (let fi = 0; fi < filters.length; fi++) {
        const fx = 8 + fi * fBtnW;
        const isActive = invFilter === filters[fi];
        ctx.fillStyle = isActive ? 'rgba(0,255,200,0.12)' : 'rgba(255,255,255,0.02)';
        roundRect(fx, filterY, fBtnW - 2, 18, 3); ctx.fill();
        ctx.strokeStyle = isActive ? C.ai : 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
        roundRect(fx, filterY, fBtnW - 2, 18, 3); ctx.stroke();
        ctx.font = 'bold 7px "Courier New",monospace';
        ctx.fillStyle = isActive ? C.textBright : C.textDim;
        ctx.textAlign = 'center';
        ctx.fillText(fLabels[filters[fi]], fx + fBtnW / 2 - 1, filterY + 12);
    }

    // Filtered items
    const filteredInv = invFilter === 'all' ? save.inventory : save.inventory.filter(it => it.slot === invFilter);
    const gridStartY = filterY + 46;
    ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = C.textDim; ctx.textAlign = 'left';
    ctx.fillText(`${filteredInv.length} itens`, 12, gridStartY - 6);

    // Sell inferior button (right side, same line as item count)
    const sellInfW = 85, sellInfH = 16, sellInfX = W - sellInfW - 10, sellInfY = gridStartY - 17;
    ctx.fillStyle = 'rgba(255,100,50,0.08)'; roundRect(sellInfX, sellInfY, sellInfW, sellInfH, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,100,50,0.3)'; ctx.lineWidth = 1; roundRect(sellInfX, sellInfY, sellInfW, sellInfH, 3); ctx.stroke();
    ctx.font = 'bold 7px "Courier New",monospace'; ctx.fillStyle = '#ff6644'; ctx.textAlign = 'center';
    ctx.fillText('VENDER INFERIOR', sellInfX + sellInfW / 2, sellInfY + 11);

    // Inventory grid
    const cols = 4, iw = Math.floor((W - 20 - (cols - 1) * 6) / cols), ih = 85;
    const actionH = (invSelected !== null && invSelected < save.inventory.length) ? 80 : 0;
    const maxVisY = H - 55 - actionH;

    // Clip region: prevent items from drawing over header
    ctx.save();
    ctx.beginPath();ctx.rect(0, gridStartY - 4, W, maxVisY - gridStartY + 8);ctx.clip();

    for (let i = 0; i < filteredInv.length; i++) {
        const item = filteredInv[i];
        const col = i % cols, row = Math.floor(i / cols);
        const ix = 10 + col * (iw + 6);
        const iy = gridStartY + row * (ih + 6) - invScroll;
        if (iy + ih < gridStartY || iy > maxVisY) continue;
        const realIdx = save.inventory.indexOf(item);
        drawItemCard(item, ix, iy, iw, ih, invSelected === realIdx, t);
    }

    // Empty state
    if (filteredInv.length === 0) {
        ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = C.textDim; ctx.textAlign = 'center';
        ctx.fillText(invFilter === 'all' ? 'Nenhum item encontrado' : 'Nenhum item deste tipo', W / 2, gridStartY + 40);
    }
    ctx.restore(); // end clip

    // Action buttons if selected
    if (invSelected !== null && invSelected < save.inventory.length) {
        const item = save.inventory[invSelected];
        const panelY = H - 130;
        const panelH = 72;

        // Panel bg
        ctx.fillStyle = 'rgba(6,6,15,0.95)';
        roundRect(8, panelY, W - 16, panelH, 6); ctx.fill();
        ctx.strokeStyle = RARITY_COLORS[item.rarity] + '40';
        ctx.lineWidth = 1;
        roundRect(8, panelY, W - 16, panelH, 6); ctx.stroke();

        // Item info line
        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.fillStyle = RARITY_COLORS[item.rarity];
        ctx.textAlign = 'center';
        ctx.fillText(`${item.name} [${RARITY_LABELS[item.rarity]}]`, W / 2, panelY + 14);

        // Equip button
        const btnW2 = (W - 40) / 2;
        const eqBtnX = 16, sellBtnX = 24 + btnW2;
        const btnY = panelY + 22;
        const btnH2 = 28;

        // Compare with current
        const currentEq = save.equipped[item.slot];
        let compareText = '';
        if (currentEq) {
            if (item.effect && currentEq.effect) {
                const newTier = item.tier || 0;
                const oldTier = currentEq.tier || 0;
                compareText = newTier > oldTier ? '(UPGRADE)' : newTier < oldTier ? '(DOWNGRADE)' : '(=)';
            } else {
                const mainNew = Object.entries(item.stats)[0];
                const mainOld = currentEq.stats[mainNew?.[0]];
                if (mainNew && mainOld !== undefined) {
                    const diff = mainNew[1] - mainOld;
                    compareText = diff > 0 ? `(+${diff.toFixed(1)})` : diff < 0 ? `(${diff.toFixed(1)})` : '(=)';
                }
            }
        }

        roundRect(eqBtnX, btnY, btnW2, btnH2, 4);
        ctx.fillStyle = 'rgba(0,255,200,0.12)'; ctx.fill();
        ctx.strokeStyle = C.ai; ctx.lineWidth = 1.5;
        roundRect(eqBtnX, btnY, btnW2, btnH2, 4); ctx.stroke();
        ctx.font = 'bold 12px "Courier New",monospace'; ctx.fillStyle = C.ai; ctx.textAlign = 'center';
        ctx.fillText(`EQUIPAR ${compareText}`, eqBtnX + btnW2 / 2, btnY + 18);

        // Sell button
        const sellPrice = { common: 10, uncommon: 25, rare: 60, epic: 150, legendary: 400 }[item.rarity];
        roundRect(sellBtnX, btnY, btnW2, btnH2, 4);
        ctx.fillStyle = 'rgba(255,170,0,0.1)'; ctx.fill();
        ctx.strokeStyle = C.gold; ctx.lineWidth = 1.5;
        roundRect(sellBtnX, btnY, btnW2, btnH2, 4); ctx.stroke();
        ctx.fillStyle = C.gold;
        ctx.fillText(`VENDER $${sellPrice}`, sellBtnX + btnW2 / 2, btnY + 18);

        // Close selection hint
        ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = C.textDim;
        ctx.fillText('Toque no slot equipado para desequipar', W / 2, panelY + panelH - 5);
    }

    drawTopBar(t);drawBackButton();
    drawScanlines();
}

// --- Shop ---
let shopTab = 'upgrades'; // 'upgrades' or 'skins'

function drawShopCard(u, cx, cy, cw, ch, t, highlighted) {
    const lv = save.permUpgrades[u.id] || 0;
    const maxed = lv >= u.maxLv;
    const pulse = Math.sin(t * 0.004) * 0.5 + 0.5;
    const isRevealing = highlighted;

    // Card background
    const grad = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    if (isRevealing) {
        grad.addColorStop(0, u.iconColor + '35');
        grad.addColorStop(1, u.iconColor + '10');
    } else if (maxed) {
        grad.addColorStop(0, 'rgba(0,255,200,0.10)');
        grad.addColorStop(1, 'rgba(0,255,200,0.03)');
    } else {
        grad.addColorStop(0, 'rgba(255,255,255,0.04)');
        grad.addColorStop(1, 'rgba(255,255,255,0.01)');
    }
    roundRect(cx, cy, cw, ch, 6); ctx.fillStyle = grad; ctx.fill();

    // Card border
    if (isRevealing) {
        ctx.strokeStyle = u.iconColor;
        ctx.lineWidth = 2.5;
        ctx.shadowColor = u.iconColor; ctx.shadowBlur = 12;
    } else if (maxed) {
        ctx.strokeStyle = 'rgba(0,255,200,0.4)';
        ctx.lineWidth = 1.5;
    } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
    }
    roundRect(cx, cy, cw, ch, 6); ctx.stroke();
    ctx.shadowBlur = 0;

    if (isRevealing) drawCorners(cx + 3, cy + 3, cw - 6, ch - 6, 8, u.iconColor, 2);

    // Icon circle
    const iconR = 14;
    const iconCx = cx + cw / 2, iconCy = cy + 24;
    ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR + 1, 0, 6.28); ctx.closePath();
    ctx.fillStyle = isRevealing ? u.iconColor + '40' : u.iconColor + '18'; ctx.fill();
    ctx.strokeStyle = u.iconColor + (isRevealing ? 'cc' : '50'); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(iconCx, iconCy, iconR + 1, 0, 6.28); ctx.stroke();

    // SVG icon with canvas fallback
    if (!drawSVG('upg_'+u.id, iconCx, iconCy, iconR*2.2, iconR*2.2)) {
        drawUpgradeIcon(u, iconCx, iconCy, iconR * 2, t);
    }

    // Name
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillStyle = maxed ? C.ai : isRevealing ? u.iconColor : C.text;
    ctx.fillText(u.name, cx + cw / 2, iconCy + iconR + 14);

    // Level pips
    const pipTotal = Math.min(u.maxLv, 10);
    const pipStep = Math.max(1, Math.ceil(u.maxLv / pipTotal));
    const pipW = Math.max(2, Math.min(4, (cw - 16) / pipTotal - 1)), pipGap = 1;
    const pipsWidth = pipTotal * (pipW + pipGap) - pipGap;
    const pipStartX = cx + (cw - pipsWidth) / 2;
    const pipY = iconCy + iconR + 20;
    for (let p = 0; p < pipTotal; p++) {
        const filled = lv >= (p + 1) * pipStep;
        const px = pipStartX + p * (pipW + pipGap);
        ctx.fillStyle = filled ? u.iconColor : 'rgba(255,255,255,0.06)';
        roundRect(px, pipY, pipW, 5, 1); ctx.fill();
    }

    // Level text
    ctx.font = '12px "Courier New",monospace';
    ctx.fillStyle = maxed ? C.ai : C.textDim;
    ctx.fillText(`${lv}/${u.maxLv}`, cx + cw / 2, pipY + 14);

    // MAX badge
    if (maxed) {
        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.fillStyle = C.ai;
        ctx.fillText('MAX', cx + cw / 2, pipY + 24);
    }
}

function drawShop(t) {
    ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);

    // Header
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.fillStyle = C.textBright;
    ctx.fillText('LOJA', W / 2, 24);

    // (coins now in drawTopBar)

    // Tab buttons
    const tabW = (W - 30) / 2, tabH = 28, tabY = 50;
    const tabs = [{id:'upgrades',label:'UPGRADES'},{id:'skins',label:'SKINS'}];
    for (let i = 0; i < tabs.length; i++) {
        const tx = 10 + i * (tabW + 10), active = shopTab === tabs[i].id;
        roundRect(tx, tabY, tabW, tabH, 4);
        ctx.fillStyle = active ? 'rgba(0,255,200,0.12)' : 'rgba(255,255,255,0.03)'; ctx.fill();
        ctx.strokeStyle = active ? C.ai : 'rgba(255,255,255,0.1)'; ctx.lineWidth = active ? 1.5 : 1;
        roundRect(tx, tabY, tabW, tabH, 4); ctx.stroke();
        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.fillStyle = active ? C.textBright : C.textDim;
        ctx.textAlign = 'center';
        ctx.fillText(tabs[i].label, tx + tabW / 2, tabY + 18);
    }

    if (shopTab === 'upgrades') {
        const cost = getUpgradeCost();
        const canBuy = save.coins >= cost && !allUpgradesMaxed();
        const maxed = allUpgradesMaxed();
        const pulse = Math.sin(t * 0.004) * 0.5 + 0.5;

        // Cards grid: 2 columns x 4 rows
        const cols = 2, pad = 6;
        const cardW = Math.floor((W - pad * 3) / cols);
        const cardH = 95;
        const startY = 88;

        // Clip region: below tabs, above nav bar
        const clipTop = 82, clipBot = H - sp(55);
        ctx.save();
        ctx.beginPath(); ctx.rect(0, clipTop, W, clipBot - clipTop); ctx.clip();

        // Reveal animation
        const revealId = upgradeReveal ? upgradeReveal.upgrade.id : null;
        if (upgradeReveal) {
            upgradeReveal.timer -= 16.67;
            if (upgradeReveal.timer <= 0) upgradeReveal = null;
        }

        for (let i = 0; i < PERM_UPGRADES.length; i++) {
            const col = i % cols, row = Math.floor(i / cols);
            const cx = pad + col * (cardW + pad);
            const cy = startY + row * (cardH + pad) - shopScroll;
            if (cy + cardH < clipTop || cy > clipBot) continue;
            const highlighted = revealId === PERM_UPGRADES[i].id;
            drawShopCard(PERM_UPGRADES[i], cx, cy, cardW, cardH, t, highlighted);
        }

        // Total level info
        const totalLv = getTotalUpgradeLevel();
        const infoY = startY + Math.ceil(PERM_UPGRADES.length / cols) * (cardH + pad) + 4 - shopScroll;
        ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = C.textDim; ctx.textAlign = 'center';
        ctx.fillText(`Nivel total: ${totalLv}`, W / 2, infoY);

        // BIG UPGRADE BUTTON
        const btnW = Math.min(260, W - 40), btnH = 48;
        const btnX = W / 2 - btnW / 2, btnY = infoY + 12;

        if (maxed) {
            roundRect(btnX, btnY, btnW, btnH, 8);
            ctx.fillStyle = 'rgba(0,255,200,0.08)'; ctx.fill();
            ctx.strokeStyle = 'rgba(0,255,200,0.3)'; ctx.lineWidth = 1.5;
            roundRect(btnX, btnY, btnW, btnH, 8); ctx.stroke();
            ctx.font = 'bold 14px "Courier New",monospace';
            ctx.fillStyle = C.ai;
            ctx.fillText('TODOS NO MAX', W / 2, btnY + 30);
        } else {
            // Glow effect
            if (canBuy) {
                ctx.shadowColor = C.aiGlow; ctx.shadowBlur = 15 + pulse * 10;
            }
            roundRect(btnX, btnY, btnW, btnH, 8);
            ctx.fillStyle = canBuy ? `rgba(0,255,200,${0.10 + pulse * 0.08})` : 'rgba(255,255,255,0.03)'; ctx.fill();
            ctx.shadowBlur = 0;
            ctx.strokeStyle = canBuy ? `rgba(0,255,200,${0.5 + pulse * 0.4})` : 'rgba(255,255,255,0.1)';
            ctx.lineWidth = canBuy ? 2 : 1;
            roundRect(btnX, btnY, btnW, btnH, 8); ctx.stroke();
            if (canBuy) drawCorners(btnX + 4, btnY + 4, btnW - 8, btnH - 8, 10, `rgba(0,255,200,${0.4 + pulse * 0.4})`, 2);

            ctx.font = 'bold 14px "Courier New",monospace';
            ctx.fillStyle = canBuy ? C.textBright : 'rgba(255,255,255,0.2)';
            ctx.fillText('UPGRADE', W / 2, btnY + 20);
            ctx.font = 'bold 12px "Courier New",monospace';
            ctx.fillStyle = canBuy ? C.coin : 'rgba(255,255,255,0.15)';
            ctx.fillText(`$ ${cost}`, W / 2, btnY + 38);
        }

        // IAP Section
        const iapStartY = btnY + btnH + 18;
        const products = IAPSystem.getProducts(); const prodKeys = Object.keys(products);
        if (prodKeys.length > 0) {
            ctx.textAlign = 'center'; ctx.font = 'bold 12px "Courier New",monospace';
            ctx.fillStyle = C.gold; ctx.fillText('PACOTES PREMIUM', W / 2, iapStartY);
            const iapH = 44;
            for (let i = 0; i < prodKeys.length; i++) {
                const pk = prodKeys[i]; const pr = products[pk];
                const iy = iapStartY + 12 + i * (iapH + 6);
                if (iy + iapH < clipTop || iy > clipBot) continue;
                const bought = (pk === 'remove_ads' && AdSystem.hasRemovedAds()) || (pk === 'starter_pack' && IAPSystem.hasStarterPack());
                roundRect(10, iy, W - 20, iapH, 6);
                ctx.fillStyle = bought ? 'rgba(0,255,200,.06)' : 'rgba(255,215,0,.06)'; ctx.fill();
                ctx.strokeStyle = bought ? 'rgba(0,255,200,.3)' : 'rgba(255,215,0,.3)'; ctx.lineWidth = 1;
                roundRect(10, iy, W - 20, iapH, 6); ctx.stroke();
                ctx.textAlign = 'left'; ctx.font = 'bold 12px "Courier New",monospace';
                ctx.fillStyle = bought ? C.textDim : C.text;
                ctx.fillText(pr.name, 20, iy + 18);
                ctx.font = '12px "Courier New",monospace'; ctx.fillStyle = C.textDim;
                if (pr.reward && pr.reward.coins) ctx.fillText(`+${pr.reward.coins} moedas${pr.reward.equip ? ' + Equip ' + pr.reward.equip : ''}`, 20, iy + 33);
                ctx.textAlign = 'right'; ctx.font = 'bold 12px "Courier New",monospace';
                ctx.fillStyle = bought ? C.ai : C.gold;
                ctx.fillText(bought ? 'COMPRADO' : pr.price, W - 20, iy + 27);
            }
        }

        // Scrollbar indicator
        const contentH = startY + Math.ceil(PERM_UPGRADES.length / cols) * (cardH + pad) + 80 + (prodKeys.length > 0 ? prodKeys.length * 50 + 40 : 0);
        const viewH = clipBot - clipTop;
        if (contentH > viewH) {
            const barH2 = Math.max(20, viewH * viewH / contentH);
            const barY2 = clipTop + (shopScroll / (contentH - viewH)) * (viewH - barH2);
            ctx.fillStyle = 'rgba(0,255,200,0.15)';
            roundRect(W - 5, barY2, 3, barH2, 1.5); ctx.fill();
        }

        ctx.restore(); // end clip
    } else {
        // Skins tab
        const skinPad = 8;
        const skinCols = 2;
        const skinW = Math.floor((W - skinPad * 3) / skinCols);
        const skinH = 120;
        const skinStartY = 88 - shopScroll;

        for (let i = 0; i < SKINS.length; i++) {
            const s = SKINS[i];
            const col = i % skinCols, row = Math.floor(i / skinCols);
            const sx = skinPad + col * (skinW + skinPad);
            const sy = skinStartY + row * (skinH + skinPad);
            if (sy + skinH < 50 || sy > H - 55) continue;

            const owned = save.unlockedSkins.includes(s.id);
            const active = save.skin === s.id;
            const canBuySkin = !owned && save.coins >= s.price && s.price > 0;
            const pulse = Math.sin(t * 0.004) * 0.5 + 0.5;

            // Card bg
            const sGrad = ctx.createLinearGradient(sx, sy, sx, sy + skinH);
            if (active) {
                sGrad.addColorStop(0, s.color + '20');
                sGrad.addColorStop(1, s.color + '08');
            } else {
                sGrad.addColorStop(0, 'rgba(255,255,255,0.04)');
                sGrad.addColorStop(1, 'rgba(255,255,255,0.01)');
            }
            roundRect(sx, sy, skinW, skinH, 6); ctx.fillStyle = sGrad; ctx.fill();
            ctx.strokeStyle = active ? s.color : owned ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.06)';
            ctx.lineWidth = active ? 2 : 1;
            roundRect(sx, sy, skinW, skinH, 6); ctx.stroke();

            if (active) drawCorners(sx + 3, sy + 3, skinW - 6, skinH - 6, 8, s.color, 2);

            // Skin preview (unique per skin)
            const hcx = sx + skinW / 2, hcy = sy + 32;
            drawSkinPreview(s, hcx, hcy, 20, t);
            ctx.shadowBlur = 0;

            // Inner glow
            ctx.fillStyle = s.glow + '40'; ctx.beginPath();
            for (let j = 0; j < 6; j++) { const a = 1.047 * j - .524; ctx.lineTo(hcx + Math.cos(a) * 10, hcy + Math.sin(a) * 10); }
            ctx.closePath(); ctx.fill();

            // Name
            ctx.font = 'bold 12px "Courier New",monospace';
            ctx.fillStyle = active ? s.color : C.text; ctx.textAlign = 'center';
            ctx.fillText(s.name, sx + skinW / 2, sy + 60);

            // Desc
            ctx.font = '12px "Courier New",monospace';
            ctx.fillStyle = C.textDim;
            ctx.fillText(s.desc, sx + skinW / 2, sy + 72);

            // Button
            const btnH = 20, btnW2 = skinW - 16, btnX = sx + 8, btnY2 = sy + skinH - btnH - 8;
            roundRect(btnX, btnY2, btnW2, btnH, 4);
            if (active) {
                ctx.fillStyle = s.color + '20'; ctx.fill();
                ctx.strokeStyle = s.color; ctx.lineWidth = 1;
                roundRect(btnX, btnY2, btnW2, btnH, 4); ctx.stroke();
                ctx.font = 'bold 12px "Courier New",monospace'; ctx.fillStyle = s.color;
                ctx.fillText('ATIVO', sx + skinW / 2, btnY2 + 14);
            } else if (owned) {
                ctx.fillStyle = 'rgba(0,255,200,0.06)'; ctx.fill();
                ctx.strokeStyle = 'rgba(0,255,200,0.2)'; ctx.lineWidth = 1;
                roundRect(btnX, btnY2, btnW2, btnH, 4); ctx.stroke();
                ctx.font = 'bold 12px "Courier New",monospace'; ctx.fillStyle = C.textBright;
                ctx.fillText('USAR', sx + skinW / 2, btnY2 + 14);
            } else {
                ctx.fillStyle = canBuySkin ? 'rgba(255,215,0,0.1)' : 'rgba(255,255,255,0.03)'; ctx.fill();
                ctx.strokeStyle = canBuySkin ? `rgba(255,215,0,${0.3 + pulse * 0.3})` : 'rgba(255,255,255,0.08)';
                ctx.lineWidth = 1;
                roundRect(btnX, btnY2, btnW2, btnH, 4); ctx.stroke();
                ctx.font = 'bold 12px "Courier New",monospace';
                ctx.fillStyle = canBuySkin ? C.coin : 'rgba(255,255,255,0.2)';
                ctx.fillText(`$ ${s.price}`, sx + skinW / 2, btnY2 + 14);
            }
        }
    }

    // === UPGRADE SPIN ANIMATION OVERLAY ===
    if(upgradeSpinning){
        const spinElapsed=t-upgradeSpinStart;
        ctx.fillStyle='rgba(0,0,0,0.85)';ctx.fillRect(0,0,W,H);
        if(spinElapsed<800){
            // Rapid spin - show random upgrade
            const rIdx=Math.floor(Math.random()*PERM_UPGRADES.length);
            const pu=PERM_UPGRADES[rIdx];
            const cx2=W/2,cy2=H*0.4;
            roundRect(cx2-70,cy2-50,140,100,10);ctx.fillStyle='rgba(10,10,25,0.95)';ctx.fill();
            ctx.strokeStyle=pu.iconColor+'80';ctx.lineWidth=2;roundRect(cx2-70,cy2-50,140,100,10);ctx.stroke();
            ctx.font='bold 24px "Courier New",monospace';ctx.fillStyle=pu.iconColor;ctx.textAlign='center';
            ctx.fillText(pu.icon,cx2,cy2-5);
            ctx.font='bold 14px "Courier New",monospace';ctx.fillStyle=C.textBright;
            ctx.fillText(pu.name,cx2,cy2+25);
            // Glitch effect
            if(Math.random()>0.5){ctx.fillStyle='rgba(255,255,255,0.05)';ctx.fillRect(0,cy2-60+Math.random()*120,W,3);}
        }else if(spinElapsed<1200){
            // Slow down - show result
            const pu=upgradeSpinResult;
            if(pu){
                const cx2=W/2,cy2=H*0.4;
                const pulse2=Math.sin(t*0.01)*0.3+0.7;
                roundRect(cx2-80,cy2-60,160,120,12);ctx.fillStyle='rgba(10,10,25,0.98)';ctx.fill();
                ctx.strokeStyle=pu.iconColor;ctx.lineWidth=2+pulse2;roundRect(cx2-80,cy2-60,160,120,12);ctx.stroke();
                ctx.shadowColor=pu.iconColor;ctx.shadowBlur=15*pulse2;
                ctx.font='bold 28px "Courier New",monospace';ctx.fillStyle=pu.iconColor;ctx.textAlign='center';
                ctx.fillText(pu.icon,cx2,cy2-10);ctx.shadowBlur=0;
                ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle=C.textBright;
                ctx.fillText(pu.name,cx2,cy2+20);
                ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText(pu.desc,cx2,cy2+40);
            }
        }else{
            // Apply and show final result
            if(upgradeSpinResult&&!upgradeSpinResult._applied){
                upgradeSpinResult._applied=true;
                const cost2=getUpgradeCost();
                save.coins-=cost2;
                save.permUpgrades[upgradeSpinResult.id]=(save.permUpgrades[upgradeSpinResult.id]||0)+1;
                upgradeReveal={upgrade:upgradeSpinResult,timer:3000}; // highlight the upgraded card
                writeSave();checkAchievements();AudioEngine.purchase();
            }
            const pu=upgradeSpinResult;
            if(pu){
                const cx2=W/2,cy2=H*0.4;
                const lv=save.permUpgrades[pu.id]||0;
                roundRect(cx2-90,cy2-70,180,160,12);ctx.fillStyle='rgba(5,15,10,0.98)';ctx.fill();
                ctx.strokeStyle=pu.iconColor;ctx.lineWidth=2;roundRect(cx2-90,cy2-70,180,160,12);ctx.stroke();
                drawCorners(cx2-86,cy2-66,172,152,10,pu.iconColor,1.5);
                ctx.font='bold 32px "Courier New",monospace';ctx.fillStyle=pu.iconColor;ctx.textAlign='center';
                ctx.fillText(pu.icon,cx2,cy2-15);
                ctx.font='bold 18px "Courier New",monospace';ctx.fillStyle=C.textBright;
                ctx.fillText(pu.name,cx2,cy2+15);
                ctx.font='bold 14px "Courier New",monospace';ctx.fillStyle=pu.iconColor;
                ctx.fillText('Nivel '+lv+'/'+pu.maxLv,cx2,cy2+38);
                ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText(pu.desc,cx2,cy2+58);
                ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText('Toque para continuar',cx2,cy2+82);
            }
        }
    }

    drawTopBar(t);drawBackButton(); drawScanlines();
}

// --- Profile ---
let profileTab='stats'; // 'stats' or 'achievements'

function drawProfile(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 18px "Courier New",monospace';ctx.fillStyle=C.textBright;
    ctx.fillText('PERFIL',W/2,25);

    // Tabs: DETALHES | CONQUISTAS
    const tabW2=(W-30)/2,tabH2=28,tabY2=36;
    const tabs2=[{id:'stats',label:'DETALHES'},{id:'achievements',label:'CONQUISTAS'}];
    for(let i=0;i<tabs2.length;i++){
        const tx=10+i*(tabW2+10);const isAct=profileTab===tabs2[i].id;
        roundRect(tx,tabY2,tabW2,tabH2,4);
        ctx.fillStyle=isAct?'rgba(0,255,200,0.12)':'rgba(255,255,255,0.03)';ctx.fill();
        ctx.strokeStyle=isAct?C.ai:'rgba(255,255,255,0.1)';ctx.lineWidth=isAct?1.5:1;
        roundRect(tx,tabY2,tabW2,tabH2,4);ctx.stroke();
        if(isAct){ctx.fillStyle=C.ai;roundRect(tx+4,tabY2+1,tabW2-8,2,1);ctx.fill();}
        ctx.font='bold 11px "Courier New",monospace';
        ctx.fillStyle=isAct?C.textBright:C.textDim;ctx.textAlign='center';
        ctx.fillText(tabs2[i].label,tx+tabW2/2,tabY2+18);
    }

    if(profileTab==='stats'){
        const s=save.stats;const sx=20;let y=86;const lh=20;const vx=W-20;
        function section(title,color,items){
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=color;ctx.textAlign='left';
            ctx.fillText('--- '+title+' ---',sx,y);y+=lh;
            ctx.font='12px "Courier New",monospace';
            for(const[label,val,vc]of items){
                ctx.fillStyle=C.textDim;ctx.textAlign='left';ctx.fillText(label,sx+4,y);
                ctx.fillStyle=vc||C.textBright;ctx.textAlign='right';ctx.fillText(String(val),vx,y);y+=lh;
            }
            y+=6;
        }
        section('COMBATE',C.danger,[['Total Kills',s.totalKills,C.danger],['Boss Kills',s.bossKills,'#ff66aa'],['Best Combo',s.bestCombo,C.gold],['Waves Perfeitas',s.perfectWaves,C.ai]]);
        section('PROGRESSO','#44aaff',[['Total Runs',s.totalRuns],['Best Sector',s.bestWave,'#44aaff'],['Best Score',s.bestScore,C.gold],['Itens Encontrados',s.itemsFound]]);
        section('ECONOMIA',C.coin,[['Total Moedas',s.totalCoins,C.coin],['Saldo Atual',save.coins,C.gold],['Daily Streak',save.dailyStreak,C.gold]]);
        section('COLECAO','#bb44ff',[['Conquistas',`${save.achievements.length}/${ACHIEVE_DEFS.length}`,'#bb44ff'],['Skins',`${save.unlockedSkins.length}/${SKINS.length}`,'#bb44ff']]);
    } else {
        // === CONQUISTAS TAB ===
        ctx.textAlign='center';ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.ai;
        ctx.fillText(`${save.achievements.length} / ${ACHIEVE_DEFS.length}`,W/2,90);
        // Progress bar
        const progW2=W-40,progH2=6,progX2=20,progY2=100;
        ctx.fillStyle='rgba(255,255,255,0.05)';roundRect(progX2,progY2,progW2,progH2,3);ctx.fill();
        const progFill2=save.achievements.length/ACHIEVE_DEFS.length;
        if(progFill2>0){ctx.fillStyle=C.ai;roundRect(progX2,progY2,progW2*progFill2,progH2,3);ctx.fill();}

        ctx.save();ctx.beginPath();ctx.rect(0,112,W,H-170);ctx.clip();
        const aSorted=[...ACHIEVE_DEFS].sort((a,b)=>{const dA=hasAchieve(a.id)?1:0;const dB=hasAchieve(b.id)?1:0;return dB-dA;});
        let ay=118-achieveScroll;const aRowH=55;
        for(const a of aSorted){
            if(ay+aRowH<112||ay>H-60){ay+=aRowH;continue;}
            const done=hasAchieve(a.id);const reward=ACHIEVE_REWARDS[a.id]||0;
            const isSecret=a.secret&&!done;
            ctx.fillStyle=done?'rgba(0,255,200,.06)':isSecret?'rgba(128,0,255,.04)':'rgba(255,255,255,.02)';
            roundRect(10,ay,W-20,aRowH-4,6);ctx.fill();
            ctx.strokeStyle=done?'rgba(0,255,200,.2)':isSecret?'rgba(128,0,255,.15)':'rgba(255,255,255,.05)';ctx.lineWidth=1;
            roundRect(10,ay,W-20,aRowH-4,6);ctx.stroke();
            // Icon
            ctx.beginPath();ctx.arc(30,ay+aRowH/2-2,12,0,6.28);
            ctx.fillStyle=done?'rgba(0,255,200,0.15)':isSecret?'rgba(128,0,255,0.1)':'rgba(255,255,255,0.04)';ctx.fill();
            ctx.font='bold 12px "Courier New",monospace';ctx.textAlign='center';
            ctx.fillStyle=done?C.ai:isSecret?'#8800ff':'rgba(255,255,255,0.15)';ctx.fillText(done?'OK':isSecret?'??':'?',30,ay+aRowH/2+3);
            // Name + desc
            ctx.textAlign='left';ctx.font='bold 11px "Courier New",monospace';
            ctx.fillStyle=done?C.textBright:isSecret?'#8800ff':C.textDim;ctx.fillText(isSecret?'??? SECRETO':a.name,48,ay+16);
            ctx.font='10px "Courier New",monospace';ctx.fillStyle=isSecret?'rgba(128,0,255,0.4)':C.textDim;ctx.fillText(isSecret?'Descubra como desbloquear':a.desc,48,ay+30);
            // Progress
            if(!isSecret){
                const prog2=getAchievementProgress(a);
                if(prog2&&!done){
                    const bx2=48,by2=ay+36,bw2=W-120,bh2=4;
                    ctx.fillStyle='rgba(255,255,255,0.05)';roundRect(bx2,by2,bw2,bh2,2);ctx.fill();
                    const fill2=Math.min(1,prog2.current/prog2.target);
                    if(fill2>0){ctx.fillStyle='rgba(0,255,200,0.3)';roundRect(bx2,by2,bw2*fill2,bh2,2);ctx.fill();}
                    ctx.font='8px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='right';
                    ctx.fillText(`${prog2.current}/${prog2.target}`,W-22,by2+4);ctx.textAlign='left';
                }
            }
            // Reward
            ctx.textAlign='right';ctx.font='bold 11px "Courier New",monospace';
            ctx.fillStyle=done?C.gold+'80':isSecret?C.gold+'15':C.gold+'30';ctx.fillText(isSecret?'???':`+$${reward}`,W-18,ay+16);
            ay+=aRowH;
        }
        ctx.restore();
        // Scrollbar
        const totalH3=ACHIEVE_DEFS.length*aRowH;const visH3=H-150;
        if(totalH3>visH3){const maxS3=Math.max(1,totalH3-visH3);const bH3=Math.max(20,visH3*(visH3/totalH3));
            const bY3=98+(achieveScroll/maxS3)*(visH3-bH3);
            ctx.fillStyle='rgba(0,255,200,.12)';roundRect(W-4,bY3,3,bH3,2);ctx.fill();}
    }

    drawTopBar(t);drawBackButton();drawScanlines();
}

// --- Dev Panel ---
let devScroll=0;
let devSelectedEnemy=null; // {type, name, ...} for enemy modal
let devModal=null; // {kind:'powerup'|'event'|'world', data:{...}} generic modal
let devModalCooldown=0; // prevents click-through when closing modal
function drawDevEnemyPortrait(type,cx,cy,r,t){
    const bc=bodyMap[type]||C.meleeBody;const gc=glowMap[type]||C.meleeGlow;
    ctx.save();ctx.translate(cx,cy);
    ctx.fillStyle=bc;ctx.shadowColor=gc;ctx.shadowBlur=8;
    if(type==='swarm'){ctx.beginPath();for(let i=0;i<3;i++){const a=(6.28/3)*i-1.57;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}
    else if(type==='tanker'){ctx.beginPath();for(let i=0;i<6;i++){const a=(6.28/6)*i;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();}
    else if(type==='bomber'){ctx.beginPath();for(let i=0;i<8;i++){const a=(6.28/8)*i;const sp=i%2===0?1:0.65;ctx.lineTo(Math.cos(a)*r*sp,Math.sin(a)*r*sp);}ctx.closePath();ctx.fill();}
    else if(type==='shield'){ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*0.8,0);ctx.lineTo(0,r);ctx.lineTo(-r*0.8,0);ctx.closePath();ctx.fill();}
    else if(type==='sniper'){ctx.beginPath();ctx.ellipse(0,0,r*1.1,r*0.6,0,0,6.28);ctx.fill();}
    else if(type==='zapper'){ctx.beginPath();ctx.arc(0,0,r*0.75,0,6.28);ctx.fill();ctx.strokeStyle=gc;ctx.lineWidth=1.5;for(let i=0;i<3;i++){const a=i*2.09+(t||0)*0.003;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.75,Math.sin(a)*r*0.75);ctx.lineTo(Math.cos(a)*r*1.1,Math.sin(a)*r*1.1);ctx.stroke();}}
    else if(type==='mortar'){ctx.beginPath();for(let i=0;i<8;i++){const a=(6.28/8)*i+0.39;ctx.lineTo(Math.cos(a)*r*0.85,Math.sin(a)*r*0.85);}ctx.closePath();ctx.fill();}
    else if(type==='splitter'){ctx.beginPath();for(let i=0;i<12;i++){const a=(6.28/12)*i;const p2=1-Math.abs(Math.sin(a))*0.25;ctx.lineTo(Math.cos(a)*r*p2,Math.sin(a)*r*p2);}ctx.closePath();ctx.fill();}
    else if(type==='healer'){ctx.beginPath();ctx.arc(0,0,r*0.85,0,6.28);ctx.fill();ctx.strokeStyle=gc;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-r*0.3,0);ctx.lineTo(r*0.3,0);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-r*0.3);ctx.lineTo(0,r*0.3);ctx.stroke();}
    else if(type==='necro'){ctx.beginPath();for(let i=0;i<16;i++){const a=(6.28/16)*i;const rr=r*(0.8+Math.sin(i*1.2)*0.15);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();}
    else if(type==='cloaker'){ctx.globalAlpha=0.6;ctx.beginPath();for(let i=0;i<10;i++){const a=(6.28/10)*i;const w=i>5?0.7:0.9;ctx.lineTo(Math.cos(a)*r*w,Math.sin(a)*r*w);}ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
    else if(type==='parasite'){ctx.beginPath();for(let i=0;i<14;i++){const a=(6.28/14)*i;const rr=r*(0.7+Math.sin(a*2)*0.25);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();}
    else if(type==='tele'){const g=2;ctx.beginPath();ctx.moveTo(-r*0.7+g,-r*0.7);ctx.lineTo(r*0.7,-r*0.7+g);ctx.lineTo(r*0.7-g,r*0.7);ctx.lineTo(-r*0.7,r*0.7-g);ctx.closePath();ctx.fill();}
    // New enemy types
    else if(type==='wanna'||type==='conficker'){
        // Small triangle (swarm-like)
        ctx.beginPath();for(let i=0;i<3;i++){const a=(6.28/3)*i-1.57;ctx.lineTo(Math.cos(a)*r*0.85,Math.sin(a)*r*0.85);}ctx.closePath();ctx.fill();}
    else if(type==='zeus'||type==='emotet'){
        // Sphere with inner pulse
        ctx.beginPath();ctx.arc(0,0,r*0.8,0,6.28);ctx.fill();
        ctx.fillStyle='#ffdd44';ctx.globalAlpha=0.4;ctx.beginPath();ctx.arc(0,0,r*0.3,0,6.28);ctx.fill();ctx.globalAlpha=1;}
    else if(type==='crypter'||type==='hydra'){
        // Oval organic with split line
        ctx.beginPath();ctx.ellipse(0,0,r*0.9,r*0.7,0,0,6.28);ctx.fill();
        ctx.strokeStyle=gc;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-r*0.5);ctx.lineTo(0,r*0.5);ctx.stroke();}
    else if(type==='trail'||type==='echo'){
        // Sleek diamond with trail indicator
        ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*0.6,0);ctx.lineTo(0,r*0.8);ctx.lineTo(-r*0.6,0);ctx.closePath();ctx.fill();
        ctx.strokeStyle=gc+'60';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-r*0.3,r*0.5);ctx.lineTo(-r*0.6,r);ctx.stroke();}
    else if(type==='stux'||type==='fwwarden'){
        // Heavy hexagon with armor
        ctx.lineWidth=2;ctx.strokeStyle=gc+'80';
        ctx.beginPath();for(let i=0;i<6;i++){const a=(6.28/6)*i;ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.stroke();
        ctx.strokeStyle=gc+'40';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,r*0.5,0,6.28);ctx.stroke();}
    else if(type==='ryuk'||type==='reaper'){
        // Sharp blade shape
        ctx.beginPath();ctx.moveTo(0,-r*1.1);ctx.lineTo(r*0.5,0);ctx.lineTo(0,r*0.6);ctx.lineTo(-r*0.5,0);ctx.closePath();ctx.fill();}
    else if(type==='trick'||type==='glitchph'){
        // Ghost shape (translucent)
        ctx.globalAlpha=0.5;
        ctx.beginPath();for(let i=0;i<10;i++){const a=(6.28/10)*i;const w=i>5?0.65:0.85;ctx.lineTo(Math.cos(a)*r*w,Math.sin(a)*r*w);}ctx.closePath();ctx.fill();
        ctx.globalAlpha=1;ctx.strokeStyle='#fff';ctx.lineWidth=0.5;ctx.setLineDash([2,3]);ctx.beginPath();ctx.arc(0,0,r+2,0,6.28);ctx.stroke();ctx.setLineDash([]);}
    else if(type==='darkcomet'){
        // Dark circle with orbital dots
        ctx.beginPath();ctx.arc(0,0,r*0.7,0,6.28);ctx.fill();
        ctx.fillStyle=gc;for(let i=0;i<4;i++){const a=i*1.57+(t||0)*0.003;ctx.beginPath();ctx.arc(Math.cos(a)*r*0.9,Math.sin(a)*r*0.9,2,0,6.28);ctx.fill();}}
    else if(type==='flamedot'){
        // Flame-like shape
        ctx.beginPath();ctx.moveTo(0,-r);ctx.quadraticCurveTo(r*0.8,-r*0.3,r*0.5,r*0.3);ctx.quadraticCurveTo(r*0.2,r,0,r*0.7);
        ctx.quadraticCurveTo(-r*0.2,r,-r*0.5,r*0.3);ctx.quadraticCurveTo(-r*0.8,-r*0.3,0,-r);ctx.fill();}
    else if(type==='nullbyte'){
        // Spiked sphere (explosive)
        ctx.beginPath();for(let i=0;i<8;i++){const a=(6.28/8)*i;const sp2=i%2===0?1:0.6;ctx.lineTo(Math.cos(a)*r*sp2,Math.sin(a)*r*sp2);}ctx.closePath();ctx.fill();
        ctx.fillStyle=C.danger+'60';ctx.beginPath();ctx.arc(0,0,r*0.3,0,6.28);ctx.fill();}
    else if(type==='lagworm'){
        // Slow aura circle with wavy edge
        ctx.beginPath();for(let i=0;i<16;i++){const a=(6.28/16)*i;const rr=r*(0.75+Math.sin(i*2)*0.1);ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();
        ctx.strokeStyle=gc+'30';ctx.lineWidth=1;ctx.setLineDash([2,2]);ctx.beginPath();ctx.arc(0,0,r*1.2,0,6.28);ctx.stroke();ctx.setLineDash([]);}
    else if(type==='zeusabyss'){
        // Unstable sphere with electric arcs
        ctx.beginPath();ctx.arc(0,0,r*0.8,0,6.28);ctx.fill();
        ctx.strokeStyle='#00f5d4';ctx.lineWidth=1.5;for(let i=0;i<3;i++){const a=i*2.09;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.8,Math.sin(a)*r*0.8);ctx.lineTo(Math.cos(a+0.3)*r*1.15,Math.sin(a+0.3)*r*1.15);ctx.stroke();}}
    else if(type==='voidspawn'){
        // Purple nucleus with tentacle hints
        ctx.beginPath();ctx.arc(0,0,r*0.6,0,6.28);ctx.fill();
        ctx.strokeStyle=gc;ctx.lineWidth=1.5;for(let i=0;i<5;i++){const a=i*1.257;ctx.beginPath();ctx.moveTo(Math.cos(a)*r*0.6,Math.sin(a)*r*0.6);
            ctx.quadraticCurveTo(Math.cos(a+0.3)*r,Math.sin(a+0.3)*r,Math.cos(a+0.5)*r*1.1,Math.sin(a+0.5)*r*1.1);ctx.stroke();}}
    else if(type==='boss'||type==='miniboss'){ctx.beginPath();for(let i=0;i<(type==='boss'?16:10);i++){const a=(6.28/(type==='boss'?16:10))*i;const sp=type==='miniboss'&&i%2===0?1.1:0.85+Math.sin(i*0.9)*0.15;ctx.lineTo(Math.cos(a)*r*sp,Math.sin(a)*r*sp);}ctx.closePath();ctx.fill();}
    else{ctx.beginPath();for(let i=0;i<12;i++){const a=(6.28/12)*i;ctx.lineTo(Math.cos(a)*r*(0.85+Math.sin(i*0.9)*0.12),Math.sin(a)*r*(0.85+Math.sin(i*0.9)*0.12));}ctx.closePath();ctx.fill();}
    ctx.shadowBlur=0;
    // Eyes (match in-game count per type)
    const _eyeMap={melee:2,ranged:3,tanker:2,swarm:1,tele:1,boss:5,splitter:4,shield:2,healer:3,bomber:1,necro:5,sniper:1,parasite:2,cloaker:1,zapper:3,mortar:2,wanna:1,zeus:2,crypter:2,trail:1,stux:2,emotet:2,ryuk:1,trick:1,conficker:1,darkcomet:3,flamedot:2,hydra:3,nullbyte:1,echo:2,lagworm:2,zeusabyss:4,reaper:2,fwwarden:2,voidspawn:5,glitchph:1,miniboss:4};
    const _ec=_eyeMap[type]||2;const _er=r*(_ec===1?0.2:_ec>=5?0.11:0.14);
    for(let ei=0;ei<_ec;ei++){
        let _ex,_ey;
        if(_ec===1){_ex=0;_ey=-r*0.1;}
        else if(_ec===2){_ex=(ei===0?-1:1)*r*0.25;_ey=-r*0.1;}
        else if(_ec===3){const _p=[{x:-r*0.25,y:-r*0.2},{x:r*0.25,y:-r*0.2},{x:0,y:r*0.15}];_ex=_p[ei].x;_ey=_p[ei].y;}
        else if(_ec===4){const _p=[{x:-r*0.25,y:-r*0.2},{x:r*0.25,y:-r*0.2},{x:-r*0.15,y:r*0.12},{x:r*0.15,y:r*0.12}];_ex=_p[ei].x;_ey=_p[ei].y;}
        else{const _a=(6.28/_ec)*ei-1.57;_ex=Math.cos(_a)*r*0.25;_ey=Math.sin(_a)*r*0.25;}
        ctx.fillStyle=C.eye;ctx.beginPath();ctx.arc(_ex,_ey,_er,0,6.28);ctx.fill();
        ctx.fillStyle=C.pupil;ctx.beginPath();ctx.arc(_ex,_ey+_er*0.2,_er*0.45,0,6.28);ctx.fill();
    }
    ctx.restore();
}

function drawDevPanel(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle=C.ai;
    ctx.fillText('PAINEL DEV',W/2,22);

    const allTypes=[
        // Comuns
        {type:'melee',name:'Trojan.Crawler',cat:'Comuns'},{type:'ranged',name:'Spyware.Spore',cat:'Comuns'},
        {type:'tanker',name:'Bloatware.Tank',cat:'Comuns'},{type:'swarm',name:'Adware.Swarm',cat:'Comuns'},
        {type:'tele',name:'Glitch.Phase',cat:'Comuns'},{type:'splitter',name:'Worm.Fork',cat:'Comuns'},
        {type:'shield',name:'Crypto.Guard',cat:'Comuns'},{type:'healer',name:'Restore.Bak',cat:'Comuns'},
        {type:'bomber',name:'Payload.Boom',cat:'Comuns'},{type:'necro',name:'Necro.Spawn',cat:'Comuns'},
        {type:'sniper',name:'Longshot.Sys',cat:'Comuns'},{type:'parasite',name:'Hook.Leech',cat:'Comuns'},
        {type:'cloaker',name:'Stealth.Ghost',cat:'Comuns'},{type:'zapper',name:'Tesla.Surge',cat:'Comuns'},
        {type:'mortar',name:'Artillery.Lob',cat:'Comuns'},
        {type:'wanna',name:'WannaShade',cat:'Comuns'},
        {type:'zeus',name:'Zeus.Bit',cat:'Comuns'},
        {type:'crypter',name:'Crypter-Larva',cat:'Comuns'},
        {type:'trail',name:'Mirai.Trace',cat:'Comuns'},
        {type:'stux',name:'StuxFragment',cat:'Comuns'},
        {type:'emotet',name:'Emotet.Pulse',cat:'Comuns'},
        {type:'ryuk',name:'Ryuk.Spark',cat:'Comuns'},
        {type:'trick',name:'TrickShade',cat:'Comuns'},
        {type:'conficker',name:'Conficker.Node',cat:'Comuns'},
        {type:'darkcomet',name:'DarkComet',cat:'Comuns'},
        {type:'flamedot',name:'Flame.Dot',cat:'Comuns'},
        {type:'hydra',name:'Hydra.Packet',cat:'Comuns'},
        {type:'nullbyte',name:'NullByte',cat:'Comuns'},
        {type:'echo',name:'EchoBug',cat:'Comuns'},
        {type:'lagworm',name:'LagWorm',cat:'Comuns'},
        // Elites
        {type:'zeusabyss',name:'Zeus.Abyss',cat:'Elites'},
        {type:'reaper',name:'CryptoReaper',cat:'Elites'},
        {type:'fwwarden',name:'FW.Warden',cat:'Elites'},
        {type:'voidspawn',name:'VoidSpawner',cat:'Elites'},
        {type:'glitchph',name:'GlitchPhantom',cat:'Elites'},
        // Bosses
        {type:'miniboss',name:'Elite.Sentinel',cat:'Bosses'},
        {type:'boss',name:'Root.Overlord',cat:'Bosses'},
    ];

    const rowH=58;let y=38-devScroll;
    let lastCat='';

    // Clip region: prevent list from going over title and back button
    ctx.save();
    ctx.beginPath();ctx.rect(0, 30, W, H - 85);ctx.clip();

    // === ENEMIES ===
    for(const info of allTypes){
        // Category header
        if(info.cat!==lastCat){
            lastCat=info.cat;
            if(y+16>30&&y<H-50){
                ctx.font='bold 12px "Courier New",monospace';
                ctx.fillStyle=info.cat==='Bosses'?C.bossGlow:info.cat==='Elites'?C.miniBossGlow:C.ai;
                ctx.textAlign='left';ctx.fillText('--- '+info.cat.toUpperCase()+' ---',10,y+10);
            }
            y+=18;
        }
        if(y+rowH<30||y>H-50){y+=rowH;continue;}

        const e=createEnemy(info.type,0,0);
        const gc=glowMap[info.type]||'#aaa';

        // Row bg
        ctx.fillStyle='rgba(255,255,255,0.02)';roundRect(8,y,W-16,rowH-4,5);ctx.fill();
        ctx.strokeStyle=gc+'25';ctx.lineWidth=1;roundRect(8,y,W-16,rowH-4,5);ctx.stroke();

        // Enemy portrait
        drawDevEnemyPortrait(info.type,30,y+rowH/2-2,12,t);

        // Name
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=gc;ctx.textAlign='left';
        ctx.fillText(info.name.toUpperCase(),50,y+14);

        // Stats
        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText(`HP:${e.maxHp||e.hp||'?'}  SPD:${e.speed?e.speed.toFixed(1):'?'}  DMG:${e.damage?e.damage.toFixed(1):'?'}  R:${e.radius||17}`,50,y+28);

        // Specials
        ctx.fillStyle='rgba(170,255,230,0.5)';
        const sp=[];
        if(e.shootTimer!==undefined)sp.push('Atira');if(e.isBoss)sp.push('Boss');if(e.isMiniBoss)sp.push('Elite');
        if(e.splitOnDeath)sp.push('Divide'+(e.splitCount?':'+e.splitCount:''));
        if(e.shieldHp)sp.push('Escudo:'+e.shieldHp);if(e.healCD)sp.push('Cura');
        if(e.fusing!==undefined||e.explodeOnDeath)sp.push('Explode');
        if(e.summonCD)sp.push('Invoca');if(e.teleCD)sp.push('Teleporta');
        if(e.cloakCD)sp.push('Invisivel');if(e.zapCD)sp.push('Raio');if(e.mortarCD)sp.push('Bomba');
        if(e.trailTimer!==undefined)sp.push('Rastro');if(e.frontArmor)sp.push('Armadura');
        if(e.burstCount)sp.push('Burst:'+e.burstCount);if(e.duplicateCD)sp.push('Duplica');
        if(e.slowAura)sp.push('Slow');if(e.dotTimer!==undefined)sp.push('DoT');
        if(e.dashCD)sp.push('Dash');if(e.echoTimer!==undefined)sp.push('Espelho');
        ctx.fillText(sp.join(' | ')||'Basico',50,y+42);

        y+=rowH;
    }

    // === POWERUPS SECTION ===
    y+=10;
    if(y>30&&y<H-50){
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.gold;ctx.textAlign='left';
        ctx.fillText('--- POWERUPS IN-RUN ---',10,y+10);
    }
    y+=18;
    for(const pu of POWERUP_DEFS){
        if(y+36<30||y>H-50){y+=36;continue;}
        ctx.fillStyle='rgba(255,255,255,0.02)';roundRect(8,y,W-16,32,4);ctx.fill();
        ctx.strokeStyle=(pu.color||'#888')+'25';ctx.lineWidth=1;roundRect(8,y,W-16,32,4);ctx.stroke();
        // Icon circle
        ctx.beginPath();ctx.arc(26,y+16,10,0,6.28);ctx.fillStyle=(pu.color||'#888')+'20';ctx.fill();
        ctx.strokeStyle=(pu.color||'#888')+'50';ctx.lineWidth=1;ctx.beginPath();ctx.arc(26,y+16,10,0,6.28);ctx.stroke();
        drawPowerUpIcon(pu,26,y+16,16,t);
        // Name + desc
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=pu.color||C.text;ctx.textAlign='left';
        ctx.fillText(pu.name,42,y+13);
        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText(pu.desc+'  (max:'+pu.max+')',42,y+25);
        y+=36;
    }

    // === EVENTS SECTION ===
    y+=10;
    if(y>30&&y<H-50){
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle='#ff8844';ctx.textAlign='left';
        ctx.fillText('--- EVENTOS ALEATORIOS ---',10,y+10);
    }
    y+=18;
    for(const ev of GAME_EVENTS){
        if(y+32<30||y>H-50){y+=32;continue;}
        const evNeg=ev.neg;
        ctx.fillStyle=evNeg?'rgba(30,0,0,0.04)':'rgba(255,255,255,0.02)';roundRect(8,y,W-16,28,4);ctx.fill();
        ctx.strokeStyle=(evNeg?C.danger:C.gold)+'20';ctx.lineWidth=1;roundRect(8,y,W-16,28,4);ctx.stroke();
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=evNeg?C.danger:C.gold;ctx.textAlign='left';
        ctx.fillText(ev.name,14,y+12);
        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText(ev.desc+'  ('+Math.round(ev.dur/1000)+'s)',14,y+23);
        y+=32;
    }

    // === WORLDS SECTION ===
    y+=10;
    if(y>30&&y<H-50){
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.ai;ctx.textAlign='left';
        ctx.fillText('--- MUNDOS ---',10,y+10);
    }
    y+=18;
    for(let wi=0;wi<WORLDS.length;wi++){
        const ww=WORLDS[wi];
        if(y+50<30||y>H-50){y+=50;continue;}
        ctx.fillStyle='rgba(255,255,255,0.02)';roundRect(8,y,W-16,46,5);ctx.fill();
        const wgc=ww.grid;
        ctx.strokeStyle=`rgba(${wgc[0]},${wgc[1]},${wgc[2]},0.15)`;ctx.lineWidth=1;
        roundRect(8,y,W-16,46,5);ctx.stroke();
        // Mini biome preview
        drawBiomePreview(ww,14,y+4,38,38,t);
        // Text
        ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=`rgb(${wgc[0]},${wgc[1]},${wgc[2]})`;ctx.textAlign='left';
        ctx.fillText(`${ww.id}. ${ww.name}`,58,y+16);
        ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText(`${ww.waves}W | x${ww.enemyScale} | ${ww.enemyTypes.length} tipos`,58,y+30);
        ctx.fillStyle=`rgba(${ww.border[0]},${ww.border[1]},${ww.border[2]},0.5)`;
        ctx.font='bold 9px "Courier New",monospace';
        const bNames={worm_king:'Worm King',firewall_sentinel:'FW Sentinel',memory_hydra:'Memory Hydra',
            glitch_phantom:'Glitch Phantom',quarantine_warden:'Q. Warden',nyarlathotep:'Nyarlathotep',
            azathoth:'Azathoth',yog_sothoth:'Yog-Sothoth'};
        ctx.fillText('Boss: '+(bNames[ww.bossType]||'???'),58,y+42);
        y+=50;
    }

    ctx.restore(); // end clip

    // Scrollbar
    const totalH=allTypes.length*rowH+POWERUP_DEFS.length*36+GAME_EVENTS.length*32+WORLDS.length*50+280;
    const visH=H-90;
    if(totalH>visH){
        const maxS=Math.max(1,totalH-visH);const barH2=Math.max(20,visH*(visH/totalH));
        const barY2=38+(devScroll/maxS)*(visH-barH2);
        ctx.fillStyle='rgba(0,255,200,.1)';roundRect(W-4,barY2,3,barH2,2);ctx.fill();
    }

    // === ENEMY DETAIL MODAL ===
    if(devSelectedEnemy){
        const ds=devSelectedEnemy;
        // Overlay
        ctx.fillStyle='rgba(0,0,0,0.85)';ctx.fillRect(0,0,W,H);
        // Modal box
        const mw=Math.min(300,W-30),mh=320,mx=W/2-mw/2,my=H/2-mh/2;
        roundRect(mx,my,mw,mh,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();
        const gc3=glowMap[ds.type]||C.ai;
        ctx.strokeStyle=gc3+'60';ctx.lineWidth=2;roundRect(mx,my,mw,mh,10);ctx.stroke();
        drawCorners(mx+4,my+4,mw-8,mh-8,12,gc3+'40',1.5);

        // Close X
        ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.3)';
        ctx.textAlign='right';ctx.fillText('X',mx+mw-12,my+18);

        // Enemy preview (animated!)
        const prevCx=W/2,prevCy=my+70;
        // Create a fake enemy for drawing
        const fakeE=createEnemy(ds.type,0,0);
        fakeE.phase=t*0.003;fakeE.tentPhase=t*0.005;fakeE.spawnAnim=0;fakeE.flash=0;
        fakeE.blinking=false;fakeE.visible=true;
        // Draw it at preview position
        ctx.save();ctx.translate(prevCx,prevCy);
        const fScale=1.8;ctx.scale(fScale,fScale);
        ctx.translate(-prevCx,-prevCy);
        // Temporarily set enemy position for drawing
        const ox=fakeE.x,oy=fakeE.y;fakeE.x=prevCx;fakeE.y=prevCy;
        drawEnemy(fakeE,t,false);
        fakeE.x=ox;fakeE.y=oy;
        ctx.restore();

        // Name
        ctx.textAlign='center';
        ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=gc3;
        ctx.fillText(ds.name,W/2,my+130);

        // Type badge
        ctx.font=`bold ${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
        ctx.fillText(ds.cat,W/2,my+146);

        // Stats
        const se=createEnemy(ds.type,0,0);
        ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.textAlign='left';
        const stX=mx+20,stX2=mx+mw-20;let stY=my+168;
        const dStats=[
            ['HP',se.maxHp||se.hp||'?',C.danger],
            ['VELOCIDADE',(se.speed||0).toFixed(1),C.ai],
            ['DANO',(se.damage||0).toFixed(1),C.gold],
            ['RAIO',se.radius||17,'#bb44ff'],
        ];
        for(const[l,v,c]of dStats){
            ctx.fillStyle=C.textDim;ctx.fillText(l,stX,stY);
            ctx.textAlign='right';ctx.fillStyle=c;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(String(v),stX2,stY);
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;stY+=22;
        }

        // Abilities
        stY+=5;ctx.font=`bold ${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.ai;
        ctx.fillText('HABILIDADES:',stX,stY);stY+=16;
        ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle='rgba(170,255,230,0.6)';
        const ab=[];
        if(se.shootTimer!==undefined)ab.push('Atira projeteis');
        if(se.isBoss)ab.push('Boss final');if(se.isMiniBoss)ab.push('Elite');
        if(se.splitOnDeath)ab.push('Divide ao morrer');if(se.shieldHp)ab.push('Escudo: '+se.shieldHp+' HP');
        if(se.healCD)ab.push('Cura aliados');if(se.fusing!==undefined)ab.push('Explode no contato');
        if(se.summonCD)ab.push('Invoca minions');if(se.teleCD)ab.push('Teleporta');
        if(se.cloakCD)ab.push('Fica invisivel');if(se.zapCD)ab.push('Raio eletrico');
        if(se.mortarCD)ab.push('Lanca bombas');if(se.trailTimer!==undefined)ab.push('Deixa rastro');
        if(se.frontArmor)ab.push('Armadura frontal');if(se.burstCount)ab.push('Burst de '+se.burstCount+' tiros');
        if(se.duplicateCD)ab.push('Se duplica');if(se.slowAura)ab.push('Aura de lentidao');
        if(se.dotTimer!==undefined)ab.push('Dano continuo');if(se.dashCD)ab.push('Dash rapido');
        if(se.explodeOnDeath)ab.push('Explode ao morrer');
        if(ab.length===0)ab.push('Ataque corpo a corpo');
        for(const a of ab){ctx.fillText('• '+a,stX,stY);stY+=15;}
    }

    // === GENERIC MODAL (powerup / event / world) ===
    if(devModal){
        const dm=devModal;
        ctx.fillStyle='rgba(0,0,0,0.88)';ctx.fillRect(0,0,W,H);
        const mw3=Math.min(300,W-30),mh3=280,mx3=W/2-mw3/2,my3=H/2-mh3/2;
        roundRect(mx3,my3,mw3,mh3,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();

        if(dm.kind==='powerup'){
            const pu=dm.data;const pc=pu.color||C.ai;
            ctx.strokeStyle=pc+'60';ctx.lineWidth=2;roundRect(mx3,my3,mw3,mh3,10);ctx.stroke();
            drawCorners(mx3+4,my3+4,mw3-8,mh3-8,12,pc+'40',1.5);
            // Icon large
            ctx.beginPath();ctx.arc(W/2,my3+55,28,0,6.28);ctx.fillStyle=pc+'15';ctx.fill();
            ctx.strokeStyle=pc+'40';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(W/2,my3+55,28,0,6.28);ctx.stroke();
            drawPowerUpIcon(pu,W/2,my3+55,44,t);
            // Name
            ctx.textAlign='center';ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=pc;
            ctx.fillText(pu.name,W/2,my3+100);
            // Desc
            ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText(pu.desc,W/2,my3+120);
            // Stats
            ctx.font=`${fs(12)}px "Courier New",monospace`;ctx.fillStyle=C.text;
            ctx.fillText(`Nivel maximo: ${pu.max}`,W/2,my3+150);
            ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=pc+'80';
            ctx.fillText(`ID: ${pu.id}`,W/2,my3+170);
        }
        else if(dm.kind==='event'){
            const ev=dm.data;const evN=ev.neg;const evC=evN?C.danger:C.gold;
            ctx.strokeStyle=evC+'60';ctx.lineWidth=2;roundRect(mx3,my3,mw3,mh3,10);ctx.stroke();
            drawCorners(mx3+4,my3+4,mw3-8,mh3-8,12,evC+'40',1.5);
            // Icon
            ctx.font='bold 36px "Courier New",monospace';ctx.fillStyle=evC;ctx.textAlign='center';
            ctx.shadowColor=evC;ctx.shadowBlur=15;ctx.fillText(evN?'!':'⚡',W/2,my3+55);ctx.shadowBlur=0;
            // Type label
            ctx.font=`bold ${fs(10)}px "Courier New",monospace`;ctx.fillStyle=evN?C.danger+'aa':C.gold+'aa';
            ctx.fillText(evN?'EVENTO NEGATIVO':'EVENTO POSITIVO',W/2,my3+72);
            // Name
            ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=evC;
            ctx.fillText(ev.name,W/2,my3+95);
            // Desc
            ctx.font=`${fs(12)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText(ev.desc,W/2,my3+118);
            // Duration
            ctx.font=`${fs(13)}px "Courier New",monospace`;ctx.fillStyle=C.text;
            ctx.fillText(`Duracao: ${Math.round(ev.dur/1000)} segundos`,W/2,my3+148);
            ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=evC+'80';
            ctx.fillText(`ID: ${ev.id}`,W/2,my3+173);
        }
        else if(dm.kind==='world'){
            const ww2=dm.data;const wgc2=ww2.grid;
            ctx.strokeStyle=`rgba(${wgc2[0]},${wgc2[1]},${wgc2[2]},0.5)`;ctx.lineWidth=2;
            roundRect(mx3,my3,mw3,mh3,10);ctx.stroke();
            drawCorners(mx3+4,my3+4,mw3-8,mh3-8,12,`rgba(${wgc2[0]},${wgc2[1]},${wgc2[2]},0.3)`,1.5);
            // Biome preview large
            drawBiomePreview(ww2,mx3+10,my3+10,mw3-20,80,t);
            // Name
            ctx.textAlign='center';ctx.font=`bold ${fs(16)}px "Courier New",monospace`;
            ctx.fillStyle=`rgb(${wgc2[0]},${wgc2[1]},${wgc2[2]})`;
            ctx.fillText(`${ww2.id}. ${ww2.name}`,W/2,my3+110);
            // Desc
            ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText(ww2.desc,W/2,my3+128);
            // Stats
            ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.textAlign='left';
            const sx5=mx3+20,sx6=mx3+mw3-20;let sy5=my3+148;
            for(const[l,v,c]of[
                ['Waves',ww2.waves,C.ai],
                ['Dificuldade','x'+ww2.enemyScale,C.gold],
                ['Tipos de inimigo',ww2.enemyTypes.length,C.text],
                ['Max inimigos',ww2.maxEnemies,C.danger],
            ]){
                ctx.fillStyle=C.textDim;ctx.fillText(l,sx5,sy5);
                ctx.textAlign='right';ctx.fillStyle=c;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
                ctx.fillText(String(v),sx6,sy5);ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;sy5+=20;
            }
            // Boss
            const bN2={worm_king:'Worm King',firewall_sentinel:'FW Sentinel',memory_hydra:'Memory Hydra',
                glitch_phantom:'Glitch Phantom',quarantine_warden:'Q. Warden',nyarlathotep:'Nyarlathotep',
                azathoth:'Azathoth',yog_sothoth:'Yog-Sothoth'};
            ctx.fillStyle=C.danger;ctx.font=`bold ${fs(11)}px "Courier New",monospace`;
            ctx.fillText('Boss: '+(bN2[ww2.bossType]||'???'),sx5,sy5);
        }

        // Close hint
        ctx.textAlign='center';ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
        ctx.fillText('Toque para fechar',W/2,my3+mh3-10);
    }

    drawTopBar(t);drawBackButton();drawScanlines();
}

// --- Achievements ---
function getAchievementProgress(a){
    const s=save.stats;
    switch(a.id){
        case 'kills_100':return{current:s.totalKills,target:100};
        case 'kills_1000':return{current:s.totalKills,target:1000};
        case 'kills_5000':return{current:s.totalKills,target:5000};
        case 'kills_10000':return{current:s.totalKills,target:10000};
        case 'sector_10':return{current:s.bestWave,target:10};
        case 'sector_25':return{current:s.bestWave,target:25};
        case 'sector_50':return{current:s.bestWave,target:50};
        case 'boss_10':return{current:s.bossKills,target:10};
        case 'combo_10':return{current:s.bestCombo,target:10};
        case 'combo_25':return{current:s.bestCombo,target:25};
        case 'combo_50':return{current:s.bestCombo,target:50};
        case 'coins_1000':return{current:save.coins,target:1000};
        case 'coins_10000':return{current:save.coins,target:10000};
        case 'coins_50000':return{current:save.coins,target:50000};
        case 'daily_7':return{current:save.dailyStreak,target:7};
        case 'runs_50':return{current:s.totalRuns,target:50};
        case 'runs_100':return{current:s.totalRuns,target:100};
        case 'score_5000':return{current:s.bestScore,target:5000};
        case 'level_20':return{current:s.bestLevel||0,target:20};
        case 'level_40':return{current:s.bestLevel||0,target:40};
        case 'inf_5min':return{current:Math.floor(s.bestInfTime||0),target:300};
        case 'inf_10min':return{current:Math.floor(s.bestInfTime||0),target:600};
        case 'inf_20min':return{current:Math.floor(s.bestInfTime||0),target:1200};
        case 'inf_30min':return{current:Math.floor(s.bestInfTime||0),target:1800};
        case 'achieve_10':return{current:s.achieveOpens||0,target:10};
        default:return null;
    }
}
function drawAchievementsScreen(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 18px "Courier New",monospace';ctx.fillStyle=C.textBright;
    ctx.fillText('CONQUISTAS',W/2,28);
    ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.ai;
    ctx.fillText(`${save.achievements.length} / ${ACHIEVE_DEFS.length}`,W/2,46);

    // Overall progress bar
    const progW=W-40,progH=6,progX=20,progY=52;
    ctx.fillStyle='rgba(255,255,255,0.05)';roundRect(progX,progY,progW,progH,3);ctx.fill();
    const progFill=save.achievements.length/ACHIEVE_DEFS.length;
    if(progFill>0){ctx.fillStyle=C.ai;roundRect(progX,progY,progW*progFill,progH,3);ctx.fill();}

    let y=72-achieveScroll;const rowH=62;
    // Clip: prevent rows from going over header
    ctx.save();
    ctx.beginPath();ctx.rect(0, 62, W, H - 120);ctx.clip();
    for(const a of ACHIEVE_DEFS){
        if(y+rowH<50||y>H-55){y+=rowH;continue;}
        const done=hasAchieve(a.id);
        const reward=ACHIEVE_REWARDS[a.id]||0;
        const isSecret=a.secret&&!done;

        // Row background
        ctx.fillStyle=done?'rgba(0,255,200,.06)':isSecret?'rgba(128,0,255,.04)':'rgba(255,255,255,.02)';
        roundRect(10,y,W-20,rowH-4,6);ctx.fill();
        ctx.strokeStyle=done?'rgba(0,255,200,.2)':isSecret?'rgba(128,0,255,.15)':'rgba(255,255,255,.05)';ctx.lineWidth=1;
        roundRect(10,y,W-20,rowH-4,6);ctx.stroke();

        // Icon circle
        const iconX=30,iconY=y+rowH/2-2;
        ctx.beginPath();ctx.arc(iconX,iconY,12,0,6.28);
        ctx.fillStyle=done?'rgba(0,255,200,0.15)':isSecret?'rgba(128,0,255,0.1)':'rgba(255,255,255,0.04)';ctx.fill();
        ctx.strokeStyle=done?C.ai:isSecret?'rgba(128,0,255,0.3)':'rgba(255,255,255,0.1)';ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(iconX,iconY,12,0,6.28);ctx.stroke();
        // Checkmark or lock
        ctx.font='bold 12px "Courier New",monospace';ctx.textAlign='center';
        ctx.fillStyle=done?C.ai:isSecret?'#8800ff':'rgba(255,255,255,0.15)';
        ctx.fillText(done?'OK':isSecret?'??':'?',iconX,iconY+4);

        // Name and desc
        ctx.textAlign='left';
        ctx.font='bold 12px "Courier New",monospace';
        ctx.fillStyle=done?C.textBright:isSecret?'#8800ff':C.textDim;
        ctx.fillText(isSecret?'??? SECRETO':a.name,48,y+18);
        ctx.font='12px "Courier New",monospace';
        ctx.fillStyle=done?'rgba(170,255,230,0.5)':isSecret?'rgba(128,0,255,0.4)':C.textDim;
        ctx.fillText(isSecret?'Descubra como desbloquear':a.desc,48,y+32);

        // Progress bar for progressive achievements
        if(!isSecret){
            const progInfo=getAchievementProgress(a);
            if(progInfo&&!done){
                const barX=48,barY2=y+38,barW2=W-120,barH2=5;
                ctx.fillStyle='rgba(255,255,255,0.05)';roundRect(barX,barY2,barW2,barH2,2);ctx.fill();
                const fill=Math.min(1,progInfo.current/progInfo.target);
                if(fill>0){ctx.fillStyle='rgba(0,255,200,0.3)';roundRect(barX,barY2,barW2*fill,barH2,2);ctx.fill();}
                ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='right';
                ctx.fillText(`${progInfo.current}/${progInfo.target}`,W-22,barY2+4);
                ctx.textAlign='left';
            }
        }

        // Reward
        ctx.textAlign='right';ctx.font='bold 12px "Courier New",monospace';
        ctx.fillStyle=done?C.gold+'80':isSecret?C.gold+'15':C.gold+'30';
        ctx.fillText(isSecret?'???':`+$${reward}`,W-18,y+18);

        y+=rowH;
    }
    ctx.restore();

    // Scrollbar
    const totalH=ACHIEVE_DEFS.length*rowH;const visH=H-120;
    if(totalH>visH){
        const maxS=totalH-visH;const barH2=Math.max(20,visH*(visH/totalH));
        const barY3=60+(achieveScroll/maxS)*(visH-barH2);
        ctx.fillStyle='rgba(0,255,200,.12)';roundRect(W-4,barY3,3,barH2,2);ctx.fill();
    }

    drawTopBar(t);drawBackButton();drawScanlines();
}

// --- Daily Reward ---
function drawDailyReward(t){
    ctx.fillStyle=rgba(3,3,12,.95);ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 20px "Courier New",monospace';ctx.fillStyle=C.gold;
    ctx.shadowColor=C.gold;ctx.shadowBlur=12;ctx.fillText('RECOMPENSA DIARIA!',W/2,H*.2);ctx.shadowBlur=0;
    ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
    ctx.fillText(`Dia ${((save.dailyStreak-1)%7)+1} de 7 | Streak: ${save.dailyStreak}`,W/2,H*.2+28);

    const dayIdx=(save.dailyStreak-1)%7;
    const cw=Math.min(40,(W-30)/7);const sy=H*.35;const sx=W/2-(7*(cw+4))/2;
    for(let i=0;i<7;i++){
        const cx=sx+i*(cw+4);const isToday=i===dayIdx;const isPast=i<dayIdx;
        ctx.fillStyle=isToday?C.gold+'30':isPast?C.ai+'15':'rgba(255,255,255,.03)';
        ctx.fillRect(cx,sy,cw,cw+15);
        ctx.strokeStyle=isToday?C.gold:isPast?C.ai:'rgba(255,255,255,.1)';ctx.lineWidth=isToday?2:1;ctx.strokeRect(cx,sy,cw,cw+15);
        ctx.font='bold 10px "Courier New",monospace';ctx.fillStyle=isToday?C.gold:isPast?C.ai:C.textDim;ctx.textAlign='center';
        ctx.fillText(`D${i+1}`,cx+cw/2,sy+14);
        ctx.font='7px "Courier New",monospace';ctx.fillText(DAILY_REWARDS[i].label.substring(0,6),cx+cw/2,sy+cw+8);
        if(isPast){ctx.fillStyle=C.ai;ctx.fillText('[OK]',cx+cw/2,sy+cw);}
    }

    ctx.font='14px "Courier New",monospace';ctx.fillStyle=C.textBright;
    ctx.fillText('Toque para coletar!',W/2,H*.65);
    drawScanlines();
}

// --- Game Over ---
let goCoinsEarned=0; // track coins earned this run
let runLootFound=[]; // [{name,rarity,slot}] items found this run
let worldCompleted=false; // true when boss killed and world finished
function drawGameOver(t){
    // Reset canvas transform completely (fix broken render after boss)
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.globalAlpha=1;ctx.shadowBlur=0;ctx.globalCompositeOperation='source-over';

    const world=WORLDS[currentWorld];
    const isVictory=worldCompleted;

    ctx.fillStyle=isVictory?rgba(0,5,15,.96):rgba(5,0,12,.96);ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';

    const titleY=H*.07;
    const btnW4=Math.min(sp(260),W*.65),btnH4=sp(42);

    if(infiniteMode){
        // === INFINITE PURGE RESULTS ===
        const gx2=(Math.sin(t*0.03)>0.9)?(Math.random()-.5)*8:0;
        ctx.font=`bold ${Math.min(24,W*.06)}px "Courier New",monospace`;
        ctx.fillStyle=C.danger;ctx.shadowColor=C.danger;ctx.shadowBlur=gfxQuality>0?18:0;
        ctx.fillText('PURGE TERMINADO',W/2+gx2,titleY);ctx.shadowBlur=0;

        const mins=Math.floor(infTime/60);const secs=Math.floor(infTime%60);
        ctx.font=`bold ${Math.min(20,W*.05)}px "Courier New",monospace`;
        ctx.fillStyle=C.gold;ctx.shadowColor=C.gold;ctx.shadowBlur=gfxQuality>0?10:0;
        ctx.fillText(`${mins}:${secs<10?'0':''}${secs}`,W/2,titleY+28);ctx.shadowBlur=0;
        ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
        ctx.fillText('TEMPO SOBREVIVIDO',W/2,titleY+42);

        // Stats card
        const icW=Math.min(290,W*.8),icX=W/2-icW/2,icY=titleY+55;
        roundRect(icX,icY,icW,130,8);ctx.fillStyle='rgba(10,5,15,.7)';ctx.fill();
        ctx.strokeStyle=C.danger+'25';ctx.lineWidth=1;roundRect(icX,icY,icW,130,8);ctx.stroke();

        const infStats=[
            ['KILLS',infKills,C.danger],
            ['SCORE',score,C.gold],
            ['NIVEL','v'+playerLevel+'.0',C.ai],
            ['DIFICULDADE','x'+infDiffMult.toFixed(1),C.gold],
            ['MOEDAS','+'+goCoinsEarned,C.coin],
        ];
        ctx.font=`${fs(11)}px "Courier New",monospace`;let isy=icY+18;
        for(const[l,v,c]of infStats){
            ctx.textAlign='left';ctx.fillStyle=C.textDim;ctx.fillText(l,icX+14,isy);
            ctx.textAlign='right';ctx.fillStyle=c;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(String(v),icX+icW-14,isy);ctx.font=`${fs(11)}px "Courier New",monospace`;isy+=22;
        }

        // Loot
        if(runLootFound.length>0){
            const ly=icY+140;ctx.textAlign='center';ctx.font=`bold ${fs(10)}px "Courier New",monospace`;
            ctx.fillStyle='#bb44ff';ctx.fillText(`${runLootFound.length} ITENS ENCONTRADOS`,W/2,ly);
        }

        // Buttons (anchored from bottom)
        const imBtnY=H-sp(55);const iadBtnY=imBtnY-btnH4-sp(8);
        if(!window._adBonusUsed){
            roundRect(W/2-btnW4/2,iadBtnY,btnW4,btnH4,6);ctx.fillStyle='rgba(255,215,0,.08)';ctx.fill();
            ctx.strokeStyle=C.gold+'80';ctx.lineWidth=1;roundRect(W/2-btnW4/2,iadBtnY,btnW4,btnH4,6);ctx.stroke();
            ctx.font=`bold ${fs(11)}px "Courier New",monospace`;ctx.fillStyle=C.gold;ctx.textAlign='center';
            ctx.fillText(`BONUS +$${goCoinsEarned} (Assistir)`,W/2,iadBtnY+26);
        }

        const goTimer=Math.max(0,3000-(t-_stateChangeTime));
        const goLocked=goTimer>0;
        roundRect(W/2-btnW4/2,imBtnY,btnW4,btnH4,6);
        ctx.fillStyle=goLocked?'rgba(255,255,255,.02)':'rgba(0,255,200,.06)';ctx.fill();
        ctx.strokeStyle=goLocked?'rgba(255,255,255,.15)':C.ai;ctx.lineWidth=1.5;roundRect(W/2-btnW4/2,imBtnY,btnW4,btnH4,6);ctx.stroke();
        ctx.font=`bold ${fs(12)}px "Courier New",monospace`;ctx.fillStyle=goLocked?C.textDim:C.textBright;
        ctx.fillText(goLocked?`MENU (${Math.ceil(goTimer/1000)}s)`:'VOLTAR AO MENU',W/2,imBtnY+26);

    } else if(isVictory){
        // === VICTORY SCREEN ===
        const pulse=Math.sin(t*0.003)*0.3+0.7;
        const earnedCoins=goCoinsEarned||Math.floor(kills*1.5);

        // Gold particles background
        for(let i=0;i<6;i++){
            const a=t*0.0008+i*1.05;const r2=50+Math.sin(t*0.002+i)*20;
            ctx.fillStyle=C.gold+'12';ctx.beginPath();ctx.arc(W/2+Math.cos(a)*r2,titleY+60+Math.sin(a)*r2,2+pulse,0,6.28);ctx.fill();
        }

        // Title with big glow
        ctx.font=`bold ${Math.min(28,W*.065)}px "Courier New",monospace`;
        ctx.fillStyle=C.gold;ctx.shadowColor=C.gold;ctx.shadowBlur=gfxQuality>0?25*pulse:0;
        ctx.fillText('VITORIA!',W/2,titleY);ctx.shadowBlur=0;

        // World name
        ctx.font=`bold ${Math.min(16,W*.04)}px "Courier New",monospace`;
        ctx.fillStyle=C.ai;ctx.shadowColor=C.aiGlow;ctx.shadowBlur=gfxQuality>0?10:0;
        ctx.fillText(world.name+' CONCLUIDO',W/2,titleY+24);ctx.shadowBlur=0;

        // Stats card
        const cardW=Math.min(290,W*.8),cardX=W/2-cardW/2,cardY=titleY+38;
        const statLines=[
            ['WAVES',world.waves+'/'+world.waves,C.ai],
            ['SCORE',score,C.gold],
            ['KILLS',kills,C.danger],
            ['NIVEL','v'+playerLevel+'.0',C.ai],
            ['MOEDAS','+'+earnedCoins,C.coin],
        ];
        const cardH=statLines.length*22+16;
        roundRect(cardX,cardY,cardW,cardH,8);ctx.fillStyle='rgba(0,15,10,.7)';ctx.fill();
        ctx.strokeStyle=C.gold+'25';ctx.lineWidth=1;roundRect(cardX,cardY,cardW,cardH,8);ctx.stroke();

        ctx.font='12px "Courier New",monospace';let sy3=cardY+18;
        for(const[label,val,color]of statLines){
            ctx.textAlign='left';ctx.fillStyle=C.textDim;ctx.fillText(label,cardX+14,sy3);
            ctx.textAlign='right';ctx.fillStyle=color;ctx.font='bold 13px "Courier New",monospace';
            ctx.fillText(String(val),cardX+cardW-14,sy3);
            ctx.font='12px "Courier New",monospace';sy3+=22;
        }

        // Loot found this run
        let lootY=cardY+cardH+8;
        if(runLootFound.length>0){
            ctx.textAlign='center';ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle='#bb44ff';
            ctx.fillText('ITENS ENCONTRADOS ('+runLootFound.length+')',W/2,lootY+12);lootY+=20;
            // Show up to 6 items in a row
            const maxShow=Math.min(runLootFound.length,6);
            const lootW=Math.min(45,(cardW-10)/maxShow);
            const lootStartX=W/2-(maxShow*lootW+(maxShow-1)*4)/2;
            for(let li=0;li<maxShow;li++){
                const lt=runLootFound[li];const rc=RARITY_COLORS[lt.rarity];
                const lx=lootStartX+li*(lootW+4);
                roundRect(lx,lootY,lootW,38,4);ctx.fillStyle=rc+'15';ctx.fill();
                ctx.strokeStyle=rc+'50';ctx.lineWidth=1;roundRect(lx,lootY,lootW,38,4);ctx.stroke();
                drawSlotIcon(lt.slot,lx+lootW/2,lootY+14,10,t);
                ctx.font='bold 8px "Courier New",monospace';ctx.fillStyle=rc;ctx.textAlign='center';
                ctx.fillText(RARITY_LABELS[lt.rarity].substring(0,4),lx+lootW/2,lootY+32);
            }
            if(runLootFound.length>6){ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText('+'+(runLootFound.length-6)+' mais',W/2,lootY+52);}
            lootY+=50;
        }

        // Next world unlock
        if(currentWorld+1<WORLDS.length){
            const nw=WORLDS[currentWorld+1];
            ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=C.ai;ctx.textAlign='center';
            ctx.fillText('DESBLOQUEADO: '+nw.name,W/2,lootY+12);
        } else {
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.gold;ctx.textAlign='center';
            ctx.fillText('TODOS OS MUNDOS COMPLETOS!',W/2,lootY+12);
        }

        // === BUTTONS (anchored from bottom) ===
        const menuBtnY=H-55;
        const adBtnY=menuBtnY-btnH4-8;
        const bonusCoins=earnedCoins;

        if(!window._adBonusUsed){
            roundRect(W/2-btnW4/2,adBtnY,btnW4,btnH4,6);ctx.fillStyle='rgba(255,215,0,.10)';ctx.fill();
            ctx.strokeStyle=C.gold;ctx.lineWidth=1.5;roundRect(W/2-btnW4/2,adBtnY,btnW4,btnH4,6);ctx.stroke();
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.gold;ctx.textAlign='center';
            ctx.fillText(`BONUS +$${bonusCoins} (Assistir)`,W/2,adBtnY+26);
        }

        roundRect(W/2-btnW4/2,menuBtnY,btnW4,btnH4,6);ctx.fillStyle='rgba(0,255,200,.08)';ctx.fill();
        ctx.strokeStyle=C.ai;ctx.lineWidth=1.5;roundRect(W/2-btnW4/2,menuBtnY,btnW4,btnH4,6);ctx.stroke();
        ctx.font='bold 13px "Courier New",monospace';ctx.fillStyle=C.textBright;
        ctx.fillText('CONTINUAR',W/2,menuBtnY+26);

    } else {
        // === DEFEAT SCREEN ===
        const gx=(Math.sin(t*0.04)>0.92)?(Math.random()-.5)*10:0;
        ctx.font=`bold ${Math.min(26,W*.06)}px "Courier New",monospace`;
        ctx.fillStyle=C.danger;ctx.shadowColor=C.danger;ctx.shadowBlur=gfxQuality>0?20:0;
        ctx.fillText('SYSTEM CORRUPTED',W/2+gx,titleY);ctx.shadowBlur=0;
        if(Math.abs(gx)>1){
            ctx.globalAlpha=0.1;
            ctx.fillStyle='#ff0000';ctx.fillText('SYSTEM CORRUPTED',W/2+gx+3,titleY);
            ctx.fillStyle='#0000ff';ctx.fillText('SYSTEM CORRUPTED',W/2+gx-3,titleY);
            ctx.globalAlpha=1;
        }

        ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText(world?world.name+' - Wave '+worldWave+'/'+world.waves:'',W/2,titleY+22);
        // Killed by - with enemy portrait
        if(lastKilledBy){
            const kbY=titleY+44;
            ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
            ctx.fillText('ELIMINADO POR',W/2,kbY);

            // Draw mini enemy portrait
            const kType=lastKilledByType||'melee';
            const kBody=bodyMap[kType]||C.meleeBody;
            const kGlow=glowMap[kType]||C.meleeGlow;
            const kR=18;const kCx=W/2,kCy=kbY+24;

            // Glow behind
            if(gfxQuality>0){
            const kgr=ctx.createRadialGradient(kCx,kCy,0,kCx,kCy,kR*2);
            kgr.addColorStop(0,kGlow+'30');kgr.addColorStop(1,'transparent');
            ctx.fillStyle=kgr;ctx.fillRect(kCx-kR*2,kCy-kR*2,kR*4,kR*4);
            }

            // Draw the enemy body shape at this position
            ctx.save();ctx.translate(kCx,kCy);
            ctx.fillStyle=kBody;ctx.shadowColor=kGlow;ctx.shadowBlur=gfxQuality>0?12:0;
            // Simplified body based on type
            if(kType==='swarm'){
                ctx.beginPath();for(let ki=0;ki<3;ki++){const ka=(6.28/3)*ki-1.57;ctx.lineTo(Math.cos(ka)*kR,Math.sin(ka)*kR);}ctx.closePath();ctx.fill();
            }else if(kType==='tanker'){
                ctx.beginPath();for(let ki=0;ki<6;ki++){const ka=(6.28/6)*ki;ctx.lineTo(Math.cos(ka)*kR,Math.sin(ka)*kR);}ctx.closePath();ctx.fill();
            }else if(kType==='bomber'){
                ctx.beginPath();for(let ki=0;ki<8;ki++){const ka=(6.28/8)*ki;const sp=ki%2===0?1:0.65;ctx.lineTo(Math.cos(ka)*kR*sp,Math.sin(ka)*kR*sp);}ctx.closePath();ctx.fill();
            }else if(kType==='shield'){
                ctx.beginPath();ctx.moveTo(0,-kR);ctx.lineTo(kR*0.8,0);ctx.lineTo(0,kR);ctx.lineTo(-kR*0.8,0);ctx.closePath();ctx.fill();
            }else if(kType==='sniper'){
                ctx.beginPath();ctx.ellipse(0,0,kR*1.1,kR*0.6,0,0,6.28);ctx.fill();
            }else if(kType==='zapper'){
                ctx.beginPath();ctx.arc(0,0,kR*0.75,0,6.28);ctx.fill();
                ctx.strokeStyle=kGlow;ctx.lineWidth=2;
                for(let ki=0;ki<3;ki++){const ka=ki*2.09;ctx.beginPath();ctx.moveTo(Math.cos(ka)*kR*0.75,Math.sin(ka)*kR*0.75);ctx.lineTo(Math.cos(ka)*kR*1.1,Math.sin(ka)*kR*1.1);ctx.stroke();}
            }else if(kType==='mortar'){
                ctx.beginPath();for(let ki=0;ki<8;ki++){const ka=(6.28/8)*ki+0.39;ctx.lineTo(Math.cos(ka)*kR*0.85,Math.sin(ka)*kR*0.85);}ctx.closePath();ctx.fill();
            }else if(kType==='boss'){
                ctx.beginPath();for(let ki=0;ki<16;ki++){const ka=(6.28/16)*ki;const rr=kR*(0.85+Math.sin(ki*0.9)*0.15);ctx.lineTo(Math.cos(ka)*rr,Math.sin(ka)*rr);}ctx.closePath();ctx.fill();
            }else{
                ctx.beginPath();for(let ki=0;ki<12;ki++){const ka=(6.28/12)*ki;const rr=kR*(0.85+Math.sin(ki*0.9)*0.12);ctx.lineTo(Math.cos(ka)*rr,Math.sin(ka)*rr);}ctx.closePath();ctx.fill();
            }
            ctx.shadowBlur=0;
            // Eyes (correct count per type)
            ctx.shadowBlur=0;
            const _goEyeMap={melee:2,ranged:3,tanker:2,swarm:1,tele:1,boss:5,splitter:4,shield:2,healer:3,bomber:1,necro:5,sniper:1,parasite:2,cloaker:1,zapper:3,mortar:2,wanna:1,zeus:2,crypter:2,trail:1,stux:2,emotet:2,ryuk:1,trick:1,conficker:1,darkcomet:3,flamedot:2,hydra:3,nullbyte:1,echo:2,lagworm:2,zeusabyss:4,reaper:2,fwwarden:2,voidspawn:5,glitchph:1,miniboss:4};
            const _goEc=_goEyeMap[kType]||2;const _goEr=_goEc===1?3:_goEc>=5?2:2.5;
            for(let _gi=0;_gi<_goEc;_gi++){
                let _gex,_gey;
                if(_goEc===1){_gex=0;_gey=-kR*0.1;}
                else if(_goEc===2){_gex=(_gi===0?-1:1)*kR*0.2;_gey=-kR*0.1;}
                else if(_goEc===3){const _gp=[{x:-kR*0.2,y:-kR*0.15},{x:kR*0.2,y:-kR*0.15},{x:0,y:kR*0.1}];_gex=_gp[_gi].x;_gey=_gp[_gi].y;}
                else if(_goEc===4){const _gp=[{x:-kR*0.2,y:-kR*0.15},{x:kR*0.2,y:-kR*0.15},{x:-kR*0.12,y:kR*0.08},{x:kR*0.12,y:kR*0.08}];_gex=_gp[_gi].x;_gey=_gp[_gi].y;}
                else{const _ga=(6.28/_goEc)*_gi-1.57;_gex=Math.cos(_ga)*kR*0.2;_gey=Math.sin(_ga)*kR*0.2;}
                ctx.fillStyle=C.eye;ctx.shadowColor=C.eye;ctx.shadowBlur=gfxQuality>0?4:0;
                ctx.beginPath();ctx.arc(_gex,_gey,_goEr,0,6.28);ctx.fill();ctx.shadowBlur=0;
                ctx.fillStyle=C.pupil;ctx.beginPath();ctx.arc(_gex,_gey+_goEr*0.2,_goEr*0.4,0,6.28);ctx.fill();
            }
            ctx.restore();

            // Name below portrait
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=kGlow;ctx.textAlign='center';
            ctx.fillText(lastKilledBy,W/2,kCy+kR+14);
        }

        // Stats card
        const cardW=Math.min(280,W*.75),cardH=125,cardX=W/2-cardW/2,cardY=titleY+(lastKilledBy?115:32);
        const cg=ctx.createLinearGradient(cardX,cardY,cardX,cardY+cardH);
        cg.addColorStop(0,'rgba(15,5,25,.7)');cg.addColorStop(1,'rgba(5,5,15,.7)');
        roundRect(cardX,cardY,cardW,cardH,8);ctx.fillStyle=cg;ctx.fill();
        ctx.strokeStyle='rgba(255,50,80,.15)';ctx.lineWidth=1;
        roundRect(cardX,cardY,cardW,cardH,8);ctx.stroke();

        const earnedCoins=goCoinsEarned||Math.floor(kills*1.5);
        const stats=[
            ['SECTOR',worldWave,C.textBright],
            ['SCORE',score,C.gold],
            ['KILLS',kills,C.danger],
            ['MOEDAS','+'+earnedCoins,C.coin],
            ['NIVEL','v'+playerLevel+'.0',C.ai],
        ];
        ctx.font='12px "Courier New",monospace';
        let sy3=cardY+18;
        for(const[label,val,color]of stats){
            ctx.textAlign='left';ctx.fillStyle=C.textDim;ctx.fillText(label,cardX+14,sy3);
            ctx.textAlign='right';ctx.fillStyle=color;ctx.font='bold 12px "Courier New",monospace';
            ctx.fillText(String(val),cardX+cardW-14,sy3);
            ctx.font='12px "Courier New",monospace';sy3+=20;
        }

        // === BUTTONS (anchored from bottom) ===
        const menuBtnY2=H-60;
        const adBtnY2=menuBtnY2-btnH4-8;
        const reviveBtnY=adBtnY2-btnH4-8;
        const bonusCoins=earnedCoins;

        // Revive via ad (1x per run)
        if(!window._adReviveUsed){
            roundRect(W/2-btnW4/2,reviveBtnY,btnW4,btnH4,6);
            ctx.fillStyle='rgba(68,255,136,.08)';ctx.fill();
            ctx.strokeStyle='#44ff88';ctx.lineWidth=1.5;
            roundRect(W/2-btnW4/2,reviveBtnY,btnW4,btnH4,6);ctx.stroke();
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle='#44ff88';ctx.textAlign='center';
            ctx.fillText('REVIVER (Assistir)',W/2,reviveBtnY+26);
        }

        // Ad bonus (1x only)
        if(!window._adBonusUsed){
            roundRect(W/2-btnW4/2,adBtnY2,btnW4,btnH4,6);
            ctx.fillStyle='rgba(255,215,0,.06)';ctx.fill();
            ctx.strokeStyle=C.gold+'80';ctx.lineWidth=1;
            roundRect(W/2-btnW4/2,adBtnY2,btnW4,btnH4,6);ctx.stroke();
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.gold;ctx.textAlign='center';
            ctx.fillText(`BONUS +$${bonusCoins} (Assistir)`,W/2,adBtnY2+26);
        }

        // Menu — locked for 3s
        const goTimer2=Math.max(0,3000-(t-_stateChangeTime));
        const goLocked2=goTimer2>0;
        roundRect(W/2-btnW4/2,menuBtnY2,btnW4,btnH4,6);
        ctx.fillStyle=goLocked2?'rgba(255,255,255,.02)':'rgba(0,255,200,.06)';ctx.fill();
        ctx.strokeStyle=goLocked2?'rgba(255,255,255,.15)':'rgba(0,255,200,.25)';ctx.lineWidth=1;
        roundRect(W/2-btnW4/2,menuBtnY2,btnW4,btnH4,6);ctx.stroke();
        ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=goLocked2?C.textDim:C.textBright;
        ctx.fillText(goLocked2?`MENU (${Math.ceil(goTimer2/1000)}s)`:'VOLTAR AO MENU',W/2,menuBtnY2+26);
    }

    drawScanlines();
}

// --- Power Up Screen ---
function drawPowerUpScreen(t){
    // Dark overlay
    ctx.fillStyle=rgba(2,2,10,.94);ctx.fillRect(0,0,W,H);

    // Title with glow
    ctx.textAlign='center';
    const titlePulse=0.7+Math.sin(t*0.004)*0.3;
    ctx.font=`bold ${Math.min(20,W*.048)}px "Courier New",monospace`;
    ctx.fillStyle=C.ai;ctx.shadowColor=C.aiGlow;ctx.shadowBlur=gfxQuality>0?12*titlePulse:0;
    ctx.fillText('ESCOLHA UM UPGRADE',W/2,H*.07);ctx.shadowBlur=0;
    ctx.font='12px "Courier New",monospace';ctx.fillStyle=C.textDim;
    ctx.fillText(`CORE v${playerLevel}.0  |  Wave ${worldWave}`,W/2,H*.07+18);

    // Cards
    const cardCount=selectedPowerUps.length;
    const cw=Math.min(Math.floor((W-20)/cardCount)-6, 130);
    const ch=Math.min(sp(280), H*0.72);
    const gap=sp(8);
    const totalW=cardCount*cw+(cardCount-1)*gap;
    const sx=(W-totalW)/2, sy=Math.max(H*.12, (H-ch)/2-10);

    for(let i=0;i<cardCount;i++){
        const pu=selectedPowerUps[i];
        const cx=sx+i*(cw+gap), cy=sy;
        const pulse=0.4+Math.sin(t*0.004+i*1.2)*0.25;
        const pc=pu.color||C.proj;

        // Card outer glow
        ctx.shadowColor=pc;ctx.shadowBlur=gfxQuality>0?10+pulse*8:0;
        roundRect(cx,cy,cw,ch,10);ctx.fillStyle='rgba(8,10,18,0.95)';ctx.fill();
        ctx.shadowBlur=0;

        // Card border (animated)
        ctx.strokeStyle=`${pc}${Math.round(50+pulse*70).toString(16)}`;
        ctx.lineWidth=2;
        roundRect(cx,cy,cw,ch,10);ctx.stroke();

        // Top color bar
        ctx.fillStyle=pc;roundRect(cx+3,cy+3,cw-6,3,2);ctx.fill();

        // Corner accents
        drawCorners(cx+4,cy+4,cw-8,ch-8,12,pc+'80',1.5);

        // Icon area - hexagonal bg
        const iconCx=cx+cw/2, iconCy=cy+50, iconR=26;
        // Hex bg
        ctx.fillStyle=pc+'12';ctx.beginPath();
        for(let h=0;h<6;h++){const a=h*1.047-0.524;ctx.lineTo(iconCx+Math.cos(a)*(iconR+6),iconCy+Math.sin(a)*(iconR+6));}
        ctx.closePath();ctx.fill();
        // Hex border
        ctx.strokeStyle=pc+'35';ctx.lineWidth=1.5;ctx.beginPath();
        for(let h=0;h<6;h++){const a=h*1.047-0.524;ctx.lineTo(iconCx+Math.cos(a)*(iconR+6),iconCy+Math.sin(a)*(iconR+6));}
        ctx.closePath();ctx.stroke();
        // Inner circle
        ctx.fillStyle=pc+'18';ctx.beginPath();ctx.arc(iconCx,iconCy,iconR,0,6.28);ctx.fill();
        // Icon
        drawPowerUpIcon(pu,iconCx,iconCy,iconR*1.6,t);

        // Name
        ctx.font=`bold ${Math.min(12,cw*0.09)}px "Courier New",monospace`;
        ctx.fillStyle=pc;ctx.textAlign='center';
        ctx.fillText(pu.name,cx+cw/2,iconCy+iconR+18);

        // Separator line
        const sepY=iconCy+iconR+24;
        ctx.strokeStyle=pc+'20';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(cx+10,sepY);ctx.lineTo(cx+cw-10,sepY);ctx.stroke();

        // Description
        ctx.font=`${Math.min(9,cw*0.07)}px "Courier New",monospace`;
        ctx.fillStyle='rgba(190,230,220,.8)';
        wrapText(pu.desc,cx+cw/2,sepY+16,cw-16,13);

        // Level indicator
        const cur=upgrades[pu.id];
        if(cur!==undefined&&typeof cur==='number'&&pu.id!=='heal'){
            const maxLv=pu.max;
            const pipArea=cw-20;
            const pipW2=Math.max(3,Math.min(8,pipArea/maxLv-1));
            const pipGap2=1;
            const pipsW=Math.min(pipArea,maxLv*(pipW2+pipGap2)-pipGap2);
            const pipSX=cx+(cw-pipsW)/2;
            const pipY2=cy+ch-38;

            // Pip background bar
            ctx.fillStyle='rgba(255,255,255,0.03)';
            roundRect(pipSX-2,pipY2-1,pipsW+4,8,3);ctx.fill();

            for(let p2=0;p2<maxLv;p2++){
                const filled=cur>=p2+1;
                const nextFill=cur===p2; // the one about to be filled
                ctx.fillStyle=filled?pc:nextFill?(pc+'60'):'rgba(255,255,255,0.06)';
                roundRect(pipSX+p2*(pipW2+pipGap2),pipY2,pipW2,6,1);ctx.fill();
            }
            // Level text
            ctx.font='bold 12px "Courier New",monospace';
            ctx.fillStyle=cur>=maxLv-1?C.gold:pc+'90';
            ctx.fillText(`Lv ${cur} → ${cur+1}`,cx+cw/2,pipY2+18);
        }else if(pu.id==='heal'){
            const healY=cy+ch-30;
            ctx.fillStyle=pc+'15';roundRect(cx+10,healY-4,cw-20,18,4);ctx.fill();
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=pc;
            ctx.fillText('INSTANTANEO',cx+cw/2,healY+8);
        }

        // "NEW" badge for unused powerups
        if(cur===0||cur===undefined){
            ctx.fillStyle=C.gold;ctx.font='bold 12px "Courier New",monospace';
            ctx.fillText('NOVO',cx+cw-16,cy+16);
        }
    }

    // Hint at bottom
    ctx.font='12px "Courier New",monospace';ctx.fillStyle='rgba(170,255,230,0.4)';
    ctx.fillText('Toque em um card para escolher',W/2,H*.95);

    drawScanlines();
}

// --- Pause Menu ---
function drawVolumeSlider(label, value, x, y, w, h, color) {
    const t = _frameTime||performance.now();
    const knobR = h / 2 + 2;

    // Label
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillStyle = C.text; ctx.textAlign = 'left';
    ctx.fillText(label, x, y - 8);

    // Percentage
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.fillText(`${Math.round(value * 100)}%`, x + w, y - 8);

    // Track bg
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(x, y, w, h, h / 2); ctx.fill();

    // Track fill
    ctx.fillStyle = color + '40';
    roundRect(x, y, w * value, h, h / 2); ctx.fill();

    // Glow on track fill
    ctx.fillStyle = color + '15';
    roundRect(x, y, w * value, h, h / 2); ctx.fill();

    // Knob
    const kx = x + w * value;
    ctx.beginPath(); ctx.arc(kx, y + h / 2, knobR, 0, 6.28); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(kx, y + h / 2, knobR, 0, 6.28); ctx.stroke();

    return { x, y: y - 4, w, h: h + 8, knobR };
}

function drawPauseScreen(t) {
    // Dim overlay
    ctx.fillStyle = rgba(3, 3, 12, 0.92); ctx.fillRect(0, 0, W, H);

    if (pauseSubState === 'confirmQuit') {
        // Confirm quit dialog
        const dw = Math.min(280, W - 40), dh = 180;
        const dx = W / 2 - dw / 2, dy = H / 2 - dh / 2;

        // Dialog bg
        const grad = ctx.createLinearGradient(dx, dy, dx, dy + dh);
        grad.addColorStop(0, 'rgba(20,5,30,0.98)');
        grad.addColorStop(1, 'rgba(8,8,18,0.98)');
        roundRect(dx, dy, dw, dh, 8); ctx.fillStyle = grad; ctx.fill();
        ctx.strokeStyle = C.danger + '80'; ctx.lineWidth = 2;
        roundRect(dx, dy, dw, dh, 8); ctx.stroke();
        drawCorners(dx + 4, dy + 4, dw - 8, dh - 8, 10, C.danger, 2);

        // Warning icon
        ctx.font = 'bold 28px "Courier New",monospace';
        ctx.fillStyle = C.danger; ctx.textAlign = 'center';
        ctx.fillText('!', W / 2, dy + 35);

        // Title
        ctx.font = 'bold 14px "Courier New",monospace';
        ctx.fillStyle = C.danger;
        ctx.fillText('VOLTAR AO MENU?', W / 2, dy + 60);

        // Warning text
        ctx.font = '12px "Courier New",monospace';
        ctx.fillStyle = C.textDim;
        ctx.fillText('Todo progresso desta partida', W / 2, dy + 82);
        ctx.fillText('sera perdido!', W / 2, dy + 96);

        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.fillStyle = C.danger + 'aa';
        ctx.fillText(`Sector ${wave} | Score ${score} | ${kills} kills`, W / 2, dy + 115);

        // Buttons
        const btnW = (dw - 30) / 2, btnH = 32;
        const btnY = dy + dh - btnH - 16;
        const cancelX = dx + 10, confirmX = dx + dw / 2 + 5;

        // Cancel button
        roundRect(cancelX, btnY, btnW, btnH, 5);
        ctx.fillStyle = 'rgba(0,255,200,0.1)'; ctx.fill();
        ctx.strokeStyle = C.ai; ctx.lineWidth = 1.5;
        roundRect(cancelX, btnY, btnW, btnH, 5); ctx.stroke();
        ctx.font = 'bold 12px "Courier New",monospace';
        ctx.fillStyle = C.ai; ctx.textAlign = 'center';
        ctx.fillText('VOLTAR', cancelX + btnW / 2, btnY + 21);

        // Confirm quit button
        roundRect(confirmX, btnY, btnW, btnH, 5);
        ctx.fillStyle = 'rgba(255,50,80,0.12)'; ctx.fill();
        ctx.strokeStyle = C.danger; ctx.lineWidth = 1.5;
        roundRect(confirmX, btnY, btnW, btnH, 5); ctx.stroke();
        ctx.fillStyle = C.danger;
        ctx.fillText('SAIR', confirmX + btnW / 2, btnY + 21);

        drawScanlines();
        return;
    }

    // Main pause menu
    const pulse = Math.sin(t * 0.003) * 0.5 + 0.5;

    // Title
    ctx.textAlign = 'center';
    ctx.font = 'bold 26px "Courier New",monospace';
    ctx.fillStyle = C.textBright; ctx.shadowColor = C.aiGlow; ctx.shadowBlur = 15;
    ctx.fillText('PAUSADO', W / 2, H * 0.12);
    ctx.shadowBlur = 0;

    // Current run info
    ctx.font = '12px "Courier New",monospace';
    ctx.fillStyle = C.textDim;
    ctx.fillText(`Sector ${wave}  |  Score ${score}  |  Kills ${kills}`, W / 2, H * 0.17);

    // Panel
    const panW = Math.min(300, W - 30), panH = 330;
    const panX = W / 2 - panW / 2, panY = H * 0.20;
    const grad = ctx.createLinearGradient(panX, panY, panX, panY + panH);
    grad.addColorStop(0, 'rgba(10,10,20,0.95)');
    grad.addColorStop(1, 'rgba(5,5,15,0.95)');
    roundRect(panX, panY, panW, panH, 8); ctx.fillStyle = grad; ctx.fill();
    ctx.strokeStyle = 'rgba(0,255,200,0.15)'; ctx.lineWidth = 1;
    roundRect(panX, panY, panW, panH, 8); ctx.stroke();

    // Volume controls
    const sliderW = panW - 40, sliderX = panX + 20;
    const sfxEnabled = AudioEngine.isEnabled();
    const musicEnabled = MusicMgr.currentTrack!==''||!MusicMgr._disabled;
    let cy2 = panY + 25;

    // Section title
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillStyle = C.textBright; ctx.textAlign = 'center';
    ctx.fillText('AUDIO', W / 2, cy2);
    ctx.strokeStyle = 'rgba(0,255,200,0.1)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(panX + 15, cy2 + 8); ctx.lineTo(panX + panW - 15, cy2 + 8); ctx.stroke();
    cy2 += 20;

    // --- EFEITOS toggle + slider ---
    const togW = 40, togH = 20;
    const togSfxX = panX + panW - 20 - togW;
    ctx.font = 'bold 11px "Courier New",monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = sfxEnabled ? C.text : C.textDim;
    ctx.fillText('EFEITOS', sliderX, cy2 + 3);
    // Toggle
    roundRect(togSfxX, cy2 - 7, togW, togH, togH / 2);
    ctx.fillStyle = sfxEnabled ? 'rgba(255,170,68,0.25)' : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = sfxEnabled ? '#ffaa44' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
    roundRect(togSfxX, cy2 - 7, togW, togH, togH / 2); ctx.stroke();
    const sfxKnob = sfxEnabled ? togSfxX + togW - togH / 2 - 2 : togSfxX + togH / 2 + 2;
    ctx.beginPath(); ctx.arc(sfxKnob, cy2 - 7 + togH / 2, togH / 2 - 3, 0, 6.28);
    ctx.fillStyle = sfxEnabled ? '#ffaa44' : 'rgba(255,255,255,0.3)'; ctx.fill();
    cy2 += 18;
    // SFX slider (only if enabled)
    if(sfxEnabled){
        drawVolumeSlider('', AudioEngine._getSfxVol(), sliderX, cy2, sliderW, 8, '#ffaa44');
        cy2 += 38;
    } else { cy2 += 8; }

    // --- MUSICA toggle + slider ---
    const togMusX = panX + panW - 20 - togW;
    ctx.font = 'bold 11px "Courier New",monospace'; ctx.textAlign = 'left';
    ctx.fillStyle = !MusicMgr._disabled ? C.text : C.textDim;
    ctx.fillText('MUSICA', sliderX, cy2 + 3);
    // Toggle
    roundRect(togMusX, cy2 - 7, togW, togH, togH / 2);
    ctx.fillStyle = !MusicMgr._disabled ? 'rgba(68,136,255,0.25)' : 'rgba(255,255,255,0.06)'; ctx.fill();
    ctx.strokeStyle = !MusicMgr._disabled ? '#4488ff' : 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1;
    roundRect(togMusX, cy2 - 7, togW, togH, togH / 2); ctx.stroke();
    const musKnob = !MusicMgr._disabled ? togMusX + togW - togH / 2 - 2 : togMusX + togH / 2 + 2;
    ctx.beginPath(); ctx.arc(musKnob, cy2 - 7 + togH / 2, togH / 2 - 3, 0, 6.28);
    ctx.fillStyle = !MusicMgr._disabled ? '#4488ff' : 'rgba(255,255,255,0.3)'; ctx.fill();
    cy2 += 18;
    // Music volume slider (only if enabled)
    if(!MusicMgr._disabled){
        drawVolumeSlider('', MusicMgr.vol, sliderX, cy2, sliderW, 8, '#4488ff');
        cy2 += 38;
    } else { cy2 += 8; }

    // Graphics quality in-game
    cy2+=8;
    ctx.font = 'bold 11px "Courier New",monospace';ctx.fillStyle=C.textBright;ctx.textAlign='center';
    ctx.fillText('GRAFICOS',W/2,cy2);cy2+=15;
    const qBtnW3=Math.floor((sliderW-8)/4);
    for(let qi=0;qi<4;qi++){
        const qx=sliderX+qi*(qBtnW3+4);const isAct=gfxQuality===qi;
        roundRect(qx,cy2-4,qBtnW3,20,4);
        ctx.fillStyle=isAct?GFX_COLORS[qi]+'25':'rgba(255,255,255,0.04)';ctx.fill();
        ctx.strokeStyle=isAct?GFX_COLORS[qi]:'rgba(255,255,255,0.1)';ctx.lineWidth=isAct?1.5:1;
        roundRect(qx,cy2-4,qBtnW3,20,4);ctx.stroke();
        ctx.font='bold 9px "Courier New",monospace';ctx.textAlign='center';
        ctx.fillStyle=isAct?GFX_COLORS[qi]:C.textDim;
        ctx.fillText(GFX_LABELS[qi],qx+qBtnW3/2,cy2+10);
    }

    // Buttons section
    const btnW = panW - 40, btnH = 36, btnX = panX + 20;

    // Resume button
    const resumeY = panY + panH - btnH * 2 - 20;
    roundRect(btnX, resumeY, btnW, btnH, 5);
    ctx.fillStyle = `rgba(0,255,200,${0.08 + pulse * 0.06})`; ctx.fill();
    ctx.strokeStyle = `rgba(0,255,200,${0.4 + pulse * 0.4})`; ctx.lineWidth = 1.5;
    roundRect(btnX, resumeY, btnW, btnH, 5); ctx.stroke();
    drawCorners(btnX + 3, resumeY + 3, btnW - 6, btnH - 6, 6, `rgba(0,255,200,${0.3 + pulse * 0.3})`, 1.5);
    ctx.font = 'bold 13px "Courier New",monospace';
    ctx.fillStyle = C.textBright; ctx.textAlign = 'center';
    ctx.fillText('CONTINUAR', W / 2, resumeY + 23);

    // Quit button
    const quitY = resumeY + btnH + 10;
    roundRect(btnX, quitY, btnW, btnH, 5);
    ctx.fillStyle = 'rgba(255,50,80,0.08)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,50,80,0.4)'; ctx.lineWidth = 1;
    roundRect(btnX, quitY, btnW, btnH, 5); ctx.stroke();
    ctx.font = 'bold 12px "Courier New",monospace';
    ctx.fillStyle = C.danger; ctx.textAlign = 'center';
    ctx.fillText('VOLTAR AO MENU', W / 2, quitY + 23);

    drawScanlines();
}

function handlePauseClick(p) {
    if (pauseSubState === 'confirmQuit') {
        const dw = Math.min(280, W - 40), dh = 180;
        const dx = W / 2 - dw / 2, dy = H / 2 - dh / 2;
        const btnW = (dw - 30) / 2, btnH = 32;
        const btnY = dy + dh - btnH - 16;
        const cancelX = dx + 10, confirmX = dx + dw / 2 + 5;

        if (p.y >= btnY && p.y <= btnY + btnH) {
            if (p.x >= cancelX && p.x <= cancelX + btnW) {
                // Cancel — back to pause
                pauseSubState = 'main'; AudioEngine.menuClick(); return;
            }
            if (p.x >= confirmX && p.x <= confirmX + btnW) {
                // Confirm quit
                AudioEngine.menuClick();
                if (wave > save.stats.bestWave) save.stats.bestWave = wave;
                if (score > save.stats.bestScore) save.stats.bestScore = score;
                if (comboCount > save.stats.bestCombo) save.stats.bestCombo = comboCount;
                save.stats.totalRuns++;
                writeSave(); checkAchievements();
                state = 'menu'; _stateChangeTime=performance.now(); pauseSubState = 'main'; MusicMgr.play('menu'); infiniteMode=false; return;
            }
        }
        return;
    }

    // Main pause menu
    const panW = Math.min(300, W - 30), panH = 330;
    const panX = W / 2 - panW / 2, panY = H * 0.20;
    const sliderW = panW - 40, sliderX = panX + 20;
    const togW2 = 40, togH2 = 20;
    const sfxOn = AudioEngine.isEnabled();
    const musOn = !MusicMgr._disabled;

    let hcy = panY + 40;

    // SFX toggle
    const togSfxX2 = panX + panW - 20 - togW2;
    if (p.x >= togSfxX2 && p.x <= togSfxX2 + togW2 && p.y >= hcy - 10 && p.y <= hcy + 12) {
        AudioEngine.toggle(); AudioEngine.menuClick(); return;
    }
    hcy += 18;
    // SFX slider (only if enabled)
    if (sfxOn && p.y >= hcy - 4 && p.y <= hcy + 16) {
        const v = clamp((p.x - sliderX) / sliderW, 0, 1);
        AudioEngine.setSfxVolume(v); return;
    }
    hcy += sfxOn ? 38 : 8;

    // Music toggle
    const togMusX2 = panX + panW - 20 - togW2;
    if (p.x >= togMusX2 && p.x <= togMusX2 + togW2 && p.y >= hcy - 10 && p.y <= hcy + 12) {
        MusicMgr.toggle(); AudioEngine.menuClick(); return;
    }
    hcy += 18;
    // Music volume slider (only if enabled)
    if (musOn && p.y >= hcy - 4 && p.y <= hcy + 16) {
        const v = clamp((p.x - sliderX) / sliderW, 0, 1);
        MusicMgr.setVol(v); return;
    }

    // Graphics quality buttons
    hcy+=musOn?38:8;hcy+=23;
    const qBtnW4=Math.floor((sliderW-8)/4);
    if(p.y>=hcy-4&&p.y<=hcy+20){
        for(let qi=0;qi<4;qi++){
            const qx=sliderX+qi*(qBtnW4+4);
            if(p.x>=qx&&p.x<=qx+qBtnW4){setGfxQuality(qi);AudioEngine.menuClick();return;}
        }
    }

    // Resume button
    const btnW = panW - 40, btnH = 36, btnX = panX + 20;
    const resumeY = panY + panH - btnH * 2 - 20;
    if (p.x >= btnX && p.x <= btnX + btnW && p.y >= resumeY && p.y <= resumeY + btnH) {
        state = 'playing'; AudioEngine.menuClick(); return;
    }

    // Quit button
    const quitY = resumeY + btnH + 10;
    if (p.x >= btnX && p.x <= btnX + btnW && p.y >= quitY && p.y <= quitY + btnH) {
        pauseSubState = 'confirmQuit'; AudioEngine.menuClick(); return;
    }
}

// --- Helpers ---
function drawCorners(x,y,w,h,l,c,lw){ctx.strokeStyle=c;ctx.lineWidth=lw;
    ctx.beginPath();ctx.moveTo(x,y+l);ctx.lineTo(x,y);ctx.lineTo(x+l,y);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+w-l,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+l);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,y+h-l);ctx.lineTo(x,y+h);ctx.lineTo(x+l,y+h);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x+w-l,y+h);ctx.lineTo(x+w,y+h);ctx.lineTo(x+w,y+h-l);ctx.stroke();}

// --- Biome Preview Illustration (canvas-drawn) ---
function drawBiomePreview(world, cx, cy, pw, ph, t) {
    ctx.save();
    ctx.beginPath();ctx.rect(cx,cy,pw,ph);ctx.clip();

    const gc = world.grid;
    const bg = world.bg;

    // Background gradient
    const bgGrad = ctx.createRadialGradient(cx+pw/2,cy+ph/2,0,cx+pw/2,cy+ph/2,pw*0.7);
    bgGrad.addColorStop(0, bg[0]);
    bgGrad.addColorStop(1, bg[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(cx, cy, pw, ph);

    // Animated grid
    const gridSpacing = 20;
    ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.08)`;
    ctx.lineWidth = 0.5;
    for (let x = cx; x < cx + pw; x += gridSpacing) {
        ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x, cy + ph); ctx.stroke();
    }
    for (let y = cy; y < cy + ph; y += gridSpacing) {
        ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx + pw, y); ctx.stroke();
    }

    // Grid nodes
    ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.15)`;
    for (let x = cx; x < cx + pw; x += gridSpacing * 3)
        for (let y = cy; y < cy + ph; y += gridSpacing * 3)
            ctx.fillRect(x - 1, y - 1, 2, 2);

    // World-specific elements
    const midX = cx + pw / 2, midY = cy + ph / 2;
    const bc = world.border;

    switch (world.id) {
        case 1: // DATA CORE - clean nodes connected by lines
            ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.2)`;
            ctx.lineWidth = 1;
            for (let i = 0; i < 5; i++) {
                const nx = cx + 15 + (pw - 30) * (i / 4);
                const ny = midY + Math.sin(t * 0.001 + i) * 12;
                ctx.beginPath(); ctx.arc(nx, ny, 4, 0, 6.28); ctx.stroke();
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.12)`;
                ctx.beginPath(); ctx.arc(nx, ny, 2, 0, 6.28); ctx.fill();
                if (i > 0) {
                    const pnx = cx + 15 + (pw - 30) * ((i - 1) / 4);
                    const pny = midY + Math.sin(t * 0.001 + i - 1) * 12;
                    ctx.beginPath(); ctx.moveTo(pnx, pny); ctx.lineTo(nx, ny); ctx.stroke();
                }
            }
            break;
        case 2: // FIREWALL - shield barriers
            for (let i = 0; i < 3; i++) {
                const sx2 = cx + 15 + i * (pw - 30) / 2;
                const sy2 = midY - 10 + Math.sin(t * 0.002 + i) * 5;
                ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},${0.15 + Math.sin(t * 0.003 + i) * 0.05})`;
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(sx2, sy2 - 15); ctx.lineTo(sx2, sy2 + 15); ctx.stroke();
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.08)`;
                ctx.fillRect(sx2 - 8, sy2 - 15, 16, 30);
            }
            break;
        case 3: // MEMORY LEAK - splitting cells
            for (let i = 0; i < 4; i++) {
                const a = t * 0.001 + i * 1.57;
                const rx2 = midX + Math.cos(a) * 20;
                const ry2 = midY + Math.sin(a) * 12;
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.15)`;
                ctx.beginPath(); ctx.arc(rx2, ry2, 6 + Math.sin(t * 0.003 + i) * 2, 0, 6.28); ctx.fill();
                // Split indicator
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.08)`;
                ctx.beginPath(); ctx.arc(rx2 + 5, ry2 + 3, 3, 0, 6.28); ctx.fill();
                ctx.beginPath(); ctx.arc(rx2 - 5, ry2 - 3, 3, 0, 6.28); ctx.fill();
            }
            break;
        case 4: // GLITCH ZONE - broken fragments
            for (let i = 0; i < 6; i++) {
                const gx2 = cx + Math.random() * pw;
                const gy2 = cy + Math.random() * ph;
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},${0.06 + Math.random() * 0.08})`;
                ctx.fillRect(gx2, gy2, 8 + Math.random() * 15, 2 + Math.random() * 4);
            }
            // Displaced rectangles
            ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.12)`;
            ctx.setLineDash([3, 3]);
            ctx.strokeRect(midX - 15 + Math.sin(t * 0.002) * 5, midY - 10, 30, 20);
            ctx.strokeRect(midX - 12 - Math.sin(t * 0.003) * 3, midY - 8, 24, 16);
            ctx.setLineDash([]);
            break;
        case 5: // QUARANTINE - darkness with faint eye
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(cx, cy, pw, ph);
            // Faint red eye in darkness
            const eyeGlow = 0.1 + Math.sin(t * 0.002) * 0.05;
            const egr = ctx.createRadialGradient(midX, midY, 0, midX, midY, 25);
            egr.addColorStop(0, `rgba(${gc[0]},${gc[1]},${gc[2]},${eyeGlow})`);
            egr.addColorStop(1, 'transparent');
            ctx.fillStyle = egr;
            ctx.fillRect(midX - 25, midY - 25, 50, 50);
            ctx.fillStyle = `rgba(200,30,30,${eyeGlow * 2})`;
            ctx.beginPath(); ctx.arc(midX, midY, 3, 0, 6.28); ctx.fill();
            break;
        case 6: // ELDRITCH - tentacles
            ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.15)`;
            ctx.lineWidth = 2;
            for (let i = 0; i < 4; i++) {
                const ta = t * 0.001 + i * 1.57;
                ctx.beginPath();
                ctx.moveTo(midX, midY);
                const cp1x = midX + Math.cos(ta) * 20 + Math.sin(t * 0.003 + i) * 8;
                const cp1y = midY + Math.sin(ta) * 20 + Math.cos(t * 0.004 + i) * 6;
                const endx = midX + Math.cos(ta) * 35;
                const endy = midY + Math.sin(ta) * 25;
                ctx.quadraticCurveTo(cp1x, cp1y, endx, endy);
                ctx.stroke();
                // Eye at center
                ctx.fillStyle = `rgba(170,255,0,${0.1 + Math.sin(t * 0.003) * 0.05})`;
                ctx.beginPath(); ctx.arc(midX, midY, 4, 0, 6.28); ctx.fill();
            }
            break;
        case 7: // MAINFRAME - circuit board
            ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.12)`;
            ctx.lineWidth = 1;
            // Horizontal traces
            for (let i = 0; i < 3; i++) {
                const ly = cy + 10 + i * (ph - 20) / 2;
                ctx.beginPath(); ctx.moveTo(cx + 5, ly); ctx.lineTo(cx + pw - 5, ly); ctx.stroke();
                // Nodes on traces
                for (let j = 0; j < 4; j++) {
                    const nx2 = cx + 10 + j * (pw - 20) / 3;
                    ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},${0.15 + Math.sin(t * 0.002 + j + i) * 0.08})`;
                    ctx.fillRect(nx2 - 2, ly - 2, 4, 4);
                }
            }
            // Central processor
            ctx.strokeStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.2)`;
            ctx.strokeRect(midX - 10, midY - 10, 20, 20);
            ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},${0.1 + Math.sin(t * 0.004) * 0.05})`;
            ctx.fillRect(midX - 6, midY - 6, 12, 12);
            break;
        case 8: // VOID ABYSS - swirling void
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(cx, cy, pw, ph);
            // Swirling void particles
            for (let i = 0; i < 8; i++) {
                const va = t * 0.0008 + i * 0.785;
                const vr2 = 10 + i * 3 + Math.sin(t * 0.002 + i) * 5;
                const vx2 = midX + Math.cos(va) * vr2;
                const vy2 = midY + Math.sin(va) * vr2;
                ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},${0.08 + Math.sin(va) * 0.04})`;
                ctx.beginPath(); ctx.arc(vx2, vy2, 2, 0, 6.28); ctx.fill();
            }
            // Central void
            const vgr = ctx.createRadialGradient(midX, midY, 0, midX, midY, 20);
            vgr.addColorStop(0, `rgba(${gc[0]},${gc[1]},${gc[2]},0.12)`);
            vgr.addColorStop(1, 'transparent');
            ctx.fillStyle = vgr;
            ctx.fillRect(midX - 20, midY - 20, 40, 40);
            break;
    }

    // Fog overlay
    if (world.fog) {
        ctx.fillStyle = world.fog;
        ctx.fillRect(cx, cy, pw, ph);
    }

    // Border frame
    ctx.strokeStyle = `rgba(${bc[0]},${bc[1]},${bc[2]},0.3)`;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx, cy, pw, ph);

    ctx.restore();
}

// --- World Select Screen ---
let worldSelectScroll = 0;

function drawWorldSelect(t) {
    ctx.fillStyle = C.void; ctx.fillRect(0, 0, W, H);

    // Header
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px "Courier New",monospace';
    ctx.fillStyle = C.textBright;
    ctx.fillText('SELECIONAR MUNDO', W / 2, 28);

    // Cards
    const cardW = Math.min(300, W - 24);
    const cardH = sp(130);
    const cardGap = sp(10);
    const startX = (W - cardW) / 2;
    const startY = 42;

    // Clip: prevent cards from scrolling over header
    ctx.save();
    ctx.beginPath();ctx.rect(0, 36, W, H - 90);ctx.clip();

    for (let i = 0; i < WORLDS.length; i++) {
        const w = WORLDS[i];
        const cy = startY + i * (cardH + cardGap) - worldSelectScroll;

        // Skip off-screen
        if (cy + cardH < 30 || cy > H - 50) continue;

        const unlocked = save.worldProgress[i] && save.worldProgress[i].unlocked;
        const isSelected = i === currentWorld;
        const best = (save.worldProgress[i] && save.worldProgress[i].best) || 0;
        const completed = best >= w.waves;
        const pulse = Math.sin(t * 0.003 + i * 0.5) * 0.5 + 0.5;
        const gc = w.grid;
        const bc = w.border;

        // Card background
        const cardGrad = ctx.createLinearGradient(startX, cy, startX + cardW, cy);
        if (isSelected) {
            cardGrad.addColorStop(0, `rgba(${gc[0]},${gc[1]},${gc[2]},0.10)`);
            cardGrad.addColorStop(1, `rgba(${gc[0]},${gc[1]},${gc[2]},0.03)`);
        } else if (!unlocked) {
            cardGrad.addColorStop(0, 'rgba(30,30,30,0.3)');
            cardGrad.addColorStop(1, 'rgba(15,15,15,0.2)');
        } else {
            cardGrad.addColorStop(0, 'rgba(255,255,255,0.03)');
            cardGrad.addColorStop(1, 'rgba(255,255,255,0.01)');
        }
        roundRect(startX, cy, cardW, cardH, 8);
        ctx.fillStyle = cardGrad; ctx.fill();

        // Card border
        ctx.strokeStyle = isSelected ? `rgba(${gc[0]},${gc[1]},${gc[2]},${0.4 + pulse * 0.3})` :
            unlocked ? `rgba(${gc[0]},${gc[1]},${gc[2]},0.15)` : 'rgba(255,255,255,0.05)';
        ctx.lineWidth = isSelected ? 2 : 1;
        roundRect(startX, cy, cardW, cardH, 8);
        ctx.stroke();

        if (isSelected) drawCorners(startX + 3, cy + 3, cardW - 6, cardH - 6, 10, `rgba(${gc[0]},${gc[1]},${gc[2]},0.3)`, 1.5);

        // Preview illustration (left side)
        const prevW = 80, prevH = cardH - 16;
        const prevX = startX + 8, prevY = cy + 8;
        if (unlocked) {
            drawBiomePreview(w, prevX, prevY, prevW, prevH, t);
        } else {
            // Locked preview - dark with lock
            ctx.fillStyle = 'rgba(10,10,15,0.8)';
            roundRect(prevX, prevY, prevW, prevH, 4); ctx.fill();
            ctx.font = 'bold 20px "Courier New",monospace';
            ctx.fillStyle = 'rgba(255,255,255,0.1)';
            ctx.textAlign = 'center';
            ctx.fillText('?', prevX + prevW / 2, prevY + prevH / 2 + 7);
        }

        // Text content (right side)
        const textX = startX + prevW + 20;
        ctx.textAlign = 'left';

        // World number + name
        ctx.font = 'bold 11px "Courier New",monospace';
        ctx.fillStyle = unlocked ? `rgb(${gc[0]},${gc[1]},${gc[2]})` : 'rgba(255,255,255,0.15)';
        ctx.fillText(`${w.id}. ${w.name}`, textX, cy + 20);

        // Description
        ctx.font = '9px "Courier New",monospace';
        ctx.fillStyle = unlocked ? C.textDim : 'rgba(255,255,255,0.08)';
        ctx.fillText(unlocked ? (w.desc.length>25?w.desc.substring(0,23)+'..':w.desc) : 'BLOQUEADO', textX, cy + 34);

        // Difficulty bar
        if (unlocked) {
            const diffW = 60, diffH = 4, diffX = textX, diffY = cy + 44;
            ctx.fillStyle = 'rgba(255,255,255,0.05)';
            roundRect(diffX, diffY, diffW, diffH, 2); ctx.fill();
            const diffFill = Math.min(1, w.enemyScale / 4);
            const diffColor = diffFill < 0.4 ? '#44ff88' : diffFill < 0.7 ? '#ffaa44' : '#ff4444';
            ctx.fillStyle = diffColor;
            roundRect(diffX, diffY, diffW * diffFill, diffH, 2); ctx.fill();
            ctx.font = '12px "Courier New",monospace';
            ctx.fillStyle = C.textDim;
            ctx.font = '8px "Courier New",monospace';
            ctx.fillText(`${(w.enemyScale * 10) | 0}/40`, diffX + diffW + 6, diffY + 4);
        }

        // Progress
        if (unlocked) {
            ctx.font = '12px "Courier New",monospace';
            ctx.fillStyle = completed ? C.ai : C.textDim;
            ctx.font = '10px "Courier New",monospace';
            ctx.fillText(completed ? 'COMPLETO' : `${best}/${w.waves} waves`, textX, cy + 60);

            // Progress bar
            const pbarW = cardW - prevW - 30, pbarH = 4, pbarX = textX, pbarY = cy + 68;
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            roundRect(pbarX, pbarY, pbarW, pbarH, 2); ctx.fill();
            if (best > 0) {
                ctx.fillStyle = completed ? C.ai : `rgb(${gc[0]},${gc[1]},${gc[2]})`;
                roundRect(pbarX, pbarY, pbarW * (best / w.waves), pbarH, 2); ctx.fill();
            }
        }

        // Waves + enemies info
        if (unlocked) {
            ctx.font = '9px "Courier New",monospace';
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillText(`${w.waves}W | ${w.enemyTypes.length} tipos | x${w.maxEnemies}`, textX, cy + 80);
        }

        // Boss name
        if (unlocked) {
            const bossNames = {worm_king:'Worm King',firewall_sentinel:'FW Sentinel',memory_hydra:'Memory Hydra',
                glitch_phantom:'Glitch Phantom',quarantine_warden:'Q. Warden',nyarlathotep:'Nyarlathotep',
                azathoth:'Azathoth',yog_sothoth:'Yog-Sothoth'};
            ctx.font = 'bold 10px "Courier New",monospace';
            ctx.fillStyle = `rgba(${bc[0]},${bc[1]},${bc[2]},0.5)`;
            ctx.fillText('BOSS: ' + (bossNames[w.bossType] || '???'), textX, cy + 94);
        }

        // Completed badge
        if (completed) {
            ctx.font = 'bold 12px "Courier New",monospace';
            ctx.fillStyle = C.ai;
            ctx.textAlign = 'right';
            ctx.fillText('[OK]', startX + cardW - 10, cy + 20);
            ctx.textAlign = 'left';
        }
    }

    ctx.restore(); // end clip

    // Scrollbar
    const totalH = WORLDS.length * (cardH + cardGap);
    const visH = H - 100;
    if (totalH > visH) {
        const maxS = totalH - visH;
        const barH = Math.max(20, visH * (visH / totalH));
        const barY = 42 + (worldSelectScroll / maxS) * (visH - barH);
        ctx.fillStyle = 'rgba(0,255,200,.1)';
        roundRect(W - 4, barY, 3, barH, 2); ctx.fill();
    }

    drawTopBar(t);drawBackButton();
    drawScanlines();
}

function handleWorldSelectClick(p) {
    // Back button
    if (p.y >= H - 55) { state = 'menu'; worldSelectScroll = 0; return; }

    // Card clicks
    const cardW = Math.min(300, W - 24);
    const cardH = sp(130);
    const cardGap = sp(10);
    const startX = (W - cardW) / 2;
    const startY = 42;

    for (let i = 0; i < WORLDS.length; i++) {
        const cy = startY + i * (cardH + cardGap) - worldSelectScroll;
        if (p.x >= startX && p.x <= startX + cardW && p.y >= cy && p.y <= cy + cardH) {
            const unlocked = save.worldProgress[i] && save.worldProgress[i].unlocked;
            if (unlocked) {
                currentWorld = i;
                save.selectedWorld = i;
                writeSave();
                AudioEngine.menuClick();
                state = 'menu';
                worldSelectScroll = 0;
            }
            return;
        }
    }
}

function handleDevClick(p){
    // Check if clicked on an enemy row
    const allTypes=[
        {type:'melee',name:'Trojan.Crawler',cat:'Comuns'},{type:'ranged',name:'Spyware.Spore',cat:'Comuns'},
        {type:'tanker',name:'Bloatware.Tank',cat:'Comuns'},{type:'swarm',name:'Adware.Swarm',cat:'Comuns'},
        {type:'tele',name:'Glitch.Phase',cat:'Comuns'},{type:'splitter',name:'Worm.Fork',cat:'Comuns'},
        {type:'shield',name:'Crypto.Guard',cat:'Comuns'},{type:'healer',name:'Restore.Bak',cat:'Comuns'},
        {type:'bomber',name:'Payload.Boom',cat:'Comuns'},{type:'necro',name:'Necro.Spawn',cat:'Comuns'},
        {type:'sniper',name:'Longshot.Sys',cat:'Comuns'},{type:'parasite',name:'Hook.Leech',cat:'Comuns'},
        {type:'cloaker',name:'Stealth.Ghost',cat:'Comuns'},{type:'zapper',name:'Tesla.Surge',cat:'Comuns'},
        {type:'mortar',name:'Artillery.Lob',cat:'Comuns'},
        {type:'wanna',name:'WannaShade',cat:'Comuns'},{type:'zeus',name:'Zeus.Bit',cat:'Comuns'},
        {type:'crypter',name:'Crypter-Larva',cat:'Comuns'},{type:'trail',name:'Mirai.Trace',cat:'Comuns'},
        {type:'stux',name:'StuxFragment',cat:'Comuns'},{type:'emotet',name:'Emotet.Pulse',cat:'Comuns'},
        {type:'ryuk',name:'Ryuk.Spark',cat:'Comuns'},{type:'trick',name:'TrickShade',cat:'Comuns'},
        {type:'conficker',name:'Conficker.Node',cat:'Comuns'},{type:'darkcomet',name:'DarkComet',cat:'Comuns'},
        {type:'flamedot',name:'Flame.Dot',cat:'Comuns'},{type:'hydra',name:'Hydra.Packet',cat:'Comuns'},
        {type:'nullbyte',name:'NullByte',cat:'Comuns'},{type:'echo',name:'EchoBug',cat:'Comuns'},
        {type:'lagworm',name:'LagWorm',cat:'Comuns'},
        {type:'zeusabyss',name:'Zeus.Abyss',cat:'Elites'},{type:'reaper',name:'CryptoReaper',cat:'Elites'},
        {type:'fwwarden',name:'FW.Warden',cat:'Elites'},{type:'voidspawn',name:'VoidSpawner',cat:'Elites'},
        {type:'glitchph',name:'GlitchPhantom',cat:'Elites'},
        {type:'miniboss',name:'Mini-Boss',cat:'Bosses'},{type:'boss',name:'Boss',cat:'Bosses'},
    ];
    const rowH2=58;let y2=38-devScroll;let lastCat2='';
    for(const info of allTypes){
        if(info.cat!==lastCat2){lastCat2=info.cat;y2+=18;}
        if(p.y>=y2&&p.y<=y2+rowH2&&p.x>=8&&p.x<=W-8){
            devSelectedEnemy=info;AudioEngine.menuClick();return;
        }
        y2+=rowH2;
    }
    // Powerups
    y2+=28;
    for(const pu of POWERUP_DEFS){
        if(p.y>=y2&&p.y<=y2+36&&p.x>=8&&p.x<=W-8){
            devModal={kind:'powerup',data:pu};AudioEngine.menuClick();return;
        }
        y2+=36;
    }
    // Events
    y2+=28;
    for(const ev of GAME_EVENTS){
        if(p.y>=y2&&p.y<=y2+32&&p.x>=8&&p.x<=W-8){
            devModal={kind:'event',data:ev};AudioEngine.menuClick();return;
        }
        y2+=32;
    }
    // Worlds
    y2+=28;
    for(let wi=0;wi<WORLDS.length;wi++){
        if(p.y>=y2&&p.y<=y2+50&&p.x>=8&&p.x<=W-8){
            devModal={kind:'world',data:WORLDS[wi]};AudioEngine.menuClick();return;
        }
        y2+=50;
    }
}

function handleBestiaryTabClick(p){
    const tabW=(W-30)/3,tabH=26,tabY=34;
    if(p.y>=tabY&&p.y<=tabY+tabH){
        const tabs=['virus','powerups','events'];
        for(let i=0;i<3;i++){
            const tx=10+i*(tabW+5);
            if(p.x>=tx&&p.x<=tx+tabW){
                bestiaryTab=tabs[i];bestiaryScroll=0;puCatalogScroll=0;evCatalogScroll=0;
                AudioEngine.menuClick();return true;
            }
        }
    }
    return false;
}
function handleBestiaryClick(p){
    // Tab clicks first
    if(handleBestiaryTabClick(p))return;
    // Virus tab: enemy list
    if(bestiaryTab==='virus'){
        const allEnemies=[
            {type:'melee',name:'Trojan.Crawler'},{type:'ranged',name:'Spyware.Spore'},
            {type:'tanker',name:'Bloatware.Tank'},{type:'swarm',name:'Adware.Swarm'},
            {type:'tele',name:'Glitch.Phase'},{type:'splitter',name:'Worm.Fork'},
            {type:'shield',name:'Crypto.Guard'},{type:'healer',name:'Restore.Bak'},
            {type:'bomber',name:'Payload.Boom'},{type:'necro',name:'Necro.Spawn'},
            {type:'sniper',name:'Longshot.Sys'},{type:'parasite',name:'Hook.Leech'},
            {type:'cloaker',name:'Stealth.Ghost'},{type:'zapper',name:'Tesla.Surge'},
            {type:'mortar',name:'Artillery.Lob'},
            {type:'wanna',name:'WannaShade'},{type:'zeus',name:'Zeus.Bit'},
            {type:'crypter',name:'Crypter-Larva'},{type:'trail',name:'Mirai.Trace'},
            {type:'stux',name:'StuxFragment'},{type:'emotet',name:'Emotet.Pulse'},
            {type:'ryuk',name:'Ryuk.Spark'},{type:'trick',name:'TrickShade'},
            {type:'conficker',name:'Conficker.Node'},{type:'darkcomet',name:'DarkComet'},
            {type:'flamedot',name:'Flame.Dot'},{type:'hydra',name:'Hydra.Packet'},
            {type:'nullbyte',name:'NullByte'},{type:'echo',name:'EchoBug'},
            {type:'lagworm',name:'LagWorm'},
            {type:'zeusabyss',name:'Zeus.Abyss'},{type:'reaper',name:'CryptoReaper'},
            {type:'fwwarden',name:'FW.Warden'},{type:'voidspawn',name:'VoidSpawner'},
            {type:'glitchph',name:'GlitchPhantom'},
            {type:'miniboss',name:'Elite.Sentinel'},{type:'boss',name:'Root.Overlord'},
        ];
        allEnemies.sort((a,b)=>(save.killsByType[b.type]||0)-(save.killsByType[a.type]||0));
        const rowH2=52;let y2=82-bestiaryScroll;
        for(const info of allEnemies){
            if(p.y>=y2&&p.y<=y2+rowH2&&p.x>=8&&p.x<=W-8){
                bestiarySelected=info;AudioEngine.menuClick();return;
            }
            y2+=rowH2;
        }
    }
    // Powerups tab
    if(bestiaryTab==='powerups'){
        const puSorted=[...POWERUP_DEFS].sort((a,b)=>(save.powerupsPicked[b.id]||0)-(save.powerupsPicked[a.id]||0));
        const rowH=48;let y=82-puCatalogScroll;
        for(const pu of puSorted){
            if(p.y>=y&&p.y<=y+rowH&&p.x>=8&&p.x<=W-8){
                if((save.powerupsPicked[pu.id]||0)>0){
                    bestiarySelected={kind:'powerup',data:pu};AudioEngine.menuClick();return;
                }
            }
            y+=rowH;
        }
    }
    // Events tab
    if(bestiaryTab==='events'){
        const evSorted=[...GAME_EVENTS].sort((a,b)=>(save.eventsTriggered[b.id]||0)-(save.eventsTriggered[a.id]||0));
        const rowH=44;let y=82-evCatalogScroll;
        for(const ev of evSorted){
            if(p.y>=y&&p.y<=y+rowH&&p.x>=8&&p.x<=W-8){
                if((save.eventsTriggered[ev.id]||0)>0){
                    bestiarySelected={kind:'event',data:ev};AudioEngine.menuClick();return;
                }
            }
            y+=rowH;
        }
    }
}

function drawBestiary(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle=C.ai;
    ctx.fillText('CATALOGO',W/2,24);

    // === TABS ===
    const tabW=(W-30)/3,tabH=26,tabY=34;
    const tabs=[{id:'virus',label:'VIRUS'},{id:'powerups',label:'POWERUPS'},{id:'events',label:'EVENTOS'}];
    for(let i=0;i<tabs.length;i++){
        const tx=10+i*(tabW+5);const isAct=bestiaryTab===tabs[i].id;
        roundRect(tx,tabY,tabW,tabH,4);
        ctx.fillStyle=isAct?'rgba(0,255,200,0.12)':'rgba(255,255,255,0.03)';ctx.fill();
        ctx.strokeStyle=isAct?C.ai:'rgba(255,255,255,0.1)';ctx.lineWidth=isAct?1.5:1;
        roundRect(tx,tabY,tabW,tabH,4);ctx.stroke();
        if(isAct){ctx.fillStyle=C.ai;roundRect(tx+4,tabY+1,tabW-8,2,1);ctx.fill();}
        ctx.font='bold 10px "Courier New",monospace';
        ctx.fillStyle=isAct?C.textBright:C.textDim;ctx.textAlign='center';
        ctx.fillText(tabs[i].label,tx+tabW/2,tabY+16);
    }

    // === VIRUS TAB ===
    if(bestiaryTab==='virus'){
        const totalTypes=37;
        let discovered=0;for(const k in save.killsByType)if(save.killsByType[k]>0)discovered++;
        ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
        ctx.fillText(`${discovered}/${totalTypes} descobertos`,W/2,74);

        const allEnemies=[
            {type:'melee',name:'Trojan.Crawler'},{type:'ranged',name:'Spyware.Spore'},
            {type:'tanker',name:'Bloatware.Tank'},{type:'swarm',name:'Adware.Swarm'},
            {type:'tele',name:'Glitch.Phase'},{type:'splitter',name:'Worm.Fork'},
            {type:'shield',name:'Crypto.Guard'},{type:'healer',name:'Restore.Bak'},
            {type:'bomber',name:'Payload.Boom'},{type:'necro',name:'Necro.Spawn'},
            {type:'sniper',name:'Longshot.Sys'},{type:'parasite',name:'Hook.Leech'},
            {type:'cloaker',name:'Stealth.Ghost'},{type:'zapper',name:'Tesla.Surge'},
            {type:'mortar',name:'Artillery.Lob'},
            {type:'wanna',name:'WannaShade'},{type:'zeus',name:'Zeus.Bit'},
            {type:'crypter',name:'Crypter-Larva'},{type:'trail',name:'Mirai.Trace'},
            {type:'stux',name:'StuxFragment'},{type:'emotet',name:'Emotet.Pulse'},
            {type:'ryuk',name:'Ryuk.Spark'},{type:'trick',name:'TrickShade'},
            {type:'conficker',name:'Conficker.Node'},{type:'darkcomet',name:'DarkComet'},
            {type:'flamedot',name:'Flame.Dot'},{type:'hydra',name:'Hydra.Packet'},
            {type:'nullbyte',name:'NullByte'},{type:'echo',name:'EchoBug'},
            {type:'lagworm',name:'LagWorm'},
            {type:'zeusabyss',name:'Zeus.Abyss'},{type:'reaper',name:'CryptoReaper'},
            {type:'fwwarden',name:'FW.Warden'},{type:'voidspawn',name:'VoidSpawner'},
            {type:'glitchph',name:'GlitchPhantom'},
            {type:'miniboss',name:'Elite.Sentinel'},{type:'boss',name:'Root.Overlord'},
        ];

        allEnemies.sort((a,b)=>(save.killsByType[b.type]||0)-(save.killsByType[a.type]||0));
        ctx.save();ctx.beginPath();ctx.rect(0,78,W,H-136);ctx.clip();

        const rowH2=52;let y2=82-bestiaryScroll;
        for(const info of allEnemies){
            if(y2+rowH2<60||y2>H-55){y2+=rowH2;continue;}
            const kc=save.killsByType[info.type]||0;
            const unlocked=kc>0;
            const gc3=unlocked?(glowMap[info.type]||C.ai):'rgba(255,255,255,0.08)';

            ctx.fillStyle=unlocked?'rgba(255,255,255,0.02)':'rgba(255,255,255,0.01)';
            roundRect(8,y2,W-16,rowH2-4,5);ctx.fill();
            ctx.strokeStyle=unlocked?gc3+'25':'rgba(255,255,255,0.04)';ctx.lineWidth=1;
            roundRect(8,y2,W-16,rowH2-4,5);ctx.stroke();

            if(unlocked){
                drawDevEnemyPortrait(info.type,30,y2+rowH2/2-2,11,t);
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=gc3;ctx.textAlign='left';
                ctx.fillText(info.name,50,y2+16);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText(`Eliminados: ${kc}`,50,y2+32);
                const dc=save.deathsByType[info.type]||0;
                if(dc>0){ctx.fillStyle=C.danger;ctx.fillText(`Mortes: ${dc}`,50,y2+44);}
                ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,0.15)';ctx.font='bold 14px "Courier New",monospace';
                ctx.fillText('>',W-16,y2+rowH2/2+4);
            } else {
                ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.beginPath();ctx.arc(30,y2+rowH2/2-2,11,0,6.28);ctx.fill();
                ctx.font='bold 14px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.08)';ctx.textAlign='center';
                ctx.fillText('?',30,y2+rowH2/2+4);
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.1)';ctx.textAlign='left';
                ctx.fillText('???',50,y2+16);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.fillText('Elimine para desbloquear',50,y2+32);
            }
            ctx.textAlign='center';
            y2+=rowH2;
        }

        ctx.restore();

        // Scrollbar
        const totalH2=allEnemies.length*rowH2;const visH2=H-120;
        if(totalH2>visH2){const maxS2=Math.max(1,totalH2-visH2);const bH2=Math.max(20,visH2*(visH2/totalH2));
            const bY2=70+(bestiaryScroll/maxS2)*(visH2-bH2);
            ctx.fillStyle='rgba(0,255,200,.1)';roundRect(W-4,bY2,3,bH2,2);ctx.fill();}
    }

    // === POWERUPS TAB ===
    if(bestiaryTab==='powerups'){
        let puDisc=0;for(const pu of POWERUP_DEFS)if((save.powerupsPicked[pu.id]||0)>0)puDisc++;
        ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
        ctx.fillText(`${puDisc}/${POWERUP_DEFS.length} descobertos`,W/2,74);

        const puSorted=[...POWERUP_DEFS].sort((a,b)=>(save.powerupsPicked[b.id]||0)-(save.powerupsPicked[a.id]||0));
        ctx.save();ctx.beginPath();ctx.rect(0,78,W,H-136);ctx.clip();

        const rowH=48;let y=82-puCatalogScroll;
        for(const pu of puSorted){
            if(y+rowH<60||y>H-55){y+=rowH;continue;}
            const picked=save.powerupsPicked[pu.id]||0;
            const unlocked=picked>0;

            ctx.fillStyle=unlocked?'rgba(255,255,255,0.02)':'rgba(255,255,255,0.01)';
            roundRect(8,y,W-16,rowH-4,5);ctx.fill();
            ctx.strokeStyle=unlocked?(pu.color+'25'):'rgba(255,255,255,0.04)';ctx.lineWidth=1;
            roundRect(8,y,W-16,rowH-4,5);ctx.stroke();

            if(unlocked){
                drawPowerUpIcon(pu,28,y+rowH/2-2,20,t);
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=pu.color;ctx.textAlign='left';
                ctx.fillText(pu.name,48,y+15);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText(pu.desc,48,y+30);
                ctx.fillStyle='rgba(255,255,255,0.25)';
                ctx.fillText(`Escolhido: ${picked} vezes`,48,y+43);
                ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,0.15)';ctx.font='bold 14px "Courier New",monospace';
                ctx.fillText('>',W-16,y+rowH/2+4);
            } else {
                ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.beginPath();ctx.arc(28,y+rowH/2-2,10,0,6.28);ctx.fill();
                ctx.font='bold 14px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.08)';ctx.textAlign='center';
                ctx.fillText('?',28,y+rowH/2+4);
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.1)';ctx.textAlign='left';
                ctx.fillText('???',48,y+15);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.fillText('Escolha para desbloquear',48,y+30);
            }
            ctx.textAlign='center';
            y+=rowH;
        }

        ctx.restore();

        // Scrollbar
        const totalHP=POWERUP_DEFS.length*rowH;const visHP=H-120;
        if(totalHP>visHP){const maxSP=Math.max(1,totalHP-visHP);const bHP=Math.max(20,visHP*(visHP/totalHP));
            const bYP=70+(puCatalogScroll/maxSP)*(visHP-bHP);
            ctx.fillStyle='rgba(0,255,200,.1)';roundRect(W-4,bYP,3,bHP,2);ctx.fill();}
    }

    // === EVENTS TAB ===
    if(bestiaryTab==='events'){
        let evDisc=0;for(const ev of GAME_EVENTS)if((save.eventsTriggered[ev.id]||0)>0)evDisc++;
        ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
        ctx.fillText(`${evDisc}/${GAME_EVENTS.length} descobertos`,W/2,74);

        const evSorted=[...GAME_EVENTS].sort((a,b)=>(save.eventsTriggered[b.id]||0)-(save.eventsTriggered[a.id]||0));
        ctx.save();ctx.beginPath();ctx.rect(0,78,W,H-136);ctx.clip();

        const rowH=44;let y=82-evCatalogScroll;
        for(const ev of evSorted){
            if(y+rowH<60||y>H-55){y+=rowH;continue;}
            const triggered=save.eventsTriggered[ev.id]||0;
            const unlocked=triggered>0;

            ctx.fillStyle=unlocked?'rgba(255,255,255,0.02)':'rgba(255,255,255,0.01)';
            roundRect(8,y,W-16,rowH-4,5);ctx.fill();
            ctx.strokeStyle=unlocked?(ev.neg?'rgba(255,60,60,0.15)':'rgba(255,215,0,0.15)'):'rgba(255,255,255,0.04)';ctx.lineWidth=1;
            roundRect(8,y,W-16,rowH-4,5);ctx.stroke();

            if(unlocked){
                ctx.fillStyle=ev.neg?C.danger:'#ffd700';
                ctx.beginPath();ctx.arc(28,y+rowH/2-2,5,0,6.28);ctx.fill();
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=ev.neg?'#ff6666':'#ffdd66';ctx.textAlign='left';
                ctx.fillText(ev.name,48,y+14);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;
                ctx.fillText(ev.desc,48,y+28);
                ctx.fillStyle='rgba(255,255,255,0.25)';
                ctx.fillText(`Ativado: ${triggered} vezes`,48,y+40);
                ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,0.15)';ctx.font='bold 14px "Courier New",monospace';
                ctx.fillText('>',W-16,y+rowH/2+4);
            } else {
                ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.beginPath();ctx.arc(28,y+rowH/2-2,5,0,6.28);ctx.fill();
                ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.1)';ctx.textAlign='left';
                ctx.fillText('???',48,y+14);
                ctx.font='10px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.06)';
                ctx.fillText('Jogue para descobrir',48,y+28);
            }
            ctx.textAlign='center';
            y+=rowH;
        }

        ctx.restore();

        // Scrollbar
        const totalHE=GAME_EVENTS.length*rowH;const visHE=H-120;
        if(totalHE>visHE){const maxSE=Math.max(1,totalHE-visHE);const bHE=Math.max(20,visHE*(visHE/totalHE));
            const bYE=70+(evCatalogScroll/maxSE)*(visHE-bHE);
            ctx.fillStyle='rgba(0,255,200,.1)';roundRect(W-4,bYE,3,bHE,2);ctx.fill();}
    }

    // === DETAIL MODAL ===
    if(bestiarySelected){
        const bs=bestiarySelected;
        // Enemy modal (virus tab - has .type property)
        if(bs.type){
            const bkc=save.killsByType[bs.type]||0;
            if(bkc<=0){bestiarySelected=null;}
            else{
                ctx.fillStyle='rgba(0,0,0,0.88)';ctx.fillRect(0,0,W,H);
                const mw2=Math.min(300,W-30),mh2=340,mx2=W/2-mw2/2,my2=H/2-mh2/2;
                const gc4=glowMap[bs.type]||C.ai;
                roundRect(mx2,my2,mw2,mh2,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();
                ctx.strokeStyle=gc4+'60';ctx.lineWidth=2;roundRect(mx2,my2,mw2,mh2,10);ctx.stroke();
                drawCorners(mx2+4,my2+4,mw2-8,mh2-8,12,gc4+'40',1.5);

                const fakeE2=createEnemy(bs.type,0,0);
                fakeE2.phase=t*0.003;fakeE2.tentPhase=t*0.005;fakeE2.spawnAnim=0;fakeE2.flash=0;fakeE2.blinking=false;fakeE2.visible=true;fakeE2._noLabel=true;
                ctx.save();const pcx=W/2,pcy=my2+65;
                ctx.translate(pcx,pcy);ctx.scale(2,2);ctx.translate(-pcx,-pcy);
                fakeE2.x=pcx;fakeE2.y=pcy;drawEnemy(fakeE2,t,false);
                ctx.restore();

                ctx.textAlign='center';ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=gc4;
                ctx.fillText(bs.name,W/2,my2+125);
                const se2=createEnemy(bs.type,0,0);
                ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.textAlign='left';
                const sx3=mx2+20,sx4=mx2+mw2-20;let sy4=my2+150;
                for(const[l,v,c]of[['HP',se2.maxHp||se2.hp,C.danger],['VELOCIDADE',(se2.speed||0).toFixed(1),C.ai],['DANO',(se2.damage||0).toFixed(1),C.gold]]){
                    ctx.fillStyle=C.textDim;ctx.fillText(l,sx3,sy4);
                    ctx.textAlign='right';ctx.fillStyle=c;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
                    ctx.fillText(String(v),sx4,sy4);ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;sy4+=22;
                }
                sy4+=8;
                ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
                ctx.fillStyle=C.ai;ctx.fillText('Eliminados:',sx3,sy4);
                ctx.textAlign='right';ctx.fillText(String(bkc),sx4,sy4);ctx.textAlign='left';sy4+=22;
                const bdc=save.deathsByType[bs.type]||0;
                ctx.fillStyle=C.danger;ctx.fillText('Morreu pra ele:',sx3,sy4);
                ctx.textAlign='right';ctx.fillText(String(bdc),sx4,sy4);ctx.textAlign='left';sy4+=22;
                ctx.textAlign='center';ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
                ctx.fillText('Toque para fechar',W/2,my2+mh2-12);
            }
        }
        // Powerup modal
        if(bs.kind==='powerup'){
            const pu=bs.data;const picked=save.powerupsPicked[pu.id]||0;
            ctx.fillStyle='rgba(0,0,0,0.88)';ctx.fillRect(0,0,W,H);
            const mw=Math.min(280,W-30),mh=260,mx=W/2-mw/2,my=H/2-mh/2;
            roundRect(mx,my,mw,mh,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();
            ctx.strokeStyle=pu.color+'60';ctx.lineWidth=2;roundRect(mx,my,mw,mh,10);ctx.stroke();
            drawCorners(mx+4,my+4,mw-8,mh-8,12,pu.color+'40',1.5);

            drawPowerUpIcon(pu,W/2,my+55,40,t);

            ctx.textAlign='center';ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=pu.color;
            ctx.fillText(pu.name,W/2,my+95);
            ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText(pu.desc,W/2,my+115);

            const sx=mx+20,sx2=mx+mw-20;let sy=my+140;
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;
            ctx.fillStyle=C.textDim;ctx.fillText('NIVEL MAX',sx,sy);
            ctx.textAlign='right';ctx.fillStyle=pu.color;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(String(pu.max),sx2,sy);sy+=22;
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;
            ctx.fillStyle=C.textDim;ctx.fillText('ESCOLHIDO',sx,sy);
            ctx.textAlign='right';ctx.fillStyle=C.ai;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(`${picked} vezes`,sx2,sy);sy+=22;

            ctx.textAlign='center';ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText('Toque para fechar',W/2,my+mh-12);
        }
        // Event modal
        if(bs.kind==='event'){
            const ev=bs.data;const triggered=save.eventsTriggered[ev.id]||0;
            ctx.fillStyle='rgba(0,0,0,0.88)';ctx.fillRect(0,0,W,H);
            const mw=Math.min(280,W-30),mh=240,mx=W/2-mw/2,my=H/2-mh/2;
            const ecol=ev.neg?'#ff4444':'#ffd700';
            roundRect(mx,my,mw,mh,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();
            ctx.strokeStyle=ecol+'60';ctx.lineWidth=2;roundRect(mx,my,mw,mh,10);ctx.stroke();
            drawCorners(mx+4,my+4,mw-8,mh-8,12,ecol+'40',1.5);

            ctx.fillStyle=ecol;ctx.beginPath();ctx.arc(W/2,my+45,12,0,6.28);ctx.fill();
            ctx.font='bold 14px "Courier New",monospace';ctx.fillStyle='#000';ctx.textAlign='center';
            ctx.fillText(ev.neg?'!':'*',W/2,my+50);

            ctx.font=`bold ${fs(16)}px "Courier New",monospace`;ctx.fillStyle=ecol;
            ctx.fillText(ev.name,W/2,my+80);
            ctx.font=`${fs(11)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText(ev.desc,W/2,my+100);

            const sx=mx+20,sx2=mx+mw-20;let sy=my+125;
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;
            ctx.fillStyle=C.textDim;ctx.fillText('DURACAO',sx,sy);
            ctx.textAlign='right';ctx.fillStyle=ecol;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText((ev.dur/1000).toFixed(0)+'s',sx2,sy);sy+=22;
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;
            ctx.fillStyle=C.textDim;ctx.fillText('TIPO',sx,sy);
            ctx.textAlign='right';ctx.fillStyle=ecol;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(ev.neg?'NEGATIVO':'POSITIVO',sx2,sy);sy+=22;
            ctx.textAlign='left';ctx.font=`${fs(11)}px "Courier New",monospace`;
            ctx.fillStyle=C.textDim;ctx.fillText('ATIVADO',sx,sy);
            ctx.textAlign='right';ctx.fillStyle=C.ai;ctx.font=`bold ${fs(12)}px "Courier New",monospace`;
            ctx.fillText(`${triggered} vezes`,sx2,sy);sy+=22;

            ctx.textAlign='center';ctx.font=`${fs(10)}px "Courier New",monospace`;ctx.fillStyle=C.textDim;
            ctx.fillText('Toque para fechar',W/2,my+mh-12);
        }
    }

    drawTopBar(t);drawBackButton();drawScanlines();
}

// --- Settings Screen ---
function drawSettings(t){
    ctx.fillStyle=C.void;ctx.fillRect(0,0,W,H);
    ctx.textAlign='center';ctx.font='bold 18px "Courier New",monospace';ctx.fillStyle=C.textBright;
    ctx.fillText('CONFIGURACOES',W/2,28);

    const panW=Math.min(300,W-30),panX=W/2-panW/2,panY=50;
    const sliderW=panW-40,sliderX=panX+20;
    const sfxOn=AudioEngine.isEnabled();const musOn=!MusicMgr._disabled;
    let cy3=panY;

    // Audio header
    ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=C.textBright;ctx.textAlign='center';
    ctx.fillText('AUDIO',W/2,cy3+12);cy3+=25;

    // Efeitos toggle + slider
    const togW3=40,togH3=20;
    ctx.font='bold 11px "Courier New",monospace';ctx.textAlign='left';
    ctx.fillStyle=sfxOn?C.text:C.textDim;ctx.fillText('EFEITOS',sliderX,cy3+3);
    const togSfxX3=panX+panW-20-togW3;
    roundRect(togSfxX3,cy3-7,togW3,togH3,togH3/2);
    ctx.fillStyle=sfxOn?'rgba(255,170,68,0.25)':'rgba(255,255,255,0.06)';ctx.fill();
    ctx.strokeStyle=sfxOn?'#ffaa44':'rgba(255,255,255,0.15)';ctx.lineWidth=1;
    roundRect(togSfxX3,cy3-7,togW3,togH3,togH3/2);ctx.stroke();
    const sk3=sfxOn?togSfxX3+togW3-togH3/2-2:togSfxX3+togH3/2+2;
    ctx.beginPath();ctx.arc(sk3,cy3-7+togH3/2,togH3/2-3,0,6.28);
    ctx.fillStyle=sfxOn?'#ffaa44':'rgba(255,255,255,0.3)';ctx.fill();
    cy3+=20;
    if(sfxOn){drawVolumeSlider('',AudioEngine._getSfxVol(),sliderX,cy3,sliderW,8,'#ffaa44');cy3+=42;}
    else cy3+=10;

    // Musica toggle + slider
    ctx.font='bold 11px "Courier New",monospace';ctx.textAlign='left';
    ctx.fillStyle=musOn?C.text:C.textDim;ctx.fillText('MUSICA',sliderX,cy3+3);
    const togMusX3=panX+panW-20-togW3;
    roundRect(togMusX3,cy3-7,togW3,togH3,togH3/2);
    ctx.fillStyle=musOn?'rgba(68,136,255,0.25)':'rgba(255,255,255,0.06)';ctx.fill();
    ctx.strokeStyle=musOn?'#4488ff':'rgba(255,255,255,0.15)';ctx.lineWidth=1;
    roundRect(togMusX3,cy3-7,togW3,togH3,togH3/2);ctx.stroke();
    const mk3=musOn?togMusX3+togW3-togH3/2-2:togMusX3+togH3/2+2;
    ctx.beginPath();ctx.arc(mk3,cy3-7+togH3/2,togH3/2-3,0,6.28);
    ctx.fillStyle=musOn?'#4488ff':'rgba(255,255,255,0.3)';ctx.fill();
    cy3+=20;
    if(musOn){drawVolumeSlider('',MusicMgr.vol,sliderX,cy3,sliderW,8,'#4488ff');cy3+=42;}
    else cy3+=10;

    // Graphics quality
    cy3+=25;
    ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=C.textBright;ctx.textAlign='center';
    ctx.fillText('GRAFICOS',W/2,cy3+12);cy3+=30;
    const qBtnW=Math.floor((sliderW-8)/4);
    for(let qi=0;qi<4;qi++){
        const qx=sliderX+qi*(qBtnW+4);const isAct=gfxQuality===qi;
        roundRect(qx,cy3-8,qBtnW,22,4);
        ctx.fillStyle=isAct?GFX_COLORS[qi]+'25':'rgba(255,255,255,0.04)';ctx.fill();
        ctx.strokeStyle=isAct?GFX_COLORS[qi]:'rgba(255,255,255,0.1)';ctx.lineWidth=isAct?1.5:1;
        roundRect(qx,cy3-8,qBtnW,22,4);ctx.stroke();
        ctx.font='bold 10px "Courier New",monospace';ctx.textAlign='center';
        ctx.fillStyle=isAct?GFX_COLORS[qi]:C.textDim;
        ctx.fillText(GFX_LABELS[qi],qx+qBtnW/2,cy3+7);
    }
    cy3+=30;

    // Dev panel button
    cy3+=15;
    roundRect(W/2-55,cy3,110,24,4);
    ctx.fillStyle='rgba(255,255,255,0.03)';ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.08)';ctx.lineWidth=1;roundRect(W/2-55,cy3,110,24,4);ctx.stroke();
    ctx.font='bold 10px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
    ctx.fillText('PAINEL DEV',W/2,cy3+16);

    // Reset profile button (DEV only)
    cy3+=40;
    window._resetBtnY=cy3; // store for click handler
    roundRect(W/2-75,cy3,150,30,5);
    ctx.fillStyle='rgba(255,30,30,0.08)';ctx.fill();
    ctx.strokeStyle='rgba(255,50,50,0.3)';ctx.lineWidth=1;roundRect(W/2-75,cy3,150,30,5);ctx.stroke();
    ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=C.danger;ctx.textAlign='center';
    ctx.fillText('DEV: RESETAR PERFIL',W/2,cy3+20);

    // Reset confirm modal
    if(_showResetConfirm){
        ctx.fillStyle='rgba(0,0,0,0.9)';ctx.fillRect(0,0,W,H);
        const rw=Math.min(260,W-40),rh=160,rx=W/2-rw/2,ry=H/2-rh/2;
        roundRect(rx,ry,rw,rh,10);ctx.fillStyle='rgba(20,5,5,0.98)';ctx.fill();
        ctx.strokeStyle=C.danger;ctx.lineWidth=2;roundRect(rx,ry,rw,rh,10);ctx.stroke();
        drawCorners(rx+4,ry+4,rw-8,rh-8,10,C.danger,1.5);
        ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle=C.danger;ctx.textAlign='center';
        ctx.fillText('RESETAR TUDO?',W/2,ry+35);
        ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;
        ctx.fillText('Moedas, itens, progresso,',W/2,ry+58);
        ctx.fillText('skins e conquistas serao APAGADOS!',W/2,ry+72);
        const rbW=(rw-30)/2,rbH=30,rbY=ry+rh-rbH-16;
        // Cancel
        roundRect(rx+10,rbY,rbW,rbH,5);ctx.fillStyle='rgba(0,255,200,0.08)';ctx.fill();
        ctx.strokeStyle=C.ai;ctx.lineWidth=1.5;roundRect(rx+10,rbY,rbW,rbH,5);ctx.stroke();
        ctx.font='bold 11px "Courier New",monospace';ctx.fillStyle=C.ai;
        ctx.fillText('CANCELAR',rx+10+rbW/2,rbY+20);
        // Confirm
        roundRect(rx+rw/2+5,rbY,rbW,rbH,5);ctx.fillStyle='rgba(255,30,30,0.1)';ctx.fill();
        ctx.strokeStyle=C.danger;ctx.lineWidth=1.5;roundRect(rx+rw/2+5,rbY,rbW,rbH,5);ctx.stroke();
        ctx.fillStyle=C.danger;
        ctx.fillText('RESETAR',rx+rw/2+5+rbW/2,rbY+20);
    }

    // Version
    cy3+=50;
    ctx.font='10px "Courier New",monospace';ctx.fillStyle='rgba(255,255,255,0.12)';ctx.textAlign='center';
    ctx.fillText('Neural Purge v1.0',W/2,cy3);

    drawTopBar(t);drawBackButton();drawScanlines();
}

function handleSettingsClick(p){
    if(handleNavBarClick(p))return;

    const panW=Math.min(300,W-30),panX=W/2-panW/2,panY=50;
    const sliderW=panW-40,sliderX=panX+20;
    const sfxOn=AudioEngine.isEnabled();const musOn=!MusicMgr._disabled;
    const togW3=40,togH3=20;
    let cy3=panY+25;

    // SFX toggle
    const togSfxX3=panX+panW-20-togW3;
    if(p.x>=togSfxX3&&p.x<=togSfxX3+togW3&&p.y>=cy3-10&&p.y<=cy3+12){AudioEngine.toggle();AudioEngine.menuClick();return;}
    cy3+=20;
    if(sfxOn){
        if(p.y>=cy3-4&&p.y<=cy3+16){const v=clamp((p.x-sliderX)/sliderW,0,1);AudioEngine.setSfxVolume(v);return;}
        cy3+=42;
    } else cy3+=10;

    // Music toggle
    const togMusX3=panX+panW-20-togW3;
    if(p.x>=togMusX3&&p.x<=togMusX3+togW3&&p.y>=cy3-10&&p.y<=cy3+12){MusicMgr.toggle();AudioEngine.menuClick();return;}
    cy3+=20;
    if(musOn){
        if(p.y>=cy3-4&&p.y<=cy3+16){const v=clamp((p.x-sliderX)/sliderW,0,1);MusicMgr.setVol(v);return;}
        cy3+=42;
    } else cy3+=10;

    // Graphics quality buttons
    cy3+=25+30;
    const qBtnW2=Math.floor((sliderW-8)/4);
    if(p.y>=cy3-8&&p.y<=cy3+22){
        for(let qi=0;qi<4;qi++){
            const qx=sliderX+qi*(qBtnW2+4);
            if(p.x>=qx&&p.x<=qx+qBtnW2){setGfxQuality(qi);AudioEngine.menuClick();return;}
        }
    }

    // Dev panel access
    if(p.y>=cy3+40&&p.y<=cy3+62&&p.x>=W/2-60&&p.x<=W/2+60){
        state='devPanel';devScroll=0;_stateChangeTime=performance.now();AudioEngine.menuClick();return;
    }

    // Reset profile button (uses stored Y from draw)
    const rby=window._resetBtnY||999;
    if(p.y>=rby&&p.y<=rby+30&&p.x>=W/2-75&&p.x<=W/2+75){
        _showResetConfirm=true;AudioEngine.menuClick();return;
    }

    // Reset confirm modal
    if(_showResetConfirm){
        const rw=Math.min(260,W-40),rx=W/2-rw/2,ry=H/2-80;const rh2=160;
        const rbW=(rw-30)/2,rbH=30,rbY=ry+160-rbH-16;
        // Cancel
        if(p.x>=rx+10&&p.x<=rx+10+rbW&&p.y>=rbY&&p.y<=rbY+rbH){
            _showResetConfirm=false;AudioEngine.menuClick();return;
        }
        // Confirm reset
        if(p.x>=rx+rw/2+5&&p.x<=rx+rw/2+5+rbW&&p.y>=rbY&&p.y<=rbY+rbH){
            localStorage.removeItem(SAVE_KEY);localStorage.removeItem('np_gfx');
            loadSave();_showResetConfirm=false;
            state='menu';_stateChangeTime=performance.now();AudioEngine.menuClick();return;
        }
    }
}

// Top bar: coins (left) + settings gear (right) - used on all menu screens
function drawTopBar(t){
    // Coins with subtle glitch
    const gt=(Math.sin((t||0)*0.05)>0.96)?rF(-2,2):0;
    ctx.font=`bold ${fs(12)}px "Courier New",monospace`;ctx.fillStyle=C.coin;ctx.textAlign='left';
    ctx.fillText(`$ ${save.coins}`,sp(10)+gt,sp(18));
    // Glitch RGB split on coins (rare)
    if(Math.abs(gt)>0.5){
        ctx.globalAlpha=0.15;ctx.fillStyle='#ff4400';ctx.fillText(`$ ${save.coins}`,sp(10)+gt+2,sp(18));
        ctx.fillStyle='#0044ff';ctx.fillText(`$ ${save.coins}`,sp(10)+gt-2,sp(18));ctx.globalAlpha=1;
    }
    // Settings gear (right)
    const gearX=W-sp(34),gearY=sp(6),gearS=sp(22);
    ctx.fillStyle='rgba(255,255,255,0.05)';roundRect(gearX,gearY,gearS,gearS,4);ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,0.1)';ctx.lineWidth=1;roundRect(gearX,gearY,gearS,gearS,4);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=1.5;
    const gcx2=gearX+gearS/2,gcy2=gearY+gearS/2,gr2=gearS*0.28;
    ctx.beginPath();ctx.arc(gcx2,gcy2,gr2,0,6.28);ctx.stroke();
    for(let gi=0;gi<6;gi++){const ga=gi*1.047;
        ctx.beginPath();ctx.moveTo(gcx2+Math.cos(ga)*gr2,gcy2+Math.sin(ga)*gr2);
        ctx.lineTo(gcx2+Math.cos(ga)*(gr2+2.5),gcy2+Math.sin(ga)*(gr2+2.5));ctx.stroke();}
    ctx.textAlign='center';

    // === COIN SHOP MODAL ===
    if(showCoinShop){
        ctx.fillStyle='rgba(0,0,0,0.85)';ctx.fillRect(0,0,W,H);
        const mw=Math.min(280,W-30),mh=320,mx=W/2-mw/2,my=H/2-mh/2;
        roundRect(mx,my,mw,mh,10);ctx.fillStyle='rgba(8,10,18,0.98)';ctx.fill();
        ctx.strokeStyle=C.coin+'60';ctx.lineWidth=2;roundRect(mx,my,mw,mh,10);ctx.stroke();

        ctx.font='bold 16px "Courier New",monospace';ctx.fillStyle=C.coin;ctx.textAlign='center';
        ctx.fillText('PACOTES DE MOEDAS',W/2,my+28);

        const products=IAPSystem.getProducts();
        const pkgKeys=['coins_500','coins_1500','coins_5000','coins_15000','remove_ads','starter_pack'];
        let py=my+45;
        for(const key of pkgKeys){
            const pkg=products[key];
            if(!pkg)continue;
            roundRect(mx+10,py,mw-20,38,5);
            ctx.fillStyle='rgba(255,255,255,0.03)';ctx.fill();
            ctx.strokeStyle='rgba(255,215,0,0.15)';ctx.lineWidth=1;roundRect(mx+10,py,mw-20,38,5);ctx.stroke();
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.textBright;ctx.textAlign='left';
            ctx.fillText(pkg.name,mx+18,py+16);
            ctx.font='11px "Courier New",monospace';ctx.fillStyle=C.textDim;
            ctx.fillText(pkg.type==='consumable'?'+'+pkg.reward.coins+' moedas':pkg.name,mx+18,py+30);
            ctx.font='bold 12px "Courier New",monospace';ctx.fillStyle=C.coin;ctx.textAlign='right';
            ctx.fillText(pkg.price,mx+mw-18,py+22);
            py+=42;
        }

        ctx.font='10px "Courier New",monospace';ctx.fillStyle=C.textDim;ctx.textAlign='center';
        ctx.fillText('Toque fora para fechar',W/2,my+mh-12);
    }
}

// Coin area click detection (opens purchase modal)
function checkCoinClick(p){
    if(p.x<=sp(90)&&p.y<=sp(25)&&state!=='playing'&&state!=='gameover'&&state!=='powerup'&&state!=='paused'&&state!=='waveIntro'){
        showCoinShop=true;AudioEngine.menuClick();return true;
    }
    return false;
}

// Settings click detection (call from any screen's click handler)
function checkSettingsClick(p){
    const gearX=W-sp(34),gearY=sp(6),gearS=sp(22);
    if(p.x>=gearX&&p.x<=gearX+gearS&&p.y>=gearY&&p.y<=gearY+gearS){
        state='settings';AudioEngine.menuClick();return true;
    }
    return false;
}

// Global navigation bar (replaces drawBackButton on all sub-screens)
const NAV_TABS=[
    {id:'shop',label:'LOJA',icon:'[$]'},
    {id:'inventory',label:'INVENT',icon:'[C]'},
    {id:'menu',label:'HOME',icon:'[H]'},
    {id:'profile',label:'PERFIL',icon:'[@]'},
    {id:'bestiary',label:'VIRUS',icon:'[V]'},
];

function drawNavBar(t){
    const barH=sp(52),barY=H-barH;
    // Bar background
    ctx.fillStyle='rgba(4,4,12,0.92)';ctx.fillRect(0,barY,W,barH);
    ctx.strokeStyle='rgba(0,255,200,0.08)';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(0,barY);ctx.lineTo(W,barY);ctx.stroke();

    const tabW=Math.floor(W/NAV_TABS.length);
    const pulse=Math.sin((t||0)*0.004)*0.5+0.5;

    for(let i=0;i<NAV_TABS.length;i++){
        const tab=NAV_TABS[i];const tx=i*tabW;
        const isActive=state===tab.id||(state==='menu'&&tab.id==='menu')||(state==='settings'&&tab.id==='menu')||(state==='worldSelect'&&tab.id==='menu')||(state==='achievements'&&tab.id==='profile')||(state==='devPanel'&&tab.id==='profile');

        if(isActive){
            // Active tab: colored background with glow
            ctx.fillStyle=`rgba(0,255,200,${0.06+pulse*0.04})`;
            ctx.fillRect(tx+2,barY+2,tabW-4,barH-4);
            // Top accent bar
            ctx.fillStyle=C.ai;ctx.fillRect(tx+4,barY,tabW-8,2);
        }

        // Icon
        ctx.font=`bold ${fs(11)}px "Courier New",monospace`;
        ctx.fillStyle=isActive?C.ai:'rgba(255,255,255,0.2)';
        ctx.textAlign='center';
        ctx.fillText(tab.icon,tx+tabW/2,barY+sp(20));
        // Label
        ctx.font=`bold ${fs(7)}px "Courier New",monospace`;
        ctx.fillStyle=isActive?C.textBright:'rgba(255,255,255,0.15)';
        ctx.fillText(tab.label,tx+tabW/2,barY+sp(34));
    }

}

function handleNavBarClick(p){
    const barH=sp(52),barY=H-barH;
    if(p.y<barY)return false;
    const tabW=Math.floor(W/NAV_TABS.length);
    for(let i=0;i<NAV_TABS.length;i++){
        const tx=i*tabW;
        if(p.x>=tx&&p.x<=tx+tabW){
            const target=NAV_TABS[i].id;
            if(target==='menu'){state='menu';}
            else{state=target;}
            _stateChangeTime=performance.now();
            invSelected=null;invScroll=0;shopScroll=0;achieveScroll=0;bestiaryScroll=0;
            AudioEngine.menuClick();return true;
        }
    }
    return false;
}

// Legacy compat — screens that call drawBackButton now get the nav bar
function drawBackButton(){drawNavBar(_frameTime||performance.now());}

function wrapText(text,x,y,maxW,lh){const words=text.split(' ');let line='';
    for(let i=0;i<words.length;i++){const test=line+words[i]+' ';
        if(ctx.measureText(test).width>maxW&&i>0){ctx.fillText(line.trim(),x,y);line=words[i]+' ';y+=lh;}else line=test;}
    ctx.fillText(line.trim(),x,y);}

function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
    ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
