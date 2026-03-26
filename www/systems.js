// ============================================================
// NEURAL PURGE - Systems: Ads, IAP, Audio
// ============================================================

// ============================================================
// 1. AUDIO ENGINE (Web Audio API - procedural sounds)
// ============================================================
const AudioEngine = (() => {
    let ctx = null;
    let enabled = true;
    let masterVol = 0.4;
    let musicVol = 0.15;
    let sfxVol = 0.4;
    let musicOsc = null;
    let musicGain = null;
    let musicPlaying = false;

    function init() {
        if (ctx) return;
        try {
            ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { enabled = false; }
    }

    function ensureCtx() {
        if (!ctx) init();
        if (ctx && ctx.state === 'suspended') ctx.resume();
        return ctx && enabled;
    }

    // --- Utility: play a tone ---
    function playTone(freq, duration, type, vol, delay, ramp) {
        if (!ensureCtx()) return;
        const t = ctx.currentTime + (delay || 0);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(freq, t);
        if (ramp) osc.frequency.exponentialRampToValueAtTime(ramp, t + duration);
        gain.gain.setValueAtTime((vol || 0.2) * sfxVol * masterVol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + duration);
    }

    // --- Utility: noise burst ---
    function playNoise(duration, vol, delay) {
        if (!ensureCtx()) return;
        const t = ctx.currentTime + (delay || 0);
        const bufSize = ctx.sampleRate * duration;
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime((vol || 0.1) * sfxVol * masterVol, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        // Bandpass for more interesting noise
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2000;
        filter.Q.value = 1;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(t);
        src.stop(t + duration);
    }

    // === SOUND EFFECTS ===

    function shoot() {
        playTone(880, 0.08, 'square', 0.15);
        playTone(1200, 0.06, 'sawtooth', 0.08, 0.02);
        playNoise(0.04, 0.06);
    }

    function hit() {
        playTone(300, 0.1, 'square', 0.2);
        playTone(200, 0.08, 'sawtooth', 0.12, 0.03);
        playNoise(0.06, 0.1);
    }

    function kill() {
        playTone(400, 0.15, 'square', 0.2);
        playTone(600, 0.12, 'sawtooth', 0.15, 0.05);
        playTone(800, 0.1, 'sine', 0.1, 0.1);
        playNoise(0.1, 0.08, 0.02);
    }

    function bossKill() {
        for (let i = 0; i < 5; i++) {
            playTone(300 + i * 150, 0.2, 'square', 0.15, i * 0.08);
            playTone(200 + i * 100, 0.15, 'sawtooth', 0.1, i * 0.08 + 0.03);
        }
        playNoise(0.3, 0.12, 0.1);
    }

    function playerHit() {
        playTone(150, 0.2, 'sawtooth', 0.25, 0, 50);
        playTone(100, 0.15, 'square', 0.2, 0.05);
        playNoise(0.15, 0.15);
    }

    function playerDeath() {
        for (let i = 0; i < 6; i++) {
            playTone(400 - i * 50, 0.25, 'sawtooth', 0.2, i * 0.1, 30);
        }
        playNoise(0.5, 0.15, 0.2);
    }

    function coin() {
        playTone(1200, 0.06, 'sine', 0.12);
        playTone(1600, 0.08, 'sine', 0.1, 0.04);
    }

    function xpPickup() {
        playTone(800, 0.05, 'sine', 0.08);
        playTone(1000, 0.05, 'sine', 0.06, 0.03);
    }

    function levelUp() {
        const notes = [523, 659, 784, 1047]; // C5 E5 G5 C6
        for (let i = 0; i < notes.length; i++) {
            playTone(notes[i], 0.2, 'sine', 0.2, i * 0.1);
            playTone(notes[i] * 0.5, 0.2, 'triangle', 0.1, i * 0.1);
        }
    }

    function powerUp() {
        playTone(600, 0.15, 'sine', 0.15);
        playTone(900, 0.15, 'sine', 0.12, 0.08);
        playTone(1200, 0.2, 'sine', 0.1, 0.16);
    }

    function waveStart() {
        playTone(200, 0.3, 'sine', 0.1);
        playTone(300, 0.25, 'sine', 0.12, 0.15);
        playTone(400, 0.2, 'sine', 0.15, 0.3);
        playNoise(0.1, 0.05, 0.1);
    }

    function menuClick() {
        playTone(1000, 0.05, 'square', 0.1);
        playTone(1400, 0.04, 'square', 0.08, 0.02);
    }

    function equipItem() {
        playTone(500, 0.1, 'sine', 0.15);
        playTone(700, 0.1, 'sine', 0.12, 0.06);
        playTone(1000, 0.15, 'sine', 0.1, 0.12);
    }

    function lootDrop() {
        playTone(400, 0.15, 'triangle', 0.15);
        playTone(800, 0.15, 'sine', 0.15, 0.08);
        playTone(1200, 0.2, 'sine', 0.12, 0.16);
        playTone(1600, 0.15, 'sine', 0.08, 0.24);
    }

    function buffPickup() {
        playTone(600, 0.1, 'triangle', 0.15);
        playTone(900, 0.12, 'sine', 0.12, 0.05);
    }

    function achievement() {
        const notes = [659, 784, 988, 1319]; // E5 G5 B5 E6
        for (let i = 0; i < notes.length; i++) {
            playTone(notes[i], 0.25, 'sine', 0.18, i * 0.12);
        }
    }

    function purchase() {
        const notes = [523, 659, 784, 1047, 1319];
        for (let i = 0; i < notes.length; i++) {
            playTone(notes[i], 0.2, 'sine', 0.15, i * 0.08);
            playTone(notes[i] * 2, 0.15, 'triangle', 0.06, i * 0.08);
        }
    }

    function revive() {
        for (let i = 0; i < 8; i++) {
            playTone(200 + i * 100, 0.15, 'sine', 0.12, i * 0.06);
        }
        playNoise(0.2, 0.05, 0.3);
    }

    function enemyShoot() {
        playTone(200, 0.08, 'sawtooth', 0.06, 0, 100);
        playNoise(0.04, 0.03);
    }

    function teleport() {
        playTone(1500, 0.15, 'sine', 0.1, 0, 300);
        playTone(400, 0.15, 'sine', 0.08, 0.05, 1200);
        playNoise(0.08, 0.06);
    }

    // === AMBIENT MUSIC (procedural drone) ===
    function startMusic() {
        if (!ensureCtx() || musicPlaying) return;
        musicPlaying = true;

        // Base drone
        musicGain = ctx.createGain();
        musicGain.gain.value = musicVol * masterVol;
        musicGain.connect(ctx.destination);

        // Layer 1: low drone
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.value = 55; // A1
        const g1 = ctx.createGain();
        g1.gain.value = 0.3;
        osc1.connect(g1);
        g1.connect(musicGain);
        osc1.start();

        // Layer 2: subtle fifth
        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.value = 82.5; // E2
        const g2 = ctx.createGain();
        g2.gain.value = 0.15;
        osc2.connect(g2);
        g2.connect(musicGain);
        osc2.start();

        // Layer 3: high atmospheric pad
        const osc3 = ctx.createOscillator();
        osc3.type = 'triangle';
        osc3.frequency.value = 220;
        const g3 = ctx.createGain();
        g3.gain.value = 0.05;
        // LFO on volume for breathing effect
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.15;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.03;
        lfo.connect(lfoGain);
        lfoGain.connect(g3.gain);
        lfo.start();
        osc3.connect(g3);
        g3.connect(musicGain);
        osc3.start();

        // Filter for warmth
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 400;
        filter.Q.value = 1;
        // Re-route through filter
        g1.disconnect();
        g2.disconnect();
        g1.connect(filter);
        g2.connect(filter);
        filter.connect(musicGain);

        musicOsc = { osc1, osc2, osc3, lfo, g1, g2, g3, filter };
    }

    function stopMusic() {
        if (!musicPlaying || !musicOsc) return;
        try {
            musicOsc.osc1.stop();
            musicOsc.osc2.stop();
            musicOsc.osc3.stop();
            musicOsc.lfo.stop();
        } catch (e) {}
        musicPlaying = false;
        musicOsc = null;
    }

    function setMasterVolume(v) { masterVol = v; if (musicGain) musicGain.gain.value = musicVol * masterVol; }
    function setSfxVolume(v) { sfxVol = v; }
    function setMusicVolume(v) { musicVol = v; if (musicGain) musicGain.gain.value = musicVol * masterVol; }
    function toggle() { enabled = !enabled; if (!enabled) stopMusic(); return enabled; }

    return {
        init, shoot, hit, kill, bossKill, playerHit, playerDeath,
        coin, xpPickup, levelUp, powerUp, waveStart, menuClick,
        equipItem, lootDrop, buffPickup, achievement, purchase,
        revive, enemyShoot, teleport,
        startMusic, stopMusic, toggle,
        setMasterVolume, setSfxVolume, setMusicVolume,
        _getMasterVol: () => masterVol,
        _getSfxVol: () => sfxVol,
        _getMusicVol: () => musicVol,
        isEnabled: () => enabled,
    };
})();

// ============================================================
// 2. AD SYSTEM (AdMob via Capacitor + Web fallback)
// ============================================================
const AdSystem = (() => {
    let initialized = false;
    let isNative = false;
    let AdMob = null;
    let adsRemoved = false;
    let interstitialCount = 0;
    let lastInterstitial = 0;

    // Test Ad IDs (replace with real ones before publishing!)
    const AD_IDS = {
        banner:       'ca-app-pub-3940256099942544/6300978111',
        interstitial: 'ca-app-pub-3940256099942544/1033173712',
        rewarded:     'ca-app-pub-3940256099942544/5224354917',
    };

    async function init() {
        if (initialized) return;
        // Check if running in Capacitor
        if (window.Capacitor && window.Capacitor.isNativePlatform()) {
            try {
                // Dynamic import for Capacitor AdMob
                AdMob = (await import('@capacitor-community/admob')).AdMob;
                await AdMob.initialize({ requestTrackingAuthorization: true });
                isNative = true;
                initialized = true;
                console.log('[Ads] AdMob initialized (native)');
            } catch (e) {
                console.log('[Ads] AdMob not available, using web fallback');
                initialized = true;
            }
        } else {
            console.log('[Ads] Web environment, ads simulated');
            initialized = true;
        }
        // Check if user purchased remove-ads
        adsRemoved = !!localStorage.getItem('np_noads');
    }

    function removeAds() {
        adsRemoved = true;
        localStorage.setItem('np_noads', '1');
        hideBanner();
    }

    function hasRemovedAds() { return adsRemoved; }

    // --- Banner ---
    async function showBanner() {
        if (adsRemoved) return;
        if (isNative && AdMob) {
            try {
                await AdMob.showBanner({
                    adId: AD_IDS.banner,
                    adSize: 'BANNER',
                    position: 'TOP_CENTER',
                    margin: 0,
                });
            } catch (e) { console.log('[Ads] Banner error:', e); }
        }
        // No banner on web
    }

    async function hideBanner() {
        if (isNative && AdMob) {
            try { await AdMob.hideBanner(); } catch (e) {}
        }
    }

    // --- Interstitial ---
    async function showInterstitial() {
        if (adsRemoved) return false;
        // Limit: max every 90 seconds, not every time
        const now = Date.now();
        if (now - lastInterstitial < 90000) return false;
        interstitialCount++;
        // Show every 3rd game over
        if (interstitialCount % 3 !== 0) return false;

        if (isNative && AdMob) {
            try {
                await AdMob.prepareInterstitial({ adId: AD_IDS.interstitial });
                await AdMob.showInterstitial();
                lastInterstitial = now;
                return true;
            } catch (e) { console.log('[Ads] Interstitial error:', e); return false; }
        } else {
            // Web: simulate (just log)
            console.log('[Ads] Interstitial would show here (web sim)');
            lastInterstitial = now;
            return true;
        }
    }

    // --- Rewarded ---
    async function showRewarded(onReward) {
        if (isNative && AdMob) {
            try {
                await AdMob.prepareRewardVideoAd({ adId: AD_IDS.rewarded });
                const handler = AdMob.addListener('onRewardedVideoAdReward', () => {
                    onReward();
                    handler.remove();
                });
                await AdMob.showRewardVideoAd();
                return true;
            } catch (e) {
                console.log('[Ads] Rewarded error:', e);
                return false;
            }
        } else {
            // Web fallback: simulate watching an ad (instant reward for testing)
            console.log('[Ads] Rewarded ad simulated (web). Granting reward.');
            onReward();
            return true;
        }
    }

    return { init, showBanner, hideBanner, showInterstitial, showRewarded, removeAds, hasRemovedAds };
})();

// ============================================================
// 3. IN-APP PURCHASES (Capacitor + Web mock)
// ============================================================
const IAPSystem = (() => {
    let initialized = false;
    let isNative = false;
    let Purchases = null;

    // Product definitions
    const PRODUCTS = {
        remove_ads:   { id: 'np_remove_ads',   name: 'Remover Anuncios', price: 'R$9,90',  priceNum: 9.90,  type: 'non_consumable' },
        starter_pack: { id: 'np_starter_pack',  name: 'Starter Pack',     price: 'R$4,90',  priceNum: 4.90,  type: 'non_consumable', reward: { coins: 500, equip: 'rare' } },
        coins_500:    { id: 'np_coins_500',     name: '500 Moedas',       price: 'R$2,90',  priceNum: 2.90,  type: 'consumable', reward: { coins: 500 } },
        coins_1500:   { id: 'np_coins_1500',    name: '1.500 Moedas',     price: 'R$6,90',  priceNum: 6.90,  type: 'consumable', reward: { coins: 1500 } },
        coins_5000:   { id: 'np_coins_5000',    name: '5.000 Moedas',     price: 'R$19,90', priceNum: 19.90, type: 'consumable', reward: { coins: 5000 } },
        coins_15000:  { id: 'np_coins_15000',   name: '15.000 Moedas',    price: 'R$49,90', priceNum: 49.90, type: 'consumable', reward: { coins: 15000 } },
    };

    async function init() {
        if (initialized) return;
        if (window.Capacitor && window.Capacitor.isNativePlatform()) {
            try {
                // Try RevenueCat
                Purchases = (await import('@revenuecat/purchases-capacitor')).Purchases;
                await Purchases.configure({ apiKey: 'YOUR_REVENUECAT_API_KEY' });
                isNative = true;
                console.log('[IAP] RevenueCat initialized');
            } catch (e) {
                console.log('[IAP] RevenueCat not available, using mock');
            }
        } else {
            console.log('[IAP] Web environment, purchases simulated');
        }
        initialized = true;
    }

    // Returns reward object or null on failure/cancel
    async function purchase(productKey, onSuccess) {
        const product = PRODUCTS[productKey];
        if (!product) return null;

        if (isNative && Purchases) {
            try {
                const result = await Purchases.purchaseProduct({ productIdentifier: product.id });
                // Verify purchase
                if (result && result.customerInfo) {
                    applyReward(productKey, onSuccess);
                    return product;
                }
            } catch (e) {
                if (e.userCancelled) return null;
                console.log('[IAP] Purchase error:', e);
                return null;
            }
        } else {
            // Web mock: simulate purchase for testing
            console.log(`[IAP] Mock purchase: ${product.name} (${product.price})`);
            applyReward(productKey, onSuccess);
            return product;
        }
    }

    function applyReward(productKey, callback) {
        const product = PRODUCTS[productKey];
        switch (productKey) {
            case 'remove_ads':
                AdSystem.removeAds();
                localStorage.setItem('np_noads', '1');
                break;
            case 'starter_pack':
                localStorage.setItem('np_starter', '1');
                break;
        }
        if (callback) callback(product);
    }

    async function restorePurchases() {
        if (isNative && Purchases) {
            try {
                const result = await Purchases.restorePurchases();
                return result;
            } catch (e) {
                console.log('[IAP] Restore error:', e);
                return null;
            }
        }
        return null;
    }

    function getProducts() { return PRODUCTS; }
    function hasStarterPack() { return !!localStorage.getItem('np_starter'); }

    return { init, purchase, restorePurchases, getProducts, hasStarterPack };
})();

// Init systems when page loads
document.addEventListener('DOMContentLoaded', () => {
    AdSystem.init();
    IAPSystem.init();
});
