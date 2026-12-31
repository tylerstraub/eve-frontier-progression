"""Refresh the embedded playbook after editing docs/PLAYBOOK.md.

Only the maintainer who changes the guide needs markdown-it-py.
"""
import hashlib
import json
import re
from pathlib import Path
from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parents[1]


def link(match):
    dest = match[1]
    if dest.startswith('https://tylerstraub.github.io/eve-frontier-progression/#'):
        return 'href="#' + dest.split('#', 1)[1] + '"'
    if dest.startswith('../examples/'):
        dest = dest[3:]
    elif re.fullmatch(r'[A-Z]+\.md(#[a-z-]+)?', dest):
        dest = 'docs/' + dest
    else:
        raise ValueError('Review playbook link ' + dest)
    return f'href="{dest}" target="_blank" rel="noopener noreferrer"'


def main():
    source = (ROOT / 'docs/PLAYBOOK.md').read_text(encoding='utf-8')
    renderer = MarkdownIt('commonmark', {'html': False}).enable('table')
    pages = []
    for index, chapter in enumerate(source.split('\n## ')):
        title, _, text = chapter.partition('\n')
        body = re.sub(r'href="([^"]+)"', link, renderer.render(text))
        body = body.replace('<table>', '<div class="scroll"><table>').replace('</table>', '</table></div>')
        pages.append({'title': title if index else 'Start here', 'body': body})
    if len(pages) != 8:
        raise ValueError('Check the navigation in web/more.js')
    digest = hashlib.sha256(source.encode()).hexdigest()
    out = "'use strict';\n// Compiled by tools/playbook.py from docs/PLAYBOOK.md\n"
    out += '// sha256 ' + digest + '\nconst manualChapters=['
    out += ','.join('\n'+json.dumps(p, ensure_ascii=False) for p in pages)
    (ROOT / 'web/playbook.js').write_text(out+'\n];\n', encoding='utf-8')


if __name__ == '__main__':
    main()
