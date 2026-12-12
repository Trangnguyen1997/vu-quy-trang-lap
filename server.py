import http.server
import socketserver
import os
import re
import urllib.parse

PORT = 8080
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

def format_guest_name(raw):
    if not raw:
        return ''
    try:
        s = urllib.parse.unquote(raw).strip()
    except Exception:
        s = raw.strip()
    s = s.replace('+', ' ')
    s = s.replace('-', ' ')
    s = s.replace('_', ' ')
    s = re.sub(r'\s+', ' ', s).strip()
    return ' '.join(w.capitalize() for w in s.split(' '))

def extract_guest_name(path_str):
    parsed = urllib.parse.urlparse(path_str)
    qs = urllib.parse.parse_qs(parsed.query)
    for k in ['to', 'guest', 'name', 'u', 'k']:
        if k in qs and qs[k] and qs[k][0].strip():
            return format_guest_name(qs[k][0])

    path = parsed.path.strip('/')
    if path:
        static_exts = ('.html', '.js', '.css', '.png', '.jpg', '.jpeg', '.svg', '.mp3', '.ico', '.json', '.map')
        if not any(path.lower().endswith(ext) for ext in static_exts):
            if path.startswith('wedding-lap-trang/'):
                path = path[len('wedding-lap-trang/'):]
            if path not in ('wedding-lap-trang', 'index.html', ''):
                return format_guest_name(path)
    return ''

class SPAServer(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def do_GET(self):
        parsed_url = urllib.parse.urlparse(self.path)
        decoded_path = urllib.parse.unquote(parsed_url.path)
        local_file_path = os.path.join(DIRECTORY, decoded_path.lstrip('/'))

        # If static file exists on disk and is NOT root or index.html
        if decoded_path != '/' and decoded_path != '/index.html' and os.path.isfile(local_file_path):
            return super().do_GET()

        index_file = os.path.join(DIRECTORY, 'index.html')
        if not os.path.isfile(index_file):
            return self.send_error(404, "File not found")

        with open(index_file, 'r', encoding='utf-8') as f:
            html = f.read()

        guest_name = extract_guest_name(self.path)
        master_url = "https://wedding-lap-trang.vercel.app"
        og_image = f"{master_url}/images/og_preview_1200x630.jpg?v=1"
        share_url = f"{master_url}{self.path}" if guest_name else master_url

        def get_wedding_relationship(name):
            if not name or not isinstance(name, str) or not name.strip():
                return {
                    "guest_title": "Quý khách",
                    "guest_pronoun": "quý khách",
                    "guest_pronoun_cap": "Quý khách",
                    "couple": "chúng tôi",
                    "couple_cap": "Chúng tôi",
                    "of_couple": "của chúng tôi"
                }
            raw_lower = name.strip().lower()
            import unicodedata
            non_accent = unicodedata.normalize('NFD', raw_lower)
            non_accent = ''.join(c for c in non_accent if unicodedata.category(c) != 'Mn').replace('đ', 'd')

            # 1. Bác, Chú, Cô, Dì, Cậu, Dượng, Thím, Mợ, Ông, Bà
            if re.search(r'^(ông bà|ong ba)\b', raw_lower) or re.search(r'^(ông bà|ong ba)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "ông bà", "guest_pronoun_cap": "Ông bà", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(cô chú|co chu)\b', raw_lower) or re.search(r'^(cô chú|co chu)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "cô chú", "guest_pronoun_cap": "Cô chú", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(chú thím|chu thim)\b', raw_lower) or re.search(r'^(chú thím|chu thim)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "chú thím", "guest_pronoun_cap": "Chú thím", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(dì dượng|di duong)\b', raw_lower) or re.search(r'^(dì dượng|di duong)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "dì dượng", "guest_pronoun_cap": "Dì dượng", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(cậu mợ|cau mo)\b', raw_lower) or re.search(r'^(cậu mợ|cau mo)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "cậu mợ", "guest_pronoun_cap": "Cậu mợ", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(ông|ong)\b', raw_lower) or re.search(r'^(ông|ong)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "ông", "guest_pronoun_cap": "Ông", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(bà|ba)\b', raw_lower) or re.search(r'^(bà|ba)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "bà", "guest_pronoun_cap": "Bà", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(bác|bac)\b', raw_lower) or re.search(r'^(bác|bac)\b', non_accent) or re.search(r'\b(bác|bac)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "bác", "guest_pronoun_cap": "Bác", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(chú|chu)\b', raw_lower) or re.search(r'^(chú|chu)\b', non_accent) or re.search(r'\b(chú|chu)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "chú", "guest_pronoun_cap": "Chú", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(cô|co)\b', raw_lower) or re.search(r'^(cô|co)\b', non_accent) or re.search(r'\b(cô|co)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "cô", "guest_pronoun_cap": "Cô", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(dì|di)\b', raw_lower) or re.search(r'^(dì|di)\b', non_accent) or re.search(r'\b(dì|di)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "dì", "guest_pronoun_cap": "Dì", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(cậu|cau)\b', raw_lower) or re.search(r'^(cậu|cau)\b', non_accent) or re.search(r'\b(cậu|cau)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "cậu", "guest_pronoun_cap": "Cậu", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(dượng|duong)\b', raw_lower) or re.search(r'^(dượng|duong)\b', non_accent) or re.search(r'\b(dượng|duong)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "dượng", "guest_pronoun_cap": "Dượng", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(thím|thim)\b', raw_lower) or re.search(r'^(thím|thim)\b', non_accent) or re.search(r'\b(thím|thim)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "thím", "guest_pronoun_cap": "Thím", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}
            if re.search(r'^(mợ|mo)\b', raw_lower) or re.search(r'^(mợ|mo)\b', non_accent) or re.search(r'\b(mợ|mo)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "mợ", "guest_pronoun_cap": "Mợ", "couple": "chúng con", "couple_cap": "Chúng con", "of_couple": "của chúng con"}

            # 2. Anh / Chị
            # Case bổ sung: Gia đình anh chị / Gia đình anh... / Gia đình chị... -> xưng tụi em
            if re.search(r'(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+(anh chị|anh chi|ac)($|[\s,._\-/+])', raw_lower) or re.search(r'(^|[\s,._\-/+])(gia dinh|gd)\s+(anh chi|ac)($|[\s,._\-/+])', non_accent):
                return {"guest_title": name, "guest_pronoun": "gia đình anh chị", "guest_pronoun_cap": "Gia đình anh chị", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}
            if re.search(r'(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+anh($|[\s,._\-/+])', raw_lower) or re.search(r'(^|[\s,._\-/+])(gia dinh|gd)\s+anh($|[\s,._\-/+])', non_accent):
                return {"guest_title": name, "guest_pronoun": "gia đình anh", "guest_pronoun_cap": "Gia đình anh", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}
            if re.search(r'(^|[\s,._\-/+])(gia đình|gia dinh|gđ|gd)\s+(chị|chi)($|[\s,._\-/+])', raw_lower) or re.search(r'(^|[\s,._\-/+])(gia dinh|gd)\s+chi($|[\s,._\-/+])', non_accent):
                return {"guest_title": name, "guest_pronoun": "gia đình chị", "guest_pronoun_cap": "Gia đình chị", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}
            if re.search(r'^(anh chị|anh chi|ac)\b', raw_lower) or re.search(r'^(anh chị|anh chi|ac)\b', non_accent) or re.search(r'\b(anh chị|anh chi|ac)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "anh chị", "guest_pronoun_cap": "Anh chị", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}
            if re.search(r'^(anh)\b', raw_lower) or re.search(r'^(anh)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "anh", "guest_pronoun_cap": "Anh", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}
            if re.search(r'^(chị|chi)\b', raw_lower) or re.search(r'^(chị|chi)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "chị", "guest_pronoun_cap": "Chị", "couple": "tụi em", "couple_cap": "Tụi em", "of_couple": "của tụi em"}

            # 3. Em
            if re.search(r'^(em|bé|be)\b', raw_lower) or re.search(r'^(em|bé|be)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "em", "guest_pronoun_cap": "Em", "couple": "anh chị", "couple_cap": "Anh chị", "of_couple": "của anh chị"}
            # Case bổ sung: trong tên có chứa Em/em hoặc Bé/bé cùng vợ chồng/2 em
            if re.search(r'(^|[\s,._\-/+])(vợ chồng|vo chong|vc|hai|2)($|[\s,._\-/+])', raw_lower) and re.search(r'(^|[\s,._\-/+])(em|bé|be)($|[\s,._\-/+])', raw_lower):
                return {"guest_title": name, "guest_pronoun": "hai em", "guest_pronoun_cap": "Hai em", "couple": "anh chị", "couple_cap": "Anh chị", "of_couple": "của anh chị"}
            # Case bổ sung: trong tên có chứa từ Em, em hoặc Bé, bé (ở bất kỳ vị trí nào)
            if re.search(r'(^|[\s,._\-/+])(em|bé|be)($|[\s,._\-/+])', raw_lower):
                return {"guest_title": name, "guest_pronoun": "em", "guest_pronoun_cap": "Em", "couple": "anh chị", "couple_cap": "Anh chị", "of_couple": "của anh chị"}

            # 4. Bạn bè / Vợ chồng
            if re.search(r'^(vợ chồng|vo chong|vc)\b', raw_lower) or re.search(r'^(vợ chồng|vo chong|vc)\b', non_accent) or re.search(r'\b(vợ chồng|vo chong|vc)\b', raw_lower):
                return {"guest_title": name, "guest_pronoun": "hai bạn", "guest_pronoun_cap": "Hai bạn", "couple": "tụi mình", "couple_cap": "Tụi mình", "of_couple": "của tụi mình"}
            if re.search(r'^(bạn|ban)\b', raw_lower) or re.search(r'^(bạn|ban)\b', non_accent):
                return {"guest_title": name, "guest_pronoun": "bạn", "guest_pronoun_cap": "Bạn", "couple": "tụi mình", "couple_cap": "Tụi mình", "of_couple": "của tụi mình"}

            return {"guest_title": name, "guest_pronoun": "bạn", "guest_pronoun_cap": "Bạn", "couple": "tụi mình", "couple_cap": "Tụi mình", "of_couple": "của tụi mình"}

        def get_wedding_pronoun(name):
            return get_wedding_relationship(name)["of_couple"]

        if guest_name:
            rel = get_wedding_relationship(guest_name)
            pronoun = rel["of_couple"]
            page_title = f"Văn Lập & Phương Trang • Kính Mời {guest_name}"
            share_desc = f"Trân trọng kính mời {guest_name} đến tham dự tiệc cưới {pronoun}"
        else:
            rel = get_wedding_relationship("")
            page_title = "Văn Lập & Phương Trang"
            share_desc = "Trân trọng kính mời đến tham dự tiệc cưới của chúng tôi"

        # Thay thế metadata
        html = re.sub(r'<title>.*?</title>', f'<title>{page_title}</title>', html, flags=re.IGNORECASE)
        html = re.sub(r'<link\s+rel=["\']canonical["\'].*?>', f'<link rel="canonical" href="{share_url}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:url["\'].*?>', f'<meta property="og:url" content="{share_url}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:title["\'].*?>', f'<meta property="og:title" content="{page_title}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:description["\'].*?>', f'<meta property="og:description" content="{share_desc}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:image["\'].*?>', f'<meta property="og:image" content="{og_image}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:image:secure_url["\'].*?>', f'<meta property="og:image:secure_url" content="{og_image}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:image:width["\'].*?>', '<meta property="og:image:width" content="1200">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+property=["\']og:image:height["\'].*?>', '<meta property="og:image:height" content="630">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+name=["\']twitter:title["\'].*?>', f'<meta name="twitter:title" content="{page_title}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+name=["\']twitter:description["\'].*?>', f'<meta name="twitter:description" content="{share_desc}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+name=["\']twitter:image["\'].*?>', f'<meta name="twitter:image" content="{og_image}">', html, flags=re.IGNORECASE)
        html = re.sub(r'<meta\s+name=["\']description["\'].*?>', f'<meta name="description" content="{share_desc}">', html, flags=re.IGNORECASE)

        if guest_name:
            html = re.sub(
                r'<span[^>]*\bid=["\']guest-name-outer["\'][^>]*>.*?</span>',
                f'<span class="guest-name-text" id="guest-name-outer" style="display: inline-block;">{guest_name}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']invitation-tail["\'][^>]*>.*?</span>',
                '<span class="invitation-tail" id="invitation-tail" style="display: inline-block;">TỚI THAM DỰ TIỆC CƯỚI</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']inside-guest-name["\'][^>]*>.*?</span>',
                f'<span class="ic-guest-name" id="inside-guest-name" style="display: inline-block;">{guest_name}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<h2[^>]*\bid=["\']reception-guest-name["\'][^>]*>.*?</h2>',
                f'<h2 class="reception-guest-title" id="reception-guest-name" style="display: block;">{guest_name}</h2>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']reception-guest-tail["\'][^>]*>.*?</span>',
                '<span class="min-guest-tail" id="reception-guest-tail" style="display: block;">TỚI THAM DỰ TIỆC CƯỚI</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-guest-name["\'][^>]*>.*?</span>',
                f'<span class="rsvp-guest-highlight" id="rsvp-guest-name">{guest_name}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-desc-couple["\'][^>]*>.*?</span>',
                f'<span id="rsvp-desc-couple">{rel["couple"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-presence-guest["\'][^>]*>.*?</span>',
                f'<span class="rsvp-presence-guest" id="rsvp-presence-guest">{guest_name}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-presence-us["\'][^>]*>.*?</span>',
                f'<span id="rsvp-presence-us">{rel["of_couple"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-banner-guest["\'][^>]*>.*?</span>',
                f'<span id="rsvp-banner-guest">{guest_name}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-banner-couple["\'][^>]*>.*?</span>',
                f'<span id="rsvp-banner-couple">{rel["couple_cap"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-banner-you["\'][^>]*>.*?</span>',
                f'<span id="rsvp-banner-you">{rel["guest_pronoun"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<strong[^>]*\bid=["\']rsvp-confirm-guest-name["\'][^>]*>.*?</strong>',
                f'<strong id="rsvp-confirm-guest-name">{guest_name}</strong>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-confirm-question-guest["\'][^>]*>.*?</span>',
                f'<span id="rsvp-confirm-question-guest">{rel["guest_pronoun_cap"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-confirm-of-couple["\'][^>]*>.*?</span>',
                f'<span id="rsvp-confirm-of-couple">{rel["of_couple"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-confirm-sub-guest["\'][^>]*>.*?</span>',
                f'<span id="rsvp-confirm-sub-guest">{rel["guest_pronoun"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-confirm-sub-couple["\'][^>]*>.*?</span>',
                f'<span id="rsvp-confirm-sub-couple">{rel["of_couple"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<strong[^>]*\bid=["\']rsvp-modal-guest-name["\'][^>]*>.*?</strong>',
                f'<strong id="rsvp-modal-guest-name">{guest_name}</strong>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-modal-of-couple["\'][^>]*>.*?</span>',
                f'<span id="rsvp-modal-of-couple">{rel["of_couple"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-modal-couple-cap["\'][^>]*>.*?</span>',
                f'<span id="rsvp-modal-couple-cap">{rel["couple_cap"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']rsvp-modal-sub-guest["\'][^>]*>.*?</span>',
                f'<span id="rsvp-modal-sub-guest">{rel["guest_pronoun"]}</span>',
                html, flags=re.IGNORECASE
            )
            html = re.sub(
                r'<span[^>]*\bid=["\']footer-guest-name["\'][^>]*>.*?</span>',
                f'<span id="footer-guest-name">{guest_name.upper()}</span>',
                html, flags=re.IGNORECASE
            )

        encoded = html.encode('utf-8')
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(encoded)))
        self.end_headers()
        self.wfile.write(encoded)

    def do_HEAD(self):
        parsed_path = urllib.parse.urlparse(self.path).path
        decoded_path = urllib.parse.unquote(parsed_path)
        local_file_path = os.path.join(DIRECTORY, decoded_path.lstrip('/'))

        if decoded_path != '/' and decoded_path != '/index.html' and os.path.isfile(local_file_path):
            return super().do_HEAD()

        index_file = os.path.join(DIRECTORY, 'index.html')
        if os.path.isfile(index_file):
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            file_size = os.path.getsize(index_file)
            self.send_header('Content-Length', str(file_size))
            self.end_headers()
        else:
            self.send_error(404, "File not found")

if __name__ == '__main__':
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("", PORT), SPAServer) as httpd:
        print(f"SPA Server running on http://localhost:{PORT}")
        httpd.serve_forever()
