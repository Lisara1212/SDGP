#!/usr/bin/env python3
"""Generates the AuraBlend static pages with one shared header, footer and icon set."""
import json, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SITE = 'https://www.aurablend.lk'

# ------------------------------------------------------------------ photos (Unsplash)
PHOTOS = {
  'apply-lipstick': ('Woman applying a soft pink lipstick', 'Anastasia Anastasia', 'YD30vwjbCOs'),
  'shade-in-hand':  ('Woman holding up a red lipstick', 'Daria Gordova', 'ZjotkOqthsw'),
  'red-bullet':     ('Hand holding an open red lipstick', 'Juliana Malta', 'g_7tdc8SilM'),
  'nude-flatlay':   ('Nude pink lipstick lying beside its cap', 'Evangeline Sarney', 'NnsqpLjiA94'),
  'portrait-glow':  ('Portrait of a woman wearing a mauve lip colour', 'Yash Mevawala', 'R_1ntaV60NU'),
  'lips-closeup':   ('Close-up of lips with a sheer nude gloss', 'Melissa Di Rocco', 'I_m13-o4pZw'),
  'swatches':       ('Four lipstick swatches from brown to bright red on pink paper', 'Ashley Piszek', 'crSkE1CKQL0'),
  'warm-apply':     ('Woman applying red lipstick in warm evening light', 'Elisaveta Bunduche', 'xBVr1UhIoao'),
}
def photo(key, cls='photo', sizes='(max-width: 960px) 100vw, 50vw', eager=False, credit=True, extra=''):
    alt, who, pid = PHOTOS[key]
    load = 'eager" fetchpriority="high' if eager else 'lazy'
    cap = (f'<figcaption>Photo: <a href="https://unsplash.com/photos/{pid}?utm_source=aurablend&amp;utm_medium=referral" '
           f'target="_blank" rel="noopener noreferrer">{who}</a> / Unsplash</figcaption>') if credit else ''
    return (f'<figure class="{cls}"{extra}><img src="images/{key}-800.webp" srcset="images/{key}-800.webp 800w, images/{key}-1400.webp 1400w" '
            f'sizes="{sizes}" alt="{alt}" loading="{load}" decoding="async">{cap}</figure>')

# ------------------------------------------------------------------ icons
ICONS = {
 'home': '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 'create': '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
 'ideas': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
 'saved': '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 'heart': '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 'machine': '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
 'info': '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
 'camera': '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
 'upload': '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 'download': '<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
 'scan': '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>',
 'drop': '<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z"/>',
 'refresh': '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
 'shuffle': '<path d="M3 7h3c4 0 5 10 9 10h6M3 17h3c1.7 0 2.8-1.2 3.7-2.7M21 17l-3-3m3 3l-3 3M15 7h6m0 0l-3-3m3 3l-3 3"/>',
 'trash': '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
 'arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
 'play': '<path d="M7 4l13 8-13 8z"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 'lock': '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 'eye': '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
 'eye-off': '<path d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
 'check': '<path d="M5 12.5l4.5 4.5L19 7"/>',
 'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 'share': '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
 'copy': '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
 'edit': '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
 'search': '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 'shield': '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 'menu': '<path d="M4 7h16M4 12h16M4 17h16"/>',
 'close': '<path d="M6 6l12 12M18 6L6 18"/>',
 'up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
 'palette': '<path d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 22 9.8C22 6 17.5 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
 'device': '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
 'sliders': '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 'photo': '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5L5 20"/>',
 'tag': '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="8" cy="8" r="1.5"/>',
 'phone': '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
 'linkedin': '<path d="M4 9h3.2v11H4zM5.6 4a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8zM10 9h3v1.5c.6-1 1.8-1.8 3.5-1.8 3.2 0 3.9 2.1 3.9 4.8V20h-3.2v-5.7c0-1.4 0-2.8-1.8-2.8s-2.2 1.3-2.2 2.7V20H10z" fill="currentColor" stroke="none"/>',
 'instagram': '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
 'facebook': '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.5c0-.3.2-.5.5-.5z"/>',
}
SPRITE = ('<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>'
          + ''.join(f'<symbol id="i-{k}" viewBox="0 0 24 24">{v}</symbol>' for k, v in ICONS.items()) + '</defs></svg>')
def ic(name, cls='icon'):
    return f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"/></svg>'

LIP_FALLBACK = '''<div class="lip3d__fallback" aria-hidden="true"><svg viewBox="0 0 120 260"><defs><linearGradient id="fg" x1="0" x2="1"><stop offset="0" stop-color="#8a6435"/><stop offset=".45" stop-color="#f1d29f"/><stop offset="1" stop-color="#9c7442"/></linearGradient><linearGradient id="fb" x1="0" x2="1"><stop offset="0" stop-color="#2b0d27"/><stop offset=".4" stop-color="#5a1f4b"/><stop offset="1" stop-color="#2b0d27"/></linearGradient></defs>
<path d="M38 112V40c0-8 44-30 44-20v92z" fill="var(--shade)"/><path d="M38 112V40c0-8 44-30 44-20v92z" fill="url(#fg)" opacity=".18"/><rect x="34" y="106" width="52" height="40" rx="3" fill="url(#fg)"/><rect x="28" y="144" width="64" height="14" rx="3" fill="url(#fg)"/><rect x="28" y="156" width="64" height="96" rx="8" fill="url(#fb)"/></svg></div>'''

def lip3d(id_, hex_='#A72E40', cap=False, intro=False, extend=None, label='3D lipstick in the current shade. Drag or use the arrow keys to turn it.'):
    attrs = f' id="{id_}" data-lip3d data-hex="{hex_}" data-finish="satin"'
    if cap: attrs += ' data-cap="1"'
    if intro: attrs += ' data-intro="1"'
    if extend is not None: attrs += f' data-extend="{extend}"'
    return (f'<div class="lip3d"{attrs} role="img" tabindex="0" aria-label="{label}">{LIP_FALLBACK}'
            f'<span class="lip3d__hint">{ic("refresh")} Drag to turn</span></div>')

# ------------------------------------------------------------------ chrome
NAV = [('index.html', 'home', 'Home'), ('create.html', 'create', 'Studio'), ('ideas.html', 'ideas', 'Ideas'),
       ('saved.html', 'saved', 'My Shades'), ('machine.html', 'machine', 'Machine'), ('about.html', 'info', 'About')]
SOCIAL = [('https://www.instagram.com/aurablendlk?srtk=MTJvZjc3OGwxaWlkZQ==', 'instagram', 'Instagram'),
          ('https://www.facebook.com/share/1FcUeJAHaQ/', 'facebook', 'Facebook'),
          ('https://www.linkedin.com/company/aurablend123/', 'linkedin', 'LinkedIn')]
TEAM = [('Lisara Aponsu', 'Project lead', 'https://www.linkedin.com/in/lisara-aponsu-90ba12264/', 'lisara-aponsu'),
        ('Kawmini Dissanayaka', 'Front-end developer', 'https://www.linkedin.com/in/kawmini-dissanayaka-36674235b/', 'kawmini-dissanayaka'),
        ('Dhananjaya Pushpa Kumara', 'Back-end developer', 'https://www.linkedin.com/in/dhananjaya-adeepa/', 'dhananjaya-adeepa'),
        ('Kabilan Jeyakrishnan', 'IoT and hardware engineer', 'https://www.linkedin.com/in/kabilan-jeyakrishnan-39a463328/', 'kabilan-jeyakrishnan'),
        ('Mineli Kahanda', 'UI/UX designer', 'https://www.linkedin.com/in/mineli-kahanda/', 'mineli-kahanda')]

SUN = '<svg class="i-sun" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
MOON = '<svg class="i-moon" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'

def header(active):
    cur = ' aria-current="page"'
    links = ''.join(f'<a href="{h}"{cur if h == active else ""}>{ic(i)}<span>{t}</span></a>' for h, i, t in NAV)
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
  <div class="wrap">
    <a class="brand" href="index.html" aria-label="AuraBlend home">
      <span class="brand__mark"><img src="src/aurablend-logo.jpg" alt="" width="44" height="44"></span><span class="brand__text"><span class="brand__name">AuraBlend</span><span class="brand__tag">Custom lipstick studio</span></span>
    </a>
    <nav class="nav" id="site-nav" aria-label="Main">{links}</nav>
    <div class="header-tools">
      <button class="theme-toggle" type="button" aria-label="Switch to dark mode" aria-pressed="false">{SUN}{MOON}</button>
      <a class="btn header-cta" href="login.html">Sign in</a>
      <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav">{ic("menu")}</button>
    </div>
  </div>
</header>'''

def footer():
    soc = ''.join(f'<a href="{u}" target="_blank" rel="noopener noreferrer" aria-label="AuraBlend on {n}">{ic(i)}</a>' for u, i, n in SOCIAL)
    team = ''.join(f'<li><a href="{u}" target="_blank" rel="noopener noreferrer">{n}<small>{r}</small></a></li>' for n, r, u, _ in TEAM)
    return f'''<footer class="site-footer"><div class="wrap">
  <div class="footer-grid">
    <div class="footer-brand">
      <a class="brand" href="index.html" aria-label="AuraBlend home"><span class="brand__mark"><img src="src/aurablend-logo.jpg" alt="" width="44" height="44" loading="lazy"></span><span class="brand__text"><span class="brand__name">AuraBlend</span><span class="brand__tag">Custom lipstick studio</span></span></a>
      <p>Personalized beauty through smart technology. A lipstick shade mixed for your skin tone and outfit.</p>
      <div class="socials">{soc}</div>
    </div>
    <nav aria-labelledby="f-explore">
      <h2 class="footer-h" id="f-explore">Explore</h2>
      <ul class="footer-list">
        <li><a href="index.html">Home</a></li><li><a href="create.html">Studio</a></li><li><a href="ideas.html">Shade ideas</a></li><li><a href="saved.html">My Shades</a></li><li><a href="machine.html">The machine</a></li>
      </ul>
    </nav>
    <nav aria-labelledby="f-company">
      <h2 class="footer-h" id="f-company">AuraBlend</h2>
      <ul class="footer-list">
        <li><a href="about.html">About us</a></li><li><a href="index.html#contact">Contact us</a></li><li><a href="index.html#waitlist">Join the early list</a></li>
        <li data-guest><a href="login.html">Sign in</a></li><li data-guest><a href="signup.html">Create an account</a></li><li data-user hidden><a href="profile.html">My profile</a></li>
        <li><a href="privacy.html">Privacy policy</a></li>
      </ul>
    </nav>
    <div>
      <h2 class="footer-h" id="f-team">The team</h2>
      <ul class="footer-list" aria-labelledby="f-team">{team}</ul>
    </div>
  </div>
  <div class="footer-bottom">
    <span>&copy; 2026 AuraBlend. All rights reserved.</span>
    <span>Student prototype. The machine mixes food-safe test colour, not real lipstick.</span>
  </div>
</div></footer>
<button class="icon-btn to-top" type="button" aria-label="Back to top">{ic("up")}</button>
<div class="toast" id="toast" role="status" aria-live="polite"></div>'''

def page(fname, *, title, desc, active, body, page_id, scripts=(), module=False, head_extra='', base=False, robots=None):
    url = SITE + '/' + ('' if fname == 'index.html' else fname)
    js = ''.join(f'<script src="{s}" defer></script>\n' for s in scripts)
    mod = '<script type="module" src="lipstick3d.js"></script>\n' if module else ''
    html = f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  {'<base href="/">' if base else ''}
  <title>{title}</title>
  <meta name="description" content="{desc}">
  {f'<meta name="robots" content="{robots}">' if robots else f'<link rel="canonical" href="{url}">'}
  <meta name="theme-color" content="#fbf6f8" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#170b15" media="(prefers-color-scheme: dark)">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="AuraBlend">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{url}">
  <meta property="og:image" content="{SITE}/images/og-image.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="favicon.png" type="image/png">
  <link rel="apple-touch-icon" href="apple-touch-icon.png">
  <link rel="manifest" href="site.webmanifest">
  <link rel="preload" href="fonts/manrope.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="fonts/cormorant-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="aura.css">
  <script src="theme.js"></script>
  <script src="auth.js"></script>
  {head_extra}
</head>
<body data-page="{page_id}">
{SPRITE}
<div class="scroll-progress" aria-hidden="true"><span></span></div>
{header(active)}
<main id="main" tabindex="-1">
{body}
</main>
{footer()}
<script src="site-config.js"></script>
<script src="ui.js" defer></script>
<script src="motion.js" defer></script>
{js}{mod}<script src="chatbot.js" defer></script>
</body>
</html>
'''
    with open(os.path.join(OUT, fname), 'w') as f:
        f.write(html)

APP = ['app.js']

# ================================================================== HOME
home = f'''
<section class="hero" aria-labelledby="hero-title">
<div class="hero__aura" aria-hidden="true"><i></i><i></i><i></i></div>
<div class="wrap hero__grid">
  <div class="hero__copy">
    <p class="hero__eyebrow"><span class="hero__dot"></span>Beauty meets smart technology</p>
    <h1 id="hero-title" data-split>A lipstick shade made for your skin tone and outfit</h1>
    <p class="lead">Scan your face and outfit with your camera, get a suggested shade, fine-tune it, and send the mix to a small machine that blends it at home.</p>
    <div class="hero__btns">
      <a class="btn" href="create.html">{ic("create")} Start designing</a>
      <a class="btn btn--ghost" href="#how">See how it works</a>
    </div>
    <p class="hero__note">{ic("shield")} Your photo is read in your browser and never stored.</p>
    <dl class="hero__facts">
      <div><dt>Pigments</dt><dd>3</dd></div>
      <div><dt>Finishes</dt><dd>3</dd></div>
      <div><dt>Possible mixes</dt><dd>1M+</dd></div>
    </dl>
  </div>
  <div class="hero__visual">
    <div class="stage" id="hero-stage">
      <div class="stage__meta" aria-live="polite"><b id="stage-name">Royal Crimson</b><span id="stage-hex">#A72E40</span><span class="stage__mix" id="stage-mix" aria-hidden="true"></span></div>
      {lip3d("hero-lip", cap=True, intro=True, label="3D lipstick showing an AuraBlend signature shade. Drag or use the arrow keys to turn it.")}
    </div>
    <div class="shade-picker" id="shade-picker" role="group" aria-label="Choose a signature shade">
      <a class="btn btn--sm btn--soft shade-picker__go" id="kh-custom" href="create.html">Customise this shade</a>
    </div>
  </div>
</div></section>

<div class="marquee" aria-hidden="true"><div class="marquee__track" id="marquee"></div></div>

<div class="wrap"><div class="proof" aria-label="Background">
  <span>Built at the Informatics Institute of Technology</span><span>University of Westminster</span><span>Live at aurablend.lk</span>
</div></div>

<section class="section" id="problem" aria-labelledby="pr-t"><div class="wrap split">
  {photo("apply-lipstick", "photo photo--tall")}
  <div>
    <span class="kicker">The problem</span>
    <h2 id="pr-t">Online shade photos don't show how a lipstick looks on you</h2>
    <ul class="pain">
      <li>{ic("photo")}<b>A small photo is a poor guide</b><p>Colour changes with lighting, screens and your own skin undertone.</p></li>
      <li>{ic("trash")}<b>Wrong shades go unused</b><p>People buy several colours online, and the ones that don't suit them never get worn.</p></li>
      <li>{ic("tag")}<b>Custom lipstick is expensive</b><p>The YSL custom lipstick device sells at $350 in the United States, and tools like it are hard to find in Sri Lanka.</p></li>
    </ul>
  </div>
</div></section>

<section class="section" id="how" aria-labelledby="how-title" style="background:var(--bg-2)"><div class="wrap">
  <div class="section-head section-head--split">
    <div><span class="kicker">How it works</span><h2 id="how-title">From your camera to a finished bullet in three steps</h2></div>
    <p class="lead">No guessing from product photos. You start from your own skin and outfit, and you can change everything along the way.</p>
  </div>
  <ol class="steps">
    <li><h3>Scan</h3><p>Line your face and outfit up with the SKIN and OUTFIT boxes, using the camera or an uploaded photo.</p></li>
    <li><h3>Customise</h3><p>Move the pink, red and brown sliders and watch the lips and the 3D lipstick change. Pick a finish and name your shade.</p></li>
    <li><h3>Save and blend</h3><p>Save the shade to your account and send it to the machine as pump amounts.</p></li>
  </ol>
  <div class="actions" style="margin-top:44px"><a class="btn" href="create.html">{ic("create")} Open the studio</a></div>
</div></section>

<section class="section" id="pigments" aria-labelledby="pg-t"><div class="wrap">
  <div class="mixer">
    <div class="mixer__copy">
      <span class="kicker">Try it right here</span>
      <h2 id="pg-t">Every shade is a mix of pink, red and brown</h2>
      <p class="lead" style="margin-top:18px">The machine holds three liquid cartridges. Move the sliders and watch the lipstick change. Your shade is saved as the share of each pigment, so it can be mixed again exactly.</p>
      <div class="mixer__sliders">
        <div class="mixer__row s-pink"><label for="mx-p"><i style="--c:#e4608c"></i><b>Pink</b><span>Brightens and cools</span></label><input type="range" id="mx-p" min="0" max="100" value="20"><output for="mx-p" id="mx-pv">20</output></div>
        <div class="mixer__row s-red"><label for="mx-r"><i style="--c:#b01530"></i><b>Red</b><span>Adds depth and boldness</span></label><input type="range" id="mx-r" min="0" max="100" value="65"><output for="mx-r" id="mx-rv">65</output></div>
        <div class="mixer__row s-brown"><label for="mx-b"><i style="--c:#8a4a30"></i><b>Brown</b><span>Warms and softens</span></label><input type="range" id="mx-b" min="0" max="100" value="25"><output for="mx-b" id="mx-bv">25</output></div>
      </div>
    </div>
    <div class="mixer__stage" id="mx-stage">
      <div class="mixer__label" aria-live="polite"><b id="mx-name">Berry Wine</b><span id="mx-hex">#A72E40</span></div>
      {lip3d("mixer-lip", label="3D lipstick showing the shade you are mixing. Drag or use the arrow keys to turn it.")}
      <a class="btn mixer__go" id="mx-go" href="create.html">{ic("create")} Open this shade in the studio</a>
    </div>
  </div>
</div></section>

<section class="section" id="features" aria-labelledby="why-title" style="padding-top:0"><div class="wrap">
  <div class="section-head"><span class="kicker">Why AuraBlend</span><h2 id="why-title">Everything you need to find your shade</h2></div>
  <div class="features">
    <article class="feature">{ic("scan")}<h3>Skin and outfit scan</h3><p>Reads your skin depth and undertone, and the colour of what you are wearing.</p></article>
    <article class="feature">{ic("sliders")}<h3>Suggested mix</h3><p>Shade suggestions come from a clear rule table, so they are easy to follow. You can change every one.</p></article>
    <article class="feature">{ic("create")}<h3>Live 3D preview</h3><p>See the shade on lips and on a 3D lipstick you can turn, with the pigment share updating as you move the sliders.</p></article>
    <article class="feature">{ic("heart")}<h3>My Shades</h3><p>Save, rename, search, share and delete shades. Your collection is private to your account.</p></article>
    <article class="feature">{ic("ideas")}<h3>Shade finder</h3><p>Not sure where to start? Answer three quick questions and get a shade to try.</p></article>
    <article class="feature">{ic("device")}<h3>Phone and laptop</h3><p>Works on current Chrome, Safari and Edge, with light and dark themes.</p></article>
  </div>
</div></section>

<section class="section" id="gallery" aria-labelledby="gal-t" style="padding-top:0"><div class="wrap">
  <div class="section-head section-head--split">
    <div><span class="kicker">Inspiration</span><h2 id="gal-t">Soft nudes to deep reds</h2></div>
    <p class="lead">Every one of these looks can be mixed from the same three pigments. Open the shade ideas for a starting point.</p>
  </div>
  <div class="mosaic">
    {photo("warm-apply", "photo m1", "(max-width: 640px) 50vw, 33vw")}
    {photo("red-bullet", "photo m2", "(max-width: 640px) 50vw, 33vw")}
    {photo("swatches", "photo m3", "(max-width: 640px) 50vw, 33vw")}
    {photo("nude-flatlay", "photo m4", "(max-width: 640px) 100vw, 33vw")}
    <a class="m5" href="ideas.html">Browse shade ideas</a>
  </div>
</div></section>

<section class="section" id="compare" aria-labelledby="cmp-t" style="background:var(--bg-2)"><div class="wrap">
  <div class="section-head"><span class="kicker">How it compares</span><h2 id="cmp-t">AuraBlend next to other shade tools</h2></div>
  <div class="cmp-wrap" role="region" aria-labelledby="cmp-t" tabindex="0"><table class="cmp">
    <thead><tr><th scope="col"><span class="sr-only">Feature</span></th><th scope="col">YSL Rouge Sur Mesure</th><th scope="col">Mink</th><th scope="col">ModiFace Try-On</th><th scope="col" class="us">AuraBlend</th></tr></thead>
    <tbody>
      <tr><th scope="row">Makes a physical product</th><td>Yes, from the brand's own cartridges</td><td>Yes, powder makeup only</td><td>No</td><td class="us">Planned. The machine is simulated for now.</td></tr>
      <tr><th scope="row">Reads skin tone</th><td>Yes</td><td>No</td><td>Face tracking only</td><td class="us">Yes, from a skin box in your photo</td></tr>
      <tr><th scope="row">Uses outfit colour</th><td>Through Get The Look</td><td>Through a colour picker</td><td>No</td><td class="us">Yes, from an outfit box</td></tr>
      <tr><th scope="row">Live preview</th><td>Yes, in the app</td><td>No</td><td>Yes</td><td class="us">Yes, on lips and a 3D lipstick</td></tr>
    </tbody>
  </table></div>
</div></section>

<section class="section" id="proof" aria-labelledby="sp-t"><div class="wrap">
  <div class="section-head"><span class="kicker">Built with real feedback</span><h2 id="sp-t">Shaped by the people who will use it</h2></div>
  <div class="stats">
    <div class="stat"><b data-count="38">38</b><span>people answered our customer survey on lipstick preferences</span></div>
    <div class="stat"><b data-count="5">5</b><span>students on the team at IIT</span></div>
    <div class="stat"><b data-count="3">3</b><span>pigments in the mix: pink, red and brown</span></div>
  </div>
</div></section>

<section class="section" id="trust" aria-labelledby="tr-t" style="padding-top:0"><div class="wrap">
  <div class="section-head"><span class="kicker">Privacy and honesty</span><h2 id="tr-t">What to expect from a student prototype</h2></div>
  <div class="trust">
    <article>{ic("photo")}<h3>Your photo stays with you</h3><p>The scan is read in your browser and the picture is discarded. Nothing is uploaded or stored.</p></article>
    <article>{ic("lock")}<h3>Secure accounts</h3><p>Passwords are hashed and the site uses HTTPS. We design around UK GDPR and Sri Lanka's PDPA No. 9 of 2022.</p></article>
    <article>{ic("info")}<h3>Honest limits</h3><p>The machine is simulated while hardware is prepared. The prototype uses food-safe test colour, not cosmetic-grade pigment.</p></article>
  </div>
</div></section>

<section class="section" id="faq" aria-labelledby="faq-t" style="padding-top:0"><div class="wrap">
  <div class="section-head"><span class="kicker">Questions</span><h2 id="faq-t">Frequently asked</h2></div>
  <div class="faq">
    <details><summary>Is it safe to wear?</summary><p>Not yet. The prototype dispenses food-safe test colour only. A real product would need cosmetic-grade pigments and safety testing.</p></details>
    <details><summary>What happens to my photo?</summary><p>It is analysed in your browser to read skin and outfit colour, then discarded. We never save it.</p></details>
    <details><summary>Do I need the machine?</summary><p>No. You can scan, design and save shades on the website. The machine page is a simulation until the hardware is connected.</p></details>
    <details><summary>How are shades suggested?</summary><p>From your skin depth, undertone and outfit colour, using a rule table. It is a suggestion, and you can adjust every slider.</p></details>
    <details><summary>Do I need an account?</summary><p>No. You can design and save shades on this device without one. Create a free account to keep your collection separate from other people who use the same browser.</p></details>
  </div>
</div></section>

<section class="section" aria-labelledby="wl-t" style="padding-top:0"><div class="wrap">
  <div class="band"><div class="band__grid">
    <div id="waitlist">
      <span class="kicker">The machine</span>
      <h2 id="wl-t">Join the early list</h2>
      <p style="margin-top:14px;max-width:46ch">We will email you when the AuraBlend machine and its parts are ready. Nothing else, and you can leave any time.</p>
      <form class="wl" id="waitlist-form" novalidate>
        <div class="wl__row">
          <label class="sr-only" for="wl-name">First name (optional)</label><input class="input" id="wl-name" name="fname" type="text" autocomplete="given-name" placeholder="First name (optional)" maxlength="80">
          <label class="sr-only" for="wl-email">Email</label><input class="input" id="wl-email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="Email address" required>
        </div>
        <div class="hp" aria-hidden="true"><label for="wl-company">Company</label><input id="wl-company" name="company" type="text" tabindex="-1" autocomplete="off"></div>
        <label class="check" for="wl-consent"><input type="checkbox" id="wl-consent" name="consent"><span>Email me about the AuraBlend machine. I have read the <a href="privacy.html">privacy policy</a>.</span></label>
        <button class="btn" type="submit">Join the early list</button>
        <p class="wl-msg" id="wl-msg" role="status" hidden></p>
      </form>
    </div>
    <div id="contact">
      <span class="kicker">Contact us</span>
      <h3 style="font-size:34px">Talk to the team</h3>
      <p style="margin-top:10px">Questions, feedback or a collaboration idea? We reply within a few days.</p>
      <ul class="contact-list">
        <li><a href="mailto:aurablendlk@gmail.com" data-contact-email>aurablendlk@gmail.com</a></li>
        <li><a href="https://www.instagram.com/aurablendlk?srtk=MTJvZjc3OGwxaWlkZQ==" target="_blank" rel="noopener noreferrer">{ic("instagram")} Instagram</a></li>
        <li><a href="https://www.facebook.com/share/1FcUeJAHaQ/" target="_blank" rel="noopener noreferrer">{ic("facebook")} Facebook</a></li>
        <li><a href="https://www.linkedin.com/company/aurablend123/" target="_blank" rel="noopener noreferrer">{ic("linkedin")} LinkedIn</a></li>
      </ul>
    </div>
  </div></div>
</div></section>
'''
page('index.html', title='AuraBlend | Smart Lipstick Customization', active='index.html', page_id='home', module=True,
     desc='AuraBlend reads your skin tone and the colours you wear, then a small machine mixes a custom lipstick shade made just for you. No more guessing.',
     body=home, scripts=APP + ['waitlist.js'])

# ================================================================== STUDIO
studio = f'''<div class="wrap">
<div class="page-head">
  <div><h1>Create your shade</h1><p>Scan for a starting point, then fine-tune the pigment mix. The lips and the 3D lipstick update as you go.</p></div>
  <a class="btn btn--ghost btn--sm" href="ideas.html">{ic("ideas")} Not sure? Try the shade finder</a>
</div>

<div class="studio">
  <div class="stack">
    <section class="card panel" aria-labelledby="scan-title">
      <div class="row-between">
        <h2 id="scan-title" class="step-label"><b>1</b> Scan</h2>
        <div class="seg" role="group" aria-label="Image source">
          <button type="button" data-mode="cam" aria-pressed="false">{ic("camera")} Camera</button>
          <button type="button" data-mode="upload" aria-pressed="true">{ic("upload")} Upload</button>
        </div>
      </div>
      <p class="panel__sub">Line up your face and outfit with the dashed boxes. Optional: you can skip straight to the mix.</p>
      <div class="viewer" id="viewer">
        <video id="webcam" autoplay playsinline muted hidden></video>
        <img id="upload-preview" alt="Your uploaded photo" hidden>
        <div class="viewer__empty" id="viewer-empty">{ic("photo")}<span id="viewer-empty-text">Upload a photo, or switch to the camera</span><button class="btn btn--sm" type="button" id="choose-btn">{ic("upload")} Choose a photo</button></div>
        <div class="zone zone--skin">SKIN</div><div class="zone zone--outfit">OUTFIT</div>
      </div>
      <canvas id="processCanvas" hidden></canvas>
      <p class="small muted" id="cam-hint" hidden style="margin-top:12px">The camera stays on this device. Nothing is uploaded.</p>
      <div id="upload-row" hidden><input type="file" id="file-input" accept="image/*" aria-label="Upload a photo" hidden></div>
      <div class="actions"><button class="btn btn--block" type="button" id="scan-btn">{ic("scan")} Scan and suggest a mix</button></div>
      <div class="swatches" aria-live="polite">
        <div class="swatch" id="skin-swatch"><i></i><div><small>Skin colour</small><b id="skin-hex">Not scanned</b></div></div>
        <div class="swatch" id="outfit-swatch"><i></i><div><small>Outfit colour</small><b id="outfit-hex">Not scanned</b></div></div>
      </div>
      <p class="notice" id="scan-notice" role="status" hidden></p>
      <ul class="tips">
        <li>{ic("check")} Face a window or soft light. Avoid coloured lamps.</li>
        <li>{ic("check")} Turn off beauty filters so the colours are true.</li>
        <li>{ic("check")} Your cheek or forehead should fill the SKIN box.</li>
      </ul>
      <p class="tiny muted" style="margin-top:14px">This is a colour estimate from two fixed boxes, not face detection.</p>
    </section>

    <section class="card panel" id="studio" aria-labelledby="mix-title">
      <div class="row-between"><h2 id="mix-title" class="step-label"><b>2</b> Mix</h2><button class="btn btn--ghost btn--sm" type="button" id="reset-btn">{ic("refresh")} Reset</button></div>
      <p class="panel__sub">Three liquid cartridges, as in the machine. Amounts are relative; the bar under the preview shows the real share of each.</p>
      <div class="row-between" style="margin-top:20px"><span class="label">Start from a signature shade</span><button class="link" type="button" id="surprise-btn">{ic("shuffle")} Surprise me</button></div>
      <div class="quick" id="quick" role="group" aria-label="Signature shades"></div>
      <div class="slider s-pink"><div class="slider__top"><label for="slider-pink"><i></i>Pink</label><output id="val-pink" for="slider-pink">30</output></div><input type="range" id="slider-pink" min="0" max="100" value="30"></div>
      <div class="slider s-red"><div class="slider__top"><label for="slider-red"><i></i>Red</label><output id="val-red" for="slider-red">70</output></div><input type="range" id="slider-red" min="0" max="100" value="70"></div>
      <div class="slider s-brown"><div class="slider__top"><label for="slider-brown"><i></i>Brown</label><output id="val-brown" for="slider-brown">40</output></div><input type="range" id="slider-brown" min="0" max="100" value="40"></div>
      <div class="field"><span class="label" id="finish-label">Finish</span>
        <div class="seg finish-seg" role="radiogroup" aria-labelledby="finish-label" id="finish-seg">
          <button type="button" role="radio" data-finish="satin" aria-pressed="true" aria-checked="true">Satin glow</button>
          <button type="button" role="radio" data-finish="matte" aria-pressed="false" aria-checked="false">Matte velvet</button>
          <button type="button" role="radio" data-finish="gloss" aria-pressed="false" aria-checked="false">High gloss</button>
        </div>
      </div>
      <div class="field"><label for="shade-name">Shade name</label><input class="input" id="shade-name" type="text" maxlength="40" placeholder="Name your shade" autocomplete="off"></div>
    </section>
  </div>

  <aside class="studio__preview" aria-label="Live preview">
    <section class="card preview">
      <div class="preview__stage">
        {lip3d("studio-lip", label="3D lipstick in your current shade. Drag or use the arrow keys to turn it.")}
        <div class="preview__lips"><canvas id="lipCanvas" width="720" height="480" role="img" aria-label="Lips painted with your current shade"></canvas></div>
      </div>
      <div class="preview__body">
        <div class="preview__title"><h2 id="shade-title">Royal Crimson</h2>
          <button class="hex-btn" type="button" id="hex-btn" aria-label="Copy colour code"><i></i><span id="shade-hex">#A72E40</span>{ic("copy")}</button></div>
        <div class="mix-bar" id="mix-bar" aria-hidden="true"></div>
        <div class="mix-legend" id="mix-legend"></div>
        <div class="preview__actions">
          <button class="btn btn--ghost" type="button" id="save-btn">{ic("heart")} Save shade</button>
          <button class="btn" type="button" id="dispense-btn">{ic("drop")} Send to machine</button>
        </div>
        <div class="preview__more">
          <button class="btn btn--sm btn--soft" type="button" id="share-btn">{ic("share")} Share shade</button>
          <a class="btn btn--sm btn--ghost" href="saved.html">{ic("saved")} My Shades</a>
        </div>
      </div>
    </section>
  </aside>
</div>
</div>'''
page('create.html', title='Studio | AuraBlend', active='create.html', page_id='create', module=True,
     desc='Scan your skin tone and outfit, then blend pink, red and brown pigments into a custom lipstick shade with a live 3D preview.',
     body=studio, scripts=APP)

# ================================================================== SAVED
saved = f'''<div class="wrap">
<div class="page-head">
  <div><h1>My Shades</h1><p>Your favourite formulas, ready to edit, share or send to the machine. <span id="saved-count"></span></p></div>
  <a class="btn" href="create.html">{ic("create")} New shade</a>
</div>
<p class="notice" id="guest-note" hidden style="margin:0 0 24px">You are not signed in, so these shades stay on this device only. <a class="link" href="login.html?next=saved.html">Sign in</a> or <a class="link" href="signup.html">create an account</a> to keep them with you.</p>
<div class="toolbar" id="saved-toolbar">
  <div class="search">{ic("search")}<label class="sr-only" for="saved-search">Search your shades</label><input class="input" id="saved-search" type="search" placeholder="Search by name or colour code" autocomplete="off"></div>
  <label class="sr-only" for="saved-sort">Sort shades</label>
  <select class="input" id="saved-sort"><option value="new">Newest first</option><option value="old">Oldest first</option><option value="name">Name A to Z</option><option value="light">Lightest first</option><option value="dark">Deepest first</option></select>
  <div class="toolbar__end">
    <button class="btn btn--ghost btn--sm" type="button" id="export-btn">{ic("download")} Export</button>
    <button class="btn btn--ghost btn--sm" type="button" id="import-btn">{ic("upload")} Import</button>
    <input type="file" id="import-file" accept="application/json,.json" hidden>
    <button class="btn btn--danger btn--sm" type="button" id="clear-btn">{ic("trash")} Clear all</button>
  </div>
</div>
<div class="tiles" id="saved-grid" aria-live="polite"></div>
<section class="section--tight" aria-labelledby="sig2" style="padding-bottom:80px;margin-top:48px">
  <div class="section-head" style="margin-bottom:24px"><h2 id="sig2">Aura signature shades</h2><p class="lead">Always available. Edit one to make your own copy.</p></div>
  <div class="tiles" id="sig-grid"></div>
</section>
</div>'''
page('saved.html', title='My Shades | AuraBlend', active='saved.html', page_id='saved',
     desc='Your saved custom lipstick shades. Search, rename, share, edit them or send them to the machine.', body=saved, scripts=APP)

# ================================================================== IDEAS
def opt(name, val, label, checked=False, c=None):
    dot = f'<i style="--c:{c}"></i>' if c else ''
    return f'<label class="opt"><input type="radio" name="{name}" value="{val}"{" checked" if checked else ""}><span>{dot}{label}</span></label>'
ideas = f'''<div class="wrap">
<div class="page-head"><div><h1>Shade ideas</h1><p>Answer three quick questions for a shade to try, or browse ideas by occasion. Open any of them in the studio to tweak.</p></div></div>

<section class="card quiz" aria-labelledby="quiz-t">
  <form class="quiz__form" id="quiz">
    <h2 id="quiz-t" style="font-size:32px;margin-bottom:20px">Shade finder</h2>
    <fieldset><legend>Your undertone</legend><div class="chips">{opt("tone","cool","Cool",c="#e7b8c4")}{opt("tone","neutral","Neutral",True,c="#dcb59c")}{opt("tone","warm","Warm",c="#d9a46f")}</div>
      <p class="tiny muted" style="margin-top:8px">Not sure? Veins that look blue suggest cool, green suggests warm, a mix suggests neutral.</p></fieldset>
    <fieldset><legend>The occasion</legend><div class="chips">{opt("mood","everyday","Everyday",True)}{opt("mood","office","Office")}{opt("mood","date","Date night")}{opt("mood","festive","Festive")}{opt("mood","nude","Soft nude")}</div></fieldset>
    <fieldset style="margin-bottom:0"><legend>How bold?</legend><div class="chips">{opt("level","soft","Soft")}{opt("level","medium","Medium",True)}{opt("level","bold","Bold")}</div></fieldset>
  </form>
  <div class="quiz__result" id="quiz-result" aria-live="polite">
    <div class="quiz__swatch" id="quiz-swatch"></div>
    <p class="small muted" style="margin-top:8px">Your shade to try</p>
    <h3 id="quiz-name">Satin Rose</h3>
    <p class="small muted" id="quiz-meta"></p>
    <p id="quiz-why" style="color:var(--ink-2)"></p>
    <div class="actions" style="margin-top:12px"><a class="btn btn--sm" id="quiz-open" href="create.html">{ic("create")} Open in studio</a><button class="btn btn--sm btn--ghost" type="button" id="quiz-save">{ic("heart")} Save</button></div>
  </div>
</section>

<section class="section--tight" aria-labelledby="browse-t" style="padding-bottom:80px">
  <div class="row-between" style="margin-top:24px"><h2 id="browse-t" style="font-size:36px">Browse by occasion</h2><button class="btn btn--ghost btn--sm" type="button" id="shuffle-btn">{ic("shuffle")} Shuffle ideas</button></div>
  <div class="chips" role="group" aria-label="Occasion" style="margin-top:18px">
    <button class="chip" type="button" data-mood="everyday" aria-pressed="true">Everyday</button>
    <button class="chip" type="button" data-mood="office" aria-pressed="false">Office</button>
    <button class="chip" type="button" data-mood="date" aria-pressed="false">Date night</button>
    <button class="chip" type="button" data-mood="festive" aria-pressed="false">Festive</button>
    <button class="chip" type="button" data-mood="nude" aria-pressed="false">Soft nude</button>
  </div>
  <p class="small muted" id="idea-status" role="status" aria-live="polite" style="margin-top:14px"></p>
  <div class="idea-grid" id="idea-grid"></div>
  <p class="notice">These ideas come from simple rules for each occasion. A trained model for personal recommendations is planned for a later sprint.</p>
</section>
</div>'''
page('ideas.html', title='Shade ideas | AuraBlend', active='ideas.html', page_id='ideas',
     desc='Find a lipstick shade with a three-question shade finder, or get ideas by occasion with pigment ratios you can open in the studio.', body=ideas, scripts=APP)

# ================================================================== MACHINE
machine = f'''<div class="wrap">
<div class="page-head">
  <div><h1>The machine</h1><p>The machine pumps three pigments, mixes them and moulds the bullet. This page runs as a simulation until the ESP32 is connected.</p></div>
  <span class="pill"><span class="dot" id="status-dot" aria-hidden="true"></span><b>Status:</b> <span id="device-status">Ready</span></span>
</div>
<div class="machine">
  <section class="card job" aria-labelledby="job-title">
    <div class="job__stage" id="job-stage">{lip3d("machine-lip", extend=1, label="3D lipstick for the current job")}</div>
    <div class="job__body">
      <h2 id="job-title" class="sr-only">Current job</h2>
      <div class="target"><div class="target__color" id="target-color"></div><div><h3 id="target-name">Velvet Ruby</h3><p class="small muted" id="target-hex">#C12F4E</p></div></div>
      <div class="progress" role="progressbar" aria-label="Dispense progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="progress-bar"></span></div>
      <ol class="stages" id="stages"><li>Receive</li><li>Pump</li><li>Mix</li><li>Mould</li><li>Done</li></ol>
      <div class="terminal" id="terminal" role="log" aria-live="polite" aria-label="Machine log"></div>
      <div class="actions"><button class="btn btn--block" type="button" id="start-btn">{ic("play")} Run dispense simulation</button></div>
      <p class="tiny muted" style="margin-top:12px">Pick a different shade in the <a class="link" href="create.html" style="min-height:0;font-size:inherit">studio</a> or from <a class="link" href="saved.html" style="min-height:0;font-size:inherit">My Shades</a>.</p>
    </div>
  </section>
  <section class="card panel" aria-labelledby="cart-title">
    <div class="row-between"><h2 id="cart-title">Cartridges</h2><button class="btn btn--ghost btn--sm" type="button" id="refill-btn">{ic("refresh")} Refill</button></div>
    <p class="panel__sub">Liquid colour left in each tube. A job needs at least 5% left after pumping.</p>
    <div class="carts">
      <div class="cart" id="cart-pink" style="--c:#e4608c"><div class="cart__tube"><div class="cart__fill"></div></div><b>Pink</b><output id="lvl-pink">85%</output></div>
      <div class="cart" id="cart-red" style="--c:#b01530"><div class="cart__tube"><div class="cart__fill"></div></div><b>Red</b><output id="lvl-red">62%</output></div>
      <div class="cart" id="cart-brown" style="--c:#8a4a30"><div class="cart__tube"><div class="cart__fill"></div></div><b>Brown</b><output id="lvl-brown">90%</output></div>
    </div>
    <h3 style="margin-top:28px">Recent jobs</h3>
    <ul class="jobs" id="jobs"></ul>
  </section>
</div>
</div>'''
page('machine.html', title='Machine | AuraBlend', active='machine.html', page_id='machine', module=True,
     desc='Watch the AuraBlend prototype machine mix your lipstick shade: cartridge levels, progress and a live log.', body=machine, scripts=APP)

# ================================================================== ABOUT
team_cards = ''.join(f'''<article class="member"><div class="member__av" aria-hidden="true">{''.join(w[0] for w in (n.split()[0], n.split()[-1]))}<img src="team/{slug}.jpg" alt="" loading="lazy" onerror="this.remove()"></div>
<h3>{n}</h3><p>{r}</p><a class="link" href="{u}" target="_blank" rel="noopener noreferrer">{ic("linkedin")} LinkedIn<span class="sr-only"> profile of {n}</span></a></article>''' for n, r, u, slug in TEAM)
about = f'''<div class="wrap">
<section class="about-hero" aria-labelledby="ab-t">
  <div>
    <span class="kicker">About us</span>
    <h1 id="ab-t">Building the future of personalized beauty</h1>
    <p class="lead">AuraBlend combines beauty and technology through an intelligent lipstick customization platform. Our mission is to empower users to create unique shades, save their formulas, and produce them seamlessly using IoT-powered lipstick blending technology.</p>
    <div class="hero__btns"><a class="btn" href="create.html">{ic("create")} Try the studio</a><a class="btn btn--ghost" href="#team">Meet the team</a></div>
  </div>
  {photo("portrait-glow", "photo photo--tall", eager=True)}
</section>
</div>
<section class="section" id="story" aria-labelledby="st-t" style="background:var(--bg-2)"><div class="wrap split">
  {photo("shade-in-hand", "photo", extra=' style="aspect-ratio:3/2"')}
  <div>
    <span class="kicker">Our journey</span>
    <h2 id="st-t">From a group project to a working prototype</h2>
    <p class="lead" style="margin-top:18px">AuraBlend started as a Software Development Group Project with the vision of transforming traditional cosmetic customization. We recognized the challenge users face when searching for their perfect lipstick shade and developed a solution that combines customization, formula storage, and automated production into one connected platform.</p>
  </div>
</div></section>
<section class="section" id="why" aria-labelledby="why-t"><div class="wrap">
  <div class="section-head" id="mission"><span class="kicker">Our mission</span><h2 id="why-t">To redefine cosmetic personalization</h2>
    <p class="lead">To make lipstick creation more accessible, accurate, and innovative through smart technology and IoT integration.</p></div>
  <div class="values">
    <article><h3>Accessible</h3><p>Custom shades without a $350 device. The studio runs in any modern browser, on a phone or a laptop.</p></article>
    <article><h3>Accurate</h3><p>Suggestions start from your own skin and outfit, not a stock photo, and every formula can be mixed again exactly.</p></article>
    <article><h3>Private</h3><p>Photos are read in your browser and thrown away. Your shades belong to you, and you can download or delete them any time.</p></article>
  </div>
</div></section>
<section class="section" id="team" aria-labelledby="tm-t" style="padding-top:0"><div class="wrap" style="padding-bottom:40px">
  <div class="section-head"><span class="kicker">Meet our team</span><h2 id="tm-t">The people behind AuraBlend</h2><p class="lead">Five students at the Informatics Institute of Technology, in partnership with the University of Westminster.</p></div>
  <div class="team">{team_cards}</div>
</div></section>'''
page('about.html', title='About | AuraBlend', active='about.html', page_id='about',
     desc='AuraBlend is a student project from Sri Lanka: a web app and prototype machine for designing and mixing custom lipstick shades.', body=about, scripts=APP)

# ================================================================== AUTH
GOOGLE = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'
MS = '<svg viewBox="0 0 23 23" aria-hidden="true"><path fill="#f25022" d="M1 1h10v10H1z"/><path fill="#7fba00" d="M12 1h10v10H12z"/><path fill="#00a4ef" d="M1 12h10v10H1z"/><path fill="#ffb900" d="M12 12h10v10H12z"/></svg>'
SOCIAL_BTNS = f'''<div class="social" aria-label="Sign in with another account">
  <button class="btn btn--ghost btn--block social__btn" type="button" data-provider="google">{GOOGLE} Continue with Google</button>
  <p class="notice" id="social-msg" role="status" hidden></p>
  <div class="or"><span>or use your email</span></div>
</div>'''
def pw_toggle(for_):
    return f'<button class="pw-toggle" type="button" data-for="{for_}" aria-label="Show password" aria-pressed="false"><svg class="icon i-show" aria-hidden="true"><use href="#i-eye"/></svg><svg class="icon i-hide" aria-hidden="true" hidden><use href="#i-eye-off"/></svg></button>'
def aside(img, h, p, perks):
    alt, who, pid = PHOTOS[img]
    lis = ''.join(f'<li>{ic("check")}<span>{x}</span></li>' for x in perks)
    return f'''<aside class="auth__aside" aria-label="About AuraBlend accounts">
  <img src="images/{img}-800.webp" alt="" loading="eager">
  <span class="credit">Photo: <a href="https://unsplash.com/photos/{pid}?utm_source=aurablend&amp;utm_medium=referral" target="_blank" rel="noopener noreferrer">{who}</a> / Unsplash</span>
  <h2>{h}</h2><p>{p}</p><ul class="perks">{lis}</ul>
</aside>'''
login = f'''<div class="wrap"><div class="auth">
{aside("warm-apply", "Your shades, waiting for you", "Sign in to pick up where you left off and keep blending.",
       ["Open your saved shades and edit them any time", "Send a favourite formula straight to the machine", "Keep scanning, blending and saving in one place"])}
<section class="card auth__card" aria-labelledby="auth-h">
  <h1 id="auth-h">Sign in to AuraBlend</h1>
  <p class="panel__sub">Enter your email and password to open your collection.</p>
  {SOCIAL_BTNS}
  <form id="login-form" novalidate>
    <div class="notice notice--err" id="form-msg" role="alert" hidden></div>
    <div class="field"><label for="email">Email</label><div class="ibox">{ic("mail", "icon lead-icon")}<input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" aria-describedby="email-err" required></div><p class="field__err" id="email-err" hidden></p></div>
    <div class="field"><label for="password">Password</label><div class="ibox ibox--pw">{ic("lock", "icon lead-icon")}<input class="input" id="password" name="password" type="password" autocomplete="current-password" placeholder="Your password" aria-describedby="password-err" required>{pw_toggle("password")}</div><p class="field__err" id="password-err" hidden></p></div>
    <div class="auth__row"><label class="check" for="remember"><input type="checkbox" id="remember" name="remember"> Keep me signed in</label><button class="link" type="button" id="forgot-btn">Forgot password?</button></div>
    <div class="actions"><button class="btn btn--block" type="submit" id="submit-btn"><span id="submit-label">Sign in</span></button></div>
  </form>
  <p class="tiny muted" style="margin-top:14px">Demo mode: accounts are kept in this browser until the AuraBlend back end is connected.</p>
  <div class="auth__switch"><span>New to AuraBlend?</span><a class="link" href="signup.html">Create an account</a></div>
</section>
</div></div>'''
page('login.html', title='Sign in | AuraBlend', active='', page_id='login',
     desc='Sign in to AuraBlend to open your saved lipstick shades and send them to the machine.', body=login, scripts=['login.js', 'social.js'])

signup = f'''<div class="wrap"><div class="auth">
{aside("portrait-glow", "A shade nobody else has, kept just for you", "Create a free account to keep every formula you blend.",
       ["Scan your skin tone and outfit, then fine-tune the mix", "Save favourite shades to your own collection", "Dispense a formula on the machine in one tap"])}
<section class="card auth__card" aria-labelledby="auth-h">
  <h1 id="auth-h">Create your account</h1>
  <p class="panel__sub">It takes less than a minute. Then start blending.</p>
  {SOCIAL_BTNS}
  <form id="signup-form" novalidate>
    <div class="notice notice--err" id="form-msg" role="alert" hidden></div>
    <div class="field"><label for="name">Full name</label><div class="ibox">{ic("user", "icon lead-icon")}<input class="input" id="name" name="name" type="text" autocomplete="name" placeholder="Your name" aria-describedby="name-err" required></div><p class="field__err" id="name-err" hidden></p></div>
    <div class="field"><label for="email">Email</label><div class="ibox">{ic("mail", "icon lead-icon")}<input class="input" id="email" name="email" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" aria-describedby="email-err" required></div><p class="field__err" id="email-err" hidden></p></div>
    <div class="field"><label for="password">Password</label><div class="ibox ibox--pw">{ic("lock", "icon lead-icon")}<input class="input" id="password" name="password" type="password" autocomplete="new-password" placeholder="Create a password" aria-describedby="password-err pw-hint" required>{pw_toggle("password")}</div>
      <div class="strength" id="strength" data-level="0" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
      <p class="tiny muted" id="pw-hint">Use 8 or more characters with at least one letter and one number.</p><p class="field__err" id="password-err" hidden></p></div>
    <div class="field"><label for="confirm">Confirm password</label><div class="ibox ibox--pw">{ic("lock", "icon lead-icon")}<input class="input" id="confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Repeat your password" aria-describedby="confirm-err" required>{pw_toggle("confirm")}</div><p class="field__err" id="confirm-err" hidden></p></div>
    <div class="field" style="gap:4px"><label class="check" for="terms" style="font-weight:400"><input type="checkbox" id="terms" name="terms" aria-describedby="terms-err"><span>I understand AuraBlend is a student prototype, and my details are stored in this browser for the demo. See the <a class="link" style="min-height:0;font-size:inherit" href="privacy.html">privacy policy</a>.</span></label><p class="field__err" id="terms-err" hidden></p></div>
    <div class="actions"><button class="btn btn--block" type="submit" id="submit-btn">{ic("create")}<span id="submit-label">Create account</span></button></div>
  </form>
  <p class="tiny muted" style="margin-top:14px">Demo mode: accounts are kept in this browser until the AuraBlend back end is connected.</p>
  <div class="auth__switch"><span>Already have an account?</span><a class="link" href="login.html">Sign in</a></div>
</section>
</div></div>'''
page('signup.html', title='Create an account | AuraBlend', active='', page_id='signup',
     desc='Create an AuraBlend account to save your custom lipstick shades and send them to the machine.', body=signup, scripts=['signup.js', 'social.js'])

# ================================================================== PROFILE
profile = f'''<div class="wrap">
<div class="page-head"><div><h1>Your profile</h1><p>Your details and everything saved to your account on this device.</p></div></div>
<p class="notice" id="pf-msg" role="status" hidden style="margin:0 0 20px"></p>
<div class="grid-2" style="padding-bottom:80px">
  <div class="stack">
    <section class="card panel" aria-labelledby="pf-h">
      <div class="pf-head"><span class="account__av account__av--lg" id="pf-av" aria-hidden="true"></span>
        <div><h2 id="pf-h"><span id="pf-name"></span></h2><p class="muted" id="pf-email" style="overflow-wrap:anywhere"></p></div></div>
      <dl class="pf-stats">
        <div><dt>Saved shades</dt><dd id="pf-shades"></dd></div>
        <div><dt>Machine jobs</dt><dd id="pf-jobs"></dd></div>
        <div class="pf-wide"><dt>Member since</dt><dd id="pf-since"></dd></div>
        <div class="pf-wide"><dt>Machine</dt><dd id="pf-machine"></dd></div>
      </dl>
      <div id="pf-recent-wrap" hidden><p class="small muted" style="margin-top:20px">Recent shades</p><div class="pf-recent" id="pf-recent"></div></div>
      <div class="actions"><button class="btn" type="button" id="pf-machine-btn">{ic("machine")} Request the machine</button>
        <a class="btn btn--ghost" href="saved.html">{ic("saved")} My Shades</a></div>
    </section>
    <section class="card panel" aria-labelledby="pf-edit-h">
      <h2 id="pf-edit-h">Edit details</h2>
      <form id="pf-name-form" novalidate><div class="field"><label for="pf-name-input">Full name</label><input class="input" id="pf-name-input" type="text" maxlength="60" autocomplete="name"></div>
        <div class="actions"><button class="btn btn--sm" type="submit">Save name</button></div></form>
      <p class="tiny muted" style="margin-top:14px">Email and password changes will be available once the AuraBlend back end is connected.</p>
    </section>
  </div>
  <div class="stack">
    <section class="card panel" aria-labelledby="pf-priv-h">
      <h2 id="pf-priv-h">Your data and privacy</h2>
      <ul class="pf-bullets">
        <li><b>What is stored:</b> your name, email, a scrambled (hashed) password, your saved shades and your machine jobs.</li>
        <li><b>Never stored:</b> your photos. The camera and uploads are read on your device and thrown away.</li>
        <li><b>Where:</b> in this browser only, for this demo. When the back end is live it moves to a secured database.</li>
        <li><b>Your control:</b> download everything we hold, or delete it all, any time.</li>
      </ul>
      <div class="actions"><button class="btn btn--ghost" type="button" id="pf-export">{ic("download")} Download my data</button>
        <button class="btn btn--ghost" type="button" id="pf-logout">Sign out</button></div>
      <div class="actions"><button class="btn btn--danger" type="button" id="pf-delete">{ic("trash")} Delete my account and data</button></div>
    </section>
  </div>
</div>
</div>'''
page('profile.html', title='Your profile | AuraBlend', active='', page_id='profile', robots='noindex',
     desc='Your AuraBlend account details, saved shades and data controls.', body=profile, scripts=['profile.js'])

# ================================================================== PRIVACY
privacy = f'''<div class="wrap">
<div class="page-head"><div><h1>Privacy policy</h1><p>Last updated 2 December 2026. A short, plain-language description of what AuraBlend stores and why.</p></div></div>
<nav class="toc" aria-label="On this page"><a href="#p-who">Who we are</a><a href="#p-collect">What we collect</a><a href="#p-list">The early list</a><a href="#p-not">What we do not collect</a><a href="#p-where">Where it is kept</a><a href="#p-services">Other services</a><a href="#p-choices">Your choices</a></nav>
<section class="card legal" aria-label="Privacy policy">
<h2 id="p-who">Who we are</h2>
<p>AuraBlend (aurablend.lk) is a university project by SDGP Group 68. It is a prototype lipstick studio: you scan a photo, get a suggested pigment mix, save shades, and request a mixing machine. It is not a commercial service yet.</p>
<p><b>Contact:</b> <a href="mailto:aurablendlk@gmail.com" data-contact-email>aurablendlk@gmail.com</a></p>
<h2 id="p-collect">What we collect</h2>
<ul>
  <li><b>Account details:</b> your name and email address. If you sign up with an email and password, the password is stored only as a salted PBKDF2 hash, never as plain text. If you use Continue with Google, we receive only your name and email address from Google. We never see your Google password.</li>
  <li><b>Your content:</b> shades you save, machine jobs you send, cartridge levels in the demo machine, and whether you asked for the machine.</li>
  <li><b>Preferences:</b> your light or dark mode choice.</li>
</ul>
<h2 id="p-list">The early list (waitlist)</h2>
<ul>
  <li><b>What:</b> the email address (and optional first name) you type into the early-list form on the home page, the date you joined, and your agreement to be contacted.</li>
  <li><b>Why:</b> only to tell you when the AuraBlend machine is ready and to gauge interest in the project. We do not sell it or share it for advertising.</li>
  <li><b>Where:</b> in a secured Google Cloud Firestore database that only the AuraBlend team can read.</li>
  <li><b>How long:</b> until the project ends or you ask us to remove you, and in any case no later than 12 months after the project's final assessment. Then it is deleted.</li>
  <li><b>Withdraw:</b> email us at the address above and we will delete your entry within 14 days.</li>
</ul>
<h2 id="p-not">What we do not collect</h2>
<ul>
  <li><b>Photos.</b> The camera and uploaded pictures are read inside your own browser to estimate a skin and outfit colour, and are then discarded. They are never uploaded or stored.</li>
  <li>No advertising, no tracking cookies, and no selling of data.</li>
</ul>
<h2 id="p-where">Where your data is kept</h2>
<p>In this demo stage, account data and saved shades are kept in your own browser (local storage) on the device you use. Clearing your browser data removes them. When the AuraBlend back end goes live, this information will be kept in a secured database, and we will update this page before that happens.</p>
<h2 id="p-services">Other services we use</h2>
<ul>
  <li><b>Google:</b> for Continue with Google. Google may receive your IP address when the sign-in window loads. See Google's own privacy policy. The website fonts are stored on our own site, so they no longer load from Google.</li>
  <li><b>Botpress:</b> runs the chat assistant in the corner of each page. Messages you type into the chat are sent to Botpress so it can reply. Please do not type personal details into the chat.</li>
  <li><b>Vercel:</b> hosts the website and may keep normal server logs such as IP address and time of visit.</li>
  <li><b>Unsplash:</b> some photos on this site come from Unsplash. They are stored on our own site, so viewing them sends nothing to Unsplash.</li>
</ul>
<h2>How long we keep your information</h2>
<ul>
  <li><b>Accounts and saved shades:</b> kept until you delete them (Profile, then Delete my account and data), or until you clear your browser data in the demo stage.</li>
  <li><b>Early-list emails:</b> see above.</li>
  <li><b>Photos:</b> not kept at all.</li>
</ul>
<h2 id="p-choices">Your choices</h2>
<ul>
  <li><b>Download or delete:</b> sign in, open Profile, and use Download my data or Delete my account and data. Deleting removes your account, shades and jobs.</li>
  <li><b>Google access:</b> you can remove AuraBlend at any time in your Google Account under Security, Third-party apps and services.</li>
  <li><b>Access, correction or deletion:</b> email us at the address above and tell us what you want. We reply within 14 days.</li>
</ul>
<h2>Safety note</h2>
<p>The prototype machine mixes food-safe test colour to show the idea. It is not real lipstick and is not for use on lips.</p>
<h2>Changes</h2>
<p>If we change what we collect, we will update this page and its date. This page describes a student prototype and is provided for information.</p>
</section>
</div>'''
page('privacy.html', title='Privacy policy | AuraBlend', active='', page_id='privacy',
     desc='What AuraBlend stores, what it never stores, and how to download or delete your data.', body=privacy, scripts=APP)

# ================================================================== 404
nf = f'''<div class="wrap notfound">
  <div>
    <span class="kicker">Error 404</span>
    <h1>That page isn't here</h1>
    <p class="lead" style="margin-top:18px">The address may be mistyped, or the page has moved. Let's get you back to your shade.</p>
    <div class="hero__btns"><a class="btn" href="index.html">{ic("home")} Back to home</a><a class="btn btn--ghost" href="create.html">Open the studio</a></div>
  </div>
  <div class="stage">{lip3d("nf-lip", extend=0.15, label="A 3D lipstick, twisted down")}</div>
</div>'''
page('404.html', title='Page not found | AuraBlend', active='', page_id='404', module=True, base=True, robots='noindex',
     desc='This page could not be found.', body=nf, scripts=APP)

# ================================================================== legacy addresses -> new pages
for old, new, label in [('home.html', 'index.html', 'the home page'), ('studio.html', 'create.html', 'the studio'),
                        ('myshades.html', 'saved.html', 'My Shades'), ('signin.html', 'login.html', 'sign in')]:
    with open(os.path.join(OUT, old), 'w') as f:
        f.write(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved | AuraBlend</title>
<meta name="robots" content="noindex"><link rel="canonical" href="{SITE}/{new}"><meta http-equiv="refresh" content="0; url={new}">
<script>location.replace('{new}' + location.search + location.hash);</script></head>
<body style="font-family:system-ui;padding:40px">This page has moved to <a href="{new}">{label}</a>.</body></html>
''')

# manifest
with open(os.path.join(OUT, 'site.webmanifest'), 'w') as f:
    json.dump({'name': 'AuraBlend', 'short_name': 'AuraBlend', 'description': 'Design a custom lipstick shade for your skin tone and outfit.',
               'start_url': '/index.html', 'display': 'standalone', 'background_color': '#fbf6f8', 'theme_color': '#6e2457',
               'icons': [{'src': '/favicon.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': '/apple-touch-icon.png', 'sizes': '180x180', 'type': 'image/png'}]}, f, indent=2)
print('built')
