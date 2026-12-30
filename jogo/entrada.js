/* ENTRADA: os comandos do surfista, sem saber de onde vieram (teclado, toque ou, no futuro, um controle analógico).
   A física lê DAQUI o tempo de cada comando (há quanto tempo está apertado, quando soltou, se acabou de apertar).
   Pra ligar um controle analógico depois: basta escrever ENT.forca.sobe / ENT.forca.desce (0…1) a cada quadro. Nada mais muda na física. */
export const COMANDOS = ["sobe", "desce", "bomba", "freia"];
export function criarEntrada() {
  const ENT = { t: 0, on: {}, desde: {}, dur: {}, solto: {}, apertou: {}, soltou: {}, forca: { sobe: 1, desce: 1 } };
  for (const k of COMANDOS) { ENT.on[k] = false; ENT.desde[k] = -99; ENT.dur[k] = 0; ENT.solto[k] = 99; ENT.apertou[k] = ENT.soltou[k] = false; }
  /* tec = { sobe, desce, bomba, freia } ligados/desligados. Chame uma vez por passo da física */
  ENT.ler = (tec, dt) => {
    ENT.t += dt;
    for (const k of COMANDOS) {
      const v = !!tec[k]; ENT.apertou[k] = v && !ENT.on[k]; ENT.soltou[k] = !v && ENT.on[k];
      if (ENT.apertou[k]) { ENT.desde[k] = ENT.t; ENT.dur[k] = 0; }
      if (v) { ENT.dur[k] += dt; ENT.solto[k] = 0; } else ENT.solto[k] += dt;        // dur fica guardado depois de soltar: é a duração do último toque
      ENT.on[k] = v;
    }
    return ENT;
  };
  return ENT;
}
