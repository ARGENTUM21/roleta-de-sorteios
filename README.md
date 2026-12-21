# 🎡 Roleta de Sorteios para Nomes

![Roleta de Sorteios](docs/capa.svg)

[![testes](https://github.com/ARGENTUM21/roleta-de-sorteios/actions/workflows/testes.yml/badge.svg)](https://github.com/ARGENTUM21/roleta-de-sorteios/actions/workflows/testes.yml) ![licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-green) ![testes](https://img.shields.io/badge/testes-28%20testes-brightgreen)

Roleta de nomes simples e divertida para sorteios sem repetição: amigo
secreto, brindes, dinâmicas de sala de aula, quem paga o café… Cole a
lista, gire e pronto.

🌐 **Versão publicada:** https://sites.google.com/view/roleta-de-sorteios-para-nomes/full-page-embed

Este repositório é a versão em código aberto da mesma roleta, feita só
com **HTML, CSS e JavaScript puros** — sem framework, sem build e sem
nenhuma dependência.

## Como rodar localmente

Não precisa instalar nada. Clone o repositório e abra o `index.html`
no navegador:

```bash
git clone https://github.com/ARGENTUM21/roleta-de-sorteios.git
cd roleta-de-sorteios
# abra o index.html no seu navegador (dois cliques já resolvem)
```

Se preferir servir por HTTP local:

```bash
python3 -m http.server 8000
# depois acesse http://localhost:8000
```

## Funcionalidades

- 📋 **Cole os nomes**, um por linha (a caixa de texto cresce conforme a lista aumenta)
- 🎡 **Roleta animada** em canvas, com desaceleração suave e botão central **GIRAR**
- ⌨️ **Tecla Espaço** também gira a roleta
- 🚫🔁 **Sorteio sem repetição**: quem sai é removido da lista automaticamente
- 🧾 **Histórico** de sorteados, na ordem em que saíram
- 🔀 **Embaralhar** a ordem dos nomes na roleta
- ↩️ **Reiniciar sorteio**: devolve todos os sorteados para a lista
- ⚠️ **Aviso de nomes duplicados** (ignora maiúsculas e espaços extras), com botão para **remover os repetidos**
- 🗑️ **Limpar** com confirmação antes e opção de **desfazer** depois
- 🔊 **Som liga/desliga**: cliques da roleta e fanfarra da vitória gerados com WebAudio, sem arquivo de áudio externo
- 🎉 **Confete** ao anunciar o sorteado
- ✂️ **Nomes longos truncados com "…"** na roleta, sem sumir atrás do botão central
- 📱 **Responsivo**: funciona bem no celular e no computador
- ♿ Respeita `prefers-reduced-motion` (giro curto e sem confete) e anuncia o resultado para leitores de tela

## Estrutura do projeto

```
roleta-de-sorteios/
├── index.html          # estrutura da página
├── style.css           # visual e responsividade
├── logica.js           # lógica pura (parse, duplicados, sorteio, histórico)
├── script.js           # interface: desenho, animação, som, confete, eventos
├── tests/
│   └── logica.test.js  # testes da lógica pura
├── package.json        # apenas o script de testes (zero dependências)
├── LICENSE
└── README.md
```

A regra de negócio fica isolada em `logica.js`, sem acesso ao DOM:
as funções recebem valores e devolvem valores novos, sem alterar os
arrays recebidos. O mesmo arquivo funciona no navegador
(`window.RoletaLogica`) e no Node (`module.exports`), o que permite
testar a lógica sem abrir a página.

## Testes

Os testes usam o runner nativo do Node (`node --test`), sem instalar
nada. Requer Node.js 18 ou mais recente:

```bash
npm test
# ou diretamente:
node --test
```

Cobrem o parse da lista de nomes, a detecção e remoção de duplicados,
o embaralhamento, o sorteio sem repetição até esvaziar a lista, o
histórico de sorteados e o truncamento de nomes longos.

## Tecnologias

- HTML5 + CSS3 (grid/flex, media queries)
- JavaScript puro (ES2020), Canvas 2D e WebAudio API
- Node.js apenas para rodar os testes

## Licença

[MIT](LICENSE) © 2026 Gianlucas Santos
