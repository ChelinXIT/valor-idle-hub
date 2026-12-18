const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("hub", {
  pronto: () => ipcRenderer.invoke("pronto"),
  informarArea: (r) => ipcRenderer.send("area", r),
  definirAtiva: (id) => ipcRenderer.invoke("definir-ativa", id),
  definirEconomia: (ligado) => ipcRenderer.invoke("definir-economia", ligado),
  instalarAtualizacao: () => ipcRenderer.invoke("instalar-atualizacao"),
  aoTerAtualizacao: (cb) => ipcRenderer.on("atualizacao-pronta", (_e, v) => cb(v)),
  renomear: (id, nick) => ipcRenderer.invoke("renomear", { id, nick }),
  recarregar: (id) => ipcRenderer.invoke("recarregar", id),
  recarregarTodas: () => ipcRenderer.invoke("recarregar-todas"),
  limparSessao: (id) => ipcRenderer.invoke("limpar-sessao", id),
  abrirExterno: (url) => ipcRenderer.invoke("abrir-externo", url),
  aoMudarEstado: (cb) => ipcRenderer.on("estado", (_e, estado) => cb(estado)),
  aoReceberAviso: (cb) => ipcRenderer.on("aviso", (_e, texto) => cb(texto)),
});
