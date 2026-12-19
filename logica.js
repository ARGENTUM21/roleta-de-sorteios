/**
 * Lógica pura da Roleta de Sorteios.
 *
 * Sem acesso ao DOM, sem efeitos colaterais: todas as funções recebem
 * valores e devolvem valores novos (nunca alteram os arrays recebidos).
 * Isso permite testar tudo com `node --test` e reutilizar no navegador.
 *
 * Compatível com navegador (expõe `window.RoletaLogica`) e com Node
 * (`module.exports`), sem nenhuma dependência.
 */
(function (global) {
  "use strict";

  /**
   * Transforma o texto da caixa de nomes em uma lista limpa:
   * um nome por linha, sem espaços nas pontas e sem linhas vazias.
   * Espaços internos repetidos são reduzidos a um só.
   *
   * @param {string} texto
   * @returns {string[]}
   */
  function parseNomes(texto) {
    if (typeof texto !== "string") return [];
    return texto
      .split(/\r?\n/)
      .map((linha) => linha.trim().replace(/\s+/g, " "))
      .filter((linha) => linha.length > 0);
  }

  /**
   * Chave de comparação de um nome: ignora maiúsculas/minúsculas e
   * diferenças de espaçamento. Acentos são mantidos de propósito,
   * para "José" e "Jose" continuarem sendo nomes diferentes.
   *
   * @param {string} nome
   * @returns {string}
   */
  function normalizarNome(nome) {
    return String(nome).trim().replace(/\s+/g, " ").toLowerCase();
  }

  /**
   * Encontra os nomes repetidos da lista (comparação insensível a
   * maiúsculas e espaços). Devolve cada nome repetido uma única vez,
   * na forma da primeira ocorrência, com a quantidade de repetições.
   *
   * @param {string[]} nomes
   * @returns {{ nome: string, ocorrencias: number }[]}
   */
  function encontrarDuplicados(nomes) {
    const contagem = new Map();
    for (const nome of nomes) {
      const chave = normalizarNome(nome);
      if (!chave) continue;
      const registro = contagem.get(chave);
      if (registro) {
        registro.ocorrencias += 1;
      } else {
        contagem.set(chave, { nome: nome.trim(), ocorrencias: 1 });
      }
    }
    return [...contagem.values()].filter((r) => r.ocorrencias > 1);
  }

  /**
   * Remove os nomes repetidos, mantendo a primeira ocorrência de cada um
   * e a ordem original da lista.
   *
   * @param {string[]} nomes
   * @returns {string[]} nova lista, sem alterar a recebida
   */
  function removerDuplicados(nomes) {
    const vistos = new Set();
    const resultado = [];
    for (const nome of nomes) {
      const chave = normalizarNome(nome);
      if (!chave || vistos.has(chave)) continue;
      vistos.add(chave);
      resultado.push(nome.trim().replace(/\s+/g, " "));
    }
    return resultado;
  }

  /**
   * Embaralha uma cópia da lista (Fisher–Yates).
   *
   * @param {string[]} nomes
   * @param {() => number} [rng] gerador de números em [0, 1)
   * @returns {string[]} nova lista embaralhada
   */
  function embaralhar(nomes, rng = Math.random) {
    const copia = [...nomes];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  }

  /**
   * Sorteia um índice válido para uma lista com `quantidade` itens.
   *
   * @param {number} quantidade
   * @param {() => number} [rng]
   * @returns {number} índice sorteado, ou -1 se a lista estiver vazia
   */
  function sortearIndice(quantidade, rng = Math.random) {
    if (!Number.isInteger(quantidade) || quantidade <= 0) return -1;
    const indice = Math.floor(rng() * quantidade);
    // Protege contra um rng que devolva exatamente 1.
    return Math.min(indice, quantidade - 1);
  }

  /**
   * Sorteia um nome sem repetição: devolve o sorteado e a lista restante
   * (sem ele), para a próxima rodada não sortear a mesma pessoa de novo.
   *
   * @param {string[]} nomes
   * @param {() => number} [rng]
   * @returns {{ sorteado: string, indice: number, restantes: string[] } | null}
   *   null quando não há nenhum nome para sortear
   */
  function sortear(nomes, rng = Math.random) {
    const indice = sortearIndice(nomes.length, rng);
    if (indice === -1) return null;
    return {
      sorteado: nomes[indice],
      indice,
      restantes: nomes.filter((_, i) => i !== indice),
    };
  }

  /**
   * Acrescenta um sorteado ao histórico, devolvendo um novo histórico.
   * Entradas vazias são ignoradas.
   *
   * @param {string[]} historico
   * @param {string} sorteado
   * @returns {string[]}
   */
  function registrarHistorico(historico, sorteado) {
    const nome = typeof sorteado === "string" ? sorteado.trim() : "";
    if (!nome) return [...historico];
    return [...historico, nome];
  }

  /**
   * Trunca um nome longo para caber na fatia da roleta, terminando com "…".
   * O resultado nunca passa de `maximo` caracteres (o "…" conta como um).
   *
   * @param {string} nome
   * @param {number} [maximo]
   * @returns {string}
   */
  function truncarNome(nome, maximo = 22) {
    const texto = String(nome).trim();
    if (!Number.isInteger(maximo) || maximo < 1) return "";
    if (texto.length <= maximo) return texto;
    if (maximo === 1) return "…";
    return texto.slice(0, maximo - 1).trimEnd() + "…";
  }

  const api = {
    parseNomes,
    normalizarNome,
    encontrarDuplicados,
    removerDuplicados,
    embaralhar,
    sortearIndice,
    sortear,
    registrarHistorico,
    truncarNome,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  global.RoletaLogica = api;
})(typeof window !== "undefined" ? window : globalThis);
