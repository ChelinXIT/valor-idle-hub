// Valor Idle Hub — 4 contas, 4 sessoes isoladas.
//
// Cada conta roda numa WebContentsView com a propria particao de sessao
// ("persist:conta-1" ... "persist:conta-4"). E isso que permite manter os
// quatro logins ativos ao mesmo tempo: cookies, localStorage e cache ficam em
// pastas separadas no disco, uma por conta.
//
// Este app nao le senha, nao faz login por voce e nao envia nada para fora.

const { app, BrowserWindow, WebContentsView, ipcMain, shell, session } = require("electron");
const path = require("path");
const fs = require("fs");

const JOGO = "https://valoridle.com.br/";
const TOTAL_CONTAS = 4;

let janela = null;
let contas = [];            // { id, nick, particao }
let vistas = {};            // id -> WebContentsView
let ativa = 1;              // 0 = grade 2x2, 1..4 = conta em foco
let area = { x: 0, y: 0, width: 0, height: 0 };  // regiao livre medida pela interface
let limparPendente = 0;
let limparTimer = null;

function arquivoConfig() {
  return path.join(app.getPath("userData"), "contas.json");
}

function carregarContas() {
  const padrao = Array.from({ length: TOTAL_CONTAS }, (_, i) => ({
    id: i + 1,
    nick: "Conta " + (i + 1),
    particao: "persist:conta-" + (i + 1),
  }));
  try {
    const arq = arquivoConfig();
    if (fs.existsSync(arq)) {
      const salvo = JSON.parse(fs.readFileSync(arq, "utf-8"));
      if (Array.isArray(salvo) && salvo.length === TOTAL_CONTAS) {
        // A particao nunca vem do arquivo: ela e fixa por posicao, para uma
        // edicao manual do JSON nao apontar duas contas para a mesma sessao.
        return salvo.map((c, i) => ({
          id: i + 1,
          nick: (c && typeof c.nick === "string" && c.nick.trim()) ? c.nick.slice(0, 40) : padrao[i].nick,
          particao: padrao[i].particao,
        }));
      }
    }
  } catch (e) {
    console.error("Nao deu para ler contas.json, usando o padrao:", e.message);
  }
  return padrao;
}

// Preferencias gerais (separadas do contas.json).
let config = { economico: false };

function arquivoPrefs() {
  return path.join(app.getPath("userData"), "config.json");
}

function carregarPrefs() {
  try {
    const arq = arquivoPrefs();
    if (fs.existsSync(arq)) {
      const lido = JSON.parse(fs.readFileSync(arq, "utf-8"));
      config.economico = lido.economico === true;
    }
  } catch (e) {
    console.error("Nao deu para ler config.json:", e.message);
  }
}

function salvarPrefs() {
  try {
    fs.writeFileSync(arquivoPrefs(), JSON.stringify(config, null, 2));
  } catch (e) {
    console.error("Nao deu para salvar config.json:", e.message);
  }
}

function salvarContas() {
  try {
    fs.writeFileSync(arquivoConfig(), JSON.stringify(
      contas.map(c => ({ id: c.id, nick: c.nick })), null, 2));
  } catch (e) {
    console.error("Nao deu para salvar contas.json:", e.message);
  }
}

function enviar(canal, dado) {
  if (janela && !janela.isDestroyed()) janela.webContents.send(canal, dado);
}

function enviarEstado() {
  enviar("estado", {
    contas: contas.map(c => ({ id: c.id, nick: c.nick })),
    ativa,
    economico: config.economico,
  });
}

function aviso(texto) {
  enviar("aviso", texto);
}

// ---- Atalhos -------------------------------------------------------------
// Precisam ser tratados aqui no processo principal: quando o foco esta dentro
// da pagina do jogo, o teclado nao chega ate a interface (renderer.js).
function instalarAtalhos(wc) {
  wc.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    if (!(input.control || input.meta)) return;

    if (input.shift && input.key === "Backspace") {
      event.preventDefault();
      pedirLimpeza();
      return;
    }
    if (!input.shift && !input.alt && ["0", "1", "2", "3", "4"].includes(input.key)) {
      event.preventDefault();
      definirAtiva(Number(input.key));
    }
  });
}

function pedirLimpeza() {
  if (ativa === 0) {
    aviso("Escolha uma conta (Ctrl+1…4) antes de limpar a sessão.");
    return;
  }
  const alvo = ativa;
  const nome = contas.find(c => c.id === alvo).nick;
  if (limparPendente === alvo) {
    clearTimeout(limparTimer);
    limparPendente = 0;
    limparSessao(alvo).then(() => aviso("Sessão de " + nome + " limpa. Faça login de novo."));
  } else {
    limparPendente = alvo;
    aviso("Limpar a sessão de " + nome + "? Ctrl+Shift+Backspace de novo para confirmar.");
    clearTimeout(limparTimer);
    limparTimer = setTimeout(() => { limparPendente = 0; }, 4000);
  }
}

async function limparSessao(id) {
  const conta = contas.find(c => c.id === Number(id));
  if (!conta) return false;
  const s = session.fromPartition(conta.particao);
  await s.clearStorageData();
  await s.clearCache();
  const v = vistas[conta.id];
  if (v) v.webContents.loadURL(JOGO);
  return true;
}

// ---- Janela e vistas -----------------------------------------------------
function criarJanela() {
  janela = new BrowserWindow({
    width: 1500,
    height: 940,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#0f1118",
    title: "Valor Idle Hub",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  instalarAtalhos(janela.webContents);
  janela.loadFile(path.join(__dirname, "index.html"));
  janela.on("resize", layout);
  janela.on("minimize", aplicarEconomia);
  janela.on("restore", aplicarEconomia);
  janela.on("show", aplicarEconomia);
  janela.on("closed", () => { janela = null; vistas = {}; });
}

function criarVista(conta) {
  const vista = new WebContentsView({
    webPreferences: {
      partition: conta.particao,      // <- o isolamento de sessao acontece aqui
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false,    // conta fora de foco continua rodando
    },
  });
  const wc = vista.webContents;

  const s = session.fromPartition(conta.particao);
  s.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));

  instalarAtalhos(wc);

  // Link que abre em nova janela vai para o navegador padrao, nao para dentro do app.
  wc.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });

  wc.on("did-fail-load", (_e, codigo, descricao, _url, principal) => {
    if (principal && codigo !== -3) {   // -3 = cancelado (recarga no meio do caminho)
      aviso(conta.nick + ": não carregou (" + descricao + "). Use Recarregar.");
    }
  });

  wc.loadURL(JOGO);
  return vista;
}

function layout() {
  if (!janela || area.width <= 0 || area.height <= 0) return;

  if (ativa === 0) {
    // grade 2x2, dentro da area livre
    const larg = Math.floor(area.width / 2);
    const alt = Math.floor(area.height / 2);
    [1, 2, 3, 4].forEach((id, i) => {
      const v = vistas[id];
      if (!v) return;
      v.setBounds({
        x: area.x + (i % 2) * larg,
        y: area.y + Math.floor(i / 2) * alt,
        width: larg,
        height: alt,
      });
    });
  } else {
    const v = vistas[ativa];
    if (v) v.setBounds({ x: area.x, y: area.y, width: area.width, height: area.height });
  }
}

function aplicarModo() {
  if (!janela) return;
  Object.keys(vistas).forEach(id => {
    const visivel = ativa === 0 || Number(id) === ativa;
    vistas[id].setVisible(visivel);
  });
  layout();
  if (ativa !== 0 && vistas[ativa]) vistas[ativa].webContents.focus();
}

// Modo economico: so vale enquanto a janela esta minimizada. Liga a limitacao
// de temporizadores do Chromium e silencia o audio das 4 contas; ao restaurar
// a janela, tudo volta ao normal.
function aplicarEconomia() {
  if (!janela || janela.isDestroyed()) return;
  const economizar = config.economico && janela.isMinimized();
  Object.values(vistas).forEach(v => {
    const wc = v.webContents;
    if (wc.isDestroyed()) return;
    wc.setBackgroundThrottling(economizar);
    wc.setAudioMuted(economizar);
  });
}

// ---- Atualizacao automatica ------------------------------------------------
// So funciona no app instalado (gerado pelo electron-builder). Em desenvolvimento
// ou numa pasta solta, simplesmente nao faz nada.
let atualizador = null;

function configurarAtualizacao() {
  if (!app.isPackaged) return;
  try {
    atualizador = require("electron-updater").autoUpdater;
  } catch (e) {
    return;   // pacote nao incluido nesta versao: segue sem atualizar
  }
  atualizador.autoDownload = true;
  atualizador.autoInstallOnAppQuit = true;
  atualizador.on("update-available", info => aviso("Baixando a atualização " + info.version + "…"));
  atualizador.on("update-downloaded", info => {
    aviso("Atualização " + info.version + " pronta.");
    enviar("atualizacao-pronta", info.version);
  });
  atualizador.on("error", e => console.error("Atualizacao:", e && e.message));

  const verificar = () => atualizador.checkForUpdates().catch(() => {});
  verificar();
  setInterval(verificar, 4 * 60 * 60 * 1000);   // de novo a cada 4 horas
}

function definirAtiva(id) {
  if (!Number.isInteger(id) || id < 0 || id > TOTAL_CONTAS) return;
  ativa = id;
  limparPendente = 0;
  aplicarModo();
  enviarEstado();
}

function iniciar() {
  contas = carregarContas();
  carregarPrefs();
  criarJanela();
  contas.forEach(c => {
    vistas[c.id] = criarVista(c);
    janela.contentView.addChildView(vistas[c.id]);
  });
  aplicarModo();
  configurarAtualizacao();
}

app.whenReady().then(iniciar);
app.on("window-all-closed", () => { app.quit(); });

// ---- IPC -----------------------------------------------------------------
ipcMain.handle("pronto", () => {
  enviarEstado();
  return { ok: true };
});

ipcMain.on("area", (_e, r) => {
  if (!r) return;
  area = {
    x: Math.round(Number(r.x) || 0),
    y: Math.round(Number(r.y) || 0),
    width: Math.round(Number(r.width) || 0),
    height: Math.round(Number(r.height) || 0),
  };
  layout();
});

ipcMain.handle("definir-ativa", (_e, id) => {
  definirAtiva(Number(id));
  return { ok: true, ativa };
});

ipcMain.handle("definir-economia", (_e, ligado) => {
  config.economico = ligado === true;
  salvarPrefs();
  aplicarEconomia();
  enviarEstado();
  return { ok: true, economico: config.economico };
});

ipcMain.handle("instalar-atualizacao", () => {
  if (atualizador) atualizador.quitAndInstall();
  return { ok: !!atualizador };
});

ipcMain.handle("renomear", (_e, { id, nick }) => {
  const c = contas.find(x => x.id === Number(id));
  const limpo = String(nick || "").trim().slice(0, 40);
  if (c && limpo) { c.nick = limpo; salvarContas(); }
  enviarEstado();
  return { ok: true };
});

ipcMain.handle("recarregar", (_e, id) => {
  const v = vistas[Number(id)];
  if (v) v.webContents.loadURL(JOGO);
  return { ok: true };
});

ipcMain.handle("recarregar-todas", () => {
  Object.values(vistas).forEach(v => v.webContents.loadURL(JOGO));
  return { ok: true };
});

ipcMain.handle("limpar-sessao", async (_e, id) => ({ ok: await limparSessao(id) }));

ipcMain.handle("abrir-externo", (_e, url) => {
  // So http(s): nunca deixa o renderer pedir shell em outro esquema.
  if (/^https?:\/\//i.test(String(url))) shell.openExternal(url);
  return { ok: true };
});
