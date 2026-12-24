/**
 * Doações por PIX: o código "Copia e Cola" (BR Code estático, padrão do Banco Central) que
 * também vira o QR Code. Para trocar o recebedor, basta mudar os dados abaixo.
 * Use uma chave aleatória: ela fica pública no site e no repositório.
 */
export const RECEBEDOR = {
  chave: '95d18fd8-68b8-4635-82e8-b810082b0649',
  nome: 'Lua Leal Cruz', // até 25 caracteres, sem acento, como aparece no banco
  cidade: 'SERRA', // até 15 caracteres, sem acento
  identificador: '27BRASIS', // aparece no extrato: dá para saber que a doação veio do site
}

/** Campo no formato do BR Code: id (2 dígitos) + tamanho (2 dígitos) + valor. */
const campo = (id: string, valor: string) => id + String(valor.length).padStart(2, '0') + valor

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do código. */
function crc16(texto: string) {
  let crc = 0xffff
  for (const c of texto) {
    crc ^= c.charCodeAt(0) << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Sem valor fixo: quem doa escolhe quanto, no app do banco. */
export function codigoPix({ chave, nome, cidade, identificador } = RECEBEDOR) {
  const corpo =
    campo('00', '01') +
    campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', chave)) +
    campo('52', '0000') +
    campo('53', '986') + // real
    campo('58', 'BR') +
    campo('59', nome) +
    campo('60', cidade) +
    campo('62', campo('05', identificador)) +
    '6304'
  return corpo + crc16(corpo)
}
