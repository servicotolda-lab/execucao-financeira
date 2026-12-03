// Extrai o texto de um PDF no navegador. PDF com texto: lê direto. PDF escaneado (imagem): usa OCR em português.
// Tudo roda no próprio navegador, sem enviar o arquivo para fora.
const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
const TESSERACT = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js';

function linhasDoTexto(itens) {
  const porY = new Map();
  for (const it of itens) {
    if (!it.str?.trim()) continue;
    const y = Math.round(it.transform[5] / 3);
    if (!porY.has(y)) porY.set(y, []);
    porY.get(y).push(it);
  }
  return [...porY.entries()].sort((a, b) => b[0] - a[0])
    .map(([, its]) => its.sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str.trim()).join(' ')).join('\n');
}

export async function textoDoPDF(arquivo, aoAvancar = () => {}) {
  const pdfjs = await import(PDFJS);
  pdfjs.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  const pdf = await pdfjs.getDocument({ data: await arquivo.arrayBuffer() }).promise;
  const paginas = [];
  let ocr = null;
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const pagina = await pdf.getPage(n);
      let texto = linhasDoTexto((await pagina.getTextContent()).items);
      if (texto.replace(/\s/g, '').length < 80) {
        aoAvancar(`Lendo a página ${n} de ${pdf.numPages} (imagem, leitura por OCR)…`);
        if (!ocr) { const T = (await import(TESSERACT)).default; ocr = await T.createWorker('por'); }
        const vista = pagina.getViewport({ scale: 2.8 });
        const tela = document.createElement('canvas');
        tela.width = vista.width; tela.height = vista.height;
        await pagina.render({ canvasContext: tela.getContext('2d'), viewport: vista }).promise;
        texto = (await ocr.recognize(tela)).data.text;
      } else {
        aoAvancar(`Lendo a página ${n} de ${pdf.numPages}…`);
      }
      paginas.push(texto);
    }
  } finally {
    if (ocr) await ocr.terminate();
  }
  return paginas.join('\n<<PAGINA>>\n');
}
