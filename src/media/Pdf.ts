import {
  getDocument,
  GlobalWorkerOptions,
  PDFDataRangeTransport,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import worker from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = worker;
export async function pdf(blob: Blob) {
  class Ranges extends PDFDataRangeTransport {
    override requestDataRange(begin: number, end: number) {
      void blob
        .slice(begin, end)
        .arrayBuffer()
        .then((buffer) => this.onDataRange(begin, new Uint8Array(buffer)));
    }
  }
  const range = new Ranges(
    blob.size,
    new Uint8Array(await blob.slice(0, 65536).arrayBuffer()),
  );
  const task = getDocument({
    range,
    disableStream: true,
    disableAutoFetch: true,
    isEvalSupported: false,
    useSystemFonts: true,
  });
  task.onPassword = () => {
    void task.destroy();
  };
  const doc = await task.promise;
  return {
    chapters: Array.from({ length: doc.numPages }, (_, i) => String(i + 1)),
    close: () => task.destroy(),
    async section(i: number) {
      const page = await doc.getPage(i + 1);
      const view = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({
        scale: Math.min(2100 / view.width, 3500 / view.height),
      });
      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.setAttribute("aria-label", "Page " + (i + 1));
      await page.render({ canvasContext: canvas.getContext("2d")!, viewport })
        .promise;
      page.cleanup();
      return canvas;
    },
  };
}
