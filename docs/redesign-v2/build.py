import pathlib, re, sys
root = pathlib.Path.home() / "Documents/stonebellisimo-main"
src_path = root / "public/index.html"
d = pathlib.Path("/tmp/sb-redesign")
# Always build from the production homepage on main, so re-runs are idempotent
import subprocess
src = subprocess.run(["git", "show", "integration/consolidated:public/index.html"], cwd=root,
                     capture_output=True, text=True, check=True).stdout

def must(cond, msg):
    if not cond:
        sys.exit("BUILD FAIL: " + msg)

# 1. head (everything before the inline <style>)
head_end = src.index("<style>")
head = src[:head_end]
old_fonts = re.search(r'<link href="https://fonts.googleapis.com/css2\?family=Cormorant[^>]*>', head)
must(old_fonts, "font link")
head = head.replace(old_fonts.group(0),
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    '<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">')
pre = re.search(r'<link rel="preload" as="image" href="./assets/img/hero-1920.jpg"[^>]*>\n', head)
must(pre, "hero preload")
head = head.replace(pre.group(0), "")
head = head.replace('<meta name="referrer"', '<meta name="theme-color" content="#f6f3ee">\n<meta name="referrer"', 1)
head = head.replace('<script src="./assets/js/analytics.js"></script>',
    '<script>document.documentElement.classList.add(\'js\')</script>\n<script src="./assets/js/analytics.js"></script>', 1)

# 2. JSON-LD (unchanged apart from TikTok in sameAs)
ld_start = src.index('<script type="application/ld+json">')
ld_end = src.index("</head>")
ld = src[ld_start:ld_end]
must('"https://x.com/Stonebellisimo",' in ld, "sameAs")
ld = ld.replace('"https://x.com/Stonebellisimo",',
                '"https://x.com/Stonebellisimo",\n        "https://www.tiktok.com/@stonebellisimollc",', 1)

# Drop the hard-coded Review entries (initial-only names that also sat on the page as
# placeholder testimonials). Real reviews load live from Google on the page.
ld2 = re.sub(r',\n      "review": \[\n.*?\n      \]\n', '\n', ld, count=1, flags=re.S)
must(ld2 != ld and "Maria G." not in ld2, "review removal")
import json
json.loads(ld2.split('>',1)[1].rsplit('</script>',1)[0])
ld = ld2

# 3. page script
js_start = src.index("<script>\n/* ── DATA ── */")
js_end = src.index("</script>", js_start) + len("</script>")
js = src[js_start:js_end]

def sub(old, new, count=1):
    global js
    must(old in js, "js anchor: " + old[:60])
    js = js.replace(old, new, count)

sub("document.getElementById('btt').classList.toggle('show',scrollY>400);\n", "")
sub("function go(id){closeMob();const el=document.getElementById(id);if(!el)return;window.scrollTo({top:el.getBoundingClientRect().top+scrollY-58,behavior:'smooth'})}",
    "function go(id){closeMob();const el=document.getElementById(id);if(!el)return;const off=(navEl?navEl.offsetHeight:72)+8;window.scrollTo({top:el.getBoundingClientRect().top+scrollY-off,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}")
sub("function toggleMenu(){menuOpen=!menuOpen;document.getElementById('mob-menu').classList.toggle('open',menuOpen);document.getElementById('ham').classList.toggle('open',menuOpen);document.body.style.overflow=menuOpen?'hidden':''}",
    "function toggleMenu(){menuOpen=!menuOpen;document.getElementById('mob-menu').classList.toggle('open',menuOpen);const h=document.getElementById('ham');h.classList.toggle('open',menuOpen);h.setAttribute('aria-expanded',String(menuOpen));h.setAttribute('aria-label',menuOpen?'Close menu':'Open menu');document.body.style.overflow=menuOpen?'hidden':''}")
sub("function closeMob(){menuOpen=false;document.getElementById('mob-menu').classList.remove('open');document.getElementById('ham').classList.remove('open');document.body.style.overflow=''}",
    "function closeMob(){if(!menuOpen)return;menuOpen=false;document.getElementById('mob-menu').classList.remove('open');const h=document.getElementById('ham');h.classList.remove('open');h.setAttribute('aria-expanded','false');h.setAttribute('aria-label','Open menu');document.body.style.overflow=''}")
sub("if(e.key==='Escape'){closeMob();closeModal();window.closeChatIfOpen?.()}",
    "if(e.key==='Escape'){closeMob();closeModal();closeGalleryModal();window.closeChatIfOpen?.()}")
sub("draggable('matScroll');draggable('galScroll');", "draggable('galScroll');")
# Google rating feeds the hero badge and proof strip too; no fabricated fallback reviews
sub("function renderGoogleReviews(data){\n  if(!data || !data.configured || !Array.isArray(data.reviews) || data.reviews.length===0)return;",
    "function showReviewFallback(){\n"
    "  const grid=document.getElementById('reviewsGrid');if(!grid||!grid.querySelector('.review-skel'))return;\n"
    "  const card=document.createElement('div');card.className='review-card review-fallback';\n"
    "  const p=document.createElement('p');p.textContent='Read what Hudson County homeowners say about their countertops on Google.';\n"
    "  const a=document.createElement('a');a.className='btn btn-ink';a.style.marginTop='16px';a.target='_blank';a.rel='noopener';\n"
    "  a.href='https://www.google.com/maps/search/?api=1&query=Stone%20Bellisimo%20LLC&query_place_id=ChIJVbaFyYZXwokRgfG3kFqd5MY';a.textContent='Read our Google reviews';\n"
    "  card.append(p,a);grid.replaceChildren(card);grid.removeAttribute('aria-busy');\n"
    "}\n"
    "function renderGoogleRating(data){\n"
    "  if(!data||!data.rating)return;\n"
    "  const r=data.rating.toFixed(1), n=data.userRatingsTotal;\n"
    "  document.querySelectorAll('[data-g-rating]').forEach(el=>el.textContent=`${r} on Google`);\n"
    "  document.querySelectorAll('[data-g-count]').forEach(el=>el.textContent=n?`from ${n} reviews`:'Google reviews');\n"
    "  document.querySelectorAll('[data-g-rating-short]').forEach(el=>el.textContent=`${r} ★`);\n"
    "  document.querySelectorAll('[data-g-label]').forEach(el=>el.textContent=n?`${n} Google reviews`:'Google rating');\n"
    "  if(data.rating>=4.5)document.querySelectorAll('[data-g-stars]').forEach(el=>el.hidden=false);\n"
    "}\n"
    "function renderGoogleReviews(data){\n"
    "  renderGoogleRating(data);\n"
    "  if(!data || !data.configured || !Array.isArray(data.reviews) || data.reviews.length===0){showReviewFallback();return;}")
sub("grid.replaceChildren(...data.reviews.map((review,index)=>makeReviewCard(review,index,url)));",
    "grid.replaceChildren(...data.reviews.slice(0,3).map((review,index)=>makeReviewCard(review,index,url)));grid.removeAttribute('aria-busy');")
sub("    if(!response.ok)return;\n    renderGoogleReviews(await response.json());\n  }catch(error){\n    console.info('Using static review fallback.');",
    "    if(!response.ok){showReviewFallback();return;}\n    renderGoogleReviews(await response.json());\n  }catch(error){\n    showReviewFallback();")
sub("    img.loading='lazy';\n    avatar.appendChild(img);", "    img.loading='lazy';\n    img.referrerPolicy='no-referrer';\n    img.onerror=()=>{avatar.textContent=review.authorInitial || (review.authorName||'G').charAt(0)};\n    avatar.appendChild(img);")
sub("</script>", (d / "extra.js").read_text() + "</script>")

# 4. tail scripts
tail_start = src.index('<script src="./components/google-map.js')
tail = src[tail_start:]
must("chat-widget.js" in tail and "bitesites-credit-init.js" in tail, "tail scripts")

css = (d / "style.css").read_text()
body = "".join((d / f"body-{i}.html").read_text() for i in range(1, 5))

out = head + "<style>\n" + css + "</style>\n" + ld + "</head>\n" + body + "\n" + js + "\n" + tail
must(out.count("<body>") == 1 and out.count("</body>") == 1, "body tags")
for needed in ["wizard-section", "wz5submit", "reviewsGrid", "galScroll", "matModal", "galModal", "mob-menu",
               "data-google-map", "data-bitesites-credit", 'id="products"', 'id="materials"', 'id="gallery"',
               'id="reviews"', 'id="process"', 'id="faq"', 'id="why"', 'id="contact"', 'id="trust"', 'id="home"']:
    must(needed in out, "missing " + needed)
src_path.write_text(out)
print("wrote", src_path, len(out), "bytes")
