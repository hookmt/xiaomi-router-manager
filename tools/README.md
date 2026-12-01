# Xiaomi Router Manager - Router LuCI API Command Collector (`tools/`)

This folder contains a lightweight, read-only diagnostic tool designed to help add or fix support for Xiaomi and Redmi router models in **Xiaomi Router Manager (XRM)**.

Because different MiWiFi / OpenWrt firmware generations place certain modules under different LuCI namespaces (for example `api/xqnetwork/portforward` vs `api/xqsystem/portforward`), collecting the router's web command templates allows 1:1 compatibility without guessing.

---

## Privacy & Security Guarantees

1. **100% Read-Only:** Never modifies any setting on your router.
2. **Zero Sensitive Queries:** Never calls API endpoints that return Wi-Fi passwords, PPPoE credentials, connected devices, DHCP reservations, port forwarding rules, DDNS tokens, or VPN profiles.
3. **No Password Required (`;stok=` Mode):** If you prefer not to enter your router admin password, simply log in to your router in your web browser as usual and paste the browser URL containing `;stok=...`. If you choose password login instead, the password is hashed locally in RAM (`SHA-1` / `SHA-256`) and immediately erased.
4. **Automatic Scrubbing Before Saving:** Strips session tokens (`;stok=...`), custom router name, `deviceId`, `routerId`, serial numbers, MAC addresses, and all IPv4 addresses (both WAN and local LAN subnets, keeping only standard netmasks like `255.255.255.0`).
5. **Full Transparency:** Everything is packed into a single small `.zip` file (`~200 KB`) that you can open and inspect in Notepad before sharing.

### What is inside `xrm_api_dump_<HW>_<ROM>.zip`?
- `README_PRIVACY.txt` - summary of archive contents and privacy guarantees (EN / PL).
- `router_meta.json` - router hardware code, model identifier, ROM version, operating mode (`netmode`), and `features` flags.
- `endpoints_summary.txt` - list of `/api/...` endpoints discovered on each LuCI page.
- `api_js_schemas.txt` - HTML `<form>` field names (values stripped) and inline JavaScript API call blocks.
- `pages/*.html` - sanitized LuCI page templates.

---

## Method 1: Windows Standalone `.exe` (No Python Required)

1. Download **`XRM_Collect_Router_API.exe`** from this [`tools/`](./) folder (click the file -> **Download raw file**).
2. Double-click `XRM_Collect_Router_API.exe` (if Windows SmartScreen prompts you, click **More info -> Run anyway**).
3. Press **Enter** to accept the auto-detected router IP (usually `192.168.31.1`), or type your router's IP.
4. Choose authentication:
   - **Browser Token:** Paste the full URL from your logged-in router browser tab (e.g. `http://192.168.31.1/cgi-bin/luci/;stok=.../web/home`) and press **Enter**, **OR**
   - **Admin Password:** Press **Enter** on an empty line and type your router admin password (input is hidden).
5. Within a few seconds, the tool creates `xrm_api_dump_<HW>_<ROM>.zip` next to the `.exe` and highlights it in Windows Explorer.

## Method 2: Running From Source (`Python 3.10+`, Zero Dependencies)

`collect_router_api.py` uses only the Python standard library (`urllib`, `hashlib`, `re`, `zipfile`). No `pip install` is required:

```bash
python tools/collect_router_api.py
```

Optional CLI flags:
```bash
# Non-interactive run using an active browser URL:
python tools/collect_router_api.py --stok "http://192.168.31.1/cgi-bin/luci/;stok=YOUR_TOKEN/web/home"
```

---

## How to Submit Your `.zip` Dump

- **Option 1 (Recommended - GitHub Issue):**
  Open the dedicated form: **[Submit Router API Schema Dump](https://github.com/hookmt/xiaomi-router-manager/issues/new?template=router_api_dump.yml)** and **drag & drop** the generated `.zip` file into the attachment box.
- **Option 2 (No GitHub Account):**
  Send the generated `.zip` file directly via message (for example on Messenger or where you contacted the author).

---
---

# Instrukcja krok po kroku po polsku (PL)

Narzędzie służy do bezpiecznego zebrania **wyłącznie listy komend i szablonów API LuCI** z Twojego routera Xiaomi lub Redmi, aby dodać lub poprawić obsługę konkretnego modelu w **Xiaomi Router Manager (XRM)**.

## Gwarancja prywatności (co jest zbierane, a co NIE)

- Narzędzie działa **wyłącznie odczytowo** i nie zmienia żadnych ustawień routera.
- **Nie odpytuje** haseł Wi-Fi, loginów/haseł PPPoE, nazw sieci (SSID), podłączonych urządzeń, rezerwacji DHCP ani Twoich reguł przekierowań portów.
- **Nie musisz nawet podawać hasła do routera:** wystarczy zalogować się w przeglądarce i wkleić pasek adresu zawierający `;stok=...`. Jeśli wolisz wpisać hasło, jest ono haszowane wyłącznie w pamięci RAM i natychmiast kasowane.
- Przed zapisem narzędzie automatycznie wycina token sesji (`;stok=...`), własną nazwę routera, identyfikatory `deviceId` / `routerId`, numery seryjne, adresy MAC oraz adresy IPv4 (zarówno WAN, jak i Twoją lokalną podsieć LAN).
- Wynik trafia do **jednego małego pliku `.zip` (`ok. 200 KB`)**, który możesz sam otworzyć i przejrzeć w Notatniku przed wysłaniem.

## Sposób 1: Gotowy plik `.exe` dla Windows (bez instalacji Pythona)

1. Pobierz plik **`XRM_Collect_Router_API.exe`** z tego folderu [`tools/`](./) (kliknij nazwę pliku -> przycisk **Download raw file** po prawej stronie).
2. Uruchom `XRM_Collect_Router_API.exe` dwuklikiem (jeśli pojawi się okno Windows SmartScreen, kliknij **Więcej informacji -> Uruchom mimo to**).
3. Naciśnij **Enter**, aby potwierdzić automatycznie wykryty adres IP routera (zwykle `192.168.31.1`), albo wpisz własny adres IP routera.
4. Wybierz wygodniejszy sposób autoryzacji:
   - **Przez link z przeglądarki (bez wpisywania hasła):** zaloguj się na router w przeglądarce, skopiuj cały adres z paska przeglądarki (zawierający `;stok=...`), wklej go w oknie programu prawym przyciskiem myszy i naciśnij **Enter**, **ALBO**
   - **Przez hasło routera:** naciśnij sam **Enter**, a następnie wpisz hasło administratora routera (znaki podczas wpisywania są ukryte) i zatwierdź klawiszem **Enter**.
5. Po kilku sekundach program zapisze obok siebie plik `xrm_api_dump_<HW>_<ROM>.zip` i automatycznie otworzy folder z zaznaczonym plikiem.

## Sposób 2: Uruchomienie skryptu Python (`collect_router_api.py`)

Skrypt korzysta wyłącznie ze standardowej biblioteki Pythona i nie wymaga żadnych dodatkowych paczek:

```bash
python tools/collect_router_api.py
```

## Jak przekazać wygenerowany plik `.zip`?

1. **Opcja 1 (Zalecana - przez GitHub):**
   Otwórz gotowy formularz: **[Zgłoś zrzut komend API routera](https://github.com/hookmt/xiaomi-router-manager/issues/new?template=router_api_dump.yml)**, wpisz model routera i **przeciągnij myszką plik `.zip`** bezpośrednio w pole formularza.
2. **Opcja 2 (Gdy nie masz konta na GitHubie):**
   Prześlij wygenerowany plik `.zip` bezpośrednio w wiadomości (np. na Messengerze w wątku, w którym rozmawialiśmy).
