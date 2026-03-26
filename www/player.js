// ============================================================
// NEURAL PURGE - player.js
// Renderizacao do player, disparo, projeteis
// ============================================================

// === SHOOTING ===
function shoot(){
    const now=performance.now();
    const eqS=_frameEqS||getEquipStats();
    const ssdFx=eqS.fx&&eqS.fx.ssd;
    const ssdMult=(ssdFx&&ssdFx.type==='overclock'&&player._ssdNoCdActive>0)?0.1:(ssdFx&&ssdFx.type==='chain'&&player._ssdChainActive>0)?0.2:1;
    const atkMult=1-upgrades.attackSpeed*0.07-getPermVal('pAtkSpd')-(eqS.atkSpeed||0);
    const cd=ATTACK_CD*Math.max(0.2,atkMult)*ssdMult;
    const voltMult=upgrades.voltStream?0.3:1;
    const hasBuff = activeBuffs.some(b=>b.id==='atkUp');
    if(now-lastAtkTime<cd*voltMult*(hasBuff?0.5:1)*(activeEvent&&activeEvent.id==='overcharge'?0.5:1))return;
    lastAtkTime=now;
    // Packet Loss - 30% chance to miss
    if(activeEvent&&activeEvent.id==='packet_loss'&&Math.random()<0.3)return;
    // Overheat Failure - shooting costs HP
    if(activeEvent&&activeEvent.id==='overheat_fail'){player.hp=Math.max(1,player.hp-2);}

    const baseDmg=PROJ_DAMAGE*(1+getPermVal('pDmg'))+(eqS.damage||0);
    const dmg=baseDmg+upgrades.damage*0.3;
    let finalDmg = dmg * (activeBuffs.some(b=>b.id==='dmgUp')?2:1) * (activeEvent&&activeEvent.id==='overcharge'?1.5:1);
    if(upgrades.voltStream){finalDmg*=0.5;}
    if(upgrades.sysOverclockMax){finalDmg*=2;}
    // Forbidden Exec - +100% damage
    if(activeEvent&&activeEvent.id==='forbidden_exec'){finalDmg*=2;}
    const dirs=[];

    let nearest=null,nd=Infinity;
    for(const e of enemies){const d=dist(player.x,player.y,e.x,e.y);if(d<nd&&d<PERCEPTION_RADIUS){nd=d;nearest=e;}}
    let aim=nearest?norm(nearest.x-player.x,nearest.y-player.y):{...player.facing};
    // Chaos Vector - random spread + damage boost
    if(upgrades.chaosVector>0){
        const spread=upgrades.chaosVector*0.15;
        aim={x:aim.x+((Math.random()-.5)*spread),y:aim.y+((Math.random()-.5)*spread)};
        const ln=Math.hypot(aim.x,aim.y);if(ln>0){aim.x/=ln;aim.y/=ln;}
    }
    // Sys Overclock Max - chaotic spread
    if(upgrades.sysOverclockMax){
        aim={x:aim.x+((Math.random()-.5)*0.2),y:aim.y+((Math.random()-.5)*0.2)};
        const ln=Math.hypot(aim.x,aim.y);if(ln>0){aim.x/=ln;aim.y/=ln;}
    }
    player.facing=aim;
    dirs.push(aim);
    const ba=Math.atan2(aim.y,aim.x);
    // CPU attack type
    const cpuFx=eqS.fx&&eqS.fx.cpu;
    if(cpuFx){
        if(cpuFx.type==='double'){
            dirs.length=0;dirs.push({x:aim.x,y:aim.y});
            dirs.push({x:aim.x,y:aim.y});
        }else if(cpuFx.type==='burst'){
            echoQueue.push({timer:80,dir:{...aim},dmg:finalDmg*0.9,color:(_frameSkin||getSkin()).projColor,pierce:upgrades.pierce});
            echoQueue.push({timer:160,dir:{...aim},dmg:finalDmg*0.8,color:(_frameSkin||getSkin()).projColor,pierce:upgrades.pierce});
        }else if(cpuFx.type==='spread'){
            dirs.length=0;
            for(let si=-1;si<=1;si++){
                const sa=ba+si*0.3;
                dirs.push({x:Math.cos(sa),y:Math.sin(sa)});
            }
        }
    }
    // SSD burst5
    if(ssdFx&&ssdFx.type==='burst5'){player._ssdBurst=(player._ssdBurst||0)+1;
        if(player._ssdBurst>=5){player._ssdBurst=0;
            echoQueue.push({timer:50,dir:{...aim},dmg:finalDmg,color:(_frameSkin||getSkin()).projColor,pierce:upgrades.pierce});}}
    // Multishot: +1 projectile per level (spread evenly)
    if(upgrades.multishot>=1){const sp=0.18;for(let ms=1;ms<=upgrades.multishot;ms++){
        const ang=sp*Math.ceil(ms/2)*(ms%2===1?1:-1);
        dirs.push({x:Math.cos(ba+ang),y:Math.sin(ba+ang)});}}
    if(upgrades.diagonal){dirs.push({x:Math.cos(ba+.785),y:Math.sin(ba+.785)});dirs.push({x:Math.cos(ba-.785),y:Math.sin(ba-.785)});}
    if(upgrades.rear)dirs.push({x:-aim.x,y:-aim.y});

    const skin=_frameSkin||getSkin();
    const gpuType=(eqS.fx&&eqS.fx.gpu)?eqS.fx.gpu.type:'arrow';
    const gpuPierce=(gpuType==='lightning')?1:0;
    // Desync Field - random velocity jitter
    const desync=activeEvent&&activeEvent.id==='desync_field';
    const cpuDouble=cpuFx&&cpuFx.type==='double';
    for(let di=0;di<dirs.length;di++){
        const d=dirs[di];
        const offX=cpuDouble?(di===0?-aim.y*4:aim.y*4):0;
        const offY=cpuDouble?(di===0?aim.x*4:-aim.x*4):0;
        const dvx=desync?d.x*PROJ_SPEED*(0.5+Math.random()):d.x*PROJ_SPEED;
        const dvy=desync?d.y*PROJ_SPEED*(0.5+Math.random()):d.y*PROJ_SPEED;
        projectiles.push({x:player.x+d.x*10+offX,y:player.y+d.y*10+offY,vx:dvx,vy:dvy,
            dmg:finalDmg,radius:PROJ_RADIUS,pierce:upgrades.pierce+gpuPierce,hit:new Set(),trail:[],life:120,color:skin.projColor,gpuType:gpuType});
    }
    // Echo Shot - queue delayed repeat (processed safely in update loop)
    if(upgrades.echoShot>0){
        echoQueue.push({timer:500,dir:{...dirs[0]},dmg:finalDmg*0.5*upgrades.echoShot,color:skin.projColor,pierce:upgrades.pierce});
    }
    spawnRing(player.x+aim.x*20,player.y+aim.y*20,skin.projColor,5,2,8);
    player.charge=1;
    AudioEngine.shoot();
}

function drawPlayer_game(t){
    const p=player;if(p.invincible>0&&((p.invincible/70|0)%2===0))return;
    const skin=getSkin();const r=p.radius;

    // MINIMO: colored rectangle
    if(gfxQuality===0){
        ctx.fillStyle=skin.color;ctx.fillRect(p.x-r,p.y-r,r*2,r*2);
        ctx.fillStyle='#fff';ctx.fillRect(p.x+p.facing.x*4-2,p.y+p.facing.y*4-2,4,4);
        return;
    }
    // BAIXO: simple hex + eye, no effects
    if(gfxQuality===1){
        ctx.fillStyle=skin.color;ctx.strokeStyle=skin.color+'88';ctx.lineWidth=2;
        ctx.beginPath();for(let i=0;i<6;i++){const a=1.047*i-.524;const px2=p.x+Math.cos(a)*r,py2=p.y+Math.sin(a)*r;
            i===0?ctx.moveTo(px2,py2):ctx.lineTo(px2,py2);}ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.x+p.facing.x*5,p.y+p.facing.y*5,3,0,6.28);ctx.fill();
        return;
    }

    const pulse=.8+Math.sin(p.pulse)*.2;const eq=save.equipped;

    // Perception radius
    if(gfxQuality>=1){
        ctx.strokeStyle='rgba(0,255,200,0.04)';ctx.lineWidth=1;ctx.setLineDash([8,12]);
        ctx.beginPath();ctx.arc(p.x,p.y,PERCEPTION_RADIUS,0,6.28);ctx.stroke();ctx.setLineDash([]);
    }

    // Trail — cooler equipped makes trail wider/brighter
    const hasCooler=!!eq.cooler;
    if(p.trailX.length>1)for(let i=0;i<p.trailX.length;i++){
        const ta=(i/p.trailX.length)*(hasCooler?.25:.15);
        ctx.fillStyle=hasCooler?rgba(68,255,221,ta):rgba(0,255,208,ta);
        ctx.beginPath();ctx.arc(p.trailX[i],p.trailY[i],r*(i/p.trailX.length)*(hasCooler?.7:.5),0,6.28);ctx.fill();}

    // Glow — psu makes glow bigger and golden-tinted
    const hasPsu=!!eq.psu;
    if(gfxQuality>0){
    const glowR=r*(hasPsu?3.2:2.5);
    const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,glowR);
    if(hasPsu){glow.addColorStop(0,'rgba(255,230,100,0.12)');glow.addColorStop(.5,skin.color+'15');glow.addColorStop(1,'transparent');}
    else{glow.addColorStop(0,skin.color+'20');glow.addColorStop(1,'transparent');}
    ctx.fillStyle=glow;ctx.fillRect(p.x-glowR-2,p.y-glowR-2,glowR*2+4,glowR*2+4);
    }

    // RAM equipped — extra data particles orbiting
    const hasRam=!!eq.ram;
    if(hasRam){
        const ramRarity=RARITIES.indexOf(eq.ram.rarity);const particleN=3+ramRarity;
        for(let i=0;i<particleN;i++){
            const a=t*0.002+i*(6.28/particleN);const orR=r+14+Math.sin(t*0.003+i)*3;
            ctx.fillStyle=rgba(68,170,255,.3+ramRarity*.1);
            ctx.fillRect(p.x+Math.cos(a)*orR-1,p.y+Math.sin(a)*orR-1,2,2);
        }
    }

    // Orbits — more if gpu equipped
    const hasGpu=!!eq.gpu;
    if(gfxQuality>0){
    ctx.strokeStyle=skin.color+(hasGpu?'35':'20');ctx.lineWidth=hasGpu?1.5:1.2;
    ctx.beginPath();ctx.ellipse(p.x,p.y,r+10,r+5,p.orbit,0,6.28);ctx.stroke();
    ctx.beginPath();ctx.ellipse(p.x,p.y,r+6,r+12,-p.orbit*.7,0,6.28);ctx.stroke();
    if(hasGpu){// extra orbit ring
        const gpuRarity=RARITIES.indexOf(eq.gpu.rarity);
        ctx.strokeStyle=SLOT_ICON_COLORS.gpu+(gpuRarity>2?'40':'25');
        ctx.beginPath();ctx.ellipse(p.x,p.y,r+15,r+8,p.orbit*1.3+1,0,6.28);ctx.stroke();
    }
    const orbitCount=hasGpu?6:4;
    for(let i=0;i<orbitCount;i++){const a=p.orbit*2.5+i*(6.28/orbitCount);ctx.fillStyle=skin.color;ctx.shadowColor=skin.glow;ctx.shadowBlur=6;
        ctx.fillRect(p.x+Math.cos(a)*(r+8)-1.5,p.y+Math.sin(a)*(r+8)-1.5,3,3);}ctx.shadowBlur=0;
    }

    // Firewall equipped — hex shield outline under body
    const hasFw=!!eq.firewall;
    if(hasFw){
        const fwRarity=RARITIES.indexOf(eq.firewall.rarity);
        const shieldR=r+5+fwRarity;
        ctx.strokeStyle=rgba(68,136,255,.15+fwRarity*.06);ctx.lineWidth=1.5;
        ctx.setLineDash([4,4]);ctx.lineDashOffset=-t*0.03;
        ctx.beginPath();for(let i=0;i<6;i++){const a=1.047*i-.524;const hx=p.x+Math.cos(a)*shieldR,hy=p.y+Math.sin(a)*shieldR;
            i===0?ctx.moveTo(hx,hy):ctx.lineTo(hx,hy);}ctx.closePath();ctx.stroke();
        ctx.setLineDash([]);
    }

    // Body shape per skin (matches shop preview)
    ctx.fillStyle=skin.color;ctx.strokeStyle=skin.color+'88';ctx.lineWidth=2.5;
    ctx.shadowColor=skin.glow;ctx.shadowBlur=gfxQuality>0?18*pulse:0;
    const skinBody=skin.effect||'none';
    if(skinBody==='void'){
        // Dark orb with void center
        ctx.beginPath();ctx.arc(p.x,p.y,r*0.85,0,6.28);ctx.fill();ctx.stroke();
        ctx.fillStyle='rgba(0,0,0,0.4)';ctx.shadowBlur=0;ctx.beginPath();ctx.arc(p.x,p.y,r*0.35,0,6.28);ctx.fill();
    }else if(skinBody==='solar'){
        // Sun with flame corona
        ctx.beginPath();ctx.arc(p.x,p.y,r*0.75,0,6.28);ctx.fill();ctx.stroke();
        ctx.fillStyle='#fff';ctx.globalAlpha=0.25;ctx.shadowBlur=0;
        ctx.beginPath();ctx.arc(p.x-r*0.15,p.y-r*0.15,r*0.22,0,6.28);ctx.fill();ctx.globalAlpha=1;
        for(let fi=0;fi<8;fi++){const fa=p.orbit*2+fi*0.785;
            const fl=r*(0.85+Math.sin(p.pulse+fi)*0.12);
            ctx.fillStyle=skin.color+'40';ctx.beginPath();
            ctx.moveTo(p.x+Math.cos(fa)*r*0.65,p.y+Math.sin(fa)*r*0.65);
            ctx.lineTo(p.x+Math.cos(fa-0.12)*fl,p.y+Math.sin(fa-0.12)*fl);
            ctx.lineTo(p.x+Math.cos(fa+0.12)*fl,p.y+Math.sin(fa+0.12)*fl);ctx.fill();}
    }else if(skinBody==='blood'){
        // Organic irregular blob with dripping silhouette
        ctx.beginPath();for(let bi=0;bi<10;bi++){const ba=6.283*bi/10;
            const br2=bi>5?r*(0.7+Math.sin(p.pulse+bi)*0.12):r*0.88;
            const bx2=p.x+Math.cos(ba)*br2,by2=p.y+Math.sin(ba)*br2;
            bi===0?ctx.moveTo(bx2,by2):ctx.lineTo(bx2,by2);}ctx.closePath();ctx.fill();ctx.stroke();
    }else if(skinBody==='matrix'){
        // Digital cube
        const half=r*0.78;
        ctx.fillRect(p.x-half,p.y-half,half*2,half*2);ctx.strokeRect(p.x-half,p.y-half,half*2,half*2);
        ctx.strokeStyle=skin.color+'20';ctx.lineWidth=0.5;ctx.shadowBlur=0;
        ctx.beginPath();ctx.moveTo(p.x-half,p.y);ctx.lineTo(p.x+half,p.y);ctx.stroke();
        ctx.beginPath();ctx.moveTo(p.x,p.y-half);ctx.lineTo(p.x,p.y+half);ctx.stroke();
    }else if(skinBody==='ice'){
        // Crystal star (6-point)
        ctx.beginPath();for(let ii=0;ii<12;ii++){const ia=6.283*ii/12-.524;
            const sr2=ii%2===0?r:r*0.5;
            const ix2=p.x+Math.cos(ia)*sr2,iy2=p.y+Math.sin(ia)*sr2;
            ii===0?ctx.moveTo(ix2,iy2):ctx.lineTo(ix2,iy2);}ctx.closePath();ctx.fill();ctx.stroke();
    }else if(skinBody==='neon'){
        // Outlined neon hex (thin fill, strong stroke)
        ctx.fillStyle=skin.color+'15';ctx.lineWidth=3;ctx.strokeStyle=skin.color;
        ctx.beginPath();for(let ni=0;ni<6;ni++){const na=1.047*ni-.524;const nx=p.x+Math.cos(na)*r,ny=p.y+Math.sin(na)*r;
            ni===0?ctx.moveTo(nx,ny):ctx.lineTo(nx,ny);}ctx.closePath();ctx.fill();ctx.stroke();
        ctx.fillStyle=skin.color+'10';ctx.shadowBlur=0;
        ctx.beginPath();for(let ni=0;ni<6;ni++){const na=1.047*ni-.524;
            const nx=p.x+Math.cos(na)*r*0.5,ny=p.y+Math.sin(na)*r*0.5;
            ni===0?ctx.moveTo(nx,ny):ctx.lineTo(nx,ny);}ctx.closePath();ctx.fill();
    }else{
        // Default & quantum: hexagon
        ctx.beginPath();for(let i=0;i<6;i++){const a=1.047*i-.524;const px2=p.x+Math.cos(a)*r,py2=p.y+Math.sin(a)*r;
            i===0?ctx.moveTo(px2,py2):ctx.lineTo(px2,py2);}ctx.closePath();ctx.fill();ctx.stroke();
    }
    ctx.shadowBlur=0;

    // Inner hex lines + CPU traces (hex-based skins only)
    const ir=r*.55;
    const isHexSkin=skinBody==='none'||skinBody==='quantum';
    if(isHexSkin){
        ctx.strokeStyle=skin.color+'30';ctx.lineWidth=1;
        ctx.beginPath();for(let i=0;i<6;i++){const a=1.047*i-.524;ctx.moveTo(p.x,p.y);ctx.lineTo(p.x+Math.cos(a)*ir,p.y+Math.sin(a)*ir);}ctx.stroke();
    }

    // CPU equipped — circuit traces (hex skins)
    const hasCpu=!!eq.cpu;
    if(hasCpu&&isHexSkin){
        const cpuRarity=RARITIES.indexOf(eq.cpu.rarity);
        ctx.strokeStyle=rgba(255,68,68,.15+cpuRarity*.08);ctx.lineWidth=1;
        for(let i=0;i<3+cpuRarity;i++){
            const a1=Math.PI*2/6*i+.5;const a2=a1+1.05;
            const x1=p.x+Math.cos(a1)*ir*.6,y1=p.y+Math.sin(a1)*ir*.6;
            const x2=p.x+Math.cos(a2)*ir*.9,y2=p.y+Math.sin(a2)*ir*.9;
            ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
            ctx.fillStyle=rgba(255,68,68,.3+cpuRarity*.1);
            ctx.fillRect(x2-1,y2-1,2,2);
        }
    }

    // SSD equipped — pulsing energy ring
    const hasSsd=!!eq.ssd;
    if(hasSsd){
        const ssdRarity=RARITIES.indexOf(eq.ssd.rarity);
        const ssdPulse=Math.sin(t*0.008)*.5+.5;
        ctx.strokeStyle=rgba(255,170,68,.1+ssdPulse*(.1+ssdRarity*.04));
        ctx.lineWidth=1;
        ctx.beginPath();ctx.arc(p.x,p.y,r-3,t*0.01%(6.28),t*0.01%(6.28)+3.14);ctx.stroke();
    }

    // Orbit shield orbs
    if(upgrades.orbitShield>0){
        for(let oi=0;oi<upgrades.orbitShield;oi++){
            const oa=p.orbit*3+oi*(6.28/upgrades.orbitShield);
            const ox=Math.cos(oa)*65,oy=Math.sin(oa)*65;
            ctx.fillStyle='#4488ff';ctx.shadowColor='#4488ff';ctx.shadowBlur=gfxQuality>0?10:0;
            ctx.beginPath();ctx.arc(p.x+ox,p.y+oy,6,0,6.28);ctx.fill();
            ctx.fillStyle='rgba(255,255,255,0.4)';
            ctx.beginPath();ctx.arc(p.x+ox,p.y+oy,3,0,6.28);ctx.fill();
            ctx.shadowBlur=0;
        }
    }

    // === SKIN EFFECTS ===
    const skinFx=skin.effect||'none';
    if(skinFx==='quantum'){
        // Double quantum orbits with phase-shifted particles
        ctx.strokeStyle=skin.color+'30';ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(p.x,p.y,r+16,r+6,p.orbit*1.5,0,6.28);ctx.stroke();
        ctx.beginPath();ctx.ellipse(p.x,p.y,r+6,r+16,-p.orbit*1.2,0,6.28);ctx.stroke();
        for(let qi=0;qi<6;qi++){const qa=p.orbit*3+qi*1.047;
            ctx.fillStyle=skin.color+'60';ctx.beginPath();ctx.arc(p.x+Math.cos(qa)*(r+11),p.y+Math.sin(qa)*(r+11),2,0,6.28);ctx.fill();}
    }
    if(skinFx==='void'){
        // Dark pulsing aura with void particles drifting outward
        if(gfxQuality>0){
        const vp=Math.sin(t*0.003)*0.3+0.5;
        const vgr=ctx.createRadialGradient(p.x,p.y,r,p.x,p.y,r+20);
        vgr.addColorStop(0,skin.color+Math.round(vp*30).toString(16).padStart(2,'0'));
        vgr.addColorStop(1,'transparent');
        ctx.fillStyle=vgr;ctx.fillRect(p.x-r-22,p.y-r-22,(r+22)*2,(r+22)*2);
        }
        for(let vi=0;vi<4;vi++){const va=t*0.001+vi*1.57;const vr=r+8+Math.sin(t*0.002+vi)*6;
            ctx.fillStyle=skin.glow+'25';ctx.fillRect(p.x+Math.cos(va)*vr-1.5,p.y+Math.sin(va)*vr-1.5,3,3);}
    }
    if(skinFx==='solar'){
        // Orbiting flame particles with trailing glow
        for(let si=0;si<5;si++){
            const sa2=t*0.003+si*1.257;const sr=r+10+Math.sin(t*0.005+si)*4;
            const sx2=p.x+Math.cos(sa2)*sr,sy2=p.y+Math.sin(sa2)*sr;
            ctx.fillStyle='#ffcc00';ctx.shadowColor='#ff8800';ctx.shadowBlur=gfxQuality>0?8:0;
            ctx.beginPath();ctx.arc(sx2,sy2,2.5+Math.sin(t*0.008+si)*1,0,6.28);ctx.fill();
            // Flame trail
            ctx.fillStyle='#ff880040';
            ctx.beginPath();ctx.arc(sx2-Math.cos(sa2)*4,sy2-Math.sin(sa2)*4,1.5,0,6.28);ctx.fill();
        }ctx.shadowBlur=0;
    }
    if(skinFx==='blood'){
        // Dripping blood trail particles
        if(p.trailX.length>2){
            for(let bi=0;bi<p.trailX.length;bi+=2){
                ctx.fillStyle=`rgba(255,50,70,${(bi/p.trailX.length)*0.25})`;
                ctx.beginPath();ctx.arc(p.trailX[bi],p.trailY[bi]+Math.random()*4,1+Math.random()*2,0,6.28);ctx.fill();
            }
        }
        // Blood splatter ring
        ctx.strokeStyle='rgba(255,50,70,0.15)';ctx.lineWidth=1;
        ctx.setLineDash([2,4]);ctx.beginPath();ctx.arc(p.x,p.y,r+12,0,6.28);ctx.stroke();ctx.setLineDash([]);
    }
    if(skinFx==='matrix'){
        // Falling code characters around player
        ctx.font='8px "Courier New",monospace';ctx.fillStyle='#00ff0040';
        for(let mi=0;mi<6;mi++){
            const mx2=p.x-15+mi*6;const my2=p.y-r-10+((t*0.05+mi*17)%40);
            ctx.fillText(String.fromCharCode(48+((t*0.01+mi*7)|0)%42),mx2,my2);
        }
    }
    if(skinFx==='ice'){
        // Orbiting ice crystals (diamond shapes)
        for(let ii=0;ii<4;ii++){
            const ia=t*0.002+ii*1.57;const ir2=r+12+Math.sin(t*0.003+ii)*3;
            const ix2=p.x+Math.cos(ia)*ir2,iy2=p.y+Math.sin(ia)*ir2;
            ctx.fillStyle=skin.color+'80';ctx.save();ctx.translate(ix2,iy2);ctx.rotate(ia*2);
            ctx.beginPath();ctx.moveTo(0,-3);ctx.lineTo(2,0);ctx.lineTo(0,3);ctx.lineTo(-2,0);ctx.closePath();ctx.fill();
            ctx.restore();
        }
        // Frost aura
        ctx.strokeStyle='rgba(136,221,255,0.12)';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(p.x,p.y,r+8,t*0.002,t*0.002+4);ctx.stroke();
    }
    if(skinFx==='neon'){
        // Afterimage echo (delayed ghost copies)
        if(p.trailX.length>6){
            for(let ni=0;ni<2;ni++){
                const idx=Math.max(0,p.trailX.length-4-ni*3);
                ctx.globalAlpha=0.12-ni*0.04;ctx.fillStyle=skin.color;
                ctx.beginPath();for(let h=0;h<6;h++){const a=1.047*h-.524;
                    ctx.lineTo(p.trailX[idx]+Math.cos(a)*r*0.8,p.trailY[idx]+Math.sin(a)*r*0.8);}
                ctx.closePath();ctx.fill();
            }
            ctx.globalAlpha=1;
        }
        // Neon pulse ring
        const np=Math.sin(t*0.006)*0.5+0.5;
        ctx.strokeStyle=skin.color+Math.round(20+np*30).toString(16);ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,r+6+np*4,0,6.28);ctx.stroke();
    }

    // Eye
    ctx.fillStyle='#fff';ctx.shadowColor='#fff';ctx.shadowBlur=gfxQuality>0?10:0;
    ctx.beginPath();ctx.arc(p.x+p.facing.x*3,p.y+p.facing.y*3,5,0,6.28);ctx.fill();
    ctx.fillStyle='#003020';ctx.beginPath();ctx.arc(p.x+p.facing.x*5,p.y+p.facing.y*5,2.2,0,6.28);ctx.fill();ctx.shadowBlur=0;

    // Aim — gpu adds glow trail on projectile aim
    const fx=p.x+p.facing.x*(r+14),fy=p.y+p.facing.y*(r+14);
    ctx.fillStyle=skin.projColor;ctx.shadowColor=skin.projColor;ctx.shadowBlur=gfxQuality>0?(hasGpu?12:6):0;
    const pX=-p.facing.y,pY=p.facing.x;
    ctx.beginPath();ctx.moveTo(fx+p.facing.x*5,fy+p.facing.y*5);ctx.lineTo(fx+pX*3,fy+pY*3);ctx.lineTo(fx-pX*3,fy-pY*3);ctx.closePath();ctx.fill();ctx.shadowBlur=0;

    // Shield buff visual
    if(activeBuffs.some(b=>b.id==='shield')){
        ctx.strokeStyle='rgba(68,136,255,0.4)';ctx.lineWidth=2;
        ctx.beginPath();ctx.arc(p.x,p.y,r+15,0,6.28);ctx.stroke();
    }
}

function drawProjectiles(t){
    const lo=gfxQuality<=1;
    const skin=getSkin();
    // MINIMO/BAIXO: simple rectangles
    if(lo){
        ctx.fillStyle=skin.projColor;
        for(const p of projectiles){ctx.fillRect(p.x-2,p.y-2,4,4);}
        return;
    }
    const many=projectiles.length>20;
    for(const p of projectiles){
        const pc=p.color||skin.projColor;
        const isPierce=p.pierce>0;

        // Trail (simplified when many projectiles)
        if(p.trail&&p.trail.length>1){
            ctx.lineCap='round';
            const step=many?3:1; // skip trail segments when many
            for(let i=step;i<p.trail.length;i+=step){
                const a=i/p.trail.length;
                ctx.strokeStyle=pc;ctx.globalAlpha=a*0.25;
                ctx.lineWidth=2+a*3;
                ctx.beginPath();ctx.moveTo(p.trail[i-step][0],p.trail[i-step][1]);ctx.lineTo(p.trail[i][0],p.trail[i][1]);ctx.stroke();
            }
            ctx.globalAlpha=1;
        }

        // Glow (skip when many or low)
        if(!many&&!lo){
            const glowR=p.radius*3;
            const gr=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,glowR);
            gr.addColorStop(0,pc+'40');gr.addColorStop(1,'transparent');
            ctx.fillStyle=gr;ctx.fillRect(p.x-glowR,p.y-glowR,glowR*2,glowR*2);
        }

        // Body - shape varies by skin (no shadowBlur — too expensive in loops)
        ctx.save();ctx.translate(p.x,p.y);
        const angle=Math.atan2(p.vy,p.vx);ctx.rotate(angle);
        const skinFx3=skin.effect||'none';
        ctx.fillStyle=pc;
        const sz=isPierce?1.2:1;

        // GPU visual override
        const gpu=p.gpuType||'arrow';
        if(gpu==='energy'){
            ctx.beginPath();ctx.arc(0,0,6*sz,0,6.28);ctx.fill();
            ctx.fillStyle='#fff';ctx.globalAlpha=0.4;ctx.beginPath();ctx.arc(0,0,3*sz,0,6.28);ctx.fill();ctx.globalAlpha=1;
            ctx.restore();continue;
        }else if(gpu==='lightning'){
            ctx.beginPath();ctx.moveTo(8*sz,0);ctx.lineTo(2*sz,-4*sz);ctx.lineTo(4*sz,-1*sz);ctx.lineTo(-6*sz,-3*sz);
            ctx.lineTo(-2*sz,1*sz);ctx.lineTo(-4*sz,2*sz);ctx.lineTo(8*sz,0);ctx.fill();
            ctx.restore();continue;
        }else if(gpu==='void_orb'){
            ctx.beginPath();ctx.arc(0,0,5*sz,0,6.28);ctx.fill();
            ctx.fillStyle='rgba(0,0,0,0.5)';ctx.beginPath();ctx.arc(0,0,3*sz,0,6.28);ctx.fill();
            ctx.restore();continue;
        }else if(gpu==='quantum'){
            for(let qi=0;qi<2;qi++){const qa=angle+qi*3.14+performance.now()*0.01;
                ctx.fillRect(Math.cos(qa)*3-1,Math.sin(qa)*3-1,2*sz,2*sz);}
            ctx.restore();continue;
        }
        // arrow/default falls through to skin shapes

        if(skinFx3==='ice'){
            // Ice shard (diamond)
            ctx.beginPath();ctx.moveTo(8*sz,0);ctx.lineTo(0,-4*sz);ctx.lineTo(-5*sz,0);ctx.lineTo(0,4*sz);ctx.closePath();ctx.fill();
            ctx.fillStyle='rgba(255,255,255,0.6)';ctx.beginPath();ctx.moveTo(4*sz,0);ctx.lineTo(0,-1.5);ctx.lineTo(-2*sz,0);ctx.lineTo(0,1.5);ctx.closePath();ctx.fill();
        } else if(skinFx3==='solar'||skinFx3==='blood'){
            // Fireball (circle with trail)
            ctx.beginPath();ctx.arc(2*sz,0,4*sz,0,6.28);ctx.fill();
            ctx.fillStyle='rgba(255,255,255,0.5)';ctx.beginPath();ctx.arc(3*sz,0,1.5,0,6.28);ctx.fill();
            ctx.fillStyle=pc+'30';ctx.beginPath();ctx.arc(-3*sz,0,3*sz,0,6.28);ctx.fill();
        } else if(skinFx3==='matrix'){
            // Digital packet (square)
            ctx.fillRect(-3*sz,-3*sz,8*sz,6*sz);
            ctx.fillStyle='rgba(0,0,0,0.4)';ctx.fillRect(-1*sz,-1.5*sz,4*sz,3*sz);
        } else if(skinFx3==='void'){
            // Void orb (circle with dark center)
            ctx.beginPath();ctx.arc(1*sz,0,4.5*sz,0,6.28);ctx.fill();
            ctx.fillStyle='rgba(0,0,0,0.5)';ctx.beginPath();ctx.arc(1*sz,0,2*sz,0,6.28);ctx.fill();
        } else if(skinFx3==='neon'){
            // Neon bolt (elongated with glow)
            ctx.beginPath();ctx.moveTo(10*sz,0);ctx.lineTo(-2*sz,-3*sz);ctx.lineTo(0,0);ctx.lineTo(-2*sz,3*sz);ctx.closePath();ctx.fill();
            ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(4*sz,0,1.2,0,6.28);ctx.fill();
        } else if(skinFx3==='quantum'){
            // Quantum dual particle
            ctx.beginPath();ctx.arc(3*sz,-2*sz,2.5*sz,0,6.28);ctx.fill();
            ctx.beginPath();ctx.arc(0,2*sz,2*sz,0,6.28);ctx.fill();
            ctx.fillStyle='rgba(255,255,255,0.4)';ctx.beginPath();ctx.arc(3*sz,-2*sz,1,0,6.28);ctx.fill();
        } else {
            // Default arrow
            ctx.beginPath();ctx.moveTo(9*sz,0);ctx.lineTo(-4*sz,-4.5*sz);ctx.lineTo(-1.5*sz,0);ctx.lineTo(-4*sz,4.5*sz);ctx.closePath();ctx.fill();
            ctx.fillStyle='rgba(255,255,255,0.85)';ctx.beginPath();ctx.arc(2*sz,0,1.8,0,6.28);ctx.fill();
        }
        if(isPierce){ctx.strokeStyle='rgba(255,255,255,0.4)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(-12,0);ctx.stroke();}
        ctx.shadowBlur=0;ctx.restore();
    }
}

function drawEnemyBullets(t){
    const lo=gfxQuality<=1;
    // MINIMO/BAIXO: simple red rectangles
    if(lo){
        ctx.fillStyle=C.eBullet;
        for(const b of enemyBullets){ctx.fillRect(b.x-3,b.y-3,6,6);}
        return;
    }
    const many=enemyBullets.length>40;
    for(const b of enemyBullets){
        const w=many?0:Math.sin(b.phase)*1.5;
        const col=b.boss?C.bossBullet:C.eBullet;
        // Trail (skip on low quality or many bullets)
        if(!lo&&!many){
            const spd=Math.hypot(b.vx,b.vy);
            if(spd>0.5){
                const nx=-b.vx/spd,ny=-b.vy/spd;
                const tLen=b.boss?3:2;
                for(let ti=1;ti<=tLen;ti++){
                    ctx.globalAlpha=0.25-ti*0.08;
                    ctx.fillStyle=col;
                    ctx.beginPath();ctx.arc(b.x+nx*ti*5+w,b.y+ny*ti*5,b.radius*(1-ti*0.15),0,6.28);ctx.fill();
                }
                ctx.globalAlpha=1;
            }
        }
        // Body (no shadowBlur — too expensive)
        ctx.fillStyle=col;
        ctx.beginPath();ctx.arc(b.x+w,b.y,b.radius,0,6.28);ctx.fill();
        // Core
        ctx.fillStyle=b.boss?'#ffaacc':'#ffcc66';
        ctx.beginPath();ctx.arc(b.x+w,b.y,b.radius*.4,0,6.28);ctx.fill();
    }
}
