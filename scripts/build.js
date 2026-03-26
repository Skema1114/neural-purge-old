/**
 * Build script - copies game files to www/ for Capacitor
 * Os arquivos JS do jogo ja vivem em www/ (config.js, data.js, save.js, vfx.js,
 * enemies.js, player.js, ui.js, game.js, systems.js).
 * Apenas index.html e manifest.json sao copiados da raiz.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const www = path.join(root, 'www');

// Ensure www directory exists
if (!fs.existsSync(www)) fs.mkdirSync(www, { recursive: true });

// Files to copy to www/ (only non-JS files that live at root)
const files = ['index.html', 'manifest.json'];

for (const file of files) {
    const src = path.join(root, file);
    const dest = path.join(www, file);
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
        console.log(`  Copied: ${file}`);
    } else {
        console.warn(`  Warning: ${file} not found, skipping`);
    }
}

// Copy icons directory if exists
const iconsDir = path.join(root, 'resources', 'icons');
const wwwIcons = path.join(www, 'icons');
if (fs.existsSync(iconsDir)) {
    if (!fs.existsSync(wwwIcons)) fs.mkdirSync(wwwIcons, { recursive: true });
    for (const f of fs.readdirSync(iconsDir)) {
        fs.copyFileSync(path.join(iconsDir, f), path.join(wwwIcons, f));
        console.log(`  Copied icon: ${f}`);
    }
}

// Verify all game JS files exist in www/
const gameFiles = ['systems.js','config.js','data.js','save.js','vfx.js','enemies.js','player.js','ui.js','game.js'];
for (const f of gameFiles) {
    const fp = path.join(www, f);
    if (!fs.existsSync(fp)) {
        console.error(`  ERROR: ${f} not found in www/!`);
        process.exit(1);
    }
}

console.log('\n  Build complete! Run "npx cap sync" to update native projects.\n');
