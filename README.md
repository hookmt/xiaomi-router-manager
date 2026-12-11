# Xiaomi Router Manager (XRM)

## Zarządzaj routerem po swojemu

Xiaomi Router Manager pomaga obsługiwać routery Xiaomi i Redmi z komputera z Windows lub urządzenia z Androidem, po polsku albo po angielsku. Przydaje się szczególnie wtedy, gdy panel routera jest dostępny tylko po chińsku lub trudno znaleźć w nim potrzebne ustawienia.

Możesz na przykład zobaczyć urządzenia podłączone do sieci, zablokować wybranemu dostęp do internetu, zmienić ustawienia Wi-Fi albo przejść przez pierwszą konfigurację routera. Program pomaga też przygotować kopię wybranych ustawień przed zmianami.

Dostępne możliwości zależą od modelu routera i jego oprogramowania. Projekt powstał z myślą o BE7000. Wymienione niżej modele AX dostosowano na podstawie zrzutów interfejsu i testów symulacyjnych, ale nie sprawdzono ich jeszcze na fizycznych urządzeniach.

### Nowy router mówi po chińsku, a internet jeszcze nie działa?

Panel nowego routera może być dostępny tylko po chińsku. Bez internetu użycie tłumacza bywa utrudnione. Pobierz wcześniej XRM na komputer lub telefon, a kreator pomoże Ci przejść pierwszą konfigurację po polsku lub angielsku. Program wyjaśnia też wiele ustawień i opcji, których przeznaczenie w panelu producenta może być niejasne. Dostępność kreatora i jego funkcji zależy od modelu routera.

### Zdecyduj, które urządzenia mogą korzystać z internetu

Masz w domu kamery, ale nie chcesz, żeby łączyły się z serwerami producenta? Możesz zablokować im dostęp do internetu, zachowując połączenie w sieci lokalnej. Kamery nadal mogą przesyłać obraz do lokalnego rejestratora.

Po włączeniu blokady sprawdź, czy lokalny podgląd działa oraz czy kamera rzeczywiście nie jest dostępna przez aplikację producenta poza domem. Działanie zależy od routera, kamery i konfiguracji sieci.

### Nie konfiguruj wszystkiego od nowa

Kopia tworzona w panelu producenta może obejmować tylko część ustawień, takich jak WAN, LAN i Wi-Fi. XRM oferuje dodatkowo bardziej szczegółowy zapis wybranych elementów konfiguracji, w tym rezerwacji adresów i przekierowań portów. Możesz je później przywrócić selektywnie, zamiast wpisywać wszystko ponownie. Zakres zależy od modelu i oprogramowania routera. Przechowuj kopię bezpiecznie i sprawdź sposób jej odtworzenia przed wprowadzeniem zmian.

## Manage your router your way

Xiaomi Router Manager helps you manage Xiaomi and Redmi routers from a Windows computer or an Android device, in English or Polish. It is especially useful when the router's interface is available only in Chinese or the settings you need are difficult to find.

For example, you can see devices connected to your network, block internet access for a selected device, change Wi-Fi settings, or follow a first-time setup. The app also helps you back up selected settings before making changes.

Available features depend on your router model and firmware. The project was originally built for the BE7000. The AX models listed below were adapted using interface dumps and simulated tests, but have not yet been verified on physical devices.

### A new router speaks Chinese, but you are not online yet?

A new router's interface may be available only in Chinese. Without internet access, using a translator can be difficult. Download XRM to your computer or phone beforehand, and its setup wizard can guide you through the initial configuration in English or Polish. The app also explains many settings and options that may be unclear in the manufacturer's interface. Wizard availability and features depend on the router model.

### Decide which devices can access the internet

Do you have cameras at home but prefer them not to connect to the manufacturer's servers? You can block their internet access while keeping them connected to your local network. The cameras can still send video to a local recorder.

After enabling the block, check that local viewing works and that the camera is no longer accessible through the manufacturer's app from outside your home. Results depend on the router, camera and network configuration.

### Avoid setting everything up again

A backup made in the manufacturer's interface may cover only some settings, such as WAN, LAN and Wi-Fi. XRM can also save selected configuration details, including address reservations and port forwarding rules. You can later restore selected items instead of entering everything again. Coverage depends on the router model and firmware. Store your backup securely and check your restore procedure before making changes.

[![Version](https://img.shields.io/badge/version-v1.2.1-blue.svg)](version.py)
[![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-blue.svg)](https://microsoft.com/windows)
[![Android](https://img.shields.io/badge/Android-APK%20%7C%20Adaptive%20Tablet%20%26%20Phone-green.svg)](#9-adaptive-mobile--tablet-app-android-apk--offline-web-client)
[![Python](https://img.shields.io/badge/python-3.10%2B-blue.svg)](https://www.python.org/)
[![UI](https://img.shields.io/badge/UI-CustomTkinter%20Fluent%20Design-darkgreen.svg)](https://github.com/TomSchimansky/CustomTkinter)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**Xiaomi Router Manager (XRM)** is a native, modern Windows desktop application, Android mobile & tablet client (APK), and diagnostic toolkit designed for managing, configuring, and recovering Xiaomi & Redmi Wi-Fi routers running official MiWiFi / OpenWrt LuCI firmware. 

Originally built for the Xiaomi Router BE7000. Wi-Fi 6 support has been adapted using LuCI dumps and simulated tests; it has not yet been verified on physical AX routers.

<p align="center">
  <img src="screenshots/01_dashboard_live.png" alt="Xiaomi Router Manager Dashboard" width="850">
</p>

---

## Why Xiaomi Router Manager?

Many high-performance Xiaomi routers (such as Chinese models with high-power RF frontends and multi-gigabit ports) ship with a Chinese-only web administrative interface. Even global firmware versions often restrict advanced features, lack proper port editing, and hide crucial diagnostics.

**Xiaomi Router Manager** helps manage available router features:
- **No Chinese Interface:** 100% bilingual user interface (**English** and **Polish**) with real-time on-the-fly language switching.
- **Hardware-Level Control:** Visual management of 2.5 Gbps ports, Dual WAN, Link Aggregation (LAG LACP), IPTV VLAN tags, and Gaming Port priority.
- **Enhanced Safety:** Active DMZ collision prevention (blocks enabling DMZ when port forwarding rules exist to avoid Xiaomi firmware error 1609).
- **Disaster Recovery:** Selective JSON backup/restore and headless CLI scripts. Test your own backup and restore plan before making changes.
- **Setup Wizard:** Complete first-time configuration of a fresh or factory-reset router step-by-step in English or Polish without opening a browser.

---

## Hardware Support and Test Status

| Model | Architecture | Ports | Wi-Fi Standard | Status |
|---|---|---|---|---|
| **Xiaomi Router BE7000** | Qualcomm IPQ9554 (Quad-Core) | 4x 2.5 Gbps RJ45 + USB 3.0 | Wi-Fi 7 (Tri-Band / MLO) | **Primary model used by the author** |
| **Xiaomi Router BE6500** | Varies by model | Varies | Wi-Fi 7 | RN02 LuCI dump analysed; physical verification depends on device |
| **Xiaomi AIoT Router AX3600 (R3600)** | Qualcomm IPQ8071A | 1x 1G WAN + 3x 1G LAN | Wi-Fi 6 | LuCI analysed, physical router not tested |
| **Xiaomi Router AX6000 (RA72)** | Qualcomm IPQ5018 | 1x 2.5G + 1G LAN | Wi-Fi 6 | Tested on physical 2x AX6000 Mesh (Android v1.2.1; port-role API not supported on 1.0.140 CN) |
| **Xiaomi Router AX3000 (RA82) / AX3200 (RB01)** | Varies | Varies | Wi-Fi 6 | LuCI analysed, physical routers not tested |
| **Other models** | Varies | Varies | Wi-Fi 6/7 | Compatibility not established |

*LuCI API differences and firmware versions matter. The AX models above have not been tested on physical devices; the analysis and mocked tests do not establish full compatibility.*

> **Missing a feature or seeing empty rules on another Xiaomi/Redmi model?**
> Run our read-only, privacy-safe command schema collector in [`tools/`](tools/) (`XRM_Collect_Router_API.exe` or `python tools/collect_router_api.py` - collects **only** LuCI command templates and feature flags, zero passwords/SSIDs/MACs/IPs) and drop the generated `.zip` into **[Submit Router API Dump](https://github.com/hookmt/xiaomi-router-manager/issues/new?template=router_api_dump.yml)**.

---

## Key Features

### 1. Live Dashboard & Telemetry
- Real-time CPU and RAM utilization gauge meters.
- Real-time WAN bandwidth speed monitoring (download/upload throughput).
- Hardware details: uptime, firmware ROM version, router hardware ID, external WAN IP, and active DNS servers.
- Live active client device counter and system LED control.

### 2. Physical Port Visualization & Hardware Switching (4x 2.5 Gbps)
- Visual RJ45 jack status diagram with active link detection, negotiation speed (2.5G / 1G), and assigned network role.
- **Dual WAN:** Secondary WAN port selection with **Bandwidth Aggregation (Load Balancing)** or **Failover (Backup Link)**.
- **Link Aggregation (LAG):** Combine two LAN ports into a trunk channel using **Dynamic LACP (802.3ad)** or **Static LAG**.
- **IPTV / STB Isolation:** Dedicated port assignment for ISP set-top boxes with custom VLAN VID tagging.
- **Dedicated Gaming Port:** Hardware-prioritized transmission for gaming consoles or PC.

### 3. Comprehensive NAT, Port Forwarding & DMZ
- **Single Port Forwarding:** Add, delete, and **in-place edit** existing port redirection rules.
- **Port Range Forwarding:** Add, delete, and **in-place edit** port range rules.
- **Collision-Safe DMZ:** Visual warning and automatic lock preventing DMZ activation when active port forwarding rules exist, guarding against Xiaomi's native error 1609.
- **UPnP Monitor:** Real-time list of dynamic UPnP port mappings opened by consoles and applications with an instant global killswitch.

### 4. Advanced Wireless (Wi-Fi 7 / 6) Configuration
- Dual-band controls for 2.4 GHz and 5 GHz radios.
- **Smart Connect:** Combined SSID with automated band steering.
- Security modes: WPA2-PSK AES, WPA3-Personal SAE, mixed WPA2/WPA3, and open.
- Channel selection and bandwidth switching up to **160 MHz**.
- Global and per-band Transmission Power (TX Power) selection: **Maximum (Boosted)**, **Medium (Standard)**, and **Low (Power Save)**.
- Wi-Fi Access Card with one-click Wi-Fi credentials display.

### 5. LAN & Static DHCP Leases
- Router LAN IP, subnet mask, DHCP server range limits, and lease time.
- Static DHCP reservation table with real-time search and filter.
- Smart device hint dropdown: automatically populates MAC and IP from active network clients.

### 6. Network Services (QoS, DDNS, VPN)
- **Smart QoS:** Bandwidth allocation priority modes (Smart, Gaming, Web, Video) and host limits.
- **Dynamic DNS (DDNS):** Cloudflare, No-IP, DynDNS, Oray, PubYun support with status indicators.
- **VPN Client:** PPTP and L2TP client profiles with Smart VPN split-tunneling (domain- or MAC-based).

### 7. Maintenance, Backup & Audit Reports
- **Selective JSON Restore:** Export and import router configuration; restore static DHCP or port forwarding selectively without router reboot.
- **Encrypted Admin Password Management:** Updates router password using the router-reported encryption mode, including SHA-1 or SHA-256 as applicable.
- **Full Markdown Audit Report:** One-click generation of a formatted `.md` report documenting the entire router configuration, WAN parameters, and client inventory.
- **Official Backup:** Direct download of official Xiaomi `.tar.gz` configuration archives.

### 8. Disaster Recovery Headless CLI (`CLI/`)
Lightweight, zero-dependency Python 3 scripts for rapid headless disaster recovery:
- `CLI/restore_router_config.py`: Primary emergency script for DHCP reservations and NAT rules via session token.
- `CLI/apply_dhcp.py`: Automated Excel/CSV parser and DHCP reservation injector.
- `CLI/apply_portforward.py`: Automated port forwarding rule injector.

### 9. Adaptive Mobile & Tablet App (Android APK & Offline Web Client)
Located in `mobile/`, this client provides a unified experience across smartphones and tablets:
- **Smart Adaptive Layout:**
  - **Phone Mode (Portrait):** Bottom navigation, single-column thumb-friendly cards for quick triage.
  - **Tablet Mode (Landscape):** Left navigation sidebar, multi-column dashboard mirroring desktop UX without black bars.
  - **Manual Layout Switcher:** Instant top-bar toggle between `[Auto]`, `[Phone]`, and `[Tablet]` modes.
- **100% Offline Capability:** Works immediately with unconfigured or factory-reset routers (`192.168.31.1`) over open `Xiaomi_XXXX` Wi-Fi without internet or external dependencies.
- **Quick DHCP Reservation:** Includes the green `+ Reserve` / `+ Rezerwuj` button for one-tap IP binding with hardware MAC lock.
- **Setup Wizard:** Offline initial router configuration with Timezone (POSIX) and Regulatory Region selection.
- **Available as:** Standalone `Xiaomi_Router_Manager_v1.2.1.apk` package in [Releases](https://github.com/hookmt/xiaomi-router-manager/releases).

<p align="center">
  <img src="screenshots/13_android_tablet_dashboard.png" alt="Xiaomi Router Manager Android Tablet Dashboard" width="850">
</p>


---

## Security & Architecture

- **100% Local Communication:** All API calls are made directly between your computer and the router via local HTTP/JSON API (`http://192.168.31.1/cgi-bin/luci/;stok=.../api/`).
- **Zero Cloud / Telemetry:** No data is sent to external servers or third-party analytical endpoints.
- **Encrypted Authentication:** Native password authentication uses router-compatible hashing with a router-provided nonce and key calculation.

---

## Screenshots & UI Walkthrough

<details open>
<summary><b>1. Physical Ports Visualization (4x 2.5 Gbps) & Hardware Roles</b></summary>
<br>
<img src="screenshots/08_physical_ports_2.5g.png" alt="Physical Ports 2.5G" width="850">
</details>

<details>
<summary><b>2. Wi-Fi & Radio Bands (Wi-Fi 7/6, 160MHz, WPA2/WPA3 Mixed)</b></summary>
<br>
<img src="screenshots/06_wifi_settings.png" alt="Wi-Fi Settings" width="850">
</details>

<details>
<summary><b>3. Connected Network Devices & Band Telemetry</b></summary>
<br>
<img src="screenshots/02_network_devices.png" alt="Network Devices" width="850">
</details>

<details>
<summary><b>4. LAN & Static DHCP Reservation Management</b></summary>
<br>
<img src="screenshots/05_lan_dhcp_reservations.png" alt="Static DHCP Leases" width="850">
</details>

<details>
<summary><b>5. Port Forwarding, NAT & Protected DMZ</b></summary>
<br>
<img src="screenshots/07_port_forwarding_nat.png" alt="Port Forwarding" width="850">
</details>

<details>
<summary><b>6. Mesh Topology & Nodes</b></summary>
<br>
<img src="screenshots/03_mesh_topology.png" alt="Mesh Topology" width="850">
</details>

<details>
<summary><b>7. Selective JSON Configuration Restore</b></summary>
<br>
<img src="screenshots/11_selective_restore_dialog.png" alt="Selective Restore Dialog" width="850">
</details>

<details>
<summary><b>8. First-Time Router Setup Wizard</b></summary>
<br>
<img src="screenshots/12_setup_wizard.png" alt="Setup Wizard" width="850">
</details>

<details>
<summary><b>9. WAN Settings & PPPoE</b></summary>
<br>
<img src="screenshots/04_wan_settings.png" alt="WAN Settings" width="850">
</details>

<details>
<summary><b>10. Smart QoS Bandwidth Management</b></summary>
<br>
<img src="screenshots/09_smart_qos.png" alt="Smart QoS" width="850">
</details>

<details>
<summary><b>11. System Maintenance & Diagnostics</b></summary>
<br>
<img src="screenshots/10_system_tools.png" alt="System Tools" width="850">
</details>

<details>
<summary><b>12. Android Tablet Client - 4x 2.5 Gbps Port Management & LACP LAG</b></summary>
<br>
<img src="screenshots/14_android_tablet_ports_2.5g.png" alt="Android Tablet Physical Ports 2.5G" width="850">
</details>

<details>
<summary><b>13. Android Tablet Client - Wi-Fi Settings & Smart Connect Architecture</b></summary>
<br>
<img src="screenshots/15_android_tablet_wifi_smartconnect.png" alt="Android Tablet Wi-Fi Smart Connect" width="850">
</details>

<details>
<summary><b>14. Android Phone Client - Live Mesh Test (2x Xiaomi AX6000 / RA72)</b></summary>
<br>
<table>
  <tr>
    <td><img src="screenshots/16_android_phone_ax6000_dashboard.jpg" alt="AX6000 Dashboard" width="260"></td>
    <td><img src="screenshots/17_android_phone_ax6000_wan_mesh.jpg" alt="AX6000 WAN and Mesh Mode" width="260"></td>
    <td><img src="screenshots/18_android_phone_ax6000_mesh_master.jpg" alt="AX6000 Mesh Master" width="260"></td>
  </tr>
  <tr>
    <td><img src="screenshots/19_android_phone_ax6000_mesh_node.jpg" alt="AX6000 Mesh Satellite Node" width="260"></td>
    <td><img src="screenshots/20_android_phone_ax6000_wifi_smartconnect.jpg" alt="AX6000 Wi-Fi Smart Connect" width="260"></td>
    <td></td>
  </tr>
</table>
</details>

---

## Installation & Usage

### Option A: Standalone Executable (No Python Required)
1. Download `Xiaomi_Router_Manager_v1.2.1.exe` from the [Releases](https://github.com/hookmt/xiaomi-router-manager/releases) page.
2. Launch `Xiaomi_Router_Manager_v1.2.1.exe`.
3. Enter your router gateway IP (`192.168.31.1` by default) and administrator password (or paste a browser URL containing `;stok=...`).
4. Click **Connect**.

### Option B: Running from Source (Python 3.10+)
Clone the repository and run with `uv` (recommended) or standard Python:

```bash
# Clone repository
git clone https://github.com/hookmt/xiaomi-router-manager.git
cd xiaomi-router-manager

# Run using uv (installs dependencies automatically)
uv run --with customtkinter --with cryptography python gui.py

# Or using standard pip / venv
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate
pip install customtkinter cryptography openpyxl
python gui.py
```

### Building the Single-File Executable
To package the application into a standalone `.exe`:

```bash
uv run --with pyinstaller --with customtkinter --with cryptography pyinstaller `
    --name "Xiaomi_Router_Manager" `
    --noconsole `
    --onefile `
    --icon "app_icon.ico" `
    --version-file "file_version_info.txt" `
    --collect-all customtkinter `
    --add-data "app_icon.ico;." `
    --clean `
    gui.py
```

---

### Android (APK)

1. Download the signed `Xiaomi_Router_Manager_v1.2.1.apk` from Releases after publication and install it on Android 7 or newer.
2. Connect your device to the router network, open the app, enter the router address and administrator password, then connect.
3. Create and securely store a router backup before changing settings. Verify results in the router interface. The AX models listed above have not been tested on physical hardware.
4. If the router does not report its password encryption mode, XRM blocks password changes; use the router interface. To change a NAT rule's source port or protocol, remove and add the rule separately after checking your backup.

### AI-assisted setup

> Help me install and use Xiaomi Router Manager from this repository. Ask which router model, firmware, platform and desired operation I have. Explain how to back up and restore settings before changes. Do not execute changes without my explicit request, and state what remains unverified.

## Polish Summary / Podsumowanie po polsku

**Xiaomi Router Manager (XRM)** to natywna, wielojęzyczna (PL / EN) aplikacja okienkowa dla systemu Windows do zarządzania, konfiguracji i diagnostyki routerów Xiaomi i Redmi (pierwotnie przygotowana dla **Xiaomi Router BE7000**, z adaptacją dla modeli wymienionych w tabeli powyżej).

Wersja 1.2.1 uwzględnia zrzuty LuCI modeli RA72, R3600, RA82 i RB01 oraz testy symulacyjne. **Nie została jeszcze sprawdzona na fizycznych routerach AX.** Dostępne funkcje zależą od modelu i firmware. Aplikacja oferuje:
- Pełną obsługę języka polskiego i angielskiego.
- Wizualizację i zarządzanie 4 portami 2.5 Gbps (Dual WAN, LAG LACP, IPTV, Port Gry).
- Edycję reguł NAT i kontrolę konfliktu DMZ; przy zmianie portu źródłowego lub protokołu należy osobno usunąć starą regułę i dodać nową.
- Zaawansowane opcje Wi-Fi (Smart Connect, moc nadawania, optymalizacja pasm).
- Selektywny backup/restore konfiguracji (.json) oraz generator kompletnych raportów Markdown.
- Lekkie narzędzia konsolowe CLI do odzyskiwania po awarii w folderze `CLI/`.
- Bezpieczny kolektor komend API dla nowych modeli routerów w folderze [`tools/`](tools/) (`XRM_Collect_Router_API.exe` / `collect_router_api.py` - zbiera wyłącznie szablony komend LuCI bez haseł, nazw sieci, MAC i IP; gotowy `.zip` można wrzucić przez [formularz GitHub Issue](https://github.com/hookmt/xiaomi-router-manager/issues/new?template=router_api_dump.yml)).

### Instalacja i sprawdzenie

1. W systemie Windows pobierz z zakładki Releases plik `Xiaomi_Router_Manager_v1.2.1.exe` i uruchom go. Na Androidzie 7 lub nowszym pobierz i zainstaluj podpisany plik `Xiaomi_Router_Manager_v1.2.1.apk`.
2. Połącz urządzenie z siecią routera, wpisz adres bramy oraz hasło administratora i wybierz **Połącz**.
3. Przed zmianami zrób kopię konfiguracji routera i zachowaj ją w bezpiecznym miejscu. Po zmianie sprawdź wynik także w panelu routera. Modele AX nie zostały jeszcze sprawdzone na fizycznych urządzeniach.
4. Gdy router nie poda trybu szyfrowania hasła, XRM zablokuje zmianę hasła; użyj panelu routera.

### Pomoc agenta AI

> Pomóż mi zainstalować i używać Xiaomi Router Manager z tego repozytorium. Zapytaj o model routera, firmware, platformę i cel. Wyjaśnij sposób wykonania i odtworzenia kopii przed zmianami. Nie wykonuj zmian bez mojego wyraźnego polecenia i wskaż, czego nie udało się sprawdzić.

---

## Acknowledgements / Podziękowania

- Co-developed with **Antigravity** (Google DeepMind) as AI engineering assistant & technical partner.
- Projekt współtworzony z cyfrowym asystentem inżynieryjnym **Antigravity** (Google DeepMind).

---

## License

Distributed under the MIT License. See [`LICENSE`](LICENSE) for details.
