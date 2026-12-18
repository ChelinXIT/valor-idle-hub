const abas = document.getElementById("abas");
const aviso = document.getElementById("aviso");
const area = document.getElementById("area");
const btnGrade = document.getElementById("grade");
const btnEco = document.getElementById("economia");
let estado = { contas: [], ativa: 1, economico: false };

function mostrarAviso(t) {
  aviso.textContent = t;
  clearTimeout(mostrarAviso._t);
  mostrarAviso._t = setTimeout(() => { aviso.textContent = ""; }, 5000);
}

function nomeDa(id) {
  const c = estado.contas.find(x => x.id === id);
  return c ? c.nick : "Conta " + id;
}

function desenhar() {
  // Nao redesenha enquanto alguem esta digitando um nome.
  if (abas.contains(document.activeElement) && document.activeElement.tagName === "INPUT") return;

  abas.innerHTML = "";
  estado.contas.forEach(c => {
    const aba = document.createElement("div");
    aba.className = "aba";
    aba.setAttribute("role", "button");
    aba.setAttribute("aria-pressed", String(estado.ativa === c.id));
    aba.title = "Ctrl+" + c.id;

    const ponto = document.createElement("span");
    ponto.className = "ponto";

    const nome = document.createElement("input");
    nome.value = c.nick;
    nome.maxLength = 40;
    nome.setAttribute("aria-label", "Nome da conta " + c.id);
    nome.addEventListener("click", e => e.stopPropagation());
    nome.addEventListener("keydown", e => {
      if (e.key === "Enter") nome.blur();
      if (e.key === "Escape") { nome.value = c.nick; nome.blur(); }
    });
    nome.addEventListener("change", () => window.hub.renomear(c.id, nome.value));
    nome.addEventListener("blur", () => { desenhar(); });

    aba.append(ponto, nome);
    aba.addEventListener("click", () => window.hub.definirAtiva(c.id));
    abas.append(aba);
  });

  btnGrade.setAttribute("aria-pressed", String(estado.ativa === 0));
  btnEco.setAttribute("aria-pressed", String(!!estado.economico));
  document.getElementById("rodape-estado").textContent =
    estado.ativa === 0 ? "Grade: as 4 contas lado a lado" : "Em foco: " + nomeDa(estado.ativa);
}

btnEco.addEventListener("click", async () => {
  const ligar = !estado.economico;
  await window.hub.definirEconomia(ligar);
  mostrarAviso(ligar
    ? "Modo econômico ligado: vale enquanto a janela estiver minimizada."
    : "Modo econômico desligado.");
});

btnGrade.addEventListener("click", () => window.hub.definirAtiva(0));

document.getElementById("recarregar").addEventListener("click", async () => {
  if (estado.ativa === 0) {
    await window.hub.recarregarTodas();
    mostrarAviso("As 4 contas foram recarregadas.");
  } else {
    await window.hub.recarregar(estado.ativa);
    mostrarAviso(nomeDa(estado.ativa) + " foi recarregada.");
  }
});

// Diz ao processo principal qual retangulo as contas podem ocupar.
function informarArea() {
  const r = area.getBoundingClientRect();
  window.hub.informarArea({ x: r.left, y: r.top, width: r.width, height: r.height });
}
new ResizeObserver(informarArea).observe(area);
window.addEventListener("resize", informarArea);

window.hub.aoMudarEstado(s => { estado = s; desenhar(); });
window.hub.aoReceberAviso(mostrarAviso);

informarArea();
window.hub.pronto();

const btnAtualizar = document.getElementById("atualizar");
window.hub.aoTerAtualizacao(versao => {
  btnAtualizar.textContent = "Reiniciar e atualizar (v" + versao + ")";
  btnAtualizar.hidden = false;
});
btnAtualizar.addEventListener("click", () => window.hub.instalarAtualizacao());
