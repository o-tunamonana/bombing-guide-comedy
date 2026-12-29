from pathlib import Path
import base64,json,sys
p=Path(__file__).resolve().parents[1]/'web'
html=(p/'index.html').read_text()
assets={f.name:base64.b64encode(f.read_bytes()).decode() for f in (p/'assets').iterdir() if f.suffix in ('.glb','.mp3')}
js=(p/'game.js').read_text().replace('</script','<\\/script')
html=html.replace('<link rel="stylesheet" href="./style.css?v=27">','<style>'+(p/'style.css').read_text()+'</style>')
html=html.replace('src="./assets/theater-first-person.png"','src="data:image/png;base64,'+base64.b64encode((p/'assets/theater-first-person.png').read_bytes()).decode()+'"')
html=html.replace('<script defer src="./game.js?v=27"></script>','<script>globalThis.__COLD_STAGE_PACK__='+json.dumps(assets,separators=(',',':'))+';</script><script>'+js+'</script>')
html=html.replace('href="./about.html"','href="https://cold-stage-guide-final.unaqian5566.chatgpt.site/about"')
assert './game.js' not in html and './style.css' not in html and len(assets)==11
out=Path(sys.argv[1]);out.write_text(html);print(out, out.stat().st_size)
