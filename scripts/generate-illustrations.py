from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public" / "illustrations"
OUT.mkdir(parents=True, exist_ok=True)

W, H = 800, 560
FLOOR_Y = 392


def defs(wall, floor, accent, sky="#cfe8ef", evening=False):
    light = "#f6d9a8" if evening else "#fff8e8"
    return f"""
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="{wall}" />
      <stop offset="1" stop-color="{wall}" stop-opacity="0.82" />
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="{floor}" />
      <stop offset="1" stop-color="{floor}" stop-opacity="0.72" />
    </linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="{sky}" />
      <stop offset="1" stop-color="#ffffff" />
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="{light}" stop-opacity="0.95" />
      <stop offset="1" stop-color="{light}" stop-opacity="0" />
    </radialGradient>
    <pattern id="kashi" width="36" height="36" patternUnits="userSpaceOnUse">
      <rect width="36" height="36" fill="{accent}" opacity="0.14" />
      <path d="M18 3 22 14 33 18 22 22 18 33 14 22 3 18 14 14Z" fill="{accent}" opacity="0.55" />
      <circle cx="18" cy="18" r="3" fill="#ffffff" opacity="0.75" />
    </pattern>
    <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
      <feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#0b1630" flood-opacity="0.16" />
    </filter>
  </defs>"""


def window(x, y, w=170, h=180, evening=False):
    light = "#f3c982" if evening else "#bfe3ef"
    return f"""
  <g>
    <rect x="{x-10}" y="{y-10}" width="{w+20}" height="{h+20}" rx="8" fill="#ffffff" opacity="0.85" />
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="url(#sky)" />
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{light}" opacity="{0.35 if evening else 0.18}" />
    <path d="M{x+w/2} {y} V{y+h} M{x} {y+h/2} H{x+w}" stroke="#ffffff" stroke-width="6" opacity="0.9" />
    <path d="M{x-18} {y-14} Q{x-2} {y+h/2} {x-18} {y+h+10}" stroke="{light}" stroke-width="14" fill="none" opacity="0.55" />
  </g>"""


def plant(x, y, scale=1.0, colour="#2E6B57"):
    return f"""
  <g transform="translate({x} {y}) scale({scale})" filter="url(#soft)">
    <path d="M0 0 C-26 -34 -20 -72 4 -88 C18 -54 16 -20 0 0Z" fill="{colour}" />
    <path d="M4 0 C28 -28 42 -56 34 -92 C12 -70 2 -34 4 0Z" fill="{colour}" opacity="0.82" />
    <path d="M0 -6 C-10 -40 2 -74 22 -96" stroke="{colour}" stroke-width="3" fill="none" opacity="0.6" />
    <path d="M-22 0 H26 L18 44 H-14Z" fill="#B5653A" />
    <rect x="-24" y="-4" width="52" height="10" rx="5" fill="#9C4F2C" />
  </g>"""


def frame(x, y, w, h, accent):
    return f"""
  <g>
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="#ffffff" opacity="0.9" />
    <rect x="{x+10}" y="{y+10}" width="{w-20}" height="{h-20}" rx="2" fill="{accent}" opacity="0.45" />
    <path d="M{x+18} {y+h-22} L{x+w/2-8} {y+h/2} L{x+w-18} {y+h-22}Z" fill="{accent}" opacity="0.7" />
    <circle cx="{x+w-26}" cy="{y+26}" r="7" fill="#F2E8D5" opacity="0.9" />
  </g>"""


def rug(x, y, w, h, accent):
    return f"""
  <g opacity="0.92">
    <ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" fill="{accent}" opacity="0.18" />
    <ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2-18}" ry="{h/2-12}" fill="none" stroke="{accent}" stroke-width="3" opacity="0.35" />
    <path d="M{x+26} {y+h/2} H{x+w-26}" stroke="{accent}" stroke-width="2" opacity="0.25" stroke-dasharray="8 10" />
  </g>"""


def sofa(x, y, w=250, upholstery="#D9A05B", accent="#8C3B2E"):
    return f"""
  <g filter="url(#soft)">
    <rect x="{x}" y="{y}" width="{w}" height="86" rx="22" fill="{upholstery}" />
    <rect x="{x+12}" y="{y-58}" width="{w-24}" height="72" rx="20" fill="{upholstery}" opacity="0.92" />
    <rect x="{x+18}" y="{y+10}" width="{(w-48)/2}" height="52" rx="14" fill="#ffffff" opacity="0.22" />
    <rect x="{x+w/2+6}" y="{y+10}" width="{(w-48)/2}" height="52" rx="14" fill="#ffffff" opacity="0.22" />
    <rect x="{x+22}" y="{y+16}" width="34" height="34" rx="10" fill="{accent}" opacity="0.75" transform="rotate(-8 {x+39} {y+33})" />
    <rect x="{x+w-58}" y="{y+14}" width="34" height="34" rx="10" fill="{accent}" opacity="0.55" transform="rotate(7 {x+w-41} {y+31})" />
    <rect x="{x-18}" y="{y+6}" width="26" height="80" rx="13" fill="{upholstery}" />
    <rect x="{x+w-8}" y="{y+6}" width="26" height="80" rx="13" fill="{upholstery}" />
    <path d="M{x+22} {y+86} v20 M{x+w-22} {y+86} v20" stroke="#5b3b28" stroke-width="8" stroke-linecap="round" />
  </g>"""


def bed(x, y, w=300, upholstery="#27A9B8", accent="#1F4FA8"):
    return f"""
  <g filter="url(#soft)">
    <rect x="{x}" y="{y-84}" width="{w}" height="96" rx="16" fill="{accent}" opacity="0.9" />
    <rect x="{x+14}" y="{y-72}" width="{w-28}" height="72" rx="12" fill="{upholstery}" opacity="0.35" />
    <rect x="{x-12}" y="{y+4}" width="{w+24}" height="60" rx="14" fill="#ffffff" />
    <rect x="{x-12}" y="{y+34}" width="{w+24}" height="34" rx="12" fill="{upholstery}" opacity="0.55" />
    <rect x="{x+18}" y="{y-24}" width="88" height="44" rx="14" fill="#ffffff" opacity="0.95" />
    <rect x="{x+118}" y="{y-20}" width="72" height="40" rx="14" fill="#ffffff" opacity="0.82" />
    <path d="M{x+8} {y+64} v22 M{x+w-8} {y+64} v22" stroke="#5b3b28" stroke-width="8" stroke-linecap="round" />
  </g>"""


def counter(x, y, w=300, accent="#3B3B3B"):
    return f"""
  <g filter="url(#soft)">
    <rect x="{x}" y="{y}" width="{w}" height="110" rx="10" fill="{accent}" />
    <rect x="{x-10}" y="{y-14}" width="{w+20}" height="22" rx="8" fill="#E9D8A6" />
    <path d="M{x+20} {y+24} H{x+w-20} M{x+20} {y+56} H{x+w-20}" stroke="#ffffff" stroke-width="3" opacity="0.18" />
    <rect x="{x+26}" y="{y-56}" width="34" height="42" rx="6" fill="#D9A05B" />
    <rect x="{x+w-64}" y="{y-48}" width="38" height="34" rx="6" fill="#27A9B8" opacity="0.8" />
  </g>"""


def stool(x, y, accent="#E2533F"):
    return f"""
  <g>
    <ellipse cx="{x}" cy="{y}" rx="26" ry="10" fill="{accent}" />
    <rect x="{x-20}" y="{y+6}" width="40" height="10" rx="5" fill="{accent}" opacity="0.8" />
    <path d="M{x-14} {y+14} l-6 46 M{x+14} {y+14} l6 46 M{x} {y+14} v46" stroke="#3B3B3B" stroke-width="4" />
  </g>"""


def pendant(x, y, accent="#D9A05B"):
    return f"""
  <g>
    <path d="M{x} 0 V{y-24}" stroke="#3B3B3B" stroke-width="3" />
    <path d="M{x-24} {y-24} H{x+24} L{x+14} {y} H{x-14}Z" fill="{accent}" />
    <circle cx="{x}" cy="{y+8}" r="34" fill="url(#glow)" />
    <circle cx="{x}" cy="{y+2}" r="5" fill="#FFF3D6" />
  </g>"""


def desk(x, y, w=220, accent="#8C5A3B"):
    return f"""
  <g filter="url(#soft)">
    <rect x="{x}" y="{y}" width="{w}" height="14" rx="6" fill="{accent}" />
    <rect x="{x+12}" y="{y+14}" width="10" height="72" fill="{accent}" opacity="0.85" />
    <rect x="{x+w-22}" y="{y+14}" width="10" height="72" fill="{accent}" opacity="0.85" />
    <rect x="{x+38}" y="{y-34}" width="58" height="36" rx="4" fill="#152F68" />
    <rect x="{x+42}" y="{y-30}" width="50" height="28" rx="2" fill="#27A9B8" opacity="0.6" />
    <rect x="{x+120}" y="{y-20}" width="46" height="22" rx="4" fill="#F2E8D5" />
  </g>"""


def mirror(x, y, w=70, h=120, accent="#27A9B8"):
    return f"""
  <g>
    <rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{w/2}" fill="#ffffff" opacity="0.9" />
    <rect x="{x+8}" y="{y+8}" width="{w-16}" height="{h-16}" rx="{(w-16)/2}" fill="{accent}" opacity="0.28" />
    <path d="M{x+18} {y+30} Q{x+w-20} {y+52} {x+16} {y+h-24}" stroke="#ffffff" stroke-width="5" fill="none" opacity="0.65" />
  </g>"""


def scene(path, wall, floor, accent, upholstery, kind="lounge", kashi=False, evening=False, w=W, h=H, alt=""):
    body = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">']
    body.append(defs(wall, floor, accent, evening=evening))
    body.append(f'<rect width="{w}" height="{h}" fill="url(#wall)" />')
    body.append(f'<rect y="{FLOOR_Y}" width="{w}" height="{h-FLOOR_Y}" fill="url(#floor)" />')
    body.append(f'<path d="M0 {FLOOR_Y} H{w}" stroke="#ffffff" stroke-width="4" opacity="0.55" />')
    if kashi:
        body.append(f'<rect x="0" y="{FLOOR_Y-92}" width="{w}" height="92" fill="url(#kashi)" opacity="0.55" />')
    body.append(window(66, 96, evening=evening))
    body.append(frame(520, 100, 118, 92, accent))
    body.append(frame(650, 128, 76, 64, accent))
    body.append(rug(190, 468, 430, 62, accent))

    if kind == "lounge":
        body.append(sofa(250, 318, 280, upholstery, accent))
        body.append('<rect x="556" y="356" width="84" height="52" rx="10" fill="#5b3b28" opacity="0.85" />')
        body.append('<rect x="566" y="334" width="64" height="26" rx="6" fill="#E9D8A6" />')
        body.append(plant(676, 452, 0.95))
        body.append(pendant(600, 120, accent))
    elif kind == "bedroom":
        body.append(bed(250, 360, 310, upholstery, accent))
        body.append('<rect x="592" y="356" width="58" height="46" rx="8" fill="#8C5A3B" />')
        body.append(plant(676, 452, 0.85))
        body.append(pendant(210, 130, accent))
    elif kind == "cafe":
        body.append(counter(180, 300, 320, "#3B3B3B"))
        body.append(stool(560, 430, accent))
        body.append(stool(630, 430, "#D9A05B"))
        body.append(stool(700, 430, "#27A9B8"))
        body.append(pendant(300, 150, "#D9A05B"))
        body.append(pendant(420, 170, "#D9A05B"))
        body.append(plant(90, 452, 0.9))
    elif kind == "salon":
        body.append(mirror(300, 150, 84, 150, accent))
        body.append(mirror(440, 150, 84, 150, accent))
        body.append('<rect x="280" y="360" width="270" height="16" rx="6" fill="#8C5A3B" />')
        body.append('<rect x="300" y="376" width="10" height="66" fill="#8C5A3B" />')
        body.append('<rect x="520" y="376" width="10" height="66" fill="#8C5A3B" />')
        body.append(stool(350, 420, accent))
        body.append(stool(480, 420, accent))
        body.append(plant(660, 452, 0.8))
        body.append(pendant(400, 120, "#D9A05B"))
    elif kind == "clinic":
        body.append(counter(200, 330, 280, "#F3F6FC"))
        body.append('<rect x="230" y="286" width="70" height="40" rx="6" fill="#27A9B8" opacity="0.7" />')
        body.append('<rect x="320" y="296" width="120" height="30" rx="6" fill="#1F4FA8" opacity="0.25" />')
        body.append(plant(620, 452, 0.9))
        body.append('<rect x="530" y="356" width="64" height="90" rx="10" fill="#27A9B8" opacity="0.35" />')
        body.append(pendant(340, 130, "#ffffff"))
    elif kind == "office":
        body.append(desk(210, 330, 260, "#8C5A3B"))
        body.append(desk(520, 360, 210, "#8C5A3B"))
        body.append('<rect x="560" y="180" width="150" height="150" rx="6" fill="#8C5A3B" opacity="0.85" />')
        body.append('<path d="M560 230 H710 M560 280 H710 M610 180 V330" stroke="#F2E8D5" stroke-width="4" opacity="0.6" />')
        body.append(plant(110, 452, 0.8))
        body.append(pendant(350, 120, "#D9A05B"))
    elif kind == "shop":
        body.append('<rect x="200" y="250" width="380" height="140" rx="8" fill="#8C5A3B" opacity="0.8" />')
        body.append('<path d="M200 300 H580 M200 350 H580" stroke="#F2E8D5" stroke-width="5" opacity="0.5" />')
        body.append('<rect x="230" y="270" width="50" height="26" rx="4" fill="#E2533F" />')
        body.append('<rect x="310" y="320" width="44" height="26" rx="4" fill="#27A9B8" />')
        body.append('<rect x="450" y="270" width="60" height="26" rx="4" fill="#D9A05B" />')
        body.append(plant(660, 452, 0.9))

    body.append('</svg>')
    (OUT / path).write_text("\n".join(body), encoding="utf-8")


def before_scene(path, kind="lounge"):
    wall, floor, accent, upholstery = "#cfd3da", "#9aa0aa", "#7c828c", "#b3b8c0"
    body = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="Illustration of the room before work started">']
    body.append(defs(wall, floor, accent))
    body.append(f'<rect width="{W}" height="{H}" fill="url(#wall)" />')
    body.append(f'<rect y="{FLOOR_Y}" width="{W}" height="{H-FLOOR_Y}" fill="url(#floor)" />')
    body.append(f'<path d="M0 {FLOOR_Y} H{W}" stroke="#ffffff" stroke-width="3" opacity="0.35" />')
    body.append('<rect x="70" y="100" width="170" height="170" rx="4" fill="#8d949e" opacity="0.55" />')
    body.append('<path d="M70 185 H240 M155 100 V270" stroke="#e8eaee" stroke-width="5" opacity="0.55" />')
    body.append('<path d="M520 120 q18 34 0 68 q-16 26 4 48" stroke="#7c828c" stroke-width="3" fill="none" opacity="0.6" />')
    body.append('<path d="M560 150 l26 22 -8 30 -30 4 -14 -26Z" fill="#a9aeb7" opacity="0.55" />')
    body.append('<rect x="250" y="330" width="240" height="74" rx="10" fill="#b3b8c0" />')
    body.append('<rect x="262" y="292" width="216" height="50" rx="8" fill="#c3c7ce" />')
    body.append('<rect x="610" y="330" width="86" height="86" rx="4" fill="#a9aeb7" opacity="0.8" />')
    body.append('<rect x="620" y="300" width="66" height="32" rx="4" fill="#b9bdc5" />')
    body.append('<path d="M400 0 V96" stroke="#7c828c" stroke-width="3" />')
    body.append('<circle cx="400" cy="110" r="16" fill="#fff3d6" opacity="0.9" />')
    body.append('<circle cx="400" cy="110" r="46" fill="url(#glow)" opacity="0.6" />')
    body.append('</svg>')
    (OUT / path).write_text("\n".join(body), encoding="utf-8")


def blog_cover(path, accent, motif):
    wall, floor = "#F3F6FC", "#DDE2F0"
    body = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 480" role="img" aria-label="Illustrated article cover">']
    body.append(defs(wall, floor, accent))
    body.append('<rect width="800" height="480" fill="#F3F6FC" />')
    body.append(f'<circle cx="650" cy="90" r="170" fill="{accent}" opacity="0.12" />')
    body.append(f'<circle cx="110" cy="400" r="140" fill="{accent}" opacity="0.1" />')
    body.append('<rect x="70" y="70" width="330" height="240" rx="18" fill="#ffffff" opacity="0.9" />')
    body.append(f'<rect x="94" y="94" width="282" height="130" rx="10" fill="{accent}" opacity="0.22" />')
    body.append(f'<rect x="94" y="242" width="190" height="14" rx="7" fill="{accent}" opacity="0.5" />')
    body.append(f'<rect x="94" y="268" width="130" height="10" rx="5" fill="{accent}" opacity="0.3" />')
    body.append(f'<g transform="translate(470 120)">{motif}</g>')
    body.append('</svg>')
    (OUT / path).write_text("\n".join(body), encoding="utf-8")


scene("hero-room.svg", "#F3F6FC", "#D8C3A5", "#1F4FA8", "#D9A05B", "lounge", kashi=True, w=1000, h=760)
scene("project-lounge-desi.svg", "#F3F6FC", "#D8C3A5", "#1F4FA8", "#D9A05B", "lounge", kashi=True)
scene("project-lounge-detail.svg", "#F2E8D5", "#C9A66B", "#1F4FA8", "#8C3B2E", "lounge", kashi=True)
scene("project-bedroom-coastal.svg", "#EAF4F4", "#D8C3A5", "#27A9B8", "#9CC7D6", "bedroom")
scene("project-cafe-industrial.svg", "#D9D4CC", "#8C5A3B", "#3B3B3B", "#8C5A3B", "cafe")
scene("project-salon-minimal.svg", "#F3F6FC", "#DDE2F0", "#141A33", "#C7CEDA", "salon")
scene("project-clinic-calm.svg", "#EFF6F6", "#DDE2F0", "#27A9B8", "#BFE3EF", "clinic")
scene("project-office-focus.svg", "#F2E8D5", "#C9A66B", "#8C5A3B", "#D9A05B", "office")
scene("style-contemporary-desi.svg", "#F2E8D5", "#C9A66B", "#8C3B2E", "#D9A05B", "lounge", kashi=True)
scene("style-coastal-clifton.svg", "#EAF4F4", "#D8C3A5", "#27A9B8", "#9CC7D6", "lounge")
scene("style-modern-minimal.svg", "#F3F6FC", "#DDE2F0", "#141A33", "#C7CEDA", "lounge")
scene("style-boho-rooftop.svg", "#F7F1E3", "#B5653A", "#2E6B57", "#E9D8A6", "lounge")
scene("style-industrial-cafe.svg", "#D9D4CC", "#8C5A3B", "#3B3B3B", "#8C5A3B", "cafe")
scene("style-kashi-revival.svg", "#FFFFFF", "#DDE2F0", "#1F4FA8", "#27A9B8", "lounge", kashi=True)
scene("sample-kids.svg", "#EAF4F4", "#E9D8A6", "#E2533F", "#27A9B8", "bedroom")
scene("sample-dining.svg", "#F7F1E3", "#C9A66B", "#8C5A3B", "#D9A05B", "lounge")

for name in ["before-lounge.svg", "before-bedroom.svg", "before-cafe.svg", "before-salon.svg", "before-clinic.svg", "before-office.svg"]:
    before_scene(name)

blog_cover("blog-rented-flat.svg", "#27A9B8", '<rect x="0" y="120" width="200" height="140" rx="12" fill="#D9A05B" opacity="0.55" /><rect x="26" y="70" width="148" height="54" rx="10" fill="#1F4FA8" opacity="0.5" /><path d="M0 0 v120 M60 0 v120 M120 0 v120" stroke="#ffffff" stroke-width="6" opacity="0.6" />')
blog_cover("blog-small-flat.svg", "#1F4FA8", '<rect x="0" y="0" width="120" height="220" rx="10" fill="#8C5A3B" opacity="0.6" /><path d="M0 70 H120 M0 140 H120" stroke="#F2E8D5" stroke-width="5" opacity="0.7" /><rect x="140" y="100" width="90" height="120" rx="8" fill="#27A9B8" opacity="0.5" />')
blog_cover("blog-damp.svg", "#4B5370", '<path d="M0 40 q30 30 0 60 q-26 26 4 54 q24 24 0 50" stroke="#4B5370" stroke-width="8" fill="none" opacity="0.55" /><circle cx="120" cy="40" r="20" fill="#4B5370" opacity="0.4" /><rect x="60" y="150" width="130" height="70" rx="8" fill="#AAB2D4" opacity="0.6" />')
blog_cover("blog-lighting.svg", "#D9A05B", '<path d="M100 0 V70" stroke="#3B3B3B" stroke-width="5" /><path d="M62 70 H138 L122 112 H78Z" fill="#D9A05B" /><circle cx="100" cy="128" r="62" fill="#FFF3D6" opacity="0.65" /><rect x="20" y="200" width="160" height="16" rx="8" fill="#3B3B3B" opacity="0.35" />')
blog_cover("blog-eid.svg", "#E2533F", '<path d="M100 20 L118 74 L176 74 L130 106 L148 160 L100 128 L52 160 L70 106 L24 74 L82 74Z" fill="#E2533F" opacity="0.65" /><circle cx="100" cy="96" r="18" fill="#F2E8D5" opacity="0.85" />')


def progress(path, title, kind):
    body = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" role="img" aria-label="{title}">']
    body.append(defs("#E8E2D6", "#B8A88F", "#1F4FA8"))
    body.append('<rect width="800" height="560" fill="url(#wall)" />')
    body.append('<rect y="392" width="800" height="168" fill="url(#floor)" />')
    body.append('<path d="M0 392 H800" stroke="#ffffff" stroke-width="4" opacity="0.4" />')
    if kind == "wiring":
        body.append('<path d="M120 90 H680 V300" stroke="#E2533F" stroke-width="5" fill="none" stroke-dasharray="14 10" />')
        body.append('<circle cx="120" cy="90" r="16" fill="#E2533F" />')
        body.append('<rect x="300" y="240" width="120" height="80" rx="8" fill="#ffffff" opacity="0.8" />')
        body.append('<path d="M330 260 H390 M330 280 H390 M330 300 H370" stroke="#1F4FA8" stroke-width="5" />')
        body.append('<path d="M600 300 V392" stroke="#8C5A3B" stroke-width="10" />')
    else:
        body.append('<rect x="150" y="150" width="500" height="90" rx="8" fill="#ffffff" opacity="0.85" />')
        body.append('<path d="M150 200 H650 M250 150 V240 M350 150 V240 M450 150 V240 M550 150 V240" stroke="#D9A05B" stroke-width="6" />')
        body.append('<circle cx="400" cy="290" r="30" fill="#FFF3D6" opacity="0.9" />')
        body.append('<circle cx="400" cy="290" r="70" fill="url(#glow)" opacity="0.7" />')
        body.append('<path d="M120 392 l40 -90 h40 l-40 90Z" fill="#8C5A3B" opacity="0.8" />')
    body.append('</svg>')
    (OUT / path).write_text("\n".join(body), encoding="utf-8")


progress("progress-wiring.svg", "Illustration of electrical first fix", "wiring")
progress("progress-ceiling.svg", "Illustration of false ceiling with cove light", "ceiling")

og = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" role="img" aria-label="DécorHaus">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#152F68" />
      <stop offset="1" stop-color="#1F4FA8" />
    </linearGradient>
    <pattern id="star" width="80" height="80" patternUnits="userSpaceOnUse">
      <path d="M40 8 46 32 70 40 46 48 40 72 34 48 10 40 34 32Z" fill="#ffffff" opacity="0.05" />
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <rect width="1200" height="630" fill="url(#star)" />
  <g transform="translate(80 90)">
    <rect width="110" height="110" rx="26" fill="#ffffff" opacity="0.12" />
    <path d="M55 18 63 45 90 36 81 63 108 55 99 82 126 90 99 98 108 125 81 117 90 144 63 135 55 162 47 135 20 144 29 117 2 108 29 99 20 72 47 81Z" fill="#ffffff" />
    <circle cx="55" cy="90" r="12" fill="#E2533F" />
  </g>
  <text x="80" y="290" font-family="Georgia, serif" font-size="86" fill="#ffffff">DécorHaus</text>
  <text x="80" y="370" font-family="Helvetica, Arial, sans-serif" font-size="38" fill="#DCE8FF">Interior design for Karachi homes,</text>
  <text x="80" y="420" font-family="Helvetica, Arial, sans-serif" font-size="38" fill="#DCE8FF">priced for middle-class budgets.</text>
  <g font-family="Helvetica, Arial, sans-serif" font-size="24" fill="#ffffff">
    <rect x="80" y="470" width="220" height="52" rx="26" fill="#27A9B8" opacity="0.9" />
    <text x="108" y="504">3D preview first</text>
    <rect x="320" y="470" width="230" height="52" rx="26" fill="#ffffff" opacity="0.14" />
    <text x="348" y="504">Fixed price</text>
    <rect x="570" y="470" width="280" height="52" rx="26" fill="#ffffff" opacity="0.14" />
    <text x="598" y="504">On-time guarantee</text>
  </g>
  <text x="80" y="585" font-family="Helvetica, Arial, sans-serif" font-size="26" fill="#ffffff" opacity="0.75">ہر گھر کی سجاوٹ، آپ کے بجٹ میں</text>
</svg>"""
(OUT / "og.svg").write_text(og, encoding="utf-8")

pattern = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" role="img" aria-label="Kashi tile pattern">
  <rect width="120" height="120" fill="#1F4FA8" />
  <g fill="none" stroke="#27A9B8" stroke-width="3" opacity="0.9">
    <path d="M60 8 72 44 108 60 72 76 60 112 48 76 12 60 48 44Z" />
    <circle cx="60" cy="60" r="14" />
    <path d="M0 0 24 24 M120 0 96 24 M0 120 24 96 M120 120 96 96" />
  </g>
  <circle cx="60" cy="60" r="4" fill="#E2533F" />
</svg>"""
(OUT / "pattern-kashi.svg").write_text(pattern, encoding="utf-8")

print(f"Wrote {len(list(OUT.glob('*.svg')))} illustrations to {OUT}")
