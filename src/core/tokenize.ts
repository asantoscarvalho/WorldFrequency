// Uma palavra é uma sequência de letras (com acentos/marcas combinantes),
// podendo ter apóstrofos ou hífens internos: "don't", "bem-vindo".
// Números, pontuação e emojis ficam de fora.
const WORD_PATTERN = /[\p{L}\p{M}]+(?:['-][\p{L}\p{M}]+)*/gu;

// Apóstrofo tipográfico (U+2019) e hífen Unicode (U+2010) viram as versões
// ASCII, para que "don’t" e "don't" contem como a mesma palavra.
const TYPOGRAPHIC_APOSTROPHE = /\u{2019}/gu;
const UNICODE_HYPHEN = /\u{2010}/gu;

export function tokenize(text: string): string[] {
  const normalized = text
    .normalize('NFC')
    .replace(TYPOGRAPHIC_APOSTROPHE, "'")
    .replace(UNICODE_HYPHEN, '-')
    .toLowerCase();

  return normalized.match(WORD_PATTERN) ?? [];
}
