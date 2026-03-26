# Neural Purge

**IA vs Eldritch Virus** — Jogo de acao mobile estilo Archero + Vampire Survivors.

HTML5 Canvas + JavaScript puro. App nativo via [Capacitor 6](https://capacitorjs.com/).

---

## Modos de Jogo

### > RUN: INITIAL_PURGE.exe (Campanha)

8 mundos, 193 waves, boss na ultima wave.

| # | Mundo | Waves | Boss | Escala |
|---|-------|-------|------|--------|
| 1 | DATA CORE | 15 | Worm King | 1.0x |
| 2 | FIREWALL BREACH | 18 | Firewall Sentinel | 1.3x |
| 3 | MEMORY LEAK | 20 | Memory Hydra | 1.6x |
| 4 | GLITCH ZONE | 22 | Glitch Phantom | 2.0x |
| 5 | QUARANTINE VOID | 25 | Quarantine Warden | 2.4x |
| 6 | ELDRITCH NETWORK | 28 | Nyarlathotep | 2.8x |
| 7 | MAINFRAME | 30 | Azathoth | 3.2x |
| 8 | VOID ABYSS | 35 | Yog-Sothoth | 3.8x |

### > RUN: INFINITE_PURGE.exe (Survival)

| Parametro | Valor |
|-----------|-------|
| Dificuldade | `1 + tempo/45s` |
| Precisao inimigos | 80% |
| Cap inimigos | 10 → 40 (progressivo) |
| Miniboss | A cada 45s (acelera) |
| Boss | Apos 2min, a cada 90s |
| Elites | Apos 3min, a cada 60s |

---

## Mecanicas Core

| Atributo | Valor |
|----------|-------|
| HP base | 100 |
| Raio percepcao | 380px |
| Tiro em movimento | NAO — so atira parado |
| Cap por hit | 70% HP max |
| Balas inimigos | 60% do contato |
| Invincibilidade | 900ms |
| Combo | Reseta ao tomar dano, timeout 1.5s |
| Firepower scaling | HP inimigos +40% do aumento ofensivo |

---

## Equipamentos (7 slots)

Drop ~0.8-2% por kill. Cada slot muda gameplay visivelmente.

| Slot | Comum | Incomum | Raro | Epico | Lendario |
|------|-------|---------|------|-------|----------|
| **CPU** | Tiro unico | Duplo | Rajada x3 | Leque x3 | Plasma |
| **GPU** | Flecha | Energia +5% | Raio +pierce | Orbe +kb | Quantica homing |
| **RAM** | +20 HP | +35 HP | +50 + Barreira | +70 + Regen | +100 + Revive |
| **Cooler** | +5% vel | +8% rastro | +10% gelo | +12% fogo | +15% vazio |
| **SSD** | Normal | +10% | +15% burst | +20% cadeia | +30% overclock |
| **Firewall** | -5% dano | -10% espinhos | Hex shield | Campo slow | Domo barreira |
| **PSU** | +3 moedas | +8% XP | Aura dano | Magnet +120 | +10% tudo |

---

## Powerups (42)

XP formula: `8 + lv*6 + lv²*1.5`. XP em 3 tiers: verde (1x), azul (2x), dourado (4x).

**Basicos (15):** OVERCLOCK, TURBO CLOCK, THREAD BOOST, FORK PROCESS, BRANCH PRED, STACK TRACE, DEEP SCAN, RAM EXPAND, HOTFIX, AUTO REPAIR (4HP/3.5s), CHAIN LINK, RICOCHET, SPLIT SHOT, FIREWALL ORB, DATA MAGNET

**Ataque (5):** PACKET STORM, TARGET LOCK, FRAGMENT CORE, VOLT STREAM, ECHO SHOT

**Modificadores (4):** CHAOS VECTOR, DATA FORK+, GRAVITY PACKET, MIRROR CACHE

**Status (4):** CORRUPTION STACK, FREEZE BYTE, OVERHEAT, MEMORY SCRAMBLE

**Defesa (4):** FIREWALL CORE, SELF PATCH, BACKUP NODE, DAMAGE BUFFER

**Movimento (3):** QUANTUM DASH, PHASE SHIFT, AUTO NAV

**Economia (3):** DATA DUPLICATOR, MAGNET CORE+, CRYPTO MINER

**High Tier (4):** ELDRITCH PROTOCOL, SYS OVERCLOCK MAX, VOID LINK, POLYMORPH ENGINE

---

## Eventos (19)

**Positivos (6):** Chuva de Dados, Gold Rush, Sobrecarga, Surto (+30% vel), EMP, Fenda Eldritch

**Negativos (10):** Memory Corruption, Packet Loss, System Lag, Dark Cache, Loop Glitch, Overheat Failure, Malware Surge, Data Scatter, Voltage Spike, Desync Field

**Risk/Reward (3):** Forbidden Exec (+100% dano -50% HP), Chaos Protocol, Greed Mode (moedas x3 +30% vel)

---

## Conquistas (45)

8 combate, 11 progressao, 4 infinite, 6 colecao, 4 dificeis, 4 zueira, 6 secretas, 2 quarta parede.

---

## Catalogo (3 tabs)

VIRUS (37 inimigos), POWERUPS (42), EVENTOS (19). Ordenado por frequencia.

---

## Skins (8)

Default, Quantum, Void Walker, Solar Flare, Blood Protocol, Matrix Shell, Cryo Core, Neon Punk. Cada uma com forma e mecanica unicas.

---

## Upgrades Permanentes (8)

Custo: `80 * 1.12^totalNivel`. Animacao de sorteio ao comprar.

DANO (max 15), HP (10), VELOCIDADE (10), ATK SPD (10), MOEDAS (10), XP (10), REVIVE (1), LOOT (10)

---

## Drops

| Item | Quantidade | Magnetismo |
|------|-----------|------------|
| Moeda | 1 por kill | So com upgrade |
| XP | 1 por kill (tier por progressao) | So com upgrade |
| Equipamento | 0.8-2% chance | - |
| Buff | 3% chance | - |

---

## Qualidade Grafica (4 niveis)

| | MINIMO | BAIXO | MEDIO | ALTO |
|---|---|---|---|---|
| Inimigos | Retangulos | Circulos | LOD >40 | LOD >60 |
| Player | Retangulo | Hex simples | Hex + skin | Tudo |
| Projeteis | Rect 4px | Rect 4px | Trail + forma | Trail + glow |
| Particulas | ZERO | 20% | 60% | 100% |
| DmgTexts | ZERO | Sim | Sim | Sim |
| Minimap | OFF | OFF | ON | ON |
| Scanlines | OFF | OFF | Metade | Completo |
| Glow | OFF | OFF | ON | ON |

Auto-downgrade se FPS <25 por 3s. Acessivel em Configuracoes e Pausa.

---

## Monetizacao

**Anuncios:** Banner (menu), Interstitial (cada 3 game overs), Rewarded (bonus moedas + revive, 1x cada)

**IAP:** Remover Ads R$9,90 | Starter Pack R$4,90 | 500-15000 Moedas R$2,90-R$49,90

Acessivel tocando moeda no topbar.

---

## Performance

| Otimizacao | Detalhe |
|-----------|---------|
| Cache por frame | getEquipStats, getSkin, performance.now |
| Math.sqrt manual | dist() e norm() sem Math.hypot |
| Achievements Set | hasAchieve() O(1) |
| Hard cap projeteis | 60 max |
| Split/Fragment cap | 35-40 max |
| Kill VFX throttle | >5 kills/frame reduz efeitos |
| Auto-downgrade | FPS <25 → qualidade cai |

---

## Como Rodar

```bash
npm install && npm start    # http://localhost:3000
npx cap sync android        # Sincronizar
npx cap open android        # Android Studio
npx cap run android         # Direto no celular
```

## Estrutura

```
neural-purge/
├── www/                    # Tudo aqui
│   ├── systems.js          # Audio, Ads, IAP
│   ├── config.js           # Constantes, EQUIP_EFFECTS, geracao equip
│   ├── data.js             # Mundos, skins, powerups, conquistas, eventos
│   ├── save.js             # Save/load, qualidade 4 niveis, migracao
│   ├── vfx.js              # VFX manager
│   ├── enemies.js          # 37 inimigos, firepower scaling, LOD
│   ├── player.js           # Tiro CPU/GPU, 4 niveis render
│   ├── ui.js               # Menus, HUD+FPS, catalogo, loja spin
│   ├── game.js             # Core loop, equip effects, bosses infinito
│   └── music-*.mp3
├── GUIA.md                 # Publicacao e Play Games
├── CLAUDE.md               # Regras de negocio
└── package.json
```

## Licenca

MIT
