// ============================================================
// NEURAL PURGE - vfx.js
// VFX Manager, particulas, spawn de moedas e buffs
// ============================================================

// ============================================================
// VFX MANAGER - Sistema de efeitos visuais
// ============================================================
const VFX = {
    // Slow motion
    timeScale: 1,
    timeScaleTarget: 1,
    timeScaleReturn: 0,

    // Chromatic aberration
    chromatic: 0, // 0-1 intensity
    chromaticDecay: 0.95,

    // Screen flash
    flashColor: null,
    flashAlpha: 0,
    flashDecay: 0.9,

    // Freeze frame
    freezeTimer: 0,

    // Ambient particles
    ambientParticles: [],

    // Hit stop (micro-pause on hit)
    hitStopTimer: 0,

    // Zoom pulse
    zoomPulse: 0,
    zoomDecay: 0.92,

    // Trail pool for projectiles
    trails: [],

    // Impact flashes on enemies
    impactFlashes: [], // [{x,y,r,alpha,color}]

    // Death dissolve fragments
    dissolveFrags: [], // [{x,y,vx,vy,life,maxLife,size,color,rot,rotSpd}]

    // Init ambient particles
    initAmbient() {
        this.ambientParticles = [];
        for (let i = 0; i < 30; i++) {
            this.ambientParticles.push({
                x: Math.random() * 2000, y: Math.random() * 2000,
                vx: (Math.random() - 0.5) * 0.3, vy: -0.1 - Math.random() * 0.3,
                size: 1 + Math.random() * 2, alpha: 0.1 + Math.random() * 0.2,
                char: ['0','1','{','}','<','>','/','\\','#','@','$'][Math.floor(Math.random()*11)],
                phase: Math.random() * 6.28, speed: 0.001 + Math.random() * 0.003,
            });
        }
    },

    // Trigger slow motion
    slowMo(duration, scale) {
        this.timeScale = scale || 0.15;
        this.timeScaleTarget = 1;
        this.timeScaleReturn = duration || 80;
    },

    // Trigger screen flash
    flash(color, intensity) {
        this.flashColor = color || '#fff';
        this.flashAlpha = intensity || 0.3;
    },

    // Trigger freeze frame
    freeze(ms) {
        this.freezeTimer = ms || 50;
    },

    // Trigger hit stop (micro-pause)
    hitStop(ms) {
        this.hitStopTimer = ms || 30;
    },

    // Trigger chromatic aberration
    chromaticPulse(intensity) {
        if(!gfxHasChromatic())return;
        this.chromatic = Math.min(1, this.chromatic + (intensity || 0.3));
    },

    // Zoom punch
    zoomPunch(intensity) {
        this.zoomPulse = intensity || 0.05;
    },

    // Spawn impact flash at position
    spawnImpact(x, y, color, size) {
        this.impactFlashes.push({ x, y, r: size || 15, alpha: 1, color: color || '#fff', maxR: (size || 15) * 2 });
    },

    // Spawn dissolve death effect
    spawnDissolve(x, y, r, color, count) {
        if(!gfxHasDissolve())return;
        const n = Math.max(3,Math.round((count || 20)*gfxParticleMult()));
        for (let i = 0; i < n; i++) {
            const ang = Math.random() * 6.28;
            const spd = 1 + Math.random() * 4;
            const dist2 = Math.random() * r;
            this.dissolveFrags.push({
                x: x + Math.cos(ang) * dist2, y: y + Math.sin(ang) * dist2,
                vx: Math.cos(ang) * spd + (Math.random()-0.5)*2,
                vy: Math.sin(ang) * spd + (Math.random()-0.5)*2 - 1,
                life: 40 + Math.random() * 30, maxLife: 40 + Math.random() * 30,
                size: 2 + Math.random() * 4, color: color,
                rot: Math.random() * 6.28, rotSpd: (Math.random()-0.5)*0.3,
                grav: 0.03 + Math.random() * 0.03,
            });
        }
    },

    // Update all VFX systems
    update(dt) {
        // Freeze frame
        if (this.freezeTimer > 0) { this.freezeTimer -= dt; return false; } // return false = skip game update

        // Hit stop
        if (this.hitStopTimer > 0) { this.hitStopTimer -= dt; return false; }

        // Slow motion recovery
        if (this.timeScaleReturn > 0) {
            this.timeScaleReturn -= dt;
            if (this.timeScaleReturn <= 0) this.timeScale = 1;
            else this.timeScale = lerp(this.timeScale, this.timeScaleTarget, 0.05);
        }

        // Flash decay
        if (this.flashAlpha > 0.01) this.flashAlpha *= this.flashDecay;
        else this.flashAlpha = 0;

        // Chromatic decay
        if (this.chromatic > 0.005) this.chromatic *= this.chromaticDecay;
        else this.chromatic = 0;

        // Zoom decay
        if (this.zoomPulse > 0.001) this.zoomPulse *= this.zoomDecay;
        else this.zoomPulse = 0;

        // Update ambient particles
        for (const p of this.ambientParticles) {
            p.x += p.vx; p.y += p.vy;
            p.phase += p.speed * dt;
            p.alpha = 0.08 + Math.sin(p.phase) * 0.08;
            if (p.y < -20) { p.y = arena.h + 20; p.x = Math.random() * arena.w; }
            if (p.x < -20) p.x = arena.w + 20;
            if (p.x > arena.w + 20) p.x = -20;
        }

        // Update impact flashes
        for (let i = this.impactFlashes.length - 1; i >= 0; i--) {
            const f = this.impactFlashes[i];
            f.alpha *= 0.82;
            f.r = lerp(f.r, f.maxR, 0.2);
            if (f.alpha < 0.02) this.impactFlashes.splice(i, 1);
        }

        // Update dissolve fragments
        for (let i = this.dissolveFrags.length - 1; i >= 0; i--) {
            const f = this.dissolveFrags[i];
            f.x += f.vx; f.y += f.vy;
            f.vy += f.grav;
            f.vx *= 0.97; f.vy *= 0.97;
            f.rot += f.rotSpd;
            f.life--;
            if (f.life <= 0) this.dissolveFrags.splice(i, 1);
        }

        return true; // game should update
    },

    // Draw ambient particles (call in world space, after arena)
    drawAmbient(t) {
        if(gfxQuality===0)return;
        const world = WORLDS[currentWorld];
        const gc = world ? world.grid : [0, 220, 180];
        for (const p of this.ambientParticles) {
            ctx.globalAlpha = p.alpha;
            ctx.fillStyle = `rgba(${gc[0]},${gc[1]},${gc[2]},0.6)`;
            ctx.font = `${p.size * 4}px "Courier New",monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(p.char, p.x, p.y);
        }
        ctx.globalAlpha = 1;
    },

    // Draw impact flashes (call in world space)
    drawImpacts() {
        if(this.impactFlashes.length>10)this.impactFlashes.splice(0,this.impactFlashes.length-10);
        for (const f of this.impactFlashes) {
            ctx.globalAlpha = f.alpha*0.6;
            ctx.fillStyle = f.color+'60';
            ctx.beginPath();ctx.arc(f.x, f.y, f.r, 0, 6.28);ctx.fill();
        }
        ctx.globalAlpha = 1;
    },

    // Draw dissolve fragments (call in world space)
    drawDissolve() {
        for (const f of this.dissolveFrags) {
            const a = f.life / f.maxLife;
            ctx.globalAlpha = a;
            ctx.save();
            ctx.translate(f.x, f.y);
            ctx.rotate(f.rot);
            ctx.fillStyle = f.color;
            // Glitchy rectangles
            ctx.fillRect(-f.size / 2, -f.size / 2, f.size, f.size * 0.6);
            if (Math.random() > 0.7) {
                ctx.fillStyle = '#fff';
                ctx.fillRect(-f.size / 4, -f.size / 4, f.size / 2, f.size / 3);
            }
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    },

    // Draw screen flash overlay (call after everything, in screen space)
    drawFlash() {
        if (this.flashAlpha > 0.01) {
            ctx.globalAlpha = this.flashAlpha;
            ctx.fillStyle = this.flashColor;
            ctx.fillRect(0, 0, W, H);
            ctx.globalAlpha = 1;
        }
    },

    // Draw chromatic aberration (call last, in screen space)
    drawChromatic() {
        if (this.chromatic < 0.01) return;
        const offset = this.chromatic * 4;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = this.chromatic * 0.15;
        // Red channel shift
        ctx.drawImage(canvas, offset, 0, W * dpr, H * dpr, 0, 0, W, H);
        // Blue channel shift
        ctx.drawImage(canvas, -offset, 0, W * dpr, H * dpr, 0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    },

    // Draw enhanced scanlines with glitch
    drawGlitchOverlay(t) {
        // Progressive glitch based on wave
        const intensity = Math.min(0.4, wave * 0.008);

        // Random horizontal glitch lines
        if (Math.random() < intensity * 0.3) {
            const gy = Math.random() * H;
            const gh = 1 + Math.random() * 3;
            const gx = (Math.random() - 0.5) * 8 * intensity;
            ctx.drawImage(canvas, 0, gy * dpr, W * dpr, gh * dpr, gx, gy, W, gh);
        }

        // Flickering scan band
        if (Math.random() < intensity * 0.1) {
            const by = Math.random() * H;
            ctx.fillStyle = `rgba(0,255,200,${0.02 * intensity})`;
            ctx.fillRect(0, by, W, 2 + Math.random() * 8);
        }
    },
};

// === PARTICLES (simple array) ===
function spawnP(x,y,color,count,speed,life,type){
    const c=Math.max(1,Math.round(count*gfxParticleMult()));
    if(particlePool.length>gfxMaxParticles())return;
    for(let i=0;i<c;i++){const a=Math.random()*6.28,s=Math.random()*speed;
    particlePool.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life,maxLife:life,color,r:1+Math.random()*3,type:type||'sq'});}
}
function spawnRing(x,y,color,n,spd,life){
    const c=Math.max(2,Math.round(n*gfxParticleMult()));
    if(particlePool.length>gfxMaxParticles())return;
    for(let i=0;i<c;i++){const a=(6.28/c)*i;particlePool.push({x,y,vx:Math.cos(a)*spd,vy:Math.sin(a)*spd,life,maxLife:life,color,r:2,type:'c'});}
}
function spawnDmg(x,y,text,color,big){dmgTexts.push({x,y,text:String(text),color,life:45,vy:-2.5,big:!!big})}

// === COIN SPAWNING ===
function spawnCoins(x,y,amount) {
    // Single coin with full value (cleaner visuals)
    coins.push({x:x+rF(-5,5),y:y+rF(-5,5),val:amount,
        vy:-2-Math.random()*1.5,grav:0.08,grounded:false,magnet:false,phase:Math.random()*6.28,age:0});
}

// === BUFF DROPS ===
function spawnBuff(x,y) {
    if (Math.random()>0.03) return; // 3% chance
    const b = pick(BUFF_TYPES);
    lootDrops.push({x,y,type:'buff',buff:b,phase:Math.random()*6.28,life:600}); // 10sec to pick up
}
