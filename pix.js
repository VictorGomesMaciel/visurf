/* ==========================================================
   CONFIGURE AQUI SEUS DADOS PIX (usado pelo jogo)
   - chave: CPF (só números), e-mail, celular (+55DDDNUMERO) ou chave aleatória
   - nome: até 25 caracteres  |  cidade: até 15 caracteres
   ========================================================== */
const PIX = {
  chave:  "ad2512cd-93af-4150-9a91-f2e40277d062",
  nome:   "VICTOR GOMES MACIEL",
  cidade: "SANTOS",
  mensagem: "Valeu Pro"
};

/* ---------------- PIX (BR Code no padrão do Banco Central) ---------------- */
const limpar = (t, max) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 .@+\-_*]/g, "").slice(0, max);
const campo = (id, v) => id + String(v.length).padStart(2, "0") + v;
function crc16(s) {
  let c = 0xFFFF;
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}
function gerarPix(valor) {
  let conta = campo("00", "br.gov.bcb.pix") + campo("01", PIX.chave.trim());
  if (PIX.mensagem) conta += campo("02", limpar(PIX.mensagem, 40));
  let p = campo("00", "01") + campo("26", conta) + campo("52", "0000") + campo("53", "986");
  if (valor > 0) p += campo("54", valor.toFixed(2));
  p += campo("58", "BR") + campo("59", limpar(PIX.nome, 25)) + campo("60", limpar(PIX.cidade, 15));
  p += campo("62", campo("05", "***")) + "6304";
  return p + crc16(p);
}
// desenha o QR Code (SVG) de um código PIX dentro de um elemento
function desenharQRPix(elemento, valor) {
  const payload = gerarPix(valor);
  if (typeof qrcode === "undefined") { elemento.textContent = "QR indisponível sem internet"; return payload; }
  const q = qrcode(0, "M"); q.addData(payload); q.make();
  elemento.innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  return payload;
}
