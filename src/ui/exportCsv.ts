import type { WordCount } from '../types';

// Ponto e vírgula é o separador que o Excel em português espera ao abrir
// um CSV com duplo clique; Google Planilhas e LibreOffice detectam sozinhos.
export const CSV_SEPARATOR = ';';
export const CSV_FILENAME = 'frequencia-palavras.csv';

// Marca de ordem de bytes: faz o Excel ler o arquivo como UTF-8 (acentos).
const UTF8_BOM = String.fromCharCode(0xfeff);
const NEEDS_QUOTES = new RegExp(`["${CSV_SEPARATOR}\\r\\n]`);

function escapeField(value: string): string {
  return NEEDS_QUOTES.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function toCsv(rows: WordCount[]): string {
  const lines = [
    ['palavra', 'ocorrencias'],
    ...rows.map(({ word, count }) => [word, String(count)]),
  ];
  return lines
    .map((fields) => fields.map(escapeField).join(CSV_SEPARATOR))
    .join('\r\n');
}

export function downloadCsv(rows: WordCount[]): void {
  const blob = new Blob([UTF8_BOM + toCsv(rows)], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = CSV_FILENAME;
  link.click();

  URL.revokeObjectURL(url);
}
