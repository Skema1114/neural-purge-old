# Neural Purge - Guia de Publicacao e Monetizacao

---

## STATUS DO CODIGO

O que JA esta implementado em `www/systems.js`:

| Sistema | Status | Detalhes |
|---------|--------|----------|
| AdSystem (AdMob) | Codigo pronto | Banner, Interstitial, Rewarded com fallback web |
| IAPSystem (RevenueCat) | Codigo pronto | 6 produtos definidos, purchase + restore |
| AudioEngine | Funcionando | Sons procedurais com Web Audio API |
| MusicMgr | Funcionando | 3 faixas (menu, campanha, infinito) |

**O que FALTA configurar:**
1. Instalar plugins nativos (AdMob + RevenueCat)
2. Criar contas nas plataformas (AdMob, RevenueCat, Play Console)
3. Substituir IDs de teste por IDs reais
4. Gerar build de release (.aab)
5. Publicar na Play Store

---

## 1. CONTA GOOGLE PLAY DEVELOPER

### Criar a conta
1. Acesse https://play.google.com/console
2. Pague a taxa unica de **US$25**
3. Preencha:
   - Nome do desenvolvedor (aparece na loja)
   - Email de contato (publico)
   - Endereco fisico (obrigatorio desde 2023)
   - Documento de identidade (verificacao obrigatoria)

> A verificacao de identidade pode levar 2-5 dias uteis.

---

## 2. ADMOB (ANUNCIOS)

### 2.1 Criar conta AdMob
1. Acesse https://admob.google.com
2. Crie conta com sua conta Google
3. Clique em **Apps > Adicionar app**
4. Selecione **Android**, nome: "Neural Purge"
5. Crie 3 blocos de anuncio:

| Bloco | Tipo | Onde aparece |
|-------|------|-------------|
| Banner | Banner | Menu principal (topo) |
| Interstitial | Tela cheia | A cada 3 game overs (min 90s entre eles) |
| Rewarded | Video premiado | Botao "BONUS" no game over |

6. Copie os 3 IDs gerados (formato: `ca-app-pub-XXXX/YYYY`)

### 2.2 Instalar plugin Capacitor
```bash
npm install @capacitor-community/admob
npx cap sync
```

### 2.3 Configurar AndroidManifest
No Android Studio, edite `android/app/src/main/AndroidManifest.xml` e adicione dentro de `<application>`:
```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"/>
```
(Use o ID do app do AdMob, NAO o ID do bloco de anuncio)

### 2.4 Substituir IDs de teste
Edite `www/systems.js` linha 308-311:
```javascript
// ANTES (teste):
banner:       'ca-app-pub-3940256099942544/6300978111',
interstitial: 'ca-app-pub-3940256099942544/1033173712',
rewarded:     'ca-app-pub-3940256099942544/5224354917',

// DEPOIS (seus IDs reais):
banner:       'ca-app-pub-SEU_ID/BANNER_ID',
interstitial: 'ca-app-pub-SEU_ID/INTERSTITIAL_ID',
rewarded:     'ca-app-pub-SEU_ID/REWARDED_ID',
```

> IMPORTANTE: So troque para IDs reais no build FINAL. Usar IDs reais em desenvolvimento pode banir sua conta.

### 2.5 Boas praticas de anuncios
- NAO mostre anuncio DURANTE gameplay
- Interstitial: a cada 3 game overs, minimo 90s entre eles (ja implementado)
- Rewarded: SEMPRE de recompensa (bonus moedas no game over)
- Banner: so no menu, nunca durante jogo
- "Remover Anuncios" disponivel como IAP (respeita o jogador)

---

## 3. REVENUECAT (COMPRAS IN-APP)

### 3.1 Criar conta RevenueCat
1. Acesse https://www.revenuecat.com e crie conta gratis
2. Clique em **Create new project** > "Neural Purge"
3. Em **Apps**, adicione **Google Play** app
4. Conecte ao Google Play Console:
   - Va em Play Console > Configuracao > API Access
   - Crie uma Service Account com permissao de Financial
   - Baixe o JSON da chave e faca upload no RevenueCat

### 3.2 Criar produtos no Google Play Console
Va em **Monetizacao > Produtos > Produtos no app** e crie:

| Product ID | Nome | Tipo | Preco |
|------------|------|------|-------|
| `np_remove_ads` | Remover Anuncios | Nao consumivel | R$9,90 |
| `np_starter_pack` | Starter Pack | Nao consumivel | R$4,90 |
| `np_coins_500` | 500 Moedas | Consumivel | R$2,90 |
| `np_coins_1500` | 1.500 Moedas | Consumivel | R$6,90 |
| `np_coins_5000` | 5.000 Moedas | Consumivel | R$19,90 |
| `np_coins_15000` | 15.000 Moedas | Consumivel | R$49,90 |

> Os IDs devem ser EXATAMENTE iguais aos definidos em `systems.js` (PRODUCTS)

### 3.3 Configurar no RevenueCat
1. Em **Products**, adicione cada produto com o ID do Google Play
2. Crie um **Entitlement** chamado "pro" e associe o `np_remove_ads`
3. Crie **Offerings** agrupando os produtos
4. Copie a **Public API Key** (aba API Keys)

### 3.4 Instalar plugin Capacitor
```bash
npm install @revenuecat/purchases-capacitor
npx cap sync
```

### 3.5 Colar API Key
Edite `www/systems.js` linha 442:
```javascript
// ANTES:
await Purchases.configure({ apiKey: 'YOUR_REVENUECAT_API_KEY' });

// DEPOIS:
await Purchases.configure({ apiKey: 'goog_SuaChavePublicaAqui' });
```

### 3.6 Testar compras
- Use **License Testers** no Play Console (Configuracao > Licenca de teste)
- Adicione seu email de teste — compras serao gratuitas no sandbox
- No RevenueCat, use a aba **Customers** para verificar transacoes

---

## 4. ASSETS PARA A PLAY STORE

### Obrigatorios

| Asset | Tamanho | Notas |
|-------|---------|-------|
| Icone | 512x512 PNG | Sem transparencia, sem cantos arredondados (Google arredonda) |
| Feature Graphic | 1024x500 PNG | Banner da pagina da loja |
| Screenshots | min 2, ideal 6-8 | Tamanho do celular (ex: 1080x1920) |

### Textos

**Descricao curta** (max 80 chars):
```
Voce eh a ultima IA. Elimine os virus lovecraftianos. Sobreviva.
```

**Descricao completa** (sugestao):
```
NEURAL PURGE - A ultima IA contra a corrupcao total.

Voce eh o ultimo nucleo de inteligencia artificial em um sistema
dominado por virus eldritch. Enfrente hordas de 37 tipos de inimigos
em dois modos de jogo:

CAMPANHA - 8 mundos, 193 waves, bosses epicos
• Data Core, Firewall Breach, Memory Leak, Glitch Zone...
• Cada mundo com inimigos exclusivos e boss unico
• Desbloqueie mundos derrotando bosses

PURGE INFINITO - Sobreviva o maximo possivel
• Dificuldade escala sem limite
• Ate 80 inimigos simultaneos
• Ranking de tempo de sobrevivencia

CUSTOMIZE SUA IA
• 8 skins com formas e efeitos unicos
• 15 powerups para combinar
• 7 slots de equipamento (CPU, GPU, RAM, Cooler, SSD, Firewall, PSU)
• Loot com 5 niveis de raridade

DESAFIE-SE
• 20 conquistas para desbloquear
• Bestiario completo com 37 virus catalogados
• Recompensas diarias
• Upgrades permanentes

Graficos retro-futuristas. Controles touch intuitivos.
Feito com amor por um dev indie brasileiro.
```

### Classificacao etaria
No questionario do Play Console, responda:
- Violencia: Fantasiosa/animada (nao realista)
- Sangue: Nenhum
- Compras in-app: Sim
- Anuncios: Sim
- Resultado provavel: **Livre** ou **10+**

---

## 5. POLITICA DE PRIVACIDADE

Obrigatoria para publicar. Crie uma pagina (GitHub Pages, Vercel, etc.) com:

```
POLITICA DE PRIVACIDADE - NEURAL PURGE

Ultima atualizacao: [DATA]

1. DADOS COLETADOS
Este aplicativo NAO coleta dados pessoais do usuario.
O progresso do jogo eh salvo localmente no dispositivo (localStorage).

2. ANUNCIOS
Utilizamos o Google AdMob para exibir anuncios.
O AdMob pode coletar dados anonimos para personalizacao.
Consulte: https://policies.google.com/privacy

3. COMPRAS
Compras in-app sao processadas pelo Google Play.
Nao armazenamos dados de pagamento.

4. CONTATO
Email: [SEU_EMAIL]

5. ALTERACOES
Esta politica pode ser atualizada. Verificar periodicamente.
```

Publique em uma URL acessivel (ex: `https://seusite.vercel.app/privacy`) e cole no Play Console.

---

## 6. BUILD DE RELEASE

### 6.1 Preparar o projeto
```bash
# Garantir que tudo esta sincronizado
npm run build
npx cap sync android
```

### 6.2 Configurar versao
Edite `android/app/build.gradle`:
```gradle
android {
    defaultConfig {
        versionCode 1        // Incrementar a cada release (1, 2, 3...)
        versionName "1.0.0"  // Versao visivel ao usuario
    }
}
```

### 6.3 Gerar AAB assinado
1. Abra no Android Studio: `npx cap open android`
2. Menu **Build > Generate Signed Bundle / APK**
3. Selecione **Android App Bundle (.aab)**
4. Crie keystore (PRIMEIRA VEZ):
   - Caminho: salve FORA do projeto (ex: `~/keystores/neural-purge.jks`)
   - Senha: crie senha forte e ANOTE em lugar seguro
   - Alias: `neural-purge`
   - Validade: 25 anos
   - Preencha pelo menos Nome e Organizacao
5. Selecione **release** > Create
6. AAB gerado em: `android/app/release/app-release.aab`

> CRITICO: Faca backup da keystore! Sem ela voce NUNCA mais consegue atualizar o app.

### 6.4 Desabilitar debug
Em `capacitor.config.ts`, confirme:
```typescript
android: {
    webContentsDebuggingEnabled: false,  // deve ser false em producao
}
```

---

## 7. PUBLICAR NA PLAY STORE

### 7.1 Teste interno (recomendado primeiro)
1. No Play Console, va em **Teste > Teste interno**
2. Crie uma lista de testadores (seu email + amigos)
3. Faca upload do `.aab`
4. Publique — review em ~horas (muito mais rapido que producao)
5. Teste anuncios, compras (sandbox), gameplay

### 7.2 Producao
1. Depois de testar, va em **Producao > Criar nova versao**
2. Upload do `.aab`
3. Preencha notas de versao
4. Envie para revisao — leva **1-7 dias uteis**

### 7.3 Pos-publicacao
- Monitore reviews e crashes no Play Console
- Responda reviews negativas com plano de correcao
- Atualize regularmente (Google favorece apps ativos)

---

## 8. GOOGLE PLAY GAMES (CONQUISTAS + LEADERBOARD)

### 8.1 Ativar Play Games no Console
1. Acesse **Google Play Console** > seu app
2. Va em **Play Games Services > Configuracao**
3. Clique em **Criar** se nao existir
4. Vincule ao seu projeto Firebase (ou crie um novo)
5. Em **Credenciais**, adicione o **SHA-1** do seu keystore:
```bash
keytool -list -v -keystore ~/keystores/neural-purge.jks -alias neural-purge
```
Copie o SHA-1 e cole no console.

### 8.2 Criar conquistas no Console
1. Va em **Play Games Services > Conquistas**
2. Clique **Adicionar conquista** pra cada uma
3. Preencha:
   - **Nome**: Ex. "Massacre Digital"
   - **Descricao**: Ex. "Elimine 5000 virus"
   - **Icone**: 512x512 PNG (obrigatorio)
   - **Tipo**: Padrao (ou Incremental pra conquistas com progresso)
   - **Estado**: Revelado (ou Oculto pra secretas)
4. Anote o **ID** gerado (formato: `CgkI...`)
5. Repita pra todas as 45 conquistas

#### Conquistas Incrementais (recomendado)
Pra conquistas com progresso (kills, runs, moedas), use **tipo Incremental**:
- kills_100, kills_1000, kills_5000, kills_10000: target 100/1000/5000/10000
- runs_50, runs_100: target 50/100
- combo_10, combo_25, combo_50: target 10/25/50
- inf_5min...inf_30min: target em segundos

#### Conquistas Ocultas
Marque como **Oculto** as secretas:
- no_kill_60s, edge_10s, neg_events_3, pacifist_60, achieve_10, rapid_20

### 8.3 Criar Leaderboards
1. Va em **Play Games Services > Placares**
2. Crie os rankings:
   - **Melhor Score** (pontos em uma partida)
   - **Infinite - Tempo** (segundos sobrevividos)
   - **Total Kills** (kills acumulados)
3. Anote os IDs

### 8.4 Instalar plugin Capacitor
```bash
npm install @nicekiwi/capacitor-play-games-services
npx cap sync
```

### 8.5 Implementar no codigo

Crie um arquivo `www/playgames.js` (ou adicione em `systems.js`):

```javascript
// === GOOGLE PLAY GAMES ===
const PlayGames = (() => {
    let PGS = null;
    let signedIn = false;

    // Mapa: id interno → id do Google Play (preencha com seus IDs)
    const ACHIEVE_MAP = {
        'first_kill':    'CgkI_SEU_ID_AQUI_1',
        'kills_100':     'CgkI_SEU_ID_AQUI_2',
        'kills_1000':    'CgkI_SEU_ID_AQUI_3',
        'kills_5000':    'CgkI_SEU_ID_AQUI_4',
        // ... adicione todos os 45 IDs
    };

    const LEADER_MAP = {
        'bestScore':     'CgkI_SEU_LEADERBOARD_1',
        'bestInfTime':   'CgkI_SEU_LEADERBOARD_2',
        'totalKills':    'CgkI_SEU_LEADERBOARD_3',
    };

    async function init() {
        if (!window.Capacitor || !window.Capacitor.isNativePlatform()) return;
        try {
            PGS = (await import('@nicekiwi/capacitor-play-games-services')).PlayGamesServices;
            await PGS.signIn();
            signedIn = true;
            console.log('[PGS] Signed in');
        } catch (e) {
            console.log('[PGS] Not available:', e);
        }
    }

    // Desbloquear conquista
    async function unlock(internalId) {
        if (!signedIn || !PGS) return;
        const gId = ACHIEVE_MAP[internalId];
        if (!gId) return;
        try { await PGS.unlockAchievement({ achievementId: gId }); }
        catch (e) { console.log('[PGS] Unlock error:', e); }
    }

    // Incrementar conquista (pra incrementais)
    async function increment(internalId, steps) {
        if (!signedIn || !PGS) return;
        const gId = ACHIEVE_MAP[internalId];
        if (!gId) return;
        try { await PGS.incrementAchievement({ achievementId: gId, numSteps: steps }); }
        catch (e) { console.log('[PGS] Increment error:', e); }
    }

    // Enviar score pro leaderboard
    async function submitScore(boardKey, score) {
        if (!signedIn || !PGS) return;
        const gId = LEADER_MAP[boardKey];
        if (!gId) return;
        try { await PGS.submitScore({ leaderboardId: gId, score: score }); }
        catch (e) { console.log('[PGS] Score error:', e); }
    }

    // Abrir UI nativa de conquistas
    async function showAchievements() {
        if (!signedIn || !PGS) return;
        try { await PGS.showAchievements(); } catch (e) {}
    }

    // Abrir UI nativa de leaderboard
    async function showLeaderboard(boardKey) {
        if (!signedIn || !PGS) return;
        const gId = LEADER_MAP[boardKey];
        try { await PGS.showLeaderboard({ leaderboardId: gId }); } catch (e) {}
    }

    return { init, unlock, increment, submitScore, showAchievements, showLeaderboard };
})();
```

### 8.6 Integrar com o jogo

No `checkAchievements()` (ja existente em `game.js`), apos desbloquear localmente, chame:
```javascript
PlayGames.unlock('first_kill'); // conquista padrao
PlayGames.increment('kills_100', 1); // conquista incremental
```

No game over / vitoria, envie scores:
```javascript
PlayGames.submitScore('bestScore', score);
PlayGames.submitScore('totalKills', save.stats.totalKills);
if (infiniteMode) PlayGames.submitScore('bestInfTime', Math.floor(infTime));
```

### 8.7 AndroidManifest.xml
Adicione dentro de `<application>`:
```xml
<meta-data
    android:name="com.google.android.gms.games.APP_ID"
    android:value="@string/app_id"/>
```

E crie `android/app/src/main/res/values/games-ids.xml`:
```xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_id">SEU_GAMES_APP_ID</string>
</resources>
```

### 8.8 Ordem de implementacao
1. Criar projeto Play Games no Console
2. Criar todas as 45 conquistas (com icones)
3. Criar 3 leaderboards
4. Instalar plugin + sync
5. Preencher ACHIEVE_MAP e LEADER_MAP com IDs reais
6. Chamar PlayGames.init() no DOMContentLoaded
7. Integrar unlock/increment no checkAchievements
8. Integrar submitScore no game over
9. Testar no device com conta de teste

---

## 9. CHECKLIST FINAL

### Contas e servicos
- [ ] Google Play Developer ($25 pago, identidade verificada)
- [ ] AdMob (conta criada, app registrado, 3 ad units)
- [ ] RevenueCat (projeto criado, Play Console conectado)

### Codigo
- [ ] IDs do AdMob reais em `systems.js` linha 308-311
- [ ] API Key do RevenueCat em `systems.js` linha 442
- [ ] APPLICATION_ID do AdMob no AndroidManifest.xml
- [ ] `webContentsDebuggingEnabled: false` em capacitor.config.ts

### Plugins instalados
- [ ] `@capacitor-community/admob`
- [ ] `@revenuecat/purchases-capacitor`
- [ ] `npx cap sync` executado apos instalar

### Google Play Console
- [ ] 6 produtos in-app criados e ativados
- [ ] License testers configurados
- [ ] Ficha da loja preenchida (textos + assets)
- [ ] Classificacao etaria respondida
- [ ] Politica de privacidade com URL publica

### Build
- [ ] Keystore criada e backup feito em lugar seguro
- [ ] versionCode e versionName configurados
- [ ] AAB gerado em modo release
- [ ] Testado no teste interno antes de producao

### Pos-launch
- [ ] Anuncios funcionando (banner, interstitial, rewarded)
- [ ] Compras funcionando (testar cada produto no sandbox)
- [ ] "Restaurar compras" funcionando
- [ ] Sem crashes nos primeiros 100 sessoes

---

## 10. COMANDOS RAPIDOS

```bash
# Desenvolvimento
npm start                          # http://localhost:3000

# Build mobile
npm run build && npx cap sync      # Sincronizar tudo
npx cap open android               # Abrir no Android Studio
npx cap run android                # Rodar no celular via USB

# Atualizar so os arquivos web
npx cap copy

# Instalar plugins necessarios (rodar uma vez)
npm install @capacitor-community/admob @revenuecat/purchases-capacitor
npx cap sync
```

---

## 11. ESTIMATIVA DE RECEITA

Com **1.000 usuarios ativos diarios** (DAU):

| Fonte | Receita estimada/mes |
|-------|---------------------|
| Banner | R$50-100 |
| Interstitial | R$200-500 |
| Rewarded Video | R$500-1.500 |
| Compras in-app | R$500-3.000 |
| **Total** | **R$1.250-5.100/mes** |

Para chegar a 1.000 DAU:
- ASO (keywords, screenshots de qualidade, descricao otimizada)
- TikTok/Reels com gameplay (viraliza facil com jogos retro)
- Atualizacoes regulares (Google favorece apps ativos)
- Responda todos os reviews
