# The Slot - source

`build.py` turns `content/` (markdown parts, source tables and JSON data) into the static site at the repo root.

    SLOT_REPORT=src/content SLOT_OUT=. STRICT=1 python3 src/build.py
    SLOT_OUT=. python3 src/og.py <source count>

Footnotes are `[^key]` in the parts; keys map to URLs in `content/frag/*-sources.tsv`.
Datasets (`*-machines.json`, `*-numbers.json`) become /machines/ and /numbers/, each also published as JSON.\nThe hub's machine lives in `app.js` and `style.css` (`.sm`). Pretend credits only; sound starts only after a click.\n`og.py` needs Pillow.\n