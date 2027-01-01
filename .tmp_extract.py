from pathlib import Path
import re, json
p=Path(r'E:\GAME\steamapps\common\Stellaris\localisation\simp_chinese\tutorial_l_simp_chinese.yml')
rows=[]
for line in p.read_text(encoding='utf-8-sig').splitlines():
    m=re.match(r'^\s*([^:]+):\s*"(.*)"\s*$',line)
    if m:
        rows.append((m.group(1),m.group(2)))
for k,v in rows:
    if k.startswith('TUTORIAL_') and k.endswith('_TITLE'):
        print(k+'\t'+v)
