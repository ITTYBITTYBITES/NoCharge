/**
 * PDF export worker (docs/studio/contracts.md §6).
 *
 * Runs off the main thread: receives a full-bleed PNG (blank outline or
 * the composited colored sheet — both produced on the main thread from
 * the single-runtime layers, so WYSIWYG holds) and embeds it as the
 * only page. The document graph is built fresh per export and every
 * reference is nulled after serialization; no ads, no chrome, no
 * watermarks ever enter a Studio PDF.
 */

import { PDFDocument } from 'pdf-lib';

interface PdfWorkerRequest {
  readonly id: number;
  readonly widthPx: number;
  readonly heightPx: number;
  readonly pagePng: ArrayBuffer;
}

interface PdfWorkerSelf {
  readonly postMessage: (message: unknown, transfer?: readonly unknown[]) => void;
  onmessage: ((event: MessageEvent<PdfWorkerRequest>) => void) | null;
}

const workerSelf = self as unknown as PdfWorkerSelf;

workerSelf.onmessage = (event) => {
  const { id, widthPx, heightPx } = event.data;
  let pagePng: ArrayBuffer | null = event.data.pagePng;
  let document: PDFDocument | null = null;
  let bytes: Uint8Array | null = null;
  void (async () => {
    try {
      document = await PDFDocument.create();
      const page = document.addPage([widthPx, heightPx]);
      const image = await document.embedPng(pagePng as ArrayBuffer);
      page.drawImage(image, { x: 0, y: 0, width: widthPx, height: heightPx });
      bytes = await document.save();
      const buffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ) as ArrayBuffer;
      workerSelf.postMessage({ id, ok: true, pdf: buffer }, [buffer]);
    } catch {
      workerSelf.postMessage({ id, ok: false });
    } finally {
      // No retained document graph between exports (contracts §6).
      pagePng = null;
      document = null;
      bytes = null;
    }
  })();
};
