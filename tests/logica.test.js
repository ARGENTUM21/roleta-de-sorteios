"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const {
  parseNomes,
  normalizarNome,
  encontrarDuplicados,
  removerDuplicados,
  embaralhar,
  sortearIndice,
  sortear,
  registrarHistorico,
  truncarNome,
} = require("../logica.js");

/** RNG determinístico: devolve os valores da lista, em ciclo. */
function rngFixo(valores) {
  let i = 0;
  return () => valores[i++ % valores.length];
}

/* ---------------- parseNomes ---------------- */

test("parseNomes separa um nome por linha", () => {
  assert.deepEqual(parseNomes("Ana\nBruno\nCarla"), ["Ana", "Bruno", "Carla"]);
});

test("parseNomes ignora linhas vazias e espaços nas pontas", () => {
  assert.deepEqual(parseNomes("  Ana  \n\n\n Bruno\n   \nCarla "), [
    "Ana",
    "Bruno",
    "Carla",
  ]);
});

test("parseNomes aceita quebras de linha do Windows (CRLF)", () => {
  assert.deepEqual(parseNomes("Ana\r\nBruno\r\n"), ["Ana", "Bruno"]);
});

test("parseNomes reduz espaços internos repetidos", () => {
  assert.deepEqual(parseNomes("Maria   Clara\nJoão\tPedro"), [
    "Maria Clara",
    "João Pedro",
  ]);
});

test("parseNomes devolve lista vazia para texto vazio ou inválido", () => {
  assert.deepEqual(parseNomes(""), []);
  assert.deepEqual(parseNomes("   \n  \n"), []);
  assert.deepEqual(parseNomes(null), []);
  assert.deepEqual(parseNomes(undefined), []);
});

/* ---------------- normalizarNome / duplicados ---------------- */

test("normalizarNome ignora caixa e espaçamento", () => {
  assert.equal(normalizarNome("  ANA   Maria "), "ana maria");
  assert.equal(normalizarNome("ana maria"), normalizarNome("Ana  Maria"));
});

test("normalizarNome mantém acentos (José ≠ Jose)", () => {
  assert.notEqual(normalizarNome("José"), normalizarNome("Jose"));
});

test("encontrarDuplicados detecta repetidos sem diferenciar caixa/espaços", () => {
  const duplicados = encontrarDuplicados(["Ana", "Bruno", " ana ", "ANA", "Carla"]);
  assert.deepEqual(duplicados, [{ nome: "Ana", ocorrencias: 3 }]);
});

test("encontrarDuplicados devolve vazio quando não há repetidos", () => {
  assert.deepEqual(encontrarDuplicados(["Ana", "Bruno", "Carla"]), []);
  assert.deepEqual(encontrarDuplicados([]), []);
});

test("encontrarDuplicados lista cada nome repetido uma única vez", () => {
  const duplicados = encontrarDuplicados(["Ana", "Bruno", "ana", "bruno", "bruno"]);
  assert.deepEqual(duplicados, [
    { nome: "Ana", ocorrencias: 2 },
    { nome: "Bruno", ocorrencias: 3 },
  ]);
});

test("removerDuplicados mantém a primeira ocorrência e a ordem", () => {
  assert.deepEqual(
    removerDuplicados(["Bruno", "Ana", " bruno ", "Carla", "ANA"]),
    ["Bruno", "Ana", "Carla"]
  );
});

test("removerDuplicados não altera a lista original", () => {
  const original = ["Ana", "ana", "Bruno"];
  removerDuplicados(original);
  assert.deepEqual(original, ["Ana", "ana", "Bruno"]);
});

/* ---------------- embaralhar ---------------- */

test("embaralhar devolve os mesmos nomes, sem perder nem repetir", () => {
  const nomes = ["Ana", "Bruno", "Carla", "Diego", "Elisa"];
  const embaralhados = embaralhar(nomes);
  assert.deepEqual([...embaralhados].sort(), [...nomes].sort());
});

test("embaralhar não altera a lista original", () => {
  const original = ["Ana", "Bruno", "Carla"];
  embaralhar(original, rngFixo([0]));
  assert.deepEqual(original, ["Ana", "Bruno", "Carla"]);
});

test("embaralhar com RNG fixo produz ordem determinística", () => {
  // rng sempre 0: troca cada posição com a primeira.
  assert.deepEqual(embaralhar(["A", "B", "C", "D"], rngFixo([0])), [
    "B",
    "C",
    "D",
    "A",
  ]);
});

test("embaralhar lida com lista vazia e de um nome só", () => {
  assert.deepEqual(embaralhar([]), []);
  assert.deepEqual(embaralhar(["Ana"]), ["Ana"]);
});

/* ---------------- sortear ---------------- */

test("sortearIndice devolve -1 para lista vazia", () => {
  assert.equal(sortearIndice(0), -1);
  assert.equal(sortearIndice(-3), -1);
});

test("sortearIndice respeita os limites da lista", () => {
  assert.equal(sortearIndice(5, rngFixo([0])), 0);
  assert.equal(sortearIndice(5, rngFixo([0.999])), 4);
  assert.equal(sortearIndice(5, rngFixo([1])), 4); // rng devolvendo 1 não quebra
});

test("sortear devolve o sorteado e remove ele dos restantes", () => {
  const resultado = sortear(["Ana", "Bruno", "Carla"], rngFixo([0.5]));
  assert.equal(resultado.sorteado, "Bruno");
  assert.equal(resultado.indice, 1);
  assert.deepEqual(resultado.restantes, ["Ana", "Carla"]);
});

test("sortear não altera a lista original", () => {
  const original = ["Ana", "Bruno"];
  sortear(original, rngFixo([0]));
  assert.deepEqual(original, ["Ana", "Bruno"]);
});

test("sortear devolve null quando não há nomes", () => {
  assert.equal(sortear([]), null);
});

test("sorteios seguidos nunca repetem o mesmo nome até esvaziar a lista", () => {
  let restantes = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Felipe"];
  const sorteados = [];
  while (restantes.length > 0) {
    const resultado = sortear(restantes);
    sorteados.push(resultado.sorteado);
    restantes = resultado.restantes;
  }
  assert.equal(new Set(sorteados).size, 6);
  assert.deepEqual([...sorteados].sort(), [
    "Ana",
    "Bruno",
    "Carla",
    "Diego",
    "Elisa",
    "Felipe",
  ]);
});

/* ---------------- histórico ---------------- */

test("registrarHistorico acrescenta o sorteado ao fim", () => {
  assert.deepEqual(registrarHistorico(["Ana"], "Bruno"), ["Ana", "Bruno"]);
  assert.deepEqual(registrarHistorico([], "Ana"), ["Ana"]);
});

test("registrarHistorico não altera o histórico original nem aceita vazio", () => {
  const original = ["Ana"];
  assert.deepEqual(registrarHistorico(original, "  "), ["Ana"]);
  assert.deepEqual(registrarHistorico(original, ""), ["Ana"]);
  assert.deepEqual(original, ["Ana"]);
});

/* ---------------- truncarNome ---------------- */

test("truncarNome mantém nomes curtos intactos", () => {
  assert.equal(truncarNome("Ana"), "Ana");
  assert.equal(truncarNome("Nome com 22 caracteres!".slice(0, 22)), "Nome com 22 caracteres");
});

test("truncarNome corta nomes longos com reticências", () => {
  const resultado = truncarNome("Alexandra Constantina de Albuquerque");
  assert.equal(resultado.length, 22);
  assert.ok(resultado.endsWith("…"));
  assert.equal(resultado, "Alexandra Constantina…".slice(0, 22));
});

test("truncarNome respeita o máximo informado", () => {
  assert.equal(truncarNome("Alexandra", 5), "Alex…");
  assert.equal(truncarNome("Alexandra", 1), "…");
  assert.equal(truncarNome("Alexandra", 0), "");
});

test("truncarNome não deixa espaço antes das reticências", () => {
  assert.equal(truncarNome("Maria Clara Souza", 12), "Maria Clara…");
});
