"use strict";

/**
 * Interface da Roleta de Sorteios.
 * Toda a regra de negócio (parse, duplicados, sorteio, histórico)
 * vive em logica.js; aqui ficam só desenho, animação, som e eventos.
 */

const {
  parseNomes,
  encontrarDuplicados,
  removerDuplicados,
  embaralhar,
  sortear,
  registrarHistorico,
  truncarNome,
} = window.RoletaLogica;

const CORES = [
  "#e63946", "#f77f00", "#2a9d8f", "#4361ee", "#7209b7",
  "#ef476f", "#06a77d", "#118ab2", "#9b5de5", "#d9046c",
];
const DOIS_PI = Math.PI * 2;
const ANGULO_PONTEIRO = -Math.PI / 2; // ponteiro no topo da roleta
const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");

const el = {
  canvas: document.getElementById("roleta"),
  confete: document.getElementById("confete"),
  nomes: document.getElementById("nomes"),
  contador: document.getElementById("contador"),
  resultado: document.getElementById("resultado"),
  btnGirar: document.getElementById("btn-girar"),
  btnEmbaralhar: document.getElementById("btn-embaralhar"),
  btnReiniciar: document.getElementById("btn-reiniciar"),
  btnSom: document.getElementById("btn-som"),
  btnLimpar: document.getElementById("btn-limpar"),
  avisoDuplicados: document.getElementById("aviso-duplicados"),
  listaDuplicados: document.getElementById("lista-duplicados"),
  btnRemoverDuplicados: document.getElementById("btn-remover-duplicados"),
  historicoLista: document.getElementById("historico-lista"),
  historicoVazio: document.getElementById("historico-vazio"),
  modal: document.getElementById("modal-limpar"),
  btnCancelarLimpar: document.getElementById("btn-cancelar-limpar"),
  btnConfirmarLimpar: document.getElementById("btn-confirmar-limpar"),
  toast: document.getElementById("toast-desfazer"),
  btnDesfazer: document.getElementById("btn-desfazer"),
  btnFecharToast: document.getElementById("btn-fechar-toast"),
};

const estado = {
  historico: [],
  rotacao: 0,
  girando: false,
  somLigado: true,
  audio: null,
  snapshotDesfazer: null,
  timerToast: null,
  rafConfete: null,
};

/* ------------------------------------------------------------------ */
/* Desenho da roleta                                                   */
/* ------------------------------------------------------------------ */

function desenharRoleta() {
  const nomes = parseNomes(el.nomes.value);
  const tamanho = el.canvas.clientWidth || 520;
  const dpr = window.devicePixelRatio || 1;
  if (el.canvas.width !== Math.round(tamanho * dpr)) {
    el.canvas.width = Math.round(tamanho * dpr);
    el.canvas.height = Math.round(tamanho * dpr);
  }

  const ctx = el.canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, tamanho, tamanho);

  const centro = tamanho / 2;
  const raio = centro - 4;
  const raioCentro = raio * 0.26; // espaço do botão GIRAR

  if (nomes.length === 0) {
    ctx.beginPath();
    ctx.arc(centro, centro, raio, 0, DOIS_PI);
    ctx.fillStyle = "#3a3a6e";
    ctx.fill();
    ctx.fillStyle = "#c6c6e3";
    ctx.font = `600 ${Math.max(15, tamanho * 0.04)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Adicione nomes para começar", centro, centro - raio * 0.45);
    desenharCentro(ctx, centro, raioCentro);
    return;
  }

  const arco = DOIS_PI / nomes.length;
  const fonteBase = nomes.length <= 8 ? 20 : nomes.length <= 16 ? 16 : nomes.length <= 30 ? 13 : 11;
  const fonte = Math.max(10, fonteBase * (tamanho / 520));
  const larguraMaxTexto = raio - raioCentro - 26;

  nomes.forEach((nome, i) => {
    const inicio = estado.rotacao + i * arco;
    const fim = inicio + arco;

    ctx.beginPath();
    ctx.moveTo(centro, centro);
    ctx.arc(centro, centro, raio, inicio, fim);
    ctx.closePath();
    ctx.fillStyle = CORES[i % CORES.length];
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Nome ao longo do raio, truncado com "…" para nunca sumir
    // atrás do botão central nem vazar da fatia.
    ctx.save();
    ctx.translate(centro, centro);
    ctx.rotate(inicio + arco / 2);
    ctx.font = `700 ${fonte}px system-ui, sans-serif`;
    let rotulo = truncarNome(nome, 22);
    while (rotulo.length > 1 && ctx.measureText(rotulo).width > larguraMaxTexto) {
      rotulo = truncarNome(nome, rotulo.length - 1);
    }
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
    ctx.shadowBlur = 3;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(rotulo, raio - 14, 0);
    ctx.restore();
  });

  desenharCentro(ctx, centro, raioCentro);
}

function desenharCentro(ctx, centro, raioCentro) {
  ctx.beginPath();
  ctx.arc(centro, centro, raioCentro, 0, DOIS_PI);
  ctx.fillStyle = "#1f1f42";
  ctx.fill();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 4;
  ctx.stroke();
}

/* ------------------------------------------------------------------ */
/* Som (WebAudio, sem arquivo externo)                                 */
/* ------------------------------------------------------------------ */

function garantirAudio() {
  if (!estado.audio) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) estado.audio = new AudioCtx();
  }
  if (estado.audio && estado.audio.state === "suspended") {
    estado.audio.resume();
  }
  return estado.audio;
}

function tocarNota(frequencia, inicio, duracao, tipo = "sine", volume = 0.12) {
  const audio = garantirAudio();
  if (!audio || !estado.somLigado) return;
  const oscilador = audio.createOscillator();
  const ganho = audio.createGain();
  oscilador.type = tipo;
  oscilador.frequency.value = frequencia;
  ganho.gain.setValueAtTime(volume, inicio);
  ganho.gain.exponentialRampToValueAtTime(0.001, inicio + duracao);
  oscilador.connect(ganho).connect(audio.destination);
  oscilador.start(inicio);
  oscilador.stop(inicio + duracao);
}

function tocarClique() {
  const audio = garantirAudio();
  if (audio) tocarNota(880, audio.currentTime, 0.05, "square", 0.04);
}

function tocarVitoria() {
  const audio = garantirAudio();
  if (!audio) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((nota, i) => {
    tocarNota(nota, audio.currentTime + i * 0.13, 0.35, "triangle", 0.14);
  });
}

/* ------------------------------------------------------------------ */
/* Confete simples                                                     */
/* ------------------------------------------------------------------ */

function soltarConfete() {
  if (movimentoReduzido.matches) return;
  const canvas = el.confete;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const ctx = canvas.getContext("2d");
  const particulas = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: -20 - Math.random() * canvas.height * 0.35,
    largura: 6 + Math.random() * 7,
    altura: 8 + Math.random() * 8,
    velocidadeY: 2.2 + Math.random() * 3.2,
    velocidadeX: -1.6 + Math.random() * 3.2,
    angulo: Math.random() * DOIS_PI,
    giro: -0.12 + Math.random() * 0.24,
    cor: CORES[Math.floor(Math.random() * CORES.length)],
  }));

  cancelAnimationFrame(estado.rafConfete);
  const comeco = performance.now();
  const duracao = 2800;

  function quadro(agora) {
    const decorrido = agora - comeco;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particulas) {
      p.x += p.velocidadeX;
      p.y += p.velocidadeY;
      p.velocidadeY += 0.03; // gravidade leve
      p.angulo += p.giro;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angulo);
      ctx.globalAlpha = Math.max(0, 1 - decorrido / duracao);
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.largura / 2, -p.altura / 2, p.largura, p.altura);
      ctx.restore();
    }
    if (decorrido < duracao) {
      estado.rafConfete = requestAnimationFrame(quadro);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }
  estado.rafConfete = requestAnimationFrame(quadro);
}

/* ------------------------------------------------------------------ */
/* Atualização da interface                                            */
/* ------------------------------------------------------------------ */

function ajustarAlturaNomes() {
  el.nomes.style.height = "auto";
  el.nomes.style.height = `${el.nomes.scrollHeight}px`;
}

function atualizarInterface() {
  const nomes = parseNomes(el.nomes.value);
  el.contador.textContent = String(nomes.length);

  const duplicados = encontrarDuplicados(nomes);
  el.avisoDuplicados.hidden = duplicados.length === 0;
  el.listaDuplicados.textContent = duplicados
    .map((d) => `${d.nome} (${d.ocorrencias}×)`)
    .join(", ");

  el.historicoVazio.hidden = estado.historico.length > 0;
  el.historicoLista.replaceChildren(
    ...estado.historico.map((nome) => {
      const item = document.createElement("li");
      item.textContent = nome;
      return item;
    })
  );

  el.btnEmbaralhar.disabled = estado.girando || nomes.length < 2;
  el.btnReiniciar.disabled = estado.girando || estado.historico.length === 0;
  el.btnLimpar.disabled =
    estado.girando || (nomes.length === 0 && estado.historico.length === 0);
  el.btnRemoverDuplicados.disabled = estado.girando;

  if (!estado.girando) desenharRoleta();
}

function definirTextoNomes(nomes) {
  el.nomes.value = nomes.join("\n");
  ajustarAlturaNomes();
  atualizarInterface();
}

function travarControles(travado) {
  estado.girando = travado;
  el.btnGirar.disabled = travado;
  el.btnGirar.textContent = travado ? "…" : "GIRAR";
  el.nomes.disabled = travado;
  atualizarInterface();
}

/* ------------------------------------------------------------------ */
/* Giro                                                                */
/* ------------------------------------------------------------------ */

function girar() {
  if (estado.girando) return;
  const nomes = parseNomes(el.nomes.value);
  const resultadoSorteio = sortear(nomes);
  if (!resultadoSorteio) {
    el.resultado.textContent = "Adicione pelo menos um nome para girar. 🙂";
    el.nomes.focus();
    return;
  }
  garantirAudio(); // cria/retoma o AudioContext dentro do gesto do usuário

  const arco = DOIS_PI / nomes.length;
  const desvio = nomes.length > 1 ? (Math.random() - 0.5) * arco * 0.6 : 0;
  const rotacaoAlvoBase =
    ANGULO_PONTEIRO + desvio - (resultadoSorteio.indice + 0.5) * arco;
  const delta =
    (((rotacaoAlvoBase - estado.rotacao) % DOIS_PI) + DOIS_PI) % DOIS_PI;
  const voltas = 5 + Math.floor(Math.random() * 3); // 5 a 7 voltas
  const rotacaoInicial = estado.rotacao;
  const rotacaoFinal = rotacaoInicial + voltas * DOIS_PI + delta;
  const duracao = movimentoReduzido.matches ? 500 : 4200 + Math.random() * 800;

  el.resultado.textContent = "Girando… 🤞";
  travarControles(true);

  let ultimoIndicePonteiro = -1;
  const comeco = performance.now();

  function quadro(agora) {
    const progresso = Math.min((agora - comeco) / duracao, 1);
    const suavizado = 1 - Math.pow(1 - progresso, 3); // easeOutCubic
    estado.rotacao =
      rotacaoInicial + (rotacaoFinal - rotacaoInicial) * suavizado;
    desenharRoleta();

    // Clique sonoro cada vez que uma fatia passa pelo ponteiro.
    const indicePonteiro = Math.floor(
      ((((ANGULO_PONTEIRO - estado.rotacao) % DOIS_PI) + DOIS_PI) % DOIS_PI) / arco
    );
    if (indicePonteiro !== ultimoIndicePonteiro) {
      ultimoIndicePonteiro = indicePonteiro;
      if (progresso > 0) tocarClique();
    }

    if (progresso < 1) {
      requestAnimationFrame(quadro);
      return;
    }

    estado.rotacao = ((estado.rotacao % DOIS_PI) + DOIS_PI) % DOIS_PI;
    estado.historico = registrarHistorico(
      estado.historico,
      resultadoSorteio.sorteado
    );
    travarControles(false);
    definirTextoNomes(resultadoSorteio.restantes);
    el.resultado.textContent =
      resultadoSorteio.restantes.length > 0
        ? `🎉 Sorteado(a): ${resultadoSorteio.sorteado}`
        : `🎉 Sorteado(a): ${resultadoSorteio.sorteado} — era o último nome!`;
    tocarVitoria();
    soltarConfete();
  }
  requestAnimationFrame(quadro);
}

/* ------------------------------------------------------------------ */
/* Limpar com confirmação e desfazer                                   */
/* ------------------------------------------------------------------ */

function fecharToast() {
  el.toast.hidden = true;
  estado.snapshotDesfazer = null;
  clearTimeout(estado.timerToast);
}

function abrirModalLimpar() {
  el.modal.hidden = false;
  el.btnCancelarLimpar.focus();
}

function fecharModalLimpar() {
  el.modal.hidden = true;
  el.btnLimpar.focus();
}

function confirmarLimpar() {
  estado.snapshotDesfazer = {
    texto: el.nomes.value,
    historico: [...estado.historico],
    resultado: el.resultado.textContent,
  };
  estado.historico = [];
  el.modal.hidden = true;
  definirTextoNomes([]);
  el.resultado.textContent = "Tudo limpo. Cole novos nomes para recomeçar.";
  el.toast.hidden = false;
  clearTimeout(estado.timerToast);
  estado.timerToast = setTimeout(fecharToast, 10000);
  el.btnDesfazer.focus();
}

function desfazerLimpar() {
  const snapshot = estado.snapshotDesfazer;
  if (!snapshot) return;
  estado.historico = snapshot.historico;
  el.nomes.value = snapshot.texto;
  el.resultado.textContent = snapshot.resultado;
  fecharToast();
  ajustarAlturaNomes();
  atualizarInterface();
}

/* ------------------------------------------------------------------ */
/* Eventos                                                             */
/* ------------------------------------------------------------------ */

el.btnGirar.addEventListener("click", girar);

el.nomes.addEventListener("input", () => {
  ajustarAlturaNomes();
  atualizarInterface();
});

el.btnEmbaralhar.addEventListener("click", () => {
  definirTextoNomes(embaralhar(parseNomes(el.nomes.value)));
  el.resultado.textContent = "Lista embaralhada! 🔀";
});

el.btnReiniciar.addEventListener("click", () => {
  if (estado.historico.length === 0) return;
  const todos = [...parseNomes(el.nomes.value), ...estado.historico];
  estado.historico = [];
  definirTextoNomes(todos);
  el.resultado.textContent = "Sorteio reiniciado: todos os nomes voltaram para a roleta.";
});

el.btnRemoverDuplicados.addEventListener("click", () => {
  const antes = parseNomes(el.nomes.value);
  const depois = removerDuplicados(antes);
  definirTextoNomes(depois);
  const removidos = antes.length - depois.length;
  el.resultado.textContent =
    removidos === 1
      ? "1 nome repetido removido. ✅"
      : `${removidos} nomes repetidos removidos. ✅`;
});

el.btnSom.addEventListener("click", () => {
  estado.somLigado = !estado.somLigado;
  el.btnSom.textContent = estado.somLigado ? "🔊 Som ligado" : "🔇 Som desligado";
  el.btnSom.setAttribute("aria-pressed", String(estado.somLigado));
  if (estado.somLigado) tocarClique();
});

el.btnLimpar.addEventListener("click", abrirModalLimpar);
el.btnCancelarLimpar.addEventListener("click", fecharModalLimpar);
el.btnConfirmarLimpar.addEventListener("click", confirmarLimpar);
el.btnDesfazer.addEventListener("click", desfazerLimpar);
el.btnFecharToast.addEventListener("click", fecharToast);

el.modal.addEventListener("click", (evento) => {
  if (evento.target === el.modal) fecharModalLimpar();
});

document.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape" && !el.modal.hidden) {
    fecharModalLimpar();
    return;
  }
  if (evento.code !== "Space" || evento.repeat || !el.modal.hidden) return;
  const alvo = evento.target;
  const digitando =
    alvo instanceof HTMLTextAreaElement ||
    alvo instanceof HTMLInputElement ||
    alvo instanceof HTMLSelectElement ||
    alvo.isContentEditable;
  if (digitando) return; // Espaço continua digitando na caixa de nomes
  if (alvo instanceof HTMLButtonElement && alvo !== el.btnGirar) return;
  evento.preventDefault();
  girar();
});

window.addEventListener("resize", () => {
  if (!estado.girando) desenharRoleta();
});

ajustarAlturaNomes();
atualizarInterface();
