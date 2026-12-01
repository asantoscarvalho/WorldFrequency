// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CSV_FILENAME, downloadCsv, toCsv } from './exportCsv';

describe('toCsv', () => {
  it('gera cabeçalho e uma linha por palavra, separados por ponto e vírgula', () => {
    expect(
      toCsv([
        { word: 'gato', count: 2 },
        { word: 'ação', count: 1 },
      ]),
    ).toBe('palavra;ocorrencias\r\ngato;2\r\nação;1');
  });

  it('gera só o cabeçalho quando não há palavras', () => {
    expect(toCsv([])).toBe('palavra;ocorrencias');
  });

  it('mantém apóstrofos e hífens sem aspas', () => {
    expect(
      toCsv([
        { word: "don't", count: 1 },
        { word: 'bem-vindo', count: 1 },
      ]),
    ).toBe("palavra;ocorrencias\r\ndon't;1\r\nbem-vindo;1");
  });

  it('protege campos com aspas, separador ou quebra de linha', () => {
    expect(
      toCsv([
        { word: 'a"b', count: 1 },
        { word: 'a;b', count: 1 },
        { word: 'a\nb', count: 1 },
      ]),
    ).toBe('palavra;ocorrencias\r\n"a""b";1\r\n"a;b";1\r\n"a\nb";1');
  });
});

describe('downloadCsv', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('baixa um arquivo CSV em UTF-8 com o conteúdo da tabela', async () => {
    // O jsdom não implementa URLs de Blob nem downloads; simulamos os dois.
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:fake');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe(CSV_FILENAME);
        expect(this.href).toBe('blob:fake');
      });

    const rows = [{ word: 'café', count: 3 }];
    downloadCsv(rows);

    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');

    const blob = createObjectURL.mock.calls[0]?.[0];
    expect(blob?.type).toBe('text/csv;charset=utf-8');
    const bytes = new Uint8Array((await blob?.arrayBuffer()) ?? []);
    // EF BB BF = marca UTF-8 que o Excel usa para reconhecer acentos.
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);
    // O TextDecoder descarta a marca UTF-8; o resto é o CSV puro.
    expect(new TextDecoder().decode(bytes)).toBe(toCsv(rows));
  });
});
