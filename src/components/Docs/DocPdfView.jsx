import { useEffect, useRef, useState } from 'react';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

/**
 * عارض PDF داخل التطبيق (ملاحظة التجربة 1، 2026-12-13 — كان الملف يُرسل إلى قائمة المشاركة).
 * pdf.js يُحمَّل عند فتح أول PDF فقط، وعامله ملف محلّي من البناء (لا شبكة). كل صفحة تُرسم حين تقترب من الشاشة.
 */
export default function DocPdfView({ blob }) {
  const [pdf, setPdf] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    let doc = null;
    (async () => {
      try {
        const pdfjs = await import('pdfjs-dist');
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        doc = await pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
        if (alive) setPdf(doc); else doc.destroy();
      } catch {
        if (alive) setError(true);
      }
    })();
    return () => { alive = false; doc?.destroy(); };
  }, [blob]);

  if (error) return <p className="addbook-warn">تعذّر عرض الملف — «شارك» يفتحه في تطبيق آخر.</p>;
  if (!pdf) return <div className="docs-preview"><span className="addbook-hint">يُحمَّل…</span></div>;
  return (
    <div className="docs-pdf" dir="ltr">
      {Array.from({ length: pdf.numPages }, (_, i) => <PdfPage key={i} pdf={pdf} n={i + 1} />)}
    </div>
  );
}

function PdfPage({ pdf, n }) {
  const boxRef = useRef(null);
  const canvasRef = useRef(null);
  const [ratio, setRatio] = useState(1.414);   // A4 حتى تُعرف الصفحة
  const [near, setNear] = useState(n <= 2);

  useEffect(() => {
    if (near || !boxRef.current) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true); }, { rootMargin: '600px 0px' });
    io.observe(boxRef.current);
    return () => io.disconnect();
  }, [near]);

  useEffect(() => {
    if (!near) return undefined;
    let task = null;
    let alive = true;
    (async () => {
      const page = await pdf.getPage(n);
      if (!alive || !canvasRef.current || !boxRef.current) return;
      const base = page.getViewport({ scale: 1 });
      setRatio(base.height / base.width);
      const scale = (boxRef.current.clientWidth * (window.devicePixelRatio || 1)) / base.width;
      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      task = page.render({ canvasContext: canvas.getContext('2d'), viewport });
      await task.promise.catch(() => {});
    })();
    return () => { alive = false; task?.cancel(); };
  }, [pdf, n, near]);

  return (
    <div ref={boxRef} className="docs-pdf-page" style={{ aspectRatio: `1 / ${ratio}` }}>
      <canvas ref={canvasRef} aria-label={`صفحة ${n}`} />
      <span className="docs-pdf-num">{n} / {pdf.numPages}</span>
    </div>
  );
}
