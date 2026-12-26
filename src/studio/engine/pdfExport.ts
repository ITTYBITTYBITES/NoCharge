/**
 * Main-thread side of Studio PDF export (docs/studio/contracts.md §6).
 *
 * The composited sheet PNG is handed to the pdf worker; the resulting
 * Blob's object URL is created by the caller, downloaded once, and
 * revoked immediately after the download triggers. No cached URLs, no
 * retained pixel buffers after handoff.
 */

let nextRequestId = 1;

export function canvasToPngBuffer(canvas: HTMLCanvasElement): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not render the sheet to PNG.'));
        return;
      }
      void blob
        .arrayBuffer()
        .then(resolve)
        .catch(() => reject(new Error('Could not read the rendered PNG.')));
    }, 'image/png');
  });
}

interface PdfWorkerReply {
  readonly id: number;
  readonly ok: boolean;
  readonly pdf?: ArrayBuffer;
}

export async function exportStudioPdf(args: {
  readonly widthPx: number;
  readonly heightPx: number;
  readonly pagePng: ArrayBuffer;
}): Promise<Blob> {
  const worker = new Worker(new URL('./pdf.worker.ts', import.meta.url), {
    type: 'module',
  });
  const id = nextRequestId;
  nextRequestId += 1;
  try {
    const reply = (await new Promise<PdfWorkerReply>((resolve, reject) => {
      const timer = window.setTimeout(
        () => reject(new Error('PDF export timed out.')),
        60_000,
      );
      worker.onmessage = (event: MessageEvent<PdfWorkerReply>) => {
        if (event.data.id !== id) return;
        window.clearTimeout(timer);
        resolve(event.data);
      };
      worker.onerror = () => {
        window.clearTimeout(timer);
        reject(new Error('PDF export worker failed.'));
      };
      worker.postMessage({
        id,
        widthPx: args.widthPx,
        heightPx: args.heightPx,
        pagePng: args.pagePng,
      });
    })) as PdfWorkerReply;
    if (!reply.ok || !reply.pdf) throw new Error('PDF export failed.');
    return new Blob([reply.pdf], { type: 'application/pdf' });
  } finally {
    worker.terminate();
  }
}

/** Trigger one download and revoke the object URL right after. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
