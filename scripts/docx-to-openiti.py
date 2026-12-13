#!/usr/bin/env python3
"""Word (.docx) → OpenITI mARkdown, for books not in OpenITI (e.g. the owner's own).

    python3 scripts/docx-to-openiti.py book.docx out.mARkdown --uri Local.Name.Author-ara1 \
        --title "..." --author "..."

Chapters: a paragraph starting with المقدمة / الفصل … / الخاتمة becomes "### |". A bare
«الفصل الأول» takes the next short paragraph as its title, after any opening verse ﴿…﴾. Text before the first chapter goes
under «عن الكتاب». No page markers: Word's rendered pages are not a printed edition.
Images and empty paragraphs are dropped. Standard library only.

--private      adds «#META# 900.Private :: yes»: only the owner sees the book (server/library/privacy.js).
--short-heads N  a paragraph of at most N words that does not end in . : ؟ ! becomes a chapter
               (for a Word file whose headings are plain short lines, with no الفصل).
"""
import argparse, re, zipfile, html

CHAPTER = re.compile(r'^(المقدمة|مقدمة|الخاتمة|خاتمة|الفصل\s+\S+)\s*[:.]?\s*(.*)$')


def paragraphs(path):
    xml = zipfile.ZipFile(path).read('word/document.xml').decode('utf-8')
    for p in re.findall(r'<w:p[ >].*?</w:p>', xml, flags=re.S):
        text = ''.join(re.findall(r'<w:t[^>]*>(.*?)</w:t>', p, flags=re.S))
        text = re.sub(r'\s+', ' ', html.unescape(text)).strip()
        if text:
            yield text


def convert(paras, uri, title, author, private=False, short_heads=0):
    out = ['######OpenITI#', '',
           f'#META# 000.BookURI\t:: #{uri}',
           f'#META# 020.BookTITLE\t:: {title}',
           f'#META# 010.AuthorNAME\t:: {author}',
           *([f'#META# 900.Private\t:: yes'] if private else []),
           '', '#META#Header#End#', '', '### | عن الكتاب']
    i = 0
    while i < len(paras):
        text = paras[i]
        m = CHAPTER.match(text)
        if m and len(text) < 90:
            name, rest = m.group(1), m.group(2).strip()
            epigraph = []
            if name.startswith('الفصل') and not rest:
                # العنوان في السطر التالي، وقد تسبقه آية افتتاحية ﴿…﴾ تبقى نصاً تحت العنوان
                j = i + 1
                while j < len(paras) and paras[j].startswith(('﴿', '"', '«')) and j - i <= 2:
                    epigraph.append(paras[j])
                    j += 1
                if j < len(paras) and len(paras[j]) < 90:
                    rest = paras[j]
                    i = j
                else:
                    epigraph = []
            out.append(f'### | {name}: {rest}' if rest else f'### | {name}')
            out.extend('# ' + e for e in epigraph)
        elif short_heads and len(text.split()) <= short_heads and not text.endswith(('.', ':', '؟', '!', '؛')):
            out.append(f'### | {text}')
        else:
            out.append('# ' + text)
        i += 1
    return '\n'.join(out) + '\n'


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('docx'); ap.add_argument('out')
    ap.add_argument('--uri', required=True); ap.add_argument('--title', required=True); ap.add_argument('--author', required=True)
    ap.add_argument('--private', action='store_true'); ap.add_argument('--short-heads', type=int, default=0)
    a = ap.parse_args()
    paras = list(paragraphs(a.docx))
    md = convert(paras, a.uri, a.title, a.author, a.private, a.short_heads)
    open(a.out, 'w', encoding='utf-8').write(md)
    print(f'{len(paras)} paragraphs, {md.count(chr(10) + "### |")} chapters → {a.out}')
