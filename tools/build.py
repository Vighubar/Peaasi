# Inlines everything into one HTML file that works offline from a double click.
import re,base64,pathlib
root=pathlib.Path(__file__).resolve().parent.parent
mime={'.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}
uri=lambda p:f'data:{mime[p.suffix]};base64,'+base64.b64encode(p.read_bytes()).decode()
html=(root/'index.html').read_text(); css=(root/'styles.css').read_text(); js=(root/'app.js').read_text()
css=re.sub(r'url\((fonts/[^)]+)\)',lambda m:f'url({uri(root/m[1])})',css)
table=','.join(f'"{p.name}":"{uri(p)}"' for p in sorted((root/'assets').iterdir()))
html=re.sub(r'src="assets/([^"]+)"',lambda m:f'src="{uri(root/"assets"/m[1])}"',html)
js=js.replace("'use strict';","'use strict';\nconst ASSETS={"+table+"};")
js=js.replace("`assets/plate-${c}.svg`","ASSETS[`plate-${c}.svg`]").replace("`assets/${name}.svg`","ASSETS[`${name}.svg`]").replace("`assets/piece-${i}.svg`","ASSETS[`piece-${i}.svg`]").replace("'assets/landscape.svg'","ASSETS['landscape.svg']")
assert 'assets/' not in js
html=html.replace('<link rel="stylesheet" href="styles.css">',f'<style>{css}</style>').replace('<script src="app.js"></script>',f'<script>{js}</script>')
(root/'peaasi.html').write_text(html); print(len(html))
