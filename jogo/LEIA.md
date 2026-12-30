# Gameplay do ViSurf

## O que a auditoria achou (medido com pilotos automáticos na mesma onda)

| Problema | Antes | Agora |
|---|---|---|
| Segurar ↑ (velocidade média ÷ velocidade natural da onda) | 1,39 | 1,09 |
| Martelar ↑ | 1,24 | 1,08 |
| Bombear no ritmo | 1,27 (bodyboard) | 1,45 em pé · 1,43 bodyboard |
| Só apertar X a onda toda | nota 8,65 | nota 5,1 |
| Subir e descer com as setas | nota 9,28 | nota 7,0 |
| Queda por desequilíbrio | sorteio, quase nunca | sempre com motivo escrito |

## Módulos (regras puras, sem Three.js)

- `entrada.js`: há quanto tempo cada comando está apertado e com que força (0 a 1). É o encaixe para analógico no futuro.
- `bomba.js`: cada aperto de ↑ é uma bomba. Vale o momento (alto na parede, começando a descer) e o compasso.
- `equilibrio.js`: reserva de prumo e os motivos que a gastam. Também avalia o pouso.
- `manobras.js`: decide entre top turn, snap, batida, re-entry e tail slide; pop e giro do aéreo.
- `julgamento.js`: dificuldade, execução, seção crítica, variedade, fluidez e repetição viram a nota.
- `escola.js`: as 13 lições da Escolinha.

## Onde calibrar

- Força da bomba: `G_BOMBA` no `index.html`. Quanto rende segurar: `BOMBA.resto`.
- Quanto cada erro desequilibra: os números de `atualizarPrumo`.
- Dificuldade de cada manobra: `MANOBRAS` em `julgamento.js`.

Mudou um módulo? Aumente o `?v=` nos imports do `index.html`, senão o navegador de quem já jogou usa o antigo.
