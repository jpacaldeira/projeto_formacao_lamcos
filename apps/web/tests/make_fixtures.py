"""Generate tiny original EPUB/PDF fixtures; no downloaded or copyrighted content."""
from pathlib import Path
from zipfile import ZipFile, ZIP_STORED, ZIP_DEFLATED
root = Path(__file__).parent / 'fixtures'
root.mkdir(exist_ok=True)
with ZipFile(root / 'amostra.epub', 'w') as book:
    book.writestr('mimetype', 'application/epub+zip', compress_type=ZIP_STORED)
    book.writestr('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>', compress_type=ZIP_DEFLATED)
    book.writestr('OEBPS/content.opf', '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">orelha-test-1</dc:identifier><dc:title>Amostra local Orelha</dc:title><dc:language>pt-BR</dc:language><meta property="dcterms:modified">2026-11-16T00:00:00Z</meta></metadata><manifest><item id="c1" href="chapter.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="c1"/></spine></package>', compress_type=ZIP_DEFLATED)
    book.writestr('OEBPS/chapter.xhtml', '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Amostra</title></head><body><h1>O jardim de teste</h1><p>Clara abriu o portão e encontrou um caderno na varanda. Este texto original verifica a leitura de EPUB local.</p><script>parent.postMessage("unsafe-script-ran", "*")</script></body></html>', compress_type=ZIP_DEFLATED)
    book.writestr('OEBPS/nav.xhtml', '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Sumário</title></head><body><nav epub:type="toc"><ol><li><a href="chapter.xhtml">O jardim de teste</a></li></ol></nav></body></html>', compress_type=ZIP_DEFLATED)
objects = [b'<< /Type /Catalog /Pages 2 0 R >>', b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>', b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 500] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>']
stream=b'BT /F1 20 Tf 40 420 Td (Amostra local Orelha) Tj ET'
objects += [b'<< /Length '+str(len(stream)).encode()+b' >>\nstream\n'+stream+b'\nendstream', b'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
pdf=b'%PDF-1.4\n'; offsets=[0]
for i,obj in enumerate(objects,1):
    offsets.append(len(pdf)); pdf+=str(i).encode()+b' 0 obj\n'+obj+b'\nendobj\n'
xref=len(pdf); pdf+=b'xref\n0 6\n0000000000 65535 f \n'+b''.join(f'{n:010} 00000 n \n'.encode() for n in offsets[1:])+b'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+str(xref).encode()+b'\n%%EOF\n'
(root / 'amostra.pdf').write_bytes(pdf)
(root / 'invalido.epub').write_bytes(b'arquivo invalido de teste')
