# CLAUDE.md

Este arquivo fornece orientacao ao Claude Code ao trabalhar com codigo neste repositorio.

## Visao Geral

Neural Purge eh um jogo de acao mobile (estilo Archero + Vampire Survivors) onde uma IA luta contra virus lovecraftianos. Dois modos: campanha (8 mundos, 193 waves) e survival infinito. HTML5 Canvas + JavaScript puro, app nativo via Capacitor 6.

## Comandos

```bash
npm start              # Rodar localmente (npx serve www)
npm run build          # Copia index.html/manifest.json para www/
npx cap run android    # Rodar no dispositivo
vercel --prod          # Deploy web
```

Nao ha testes, linter ou type checker. O build NAO copia arquivos JS — eles vivem diretamente em www/.

## Arquitetura

### Estrutura de arquivos (9 JS, todos global scope, sem import/export)

| # | Arquivo | Conteudo |
|---|---------|----------|
| 1 | `systems.js` | AudioEngine, AdSystem (AdMob), IAPSystem (RevenueCat) |
| 2 | `config.js` | canvas/ctx, responsive, cores, constantes, EQUIP_EFFECTS, generateEquip, getEquipStats, rollLoot |
| 3 | `data.js` | WORLDS[8], SKINS[8], POWERUP_DEFS[42], GAME_EVENTS[19], ACHIEVE_DEFS[45], PERM_UPGRADES[8] |
| 4 | `save.js` | Save/load, estado, MusicMgr, qualidade grafica (4 niveis), migracao equips, _achieveSet |
| 5 | `vfx.js` | VFX manager (slow-mo, freeze, chromatic, dissolve), spawnP/spawnRing/spawnCoins/spawnBuff |
| 6 | `enemies.js` | createEnemy (37 tipos), _getFirepowerMult, spawnEnemies, drawEnemies (LOD distancia), drawEnemy |
| 7 | `player.js` | shoot (CPU/SSD/GPU branching), drawPlayer_game (4 niveis qualidade), drawProjectiles, drawEnemyBullets |
| 8 | `ui.js` | Menus, HUD (FPS counter), catalogo 3 tabs, loja (spin), coin modal, settings (4 niveis gfx + reset) |
| 9 | `game.js` | Core loop, equip effects (cooler trail, firewall, PSU aura, SSD timers), bosses infinito, gameLoop |

### Regras criticas

- **Commits e docs**: sempre em portugues brasileiro (pt-BR)
- **Nunca mencionar IA/Claude** nos commits
- **Arquivos JS vivem em www/**: NAO copiar JS no build
- **Tudo eh global**: sem import/export, ordem de carregamento importa
- **Sem tiro em movimento**: player so atira parado (shoot, packetStorm, echoShot)
- **Boss kill**: vai direto pra gameover com `worldCompleted=true` (sem portal)
- **Boss kill limpa arrays in-place**: `.length=0`, nao `=[]`
- **try/catch no gameLoop**: recovery automatico (calcula goCoinsEarned no catch)
- **Dano capped**: 70% do HP max por hit (nunca one-shot)
- **Balas inimigos**: 60% do dano de contato
- **Tiro preditivo**: `predictAim()` 90% campanha, 80% infinito
- **Raio percepcao**: 380px — projeteis morrem fora, auto-aim limitado
- **Firepower scaling**: HP inimigos escala com poder ofensivo do player
- **Equipamentos**: EQUIP_EFFECTS define efeitos por slot/tier, getEquipStats().fx retorna efeitos ativos
- **Skins**: cada skin tem forma unica no corpo
- **Input**: onStart so para modal dismiss e telas nao-scrollaveis. Clicks de conteudo no onEnd
- **drawTopBar(t)**: moedas clicaveis (abre coin shop) + gear config
- **Transicoes**: _stateChangeTime bloqueia clicks 400ms. Game over bloqueia menu 3s
- **Combo**: reseta ao tomar dano, timeout 1.5s
- **Drops**: 1 moeda + 1 XP por kill. Sem auto-magnet (so com upgrade)
- **XP tiers**: verde (1x), azul (2x), dourado (4x) baseado em progressao
- **Ads**: bonus moedas e revive por anuncio, 1x cada por run
- **Performance**: _frameEqS/_frameSkin cache por frame, Math.sqrt em dist/norm, hasAchieve() Set O(1)
- **Auto-downgrade**: FPS <25 por 3s → qualidade cai automaticamente

### Qualidade grafica (4 niveis)

| | MINIMO (0) | BAIXO (1) | MEDIO (2) | ALTO (3) |
|---|---|---|---|---|
| Inimigos | Retangulos | Circulos | LOD >40 | LOD >60 |
| Player | Retangulo | Hex simples | Hex + skin | Tudo |
| Projeteis | Rect 4px | Rect 4px | Trail + forma | Trail + glow |
| Particulas | ZERO | 20% (40 max) | 60% (150) | 100% (400) |
| DmgTexts | ZERO | Sim | Sim | Sim |
| Minimap | OFF | OFF | ON | ON |
| Scanlines | OFF | OFF | Metade | Completo |
| Glow/Shadow | OFF | OFF | ON | ON |

### Como adicionar conteudo

- **Novo inimigo**: config.js (cores) → enemies.js (create + AI + draw) → game.js (update)
- **Novo powerup**: data.js (POWERUP_DEFS + drawPowerUpIcon) → save.js (var) → game.js/player.js (efeito)
- **Novo evento**: data.js (GAME_EVENTS, neg:true/false) → game.js (efeito)
- **Nova conquista**: data.js (ACHIEVE_DEFS + ACHIEVE_REWARDS) → game.js (tracking)
- **Novo equip efeito**: config.js (EQUIP_EFFECTS) → player.js (shoot/draw) → game.js (update/hurtPlayer)
- **Nova tela**: ui.js (draw + handle) → game.js (onEnd handler)

### Idioma

Textos da UI, documentacao e commits em portugues brasileiro.
