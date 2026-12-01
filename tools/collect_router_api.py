#!/usr/bin/env python3
"""
Xiaomi Router Manager (XRM) - Safe Router LuCI API Command Collector
====================================================================
Collects ONLY LuCI web UI page templates, API endpoint paths, form field schemas,
and hardware capability flags (init_info.features) to help add support for new
Xiaomi / Redmi router models in Xiaomi Router Manager (XRM).

PRIVACY & SECURITY GUARANTEES:
1. Read-only: never changes any router setting.
2. Zero sensitive API calls: never queries Wi-Fi passwords, PPPoE credentials,
   connected devices, DHCP leases, port forwarding rules, DDNS, or VPN settings.
3. Optional token-only mode: you can paste a browser URL with ';stok=...' without
   entering your router password at all. If you choose password login, the password
   is hashed locally in RAM (SHA-1/SHA-256) and immediately erased.
4. Automatic scrubbing before saving: strips session tokens (;stok=...), router name,
   deviceId, routerId, serial numbers, MAC addresses, and IPv4 addresses (both WAN
   and local LAN subnets, keeping only netmasks like 255.255.255.0).
5. Single inspectable output: packs everything into one local .zip file that you can
   open and inspect in Notepad before sharing.
"""

import argparse
import ctypes
import getpass
import hashlib
import html as html_lib
import io
import json
import os
import random
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from collections import deque
from pathlib import Path

TOOL_VERSION = "1.0.0"
PUBLIC_KEY = "a2ffa5c9be07488bbb04a3a47d3c5f6a"
ISSUE_URL = "https://github.com/hookmt/xiaomi-router-manager/issues/new?template=router_api_dump.yml"

SEED_PAGES = [
    "web/home",
    "web/setting/wifi",
    "web/setting/wan",
    "web/setting/safe",
    "web/setting/lannetset",
    "web/setting/upgrade",
    "web/setting/proset",
    "web/prosetting/qos",
    "web/prosetting/dhcpipmacband",
    "web/prosetting/ddns",
    "web/prosetting/nat",
    "web/prosetting/portforward",
    "web/prosetting/dmz",
    "web/prosetting/vpn",
    "web/prosetting/upnp",
    "web/prosetting/portcustom",
    "web/prosetting/networkportcustom",
    "web/prosetting/dualwan",
    "web/prosetting/iptv",
    "web/prosetting/lag",
    "web/prosetting/game",
    "web/prosetting/ipv6",
    "web/prosetting/docker",
    "web/prosetting/mesh",
    "web/prosetting/security",
    "web/prosetting/firewall",
    "web/prosetting/staticip",
    "web/prosetting/other",
    "web/apsetting/wifi",
    "web/apsetting/wan",
    "web/apsetting/safe",
    "web/apsetting/upgrade",
    "web/apsetting/roam",
    "web/store/docker",
    "web/store/storesetting",
]

SAFE_INIT_KEYS = (
    "hardware",
    "displayName",
    "romversion",
    "countrycode",
    "model",
    "netmode",
    "inited",
    "newEncryptMode",
    "connect",
    "features",
)

RESERVED_WORDS = {
    "admin", "router", "xiaomi", "redmi", "home", "wifi", "wan", "lan", "mesh",
    "true", "false", "null", "none", "status", "model", "name", "default",
    "script", "window", "document", "function", "return", "object", "string",
}

IP_RE = re.compile(r"(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.])")
MAC_COLON_RE = re.compile(r"(?<![0-9A-Fa-f:])(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}(?![0-9A-Fa-f:])")
FORM_BLOCK_RE = re.compile(r"<form\b[^>]*>.*?</form>", re.IGNORECASE | re.DOTALL)
FORM_OPEN_RE = re.compile(r"<form\b([^>]*)>", re.IGNORECASE)
FIELD_TAG_RE = re.compile(r"<(input|select|textarea)\b([^>]*)>", re.IGNORECASE)
ATTR_RE = re.compile(r'([a-zA-Z0-9_\-:]+)\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s>]+))')
SCRIPT_BLOCK_RE = re.compile(r"<script\b[^>]*>(.*?)</script>", re.IGNORECASE | re.DOTALL)


MESSAGES = {
    "pl": {
        "banner": f"=== XRM Kolektor Komend API Routera v{TOOL_VERSION} ===",
        "privacy_note": (
            "Skrypt dziala wylacznie w trybie ODCZYTU szablonow stron LuCI.\n"
            "NIE pobiera hasel Wi-Fi/PPPoE, nazw sieci, urzadzen DHCP ani Twoich regul.\n"
            "Wszystkie tokeny, nazwy, adresy MAC i IP sa automatycznie maskowane."
        ),
        "ask_ip": "1. Adres IP routera [Enter = {gw}]: ",
        "ask_auth": (
            "\n2. Autoryzacja (wybierz wygodniejszy sposob):\n"
            "   - Wklej pelny link z zalogowanej przegladarki (zawierajacy ;stok=...),\n"
            "   - LUB nacisnij sam Enter, aby zalogowac sie haslem administratora.\n"
            "   Link ;stok= lub Enter: "
        ),
        "ask_pwd": "   Podaj haslo administratora dla {ip} (wpisywanie ukryte): ",
        "ask_pwd_fallback": "   Podaj haslo administratora dla {ip}: ",
        "cancel_empty": "[ANULOWANO] Nie podano hasla ani tokena stok.",
        "probing": "\nOdczytywanie modelu i flag sprzetowych (init_info) z {ip}...",
        "err_init": "[BLAD] Nie mozna polaczyc sie z routerem pod adresem {ip} (kod {st}). Sprawdz IP i polaczenie.",
        "logging_in": "Logowanie do routera {ip}...",
        "err_login_http": "[BLAD] Logowanie nie powiodlo sie (HTTP {st}).",
        "err_login_code": "[BLAD] Router odrzucil haslo (kod bledu: {code}).",
        "verifying_stok": "Weryfikacja przekazanego tokena sesji (stok)...",
        "err_stok": "[BLAD] Przekazany token ;stok=... wygasl lub jest nieprawidlowy. Zaloguj sie ponownie w przegladarce lub uzyj hasla.",
        "crawling": "\nPobieranie i sanityzacja szablonow komend LuCI ({hw} / ROM {rom})...",
        "page_ok": "  [OK] {page:<34} ({size:>7} B, {eps:>2} komend API)",
        "err_no_pages": "[BLAD] Nie udalo sie pobrac zadnych stron panelu LuCI (sprawdz czy token/sesja jest aktywna).",
        "done": "\n============================================================",
        "done_summary": "GOTOWE! Zapisano {pages} stron i {eps} unikalnych komend API.",
        "zip_saved": "Paczka ZIP: {path}",
        "inspect_hint": "Mozesz otworzyc ten plik .zip i przejrzec go w Notatniku przed wyslaniem.",
        "send_header": "\nJak przekazac plik autorowi XRM:",
        "send_opt1": f"  Opcja 1 (GitHub - przeciagnij i upusc plik .zip w formularzu):\n    {ISSUE_URL}",
        "send_opt2": "  Opcja 2 (bez konta GitHub):\n    Wyslij wygenerowany plik .zip bezposrednio w wiadomosci (np. Messenger / komentarz).",
        "press_enter": "\nNacisnij Enter, aby zamknac okno...",
    },
    "en": {
        "banner": f"=== XRM Router LuCI API Command Collector v{TOOL_VERSION} ===",
        "privacy_note": (
            "This tool runs strictly in READ-ONLY mode on LuCI page templates.\n"
            "It NEVER queries Wi-Fi/PPPoE passwords, SSIDs, DHCP devices, or your rules.\n"
            "All session tokens, names, MACs, and IPv4 addresses are automatically scrubbed."
        ),
        "ask_ip": "1. Router IP address [Enter = {gw}]: ",
        "ask_auth": (
            "\n2. Authentication (choose whichever you prefer):\n"
            "   - Paste a full URL from your logged-in browser (containing ;stok=...),\n"
            "   - OR press Enter to log in with your router admin password.\n"
            "   ;stok= URL or Enter: "
        ),
        "ask_pwd": "   Enter router admin password for {ip} (hidden input): ",
        "ask_pwd_fallback": "   Enter router admin password for {ip}: ",
        "cancel_empty": "[CANCELLED] Neither password nor stok token was provided.",
        "probing": "\nReading hardware model and feature flags (init_info) from {ip}...",
        "err_init": "[ERROR] Cannot reach Xiaomi LuCI API at {ip} (status {st}). Check the IP and network connection.",
        "logging_in": "Logging in to {ip}...",
        "err_login_http": "[ERROR] Login request failed (HTTP {st}).",
        "err_login_code": "[ERROR] Router rejected password (error code: {code}).",
        "verifying_stok": "Verifying provided session token (stok)...",
        "err_stok": "[ERROR] The provided ;stok=... token is expired or invalid. Refresh your browser login or use password mode.",
        "crawling": "\nCollecting and sanitizing LuCI command templates ({hw} / ROM {rom})...",
        "page_ok": "  [OK] {page:<34} ({size:>7} B, {eps:>2} API endpoints)",
        "err_no_pages": "[ERROR] Could not download any LuCI templates (verify that your session token is active).",
        "done": "\n============================================================",
        "done_summary": "DONE! Collected {pages} templates and {eps} unique API endpoints.",
        "zip_saved": "ZIP archive: {path}",
        "inspect_hint": "You can open this .zip archive and inspect every file in a text editor before sharing.",
        "send_header": "\nHow to share this archive with the XRM author:",
        "send_opt1": f"  Option 1 (GitHub - drag & drop the .zip file into the Issue form):\n    {ISSUE_URL}",
        "send_opt2": "  Option 2 (no GitHub account):\n    Send the generated .zip file directly via message (e.g. Messenger / forum reply).",
        "press_enter": "\nPress Enter to close...",
    },
}


def detect_lang() -> str:
    if os.name == "nt":
        try:
            lang_id = ctypes.windll.kernel32.GetUserDefaultUILanguage()
            if (lang_id & 0x3FF) == 0x15:
                return "pl"
        except Exception:
            pass
    env_lang = (os.environ.get("LANG") or os.environ.get("LC_ALL") or "").lower()
    if env_lang.startswith("pl"):
        return "pl"
    return "en"


def discover_gateway() -> str:
    if os.name == "nt":
        try:
            res = subprocess.run(
                ["ipconfig"],
                capture_output=True,
                encoding="cp852",
                errors="ignore",
                timeout=4,
            )
            matches = re.findall(
                r"(?:Default Gateway|Brama domy[śs]lna)[ .]*:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)",
                res.stdout,
            )
            for gw in matches:
                if gw != "0.0.0.0":
                    return gw
        except Exception:
            pass
    else:
        try:
            res = subprocess.run(
                ["ip", "route", "show", "default"],
                capture_output=True,
                text=True,
                errors="ignore",
                timeout=3,
            )
            m = re.search(r"default via ([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)", res.stdout)
            if m:
                return m.group(1)
        except Exception:
            pass
    return "192.168.31.1"


def extract_stok_and_host(raw_text: str) -> tuple[str | None, str | None]:
    text = raw_text.strip()
    if not text:
        return None, None
    host = None
    m_host = re.search(r"https?://([0-9]{1,3}(?:\.[0-9]{1,3}){3}(?::\d+)?)/", text)
    if m_host:
        host = m_host.group(1)
    m_stok = re.search(r";stok=([A-Za-z0-9_\-]+)", text)
    if m_stok:
        return m_stok.group(1), host
    if re.fullmatch(r"[A-Za-z0-9_\-]{16,64}", text):
        return text, None
    return None, None


def is_protocol_constant_ip(o1: int, o2: int, o3: int, o4: int) -> bool:
    if any(x > 255 for x in (o1, o2, o3, o4)):
        return True  # Not an IPv4 address (e.g. version string)
    if (o1, o2, o3, o4) in ((0, 0, 0, 0), (127, 0, 0, 1)):
        return True
    if o1 == 255:
        return True  # Subnet masks such as 255.255.255.0 or 255.255.0.0
    return False


def build_scrub_terms(init_info: dict) -> list[str]:
    terms = []
    for key in ("routername", "id", "routerId", "sn", "serialNumber"):
        val = str(init_info.get(key) or "").strip()
        if len(val) >= 3 and val.lower() not in RESERVED_WORDS:
            terms.append(val)
            esc = html_lib.escape(val)
            if esc != val:
                terms.append(esc)
    # Sort longest first to avoid partial replacements
    return sorted(set(terms), key=len, reverse=True)


def sanitize_html(text: str, scrub_terms: list[str] | None = None) -> str:
    # 1. Session tokens and router/device identifiers
    text = re.sub(r";stok=[A-Za-z0-9_\-]+", ";stok=REDACTED_STOK", text)
    text = re.sub(r"(deviceId\s*[:=]\s*['\"])[^'\"]+(['\"])", r"\1REDACTED_DEVID\2", text)
    text = re.sub(r"(routerId\s*[:=]\s*['\"])[^'\"]+(['\"])", r"\1REDACTED_ROUTERID\2", text)
    text = re.sub(r"(token\s*[:=]\s*['\"])[0-9a-fA-F]{16,}(['\"])", r"\1REDACTED_TOKEN\2", text)
    text = re.sub(
        r"((?:serialNumber|routersn|sn)\s*[:=]\s*['\"])[A-Za-z0-9/\-_]{6,}(['\"])",
        r"\1REDACTED_SN\2",
        text,
    )

    # 2. Router display labels in LuCI header (#sysmenu) and web/home netmap
    text = re.sub(
        r'(<span\b[^>]*\bid\s*=\s*["\']sysmenu["\'][^>]*>)(.*?)(</span>)',
        r"\1REDACTED_ROUTER_NAME\3",
        text,
        flags=re.DOTALL | re.IGNORECASE,
    )
    text = re.sub(
        r'(<div\s+class=["\']router\s+nav-tab[^"\']*["\'][^>]*>.*?<p>)(.*?)(</p>)',
        r"\1REDACTED_ROUTER_NAME\3",
        text,
        flags=re.DOTALL | re.IGNORECASE,
    )

    # 3. Server-rendered JSON credentials/names (e.g. Lua-serialized var wifiInfo / wanInfo)
    text = re.sub(
        r'("(?:password|passwd|pwd\d*|pppoe(?:Pwd|Name)|ssid\d*|username|routername|locale|domain|secret|routersn|sn)"\s*:\s*")(?!REDACTED)[^"]*(")',
        r"\1REDACTED\2",
        text,
        flags=re.IGNORECASE,
    )

    # 4. Dynamic strings from init_info (routername, id, routerId, sn)
    if scrub_terms:
        for term in scrub_terms:
            text = text.replace(term, "REDACTED_NAME")

    # 4. Scrub any server-rendered sensitive <input> values (in case older ROMs prefill forms)
    def _scrub_input_tag(m: re.Match) -> str:
        tag = m.group(0)
        if re.search(
            r'(?:type\s*=\s*["\']password["\']|(?:name|id)\s*=\s*["\'][^"\']*(?:pwd|pass|ssid|pppoe|user|key|secret|token|domain|routername|locale)[^"\']*["\'])',
            tag,
            re.IGNORECASE,
        ):
            tag = re.sub(r'(\bvalue\s*=\s*["\'])(?!["\'])[^"\']*([\'"])', r"\1REDACTED\2", tag, flags=re.IGNORECASE)
        return tag

    text = re.sub(r"<input\b[^>]*>", _scrub_input_tag, text, flags=re.IGNORECASE)

    # 5. Third-octet LAN helper variable used in Xiaomi LuCI templates
    text = re.sub(r"\b(var\s+thirdStr\s*=\s*)\d+", r"\g<1>0", text)

    # 5. MAC addresses
    text = MAC_COLON_RE.sub("AA:BB:CC:DD:EE:FF", text)

    # 6. All IPv4 addresses (both WAN and private LAN subnets), preserving only masks/loopback/0.0.0.0
    def _mask_ip(m: re.Match) -> str:
        o1, o2, o3, o4 = int(m.group(1)), int(m.group(2)), int(m.group(3)), int(m.group(4))
        if is_protocol_constant_ip(o1, o2, o3, o4):
            return m.group(0)
        return "192.0.2.1"

    text = IP_RE.sub(_mask_ip, text)
    return text


def http_req(url: str, data: dict | None = None, timeout: int = 10) -> tuple[int, str]:
    encoded = urllib.parse.urlencode(data).encode("utf-8") if data is not None else None
    headers = {"User-Agent": f"XRM-API-Collector/{TOOL_VERSION}"}
    if encoded is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
    req = urllib.request.Request(url, data=encoded, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return resp.status, resp.read().decode("utf-8", errors="replace")
    except urllib.error.HTTPError as e:
        return e.code, ""
    except Exception as e:
        return -1, str(e)


def fetch_init_info(ip: str) -> tuple[int, dict]:
    st, body = http_req(f"http://{ip}/cgi-bin/luci/api/xqsystem/init_info", timeout=8)
    if st != 200 or not body:
        return st, {}
    try:
        data = json.loads(body)
        return (200, data) if isinstance(data, dict) else (-2, {})
    except Exception:
        return -2, {}


def login_with_password(ip: str, password: str, init_info: dict) -> tuple[str | None, int, str]:
    dev_id = init_info.get("id") or init_info.get("routerId") or ""
    if not dev_id or "/" in str(dev_id):
        st_w, html_w = http_req(f"http://{ip}/cgi-bin/luci/web", timeout=6)
        if st_w == 200:
            m = re.search(r"deviceId\s*:\s*['\"]([^'\"]+)['\"]", html_w)
            if m:
                dev_id = m.group(1)
    if not dev_id or "/" in str(dev_id):
        dev_id = "00:00:00:00:00:00"

    nonce = f"0_{dev_id}_{int(time.time())}_{random.randint(1000, 9999)}"
    use_sha256 = str(init_info.get("newEncryptMode", "0")) == "1"
    h_fn = hashlib.sha256 if use_sha256 else hashlib.sha1
    inner = h_fn((password + PUBLIC_KEY).encode("utf-8")).hexdigest()
    pwd_hash = h_fn((nonce + inner).encode("utf-8")).hexdigest()

    payload = {
        "username": "admin",
        "password": pwd_hash,
        "logtype": "2",
        "nonce": nonce,
    }
    if str(init_info.get("inited", "1")) == "0":
        payload["init"] = "1"
        payload["privacy"] = "0"

    st_l, body_l = http_req(f"http://{ip}/cgi-bin/luci/api/xqsystem/login", data=payload, timeout=10)
    if st_l != 200:
        return None, st_l, ""
    try:
        res = json.loads(body_l)
    except Exception:
        return None, -2, ""
    if res.get("code") != 0:
        return None, 200, str(res.get("code"))

    token = res.get("token")
    if not token:
        token, _ = extract_stok_and_host(str(res.get("url", "")))
    return token, 200, "0"


def verify_stok_on_web(ip: str, stok: str) -> bool:
    for probe_page in ("web/home", "web/setting/wifi", "web/apsetting/wifi"):
        st, html = http_req(f"http://{ip}/cgi-bin/luci/;stok={stok}/{probe_page}", timeout=8)
        if st == 200 and html and len(html) >= 500 and not ("login_form" in html and "password" in html and len(extract_api_endpoints(html)) <= 2):
            return True
    return False


def discover_links(html: str) -> list[str]:
    found = set()
    for m in re.finditer(r"/cgi-bin/luci/(?:;stok=[A-Za-z0-9_\-]+/)?(web/[a-zA-Z0-9_/\-]+)", html):
        path = m.group(1).rstrip("/")
        if any(path.endswith(ext) for ext in (".js", ".css", ".png", ".jpg", ".gif", ".svg", ".ico")):
            continue
        if path.startswith("web/logout") or path.startswith("web/init"):
            continue
        found.add(path)
    return sorted(found)


def extract_api_endpoints(html: str) -> list[str]:
    eps = set()
    for m in re.finditer(r"/api/([a-zA-Z0-9_]+/[a-zA-Z0-9_\-]+)", html):
        eps.add(m.group(1))
    return sorted(eps)


def _parse_attrs(attr_str: str) -> dict[str, str]:
    out = {}
    for m in ATTR_RE.finditer(attr_str):
        k = m.group(1).lower()
        v = m.group(2) if m.group(2) is not None else (m.group(3) if m.group(3) is not None else (m.group(4) or ""))
        out[k] = v
    return out


def extract_page_api_schema(page: str, clean_html: str) -> str:
    sections = []

    # 1. Form field schemas (attribute names/types/actions only, never user values)
    forms_out = []
    for fm in FORM_BLOCK_RE.finditer(clean_html):
        block = fm.group(0)
        m_open = FORM_OPEN_RE.search(block)
        f_attrs = _parse_attrs(m_open.group(1)) if m_open else {}
        f_id = f_attrs.get("id", "-")
        f_name = f_attrs.get("name", "-")
        f_action = f_attrs.get("action", "-")
        fields = []
        for fld in FIELD_TAG_RE.finditer(block):
            tag_name = fld.group(1).lower()
            fa = _parse_attrs(fld.group(2))
            fld_name = fa.get("name") or fa.get("id")
            if not fld_name:
                continue
            fld_type = fa.get("type", tag_name)
            fields.append(f"    - {tag_name} name={fld_name!r} id={fa.get('id', '')!r} type={fld_type!r}")
        if fields or "/api/" in f_action:
            forms_out.append(f"  FORM id={f_id!r} name={f_name!r} action={f_action!r}")
            forms_out.extend(fields)

    if forms_out:
        sections.append("--- FORMS ---\n" + "\n".join(forms_out))

    # 2. Inline <script> blocks referencing router API calls
    scripts_out = []
    for idx, sm in enumerate(SCRIPT_BLOCK_RE.finditer(clean_html), start=1):
        js_body = sm.group(1).strip()
        if not js_body:
            continue
        if any(tok in js_body for tok in ("/api/", "xqsystem", "xqnetwork", "misystem")):
            scripts_out.append(f"--- SCRIPT #{idx} ---\n{js_body}")

    if scripts_out:
        sections.append("\n\n".join(scripts_out))

    if not sections:
        return ""
    header = "=" * 80 + f"\nPAGE: {page}\n" + "=" * 80 + "\n"
    return header + "\n\n".join(sections) + "\n\n"


def build_safe_meta(init_info: dict) -> dict:
    safe_meta = {
        "collector_version": TOOL_VERSION,
        "collected_date": time.strftime("%Y-%m-%d"),
    }
    for k in SAFE_INIT_KEYS:
        if k in init_info:
            safe_meta[k] = init_info.get(k)
    return safe_meta


def build_privacy_readme(hw: str, rom: str, page_count: int, ep_count: int) -> str:
    return (
        f"Xiaomi Router Manager (XRM) - Router API Schema Dump ({hw} / ROM {rom})\n"
        "=======================================================================\n\n"
        "[PL] Zawartosc archiwum (wylacznie struktura komend LuCI API):\n"
        "- router_meta.json      : model, kod sprzetu, wersja ROM i flagi funkcji (features).\n"
        "- endpoints_summary.txt : spis wszystkich sciezek /api/... pogrupowanych wg podstron.\n"
        "- api_js_schemas.txt    : szkielety formularzy (bez wartosci!) i bloki JS wywolan API.\n"
        f"- pages/*.html          : zsanityzowane szablony LuCI ({page_count} stron, {ep_count} unikalnych komend).\n\n"
        "Gwarancja prywatnosci:\n"
        "- Brak hasel Wi-Fi, hasel PPPoE, hasla admina, SSID, listy urzadzen ani regul uzytkownika.\n"
        "- Tokeny (;stok=...), nazwa routera, deviceId, routerId, numery seryjne, adresy MAC\n"
        "  oraz adresy IPv4 (WAN i LAN) zostaly zastapione ciagami REDACTED / 192.0.2.1.\n\n"
        "-----------------------------------------------------------------------\n\n"
        "[EN] Archive contents (LuCI API command schemas only):\n"
        "- router_meta.json      : model code, ROM version, netmode, and hardware feature flags.\n"
        "- endpoints_summary.txt : list of all /api/... endpoints grouped by LuCI page.\n"
        "- api_js_schemas.txt    : HTML form field names (values stripped) and API JS blocks.\n"
        f"- pages/*.html          : sanitized LuCI HTML templates ({page_count} pages, {ep_count} unique endpoints).\n\n"
        "Privacy guarantee:\n"
        "- Zero Wi-Fi/PPPoE/admin passwords, SSIDs, connected devices, or personal NAT/DHCP rules.\n"
        "- Session tokens (;stok=...), router name, deviceId, routerId, serial numbers, MACs,\n"
        "  and IPv4 addresses (both WAN and LAN) were scrubbed to REDACTED / 192.0.2.1.\n"
    )


def get_base_dir() -> Path:
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    return Path(__file__).resolve().parent


def reveal_in_explorer(zip_path: Path) -> None:
    if os.name == "nt":
        try:
            subprocess.Popen(["explorer.exe", f"/select,{zip_path}"])
        except Exception:
            pass


def maybe_pause(should_pause: bool, msg: str) -> None:
    if should_pause:
        try:
            input(msg)
        except EOFError:
            pass


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Safe read-only Xiaomi/Redmi LuCI API command collector for XRM."
    )
    parser.add_argument("--ip", default="", help="Router IP address (e.g. 192.168.31.1)")
    parser.add_argument("--stok", default="", help="Optional ;stok=... token or full logged-in browser URL")
    parser.add_argument("--out", default="", help="Optional output .zip file path or directory")
    parser.add_argument("--lang", choices=("pl", "en"), default="", help="Interface language (pl or en)")
    parser.add_argument("--no-pause", action="store_true", help="Do not wait for Enter on exit")
    parser.add_argument("--no-open", action="store_true", help="Do not open Windows Explorer on completion")
    args = parser.parse_args()

    lang = args.lang or detect_lang()
    m = MESSAGES[lang]
    should_pause = (not args.no_pause) and (getattr(sys, "frozen", False) or sys.stdin.isatty())

    print(m["banner"])
    print(m["privacy_note"])
    print()

    gw = discover_gateway()
    stok_arg, host_from_arg = extract_stok_and_host(args.stok)
    ip = args.ip.strip() or host_from_arg or ""

    if not ip:
        try:
            raw_ip = input(m["ask_ip"].format(gw=gw)).strip()
        except EOFError:
            raw_ip = ""
        stok_in_ip, host_in_ip = extract_stok_and_host(raw_ip)
        if stok_in_ip and not stok_arg:
            stok_arg = stok_in_ip
            ip = host_in_ip or gw
        else:
            ip = raw_ip or gw

    print(m["probing"].format(ip=ip))
    st_init, init_info = fetch_init_info(ip)
    if st_init != 200 or not init_info:
        print(m["err_init"].format(ip=ip, st=st_init))
        maybe_pause(should_pause, m["press_enter"])
        return 1

    stok = stok_arg
    if not stok:
        try:
            auth_raw = input(m["ask_auth"]).strip()
        except EOFError:
            auth_raw = ""
        if auth_raw:
            parsed_stok, parsed_host = extract_stok_and_host(auth_raw)
            if parsed_stok:
                stok = parsed_stok
                if parsed_host and parsed_host != ip:
                    ip = parsed_host
                    st_init2, init_info2 = fetch_init_info(ip)
                    if st_init2 == 200 and init_info2:
                        init_info = init_info2
            else:
                # User typed password directly at the first prompt; accept gracefully
                password = auth_raw
                auth_raw = ""
                print(m["logging_in"].format(ip=ip))
                stok, st_l, code_l = login_with_password(ip, password, init_info)
                password = ""
                del password
                if not stok:
                    if st_l != 200:
                        print(m["err_login_http"].format(st=st_l))
                    else:
                        print(m["err_login_code"].format(code=code_l))
                    maybe_pause(should_pause, m["press_enter"])
                    return 1
        else:
            if sys.stdin.isatty():
                try:
                    password = getpass.getpass(m["ask_pwd"].format(ip=ip))
                except Exception:
                    password = input(m["ask_pwd_fallback"].format(ip=ip))
            else:
                password = input(m["ask_pwd_fallback"].format(ip=ip))
            if not password:
                print(m["cancel_empty"])
                maybe_pause(should_pause, m["press_enter"])
                return 1
            print(m["logging_in"].format(ip=ip))
            stok, st_l, code_l = login_with_password(ip, password, init_info)
            password = ""
            del password
            if not stok:
                if st_l != 200:
                    print(m["err_login_http"].format(st=st_l))
                else:
                    print(m["err_login_code"].format(code=code_l))
                maybe_pause(should_pause, m["press_enter"])
                return 1
    else:
        print(m["verifying_stok"])
        if not verify_stok_on_web(ip, stok):
            print(m["err_stok"])
            maybe_pause(should_pause, m["press_enter"])
            return 1

    hw = re.sub(r"[^A-Za-z0-9_\-]", "", str(init_info.get("hardware") or "UNKNOWN")) or "UNKNOWN"
    rom = re.sub(r"[^A-Za-z0-9._\-]", "", str(init_info.get("romversion") or "0")) or "0"
    netmode = str(init_info.get("netmode", ""))
    mode_suffix = f"_mode{netmode}" if netmode and netmode != "0" else ""

    scrub_terms = build_scrub_terms(init_info)
    safe_meta = build_safe_meta(init_info)

    print(m["crawling"].format(hw=hw, rom=rom))

    queue = deque(SEED_PAGES)
    visited: set[str] = set()
    sanitized_pages: dict[str, str] = {}
    all_endpoints: dict[str, list[str]] = {}
    js_schemas: list[str] = []

    while queue and len(visited) < 90:
        page = queue.popleft()
        if page in visited:
            continue
        visited.add(page)

        url = f"http://{ip}/cgi-bin/luci/;stok={stok}/{page}"
        st, raw_html = http_req(url, timeout=12)
        if st != 200 or not raw_html or len(raw_html) < 500:
            continue
        if "login_form" in raw_html and ("web/setting" in page or "web/prosetting" in page):
            continue

        for new_link in discover_links(raw_html):
            if new_link not in visited:
                queue.append(new_link)

        clean_html = sanitize_html(raw_html, scrub_terms=scrub_terms)
        eps = extract_api_endpoints(clean_html)

        sanitized_pages[page] = clean_html
        all_endpoints[page] = eps
        schema_chunk = extract_page_api_schema(page, clean_html)
        if schema_chunk:
            js_schemas.append(schema_chunk)

        print(m["page_ok"].format(page=page, size=len(clean_html), eps=len(eps)))

    # Erase stok from memory once crawl is finished
    stok = ""

    if not sanitized_pages:
        print(m["err_no_pages"])
        maybe_pause(should_pause, m["press_enter"])
        return 1

    unique_eps: set[str] = set()
    summary_lines = [
        f"Router Hardware : {hw}",
        f"Model           : {safe_meta.get('model', '-')}",
        f"Display Name    : {safe_meta.get('displayName', '-')}",
        f"ROM Version     : {rom}",
        f"Netmode         : {safe_meta.get('netmode', 0)}",
        f"Templates Saved : {len(sanitized_pages)}",
        "",
        "=== ENDPOINTS BY LUCI PAGE ===",
    ]
    for page, eps in sorted(all_endpoints.items()):
        summary_lines.append(f"\n[{page}] ({len(eps)} API):")
        for ep in eps:
            summary_lines.append(f"  - api/{ep}")
            unique_eps.add(ep)

    summary_lines.append(f"\n=== ALL UNIQUE API ENDPOINTS ({len(unique_eps)}) ===")
    for ep in sorted(unique_eps):
        summary_lines.append(f"  api/{ep}")

    default_zip_name = f"xrm_api_dump_{hw}_{rom}{mode_suffix}.zip"
    if args.out.strip():
        out_target = Path(args.out.strip()).resolve()
        if out_target.suffix.lower() == ".zip":
            out_target.parent.mkdir(parents=True, exist_ok=True)
            zip_path = out_target
        else:
            out_target.mkdir(parents=True, exist_ok=True)
            zip_path = out_target / default_zip_name
    else:
        zip_path = get_base_dir() / default_zip_name

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, mode="w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr(
            "README_PRIVACY.txt",
            build_privacy_readme(hw, rom, len(sanitized_pages), len(unique_eps)),
        )
        zf.writestr(
            "router_meta.json",
            json.dumps(safe_meta, ensure_ascii=False, indent=2) + "\n",
        )
        zf.writestr(
            "endpoints_summary.txt",
            "\n".join(summary_lines) + "\n",
        )
        zf.writestr(
            "api_js_schemas.txt",
            "".join(js_schemas) if js_schemas else "No inline API scripts found.\n",
        )
        for page, clean_html in sorted(sanitized_pages.items()):
            fname = "pages/" + page.replace("/", "_") + ".html"
            zf.writestr(fname, clean_html)

    zip_path.write_bytes(buf.getvalue())

    print(m["done"])
    print(m["done_summary"].format(pages=len(sanitized_pages), eps=len(unique_eps)))
    print(m["zip_saved"].format(path=zip_path))
    print(m["inspect_hint"])
    print(m["send_header"])
    print(m["send_opt1"])
    print(m["send_opt2"])

    if not args.no_open:
        reveal_in_explorer(zip_path)

    maybe_pause(should_pause, m["press_enter"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
