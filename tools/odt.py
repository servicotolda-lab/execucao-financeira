import re, html, zipfile, sys
PARA = re.compile(r'<text:(p|h)\b([^>/]*)>((?:(?!<text:[ph]\b).)*?)</text:\1>', re.S)
def texto(inner):
    x = re.sub(r'<text:s\s+text:c="(\d+)"\s*/>', lambda m: ' ' * int(m.group(1)), inner)
    x = re.sub(r'<text:s\s*/>', ' ', x); x = x.replace('<text:tab/>', '\t').replace('<text:line-break/>', '\n')
    return html.unescape(re.sub(r'<[^>]+>', '', x))
def paragrafos(xml):
    for m in PARA.finditer(xml):
        yield m, texto(m.group(3))
def substituir(xml, trocas, log, cont):
    def rep(m):
        inner = m.group(3); t = texto(inner); novo = t
        for i, tr in enumerate(trocas):
            a, b = tr[0], tr[1]
            if re.search(a, novo):
                cont[i] = cont.get(i, 0) + 1
                if len(tr) > 2 and cont[i] != tr[2]: continue
                novo = re.sub(a, b, novo)
        if novo == t: return m.group(0)
        if '<draw:' in inner or '<text:p' in inner: log.append(('PULADO (tem imagem/aninhado)', t)); return m.group(0)
        estilo = re.search(r'<text:span text:style-name="([^"]+)"', inner)
        corpo = html.escape(novo, quote=False).replace('\t', '<text:tab/>').replace('\n', '<text:line-break/>')
        corpo = re.sub(r'  +', lambda s: ' <text:s text:c="%d"/>' % (len(s.group(0)) - 1), corpo)
        log.append((t.strip()[:70], novo.strip()[:70]))
        return f'<text:{m.group(1)}{m.group(2)}>' + (f'<text:span text:style-name="{estilo.group(1)}">{corpo}</text:span>' if estilo else corpo) + f'</text:{m.group(1)}>'
    return PARA.sub(rep, xml)
def aplicar(origem, destino, trocas):
    zi = zipfile.ZipFile(origem); zo = zipfile.ZipFile(destino, 'w')
    log = []; cont = {}
    for item in zi.infolist():
        dados = zi.read(item.filename)
        if item.filename in ('content.xml', 'styles.xml'):
            dados = substituir(dados.decode(), trocas, log, cont).encode()
        zo.writestr(item, dados, compress_type=zipfile.ZIP_STORED if item.filename == 'mimetype' else zipfile.ZIP_DEFLATED)
    zo.close()
    return log
if __name__ == '__main__':
    x = zipfile.ZipFile(sys.argv[1])
    for nome in ('content.xml', 'styles.xml'):
        for m, t in paragrafos(x.read(nome).decode()):
            if t.strip(): print(nome[:1], '|', t.strip()[:110])
