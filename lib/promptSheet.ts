/**
 * Reads a prompt sheet PDF in the browser. Prompts are the lines set in a monospace font,
 * and "Video 5: ..." headings say which video they belong to. Nothing is uploaded.
 */
export interface Line { text: string; mono: boolean }
export interface SheetSection { video: number; heading: string; prompts: { title: string; text: string }[] }

const HEADING = /^Video (\d+):\s*(.+)$|^(.+?)\s*\(Video (\d+)\)$/;

export function parseSheet(lines: Line[]): SheetSection[] {
  const sections: SheetSection[] = [];
  let section: SheetSection | undefined;
  let label = '';
  let block: string[] = [];

  const flush = () => {
    if (block.length && section) section.prompts.push({ title: (label || section.heading).slice(0, 120), text: block.join('\n').slice(0, 5000) });
    if (block.length) label = '';
    block = [];
  };

  for (const { text, mono } of lines) {
    if (/^\d+\s*\/\s*\d+$/.test(text)) continue; // page numbers must not split a prompt
    if (mono) { block.push(text); continue; }
    flush();
    const h = HEADING.exec(text);
    if (h) {
      section = { video: Number(h[1] ?? h[4]), heading: h[2] ?? h[3], prompts: [] };
      sections.push(section);
      label = '';
    } else {
      // A short line ending in a colon names the prompt under it, such as "HyperFrames:".
      label = text.length <= 40 && text.endsWith(':') ? text.slice(0, -1) : '';
    }
  }
  flush();
  return sections.filter((s) => s.prompts.length);
}

export async function readPromptSheet(file: File): Promise<SheetSection[]> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const lines: Line[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    let y: number | null = null;
    let text = '';
    let mono = true;
    const end = () => {
      if (text.trim()) lines.push({ text: text.trim(), mono });
      text = ''; mono = true;
    };
    for (const item of content.items) {
      if (!('str' in item)) continue;
      if (y !== null && Math.abs(item.transform[5] - y) > 3) end();
      y = item.transform[5];
      text += item.str;
      if (item.str.trim() && content.styles[item.fontName]?.fontFamily !== 'monospace') mono = false;
    }
    end();
  }
  return parseSheet(lines);
}
