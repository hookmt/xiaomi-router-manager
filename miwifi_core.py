import base64
import hashlib
import json
import random
import re
import subprocess
import time
import urllib.parse
import urllib.error
import urllib.request
from typing import Any, Dict, List, Optional

try:
    from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
    from cryptography.hazmat.primitives import padding
    HAVE_CRYPTO = True
except ImportError:
    HAVE_CRYPTO = False


class MiWiFiClient:
    PUBLIC_KEY = "a2ffa5c9be07488bbb04a3a47d3c5f6a"

    HARDWARE_DISPLAY_NAMES: Dict[str, str] = {
        "RC06": "Xiaomi Router BE7000",
        "RN02": "Xiaomi Router BE6500",
        "RD08": "Xiaomi Router BE6500 Pro",
        "RD04": "Xiaomi Router BE3600",
        "RN04": "Xiaomi Router BE3600",
        "RD15": "Xiaomi Router BE3600 2.5G",
        "RC01": "Xiaomi 10G Router",
        "RA70": "Xiaomi Mi AIoT Router AX9000",
        "RA72": "Xiaomi Mi AIoT Router AX6000",
        "RB06": "Redmi Router AX6000",
        "R3600": "Xiaomi Mi AIoT Router AX3600",
        "RA69": "Xiaomi Mi Router AX3000",
        "RA80": "Xiaomi Router AX3000",
        "RA81": "Redmi Router AX3000",
        "RA82": "Xiaomi Mi Router AX3000",
        "RB01": "Xiaomi Router AX3200",
        "RB03": "Redmi Router AX6S",
        "RD03": "Xiaomi Router AX3000T",
        "RA67": "Redmi Router AX5",
        "RM1800": "Xiaomi Mi Router AX1800",
        "RA74": "Redmi Router AX5400",
        "RB04": "Xiaomi Router AX5400",
    }

    @classmethod
    def resolve_model_name(cls, info_or_raw: Any, fallback_hw: str = "") -> str:
        """Zwraca czytelna nazwe modelu routera z init_info, kodu hardware lub ciagu model."""
        if isinstance(info_or_raw, dict):
            disp = str(info_or_raw.get("displayName") or "").strip()
            hw = str(info_or_raw.get("hardware") or fallback_hw or "").strip()
            mdl = str(info_or_raw.get("model") or "").strip()
            if disp and disp.upper() != hw.upper():
                cleaned = disp.replace("Xiaomi路由器", "Xiaomi Router ").replace("小米路由器", "Xiaomi Router ").strip()
                if cleaned:
                    return cleaned
            hw_up = hw.upper()
            if hw_up in cls.HARDWARE_DISPLAY_NAMES:
                return cls.HARDWARE_DISPLAY_NAMES[hw_up]
            if mdl:
                suffix = mdl.split(".")[-1].upper()
                if suffix in cls.HARDWARE_DISPLAY_NAMES:
                    return cls.HARDWARE_DISPLAY_NAMES[suffix]
            if disp:
                return disp.replace("Xiaomi路由器", "Xiaomi Router ").replace("小米路由器", "Xiaomi Router ").strip()
            if hw:
                return f"Xiaomi Router ({hw_up})"
            return "Xiaomi Router"

        raw = str(info_or_raw or "").strip()
        if not raw:
            hw_up = str(fallback_hw or "").strip().upper()
            return cls.HARDWARE_DISPLAY_NAMES.get(hw_up, f"Xiaomi Router ({hw_up})" if hw_up else "Xiaomi Router")
        cleaned = raw.replace("Xiaomi路由器", "Xiaomi Router ").replace("小米路由器", "Xiaomi Router ").strip()
        up = cleaned.upper()
        if up in cls.HARDWARE_DISPLAY_NAMES:
            return cls.HARDWARE_DISPLAY_NAMES[up]
        if up.startswith("XIAOMI.ROUTER."):
            suf = up.split(".")[-1]
            if suf in cls.HARDWARE_DISPLAY_NAMES:
                return cls.HARDWARE_DISPLAY_NAMES[suf]
        return cleaned

    def __init__(self, ip: Optional[str] = None):
        self.ip = ip or self.discover_gateway()
        self.stok: Optional[str] = None
        self.init_info: Dict[str, Any] = {}
        self.device_id: Optional[str] = None
        self.new_encrypt_mode: int = 0
        self.connected: bool = False
        self._nat_ns: Optional[str] = None
        self._ddns_mode: Optional[str] = None

    @staticmethod
    def discover_gateway() -> str:
        """Automatyczne wykrywanie IP routera (bramy domyślnej) w Windowsie."""
        try:
            res = subprocess.run(
                ["ipconfig"],
                capture_output=True,
                stdin=subprocess.DEVNULL,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
                encoding="cp852",
                errors="ignore"
            )
            matches = re.findall(
                r"(?:Default Gateway|Brama domy[śs]lna)[ .]*:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)",
                res.stdout
            )
            for gw in matches:
                if gw != "0.0.0.0":
                    return gw
        except Exception:
            pass
        return "192.168.31.1"

    def probe(self) -> Dict[str, Any]:
        """Pobiera podstawowe informacje z routera (init_info) bez uwierzytelniania."""
        url = f"http://{self.ip}/cgi-bin/luci/api/xqsystem/init_info"
        req = urllib.request.Request(url, headers={"User-Agent": "MiWiFi-Manager/1.0"})
        with urllib.request.urlopen(req, timeout=4) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
            self.init_info = data
            self.new_encrypt_mode = int(data.get("newEncryptMode", 0))
            self.device_id = data.get("id") or data.get("routerId")
            return data

    def has_features_dict(self) -> bool:
        """Sprawdza, czy init_info routera wystawia slownik features (modele Wi-Fi 7 jak BE7000/BE6500)."""
        return isinstance(self.init_info, dict) and isinstance(self.init_info.get("features"), dict)

    def get_feature(self, category: str, key: str, default: Any = None) -> Any:
        """Zwraca flage sprzetowa/funkcjonalna z init_info.features (np. apps.nfc, wifi.mlo, wifi.split5g)."""
        feats = self.init_info.get("features", {}) if isinstance(self.init_info, dict) else {}
        cat = feats.get(category, {}) if isinstance(feats, dict) else {}
        return cat.get(key, default) if isinstance(cat, dict) else default

    def is_factory_reset(self, info: Optional[Dict[str, Any]] = None) -> bool:
        """Sprawdza, czy router jest w stanie fabrycznym (niezainicjalizowany: inited == 0)."""
        data = info if info is not None else (self.init_info or self.probe())
        if not isinstance(data, dict):
            return False
        if "inited" in data:
            return str(data.get("inited")).strip() == "0"
        if "init" in data:
            return str(data.get("init")).strip() in ("0", "False", "false")
        return False

    def _resolve_device_mac(self) -> str:
        """Zwraca identyfikator MAC używany do budowy nonce."""
        device_mac = self.device_id
        if not device_mac or "/" in str(device_mac):
            try:
                url_web = f"http://{self.ip}/cgi-bin/luci/web"
                with urllib.request.urlopen(url_web, timeout=4) as r:
                    html = r.read().decode("utf-8", errors="ignore")
                    m = re.search(r"deviceId\s*:\s*['\"]([^'\"]+)['\"]", html)
                    if m:
                        device_mac = m.group(1)
            except Exception:
                pass
        if not device_mac or "/" in str(device_mac):
            return "00:00:00:00:00:00"
        return str(device_mac)

    def _build_nonce(self) -> str:
        ts = int(time.time())
        rand = random.randint(1000, 9999)
        return f"0_{self._resolve_device_mac()}_{ts}_{rand}"

    def _hash_old_pwd(self, password: str, nonce: str) -> str:
        if self.new_encrypt_mode == 1:
            inner = hashlib.sha256((password + self.PUBLIC_KEY).encode("utf-8")).hexdigest()
            return hashlib.sha256((nonce + inner).encode("utf-8")).hexdigest()
        inner = hashlib.sha1((password + self.PUBLIC_KEY).encode("utf-8")).hexdigest()
        return hashlib.sha1((nonce + inner).encode("utf-8")).hexdigest()

    def _encrypt_new_pwds(self, old_pwd: str, new_pwd: str) -> tuple:
        """Zwraca (newPwd_aes_sha1, newPwd256_aes_sha256) w formacie Xiaomi LuCI AES-CBC PKCS7."""
        if not HAVE_CRYPTO:
            raise RuntimeError("Brak biblioteki cryptography w środowisku Python.")
        key_str = self.PUBLIC_KEY
        iv_bytes = bytes.fromhex("64175472480004614961023454661220")

        k_sha1 = hashlib.sha1((old_pwd + key_str).encode("utf-8")).hexdigest()[:32]
        p_sha1 = hashlib.sha1((new_pwd + key_str).encode("utf-8")).hexdigest().encode("utf-8")
        padder1 = padding.PKCS7(128).padder()
        padded1 = padder1.update(p_sha1) + padder1.finalize()
        enc1 = Cipher(algorithms.AES(bytes.fromhex(k_sha1)), modes.CBC(iv_bytes)).encryptor()
        new_pwd_aes = base64.b64encode(enc1.update(padded1) + enc1.finalize()).decode("utf-8")

        k_sha256 = hashlib.sha256((old_pwd + key_str).encode("utf-8")).hexdigest()[:32]
        p_sha256 = hashlib.sha256((new_pwd + key_str).encode("utf-8")).hexdigest().encode("utf-8")
        padder256 = padding.PKCS7(128).padder()
        padded256 = padder256.update(p_sha256) + padder256.finalize()
        enc256 = Cipher(algorithms.AES(bytes.fromhex(k_sha256)), modes.CBC(iv_bytes)).encryptor()
        new_pwd_256_aes = base64.b64encode(enc256.update(padded256) + enc256.finalize()).decode("utf-8")
        return new_pwd_aes, new_pwd_256_aes

    def login_factory_init(self, privacy: int = 0) -> bool:
        """Logowanie inicjalizacyjne na fabrycznie czystym routerze (inited == 0).
        Zgodnie z oficjalnym init.js Xiaomi używa domyślnego hasła 'admin' oraz flagi init=1.
        """
        if not self.init_info:
            self.probe()

        nonce = self._build_nonce()
        pwd_hash = self._hash_old_pwd("admin", nonce)
        params = {
            "username": "admin",
            "password": pwd_hash,
            "logtype": "2",
            "nonce": nonce,
            "init": "1",
            "privacy": str(1 if privacy else 0),
        }

        # Oficjalny init.js wysyła GET na /cgi-bin/luci/api/xqsystem/login
        qs = urllib.parse.urlencode(params)
        for method in ("GET", "POST"):
            try:
                if method == "GET":
                    url = f"http://{self.ip}/cgi-bin/luci/api/xqsystem/login?{qs}"
                    req = urllib.request.Request(url, headers={"User-Agent": "MiWiFi-Manager/1.0"})
                else:
                    url = f"http://{self.ip}/cgi-bin/luci/api/xqsystem/login"
                    req = urllib.request.Request(
                        url,
                        data=qs.encode("utf-8"),
                        headers={"User-Agent": "MiWiFi-Manager/1.0", "Content-Type": "application/x-www-form-urlencoded"},
                    )
                with urllib.request.urlopen(req, timeout=6) as resp:
                    data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                    if data.get("code") == 0 and "token" in data:
                        self.stok = data["token"]
                        self.connected = True
                        return True
                    if data.get("code") == 0 and "url" in data:
                        token = self.extract_stok(data["url"])
                        if token:
                            self.stok = token
                            self.connected = True
                            return True
            except Exception:
                continue

        self.connected = False
        return False

    def initialize_factory_router(
        self,
        admin_pwd: str,
        ssid: str,
        wifi_pwd: str,
        bsd: int = 1,
        wan_type: str = "dhcp",
        ssid_5g: Optional[str] = None,
        wifi_pwd_5g: Optional[str] = None,
        bw160: int = 1,
        auto_update: int = 0,
        router_name: Optional[str] = None,
        locale: str = "Home",
    ) -> Dict[str, Any]:
        """Przeprowadza fabryczną inicjalizację routera (set_router_normal) po login_factory_init().
        Ustawia hasło administratora, sieć Wi-Fi i przełącza router ze stanu inited=0 na inited=1.
        """
        if not self.stok:
            raise RuntimeError("Brak tokena inicjalizacyjnego (wywołaj najpierw login_factory_init).")

        # Opcjonalny wstępny krok WAN dla DHCP (zgodnie z init.js /dhcp)
        if wan_type == "dhcp":
            try:
                self.api_request(
                    "api/xqnetwork/set_wan_new",
                    method="POST",
                    data={"wanType": "dhcp", "autoset": "1"},
                    timeout=10,
                )
            except Exception:
                pass

        nonce = self._build_nonce()
        old_pwd_val = self._hash_old_pwd("admin", nonce)
        new_pwd_aes, new_pwd_256_aes = self._encrypt_new_pwds("admin", admin_pwd)

        payload: Dict[str, Any] = {
            "locale": locale,
            "name": router_name or ssid or "Xiaomi_Router",
            "encryption": "mixed-psk" if wifi_pwd else "none",
            "txpwr": "1",
            "update": str(1 if auto_update else 0),
            "bw160": str(1 if bw160 else 0),
            "bsd": str(1 if bsd else 0),
            "ssid": ssid,
            "password": wifi_pwd,
            "nonce": nonce,
            "oldPwd": old_pwd_val,
            "newPwd": new_pwd_aes,
            "newPwd256": new_pwd_256_aes,
            "routerPwd": admin_pwd,
        }
        if not bsd:
            payload["ssid5g"] = ssid_5g or f"{ssid}_5G"
            payload["password5g"] = wifi_pwd_5g if wifi_pwd_5g is not None else wifi_pwd

        return self.api_request("api/misystem/set_router_normal", method="POST", data=payload, timeout=45)

    def extract_stok(self, text: str) -> Optional[str]:
        """Wyciąga token stok z czystego tokena lub pełnego linku wklejonego z przeglądarki."""
        text = text.strip()
        match = re.search(r";stok=([a-zA-Z0-9_\-]+)", text)
        if match:
            return match.group(1)
        if re.fullmatch(r"[a-zA-Z0-9_\-]+", text) and len(text) >= 16:
            return text
        return None

    def login_with_stok(self, stok_or_url: str) -> bool:
        """Logowanie przez gotowy token stok lub link strony głównej."""
        token = self.extract_stok(stok_or_url)
        if not token:
            return False
        self.init_info = {}
        self.device_id = None
        self.new_encrypt_mode = 0
        self._nat_ns = None
        self._ddns_mode = None
        self.stok = token
        # Test czy token jest ważny
        try:
            res = self.get_status()
            if res.get("code") == 0:
                self.connected = True
                try:
                    self.probe()
                except Exception:
                    pass
                return True
        except Exception:
            pass
        self.stok = None
        self.connected = False
        return False

    def login_with_password(self, password: str, username: str = "admin") -> bool:
        """Autologowanie hasłem z wyliczeniem SHA-256 (dla newEncryptMode=1) lub SHA-1."""
        # Zawsze pobierz świeże init_info (zapobiega używaniu cache z innego routera na tym samym IP)
        self.init_info = {}
        self.device_id = None
        self.new_encrypt_mode = 0
        self._nat_ns = None
        self._ddns_mode = None
        self.probe()

        # Wyciągnięcie deviceId jeśli nie ma w init_info
        device_mac = self.device_id
        if not device_mac or "/" in str(device_mac):
            # Spróbuj pobrać MAC z nagłówka strony logowania
            try:
                url_web = f"http://{self.ip}/cgi-bin/luci/web"
                with urllib.request.urlopen(url_web, timeout=4) as r:
                    html = r.read().decode("utf-8", errors="ignore")
                    m = re.search(r"deviceId\s*:\s*['\"]([^'\"]+)['\"]", html)
                    if m:
                        device_mac = m.group(1)
            except Exception:
                pass

        if not device_mac:
            device_mac = "00:00:00:00:00:00"  # fallback neutralny

        # Generowanie nonce: 0_MAC_TIMESTAMP_RANDOM
        ts = int(time.time())
        rand = random.randint(1000, 9999)
        nonce = f"0_{device_mac}_{ts}_{rand}"

        # Szyfrowanie hasła
        if self.new_encrypt_mode == 1:
            inner = hashlib.sha256((password + self.PUBLIC_KEY).encode()).hexdigest()
            pwd_hash = hashlib.sha256((nonce + inner).encode()).hexdigest()
        else:
            inner = hashlib.sha1((password + self.PUBLIC_KEY).encode()).hexdigest()
            pwd_hash = hashlib.sha1((nonce + inner).encode()).hexdigest()

        # Żądanie logowania
        login_url = f"http://{self.ip}/cgi-bin/luci/api/xqsystem/login"
        payload = urllib.parse.urlencode({
            "username": username,
            "password": pwd_hash,
            "logtype": "2",
            "nonce": nonce
        }).encode("utf-8")

        req = urllib.request.Request(
            login_url,
            data=payload,
            headers={"User-Agent": "MiWiFi-Manager/1.0", "Content-Type": "application/x-www-form-urlencoded"}
        )

        try:
            with urllib.request.urlopen(req, timeout=5) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
                if data.get("code") == 0 and "token" in data:
                    self.stok = data["token"]
                    self.connected = True
                    return True
                elif data.get("code") == 0 and "url" in data:
                    token = self.extract_stok(data["url"])
                    if token:
                        self.stok = token
                        self.connected = True
                        return True
        except Exception:
            pass

        self.connected = False
        return False

    def api_request(self, endpoint: str, method: str = "GET", data: Optional[Dict[str, Any]] = None, timeout: Optional[int] = None) -> Dict[str, Any]:
        """Wykonanie zapytania do API z aktywnym stok."""
        if not self.stok:
            raise RuntimeError("Brak aktywnego tokena autoryzacji (stok).")

        clean_ep = endpoint.lstrip("/")
        url = f"http://{self.ip}/cgi-bin/luci/;stok={self.stok}/{clean_ep}"

        req_data = None
        headers = {"User-Agent": "MiWiFi-Manager/1.0"}
        if data is not None:
            req_data = urllib.parse.urlencode(data).encode("utf-8")
            headers["Content-Type"] = "application/x-www-form-urlencoded"

        req_timeout = timeout if timeout is not None else 10
        req = urllib.request.Request(url, data=req_data, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=req_timeout) as resp:
            return json.loads(resp.read().decode("utf-8", errors="ignore"))

    # --- Metody odczytu stanu (GET) ---

    def get_status(self) -> Dict[str, Any]:
        """Pobiera status sprzętowy (CPU, RAM, transfer WAN, uptime)."""
        return self.api_request("api/misystem/status")

    def get_device_list(self) -> Dict[str, Any]:
        """Pobiera listę podłączonych urządzeń wraz z transferami i pasmem."""
        return self.api_request("api/misystem/devicelist")

    def get_wifi_detail(self) -> Dict[str, Any]:
        """Pobiera szczegóły pasm Wi-Fi (SSID, kanały, moce, hasła)."""
        return self.api_request("api/xqnetwork/wifi_detail_all")

    def get_wan_info(self) -> Dict[str, Any]:
        """Pobiera parametry łącza WAN (IP, brama, DNS, typ)."""
        return self.api_request("api/xqnetwork/wan_info")

    def get_mac_bind(self) -> Dict[str, Any]:
        """Pobiera listę powiązań IP/MAC (rezerwacje DHCP / adresy statyczne)."""
        try:
            return self.api_request("api/xqnetwork/macbind_info")
        except Exception:
            return {}

    def get_lan_info(self) -> Dict[str, Any]:
        """Pobiera parametry sieci LAN (adres IP routera, maska, status fizycznych portów linkList)."""
        try:
            return self.api_request("api/xqnetwork/lan_info")
        except Exception:
            return {}

    def get_lan_dhcp(self) -> Dict[str, Any]:
        """Pobiera parametry serwera DHCP LAN (zakresy IP, czas dzierżawy, serwery DNS)."""
        try:
            return self.api_request("api/xqnetwork/lan_dhcp")
        except Exception:
            return {}

    def get_storage_info(self) -> Dict[str, Any]:
        """Pobiera parametry pamięci masowej USB, Samby i swapu pod kątem backupu."""
        res = {"devices": [], "samba": {}, "usb3": {}, "swap": {}}
        try:
            res["devices"] = self.api_request("api/misystem/get_storage_device_list").get("deviceList", [])
        except Exception:
            pass
        try:
            res["samba"] = self.api_request("api/misystem/get_samba_status")
        except Exception:
            pass
        try:
            res["usb3"] = self.api_request("api/misystem/get_usb_u3")
        except Exception:
            pass
        try:
            res["swap"] = self.api_request("api/misystem/get_swap_info")
        except Exception:
            pass
        return res

    # --- Przekierowanie Portów, DMZ i UPnP ---

    def _nat_namespaces(self) -> List[str]:
        """Zwraca uporzadkowana liste przestrzeni nazw NAT/DMZ:
        - Wi-Fi 7 (z init_info.features): najpierw xqsystem, fallback xqnetwork
        - Wi-Fi 6 (bez init_info.features, np. AX6000/AX3600/AX3200/AX3000): najpierw xqnetwork, fallback xqsystem
        """
        if self._nat_ns in ("xqsystem", "xqnetwork"):
            other = "xqnetwork" if self._nat_ns == "xqsystem" else "xqsystem"
            return [self._nat_ns, other]
        if self.has_features_dict():
            return ["xqsystem", "xqnetwork"]
        return ["xqnetwork", "xqsystem"]

    def _nat_request(self, action: str, method: str = "GET", data: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """Wywoluje endpoint NAT/DMZ z automatyczna detekcja przestrzeni xqsystem vs xqnetwork."""
        last_err: Optional[Exception] = None
        last_res: Optional[Dict[str, Any]] = None
        clean_act = action.lstrip("/")
        for ns in self._nat_namespaces():
            try:
                res = self.api_request(f"api/{ns}/{clean_act}", method=method, data=data)
                if isinstance(res, dict):
                    code = res.get("code")
                    if code == 0:
                        self._nat_ns = ns
                        return res
                    if code != 404:
                        return res
                    last_res = res
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                last_err = e
                continue
            except Exception:
                if method.upper() != "GET":
                    raise
                raise
        if last_res is not None:
            return last_res
        if last_err is not None:
            raise last_err
        return {"code": -1, "error": "NAT endpoint unavailable"}

    def _apply_nat_redirect(self) -> None:
        """Apply once; a timeout does not prove that the router did not act."""
        ns = self._nat_namespaces()[0]
        try:
            res = self.api_request(f"api/{ns}/redirect_apply", method="GET")
        except Exception as exc:
            raise RuntimeError("Router przyjął zmianę NAT, ale nie potwierdził jej aktywacji; sprawdź stan reguł przed ponowieniem") from exc
        if not isinstance(res, dict) or res.get("code") != 0:
            raise RuntimeError("Router przyjął zmianę NAT, ale nie potwierdził jej aktywacji; sprawdź stan reguł przed ponowieniem")

    def get_port_forward_single(self) -> Dict[str, Any]:
        """Pobiera listę przekierowań pojedynczych portów."""
        try:
            return self._nat_request("portforward?ftype=1")
        except Exception as e:
            return {"error": str(e), "list": []}

    def get_port_forward_range(self) -> Dict[str, Any]:
        """Pobiera listę przekierowań zakresów portów."""
        try:
            return self._nat_request("portforward?ftype=2")
        except Exception as e:
            return {"error": str(e), "list": []}

    def get_port_forward(self) -> Dict[str, Any]:
        """Pobiera kompletną strukturę NAT: pojedyncze porty, zakresy, DMZ i UPnP."""
        single = self.get_port_forward_single()
        range_pf = self.get_port_forward_range()
        dmz = self.get_dmz()
        upnp = self.get_upnp()
        if any(not isinstance(item, dict) or item.get("error") or item.get("code", 0) != 0 or not isinstance(item.get("list"), list) for item in (single, range_pf)):
            return {"code": -1, "error": "Nie udało się odczytać pełnej listy przekierowań"}
        return {
            "code": 0,
            "single": single.get("list", []) if isinstance(single, dict) else [],
            "range": range_pf.get("list", []) if isinstance(range_pf, dict) else [],
            "dmz": dmz if isinstance(dmz, dict) else {},
            "upnp": upnp if isinstance(upnp, dict) else {},
            "lanmask": single.get("lanmask", "255.255.255.0") if isinstance(single, dict) else "255.255.255.0",
        }

    def add_port_redirect(self, name: str, ip: str, sport: int, dport: int, proto: int = 1, force: int = 0) -> Dict[str, Any]:
        """Dodaje lub aktualizuje regułę przekierowania pojedynczego portu (proto: 1=TCP, 2=UDP, 3=ALL)."""
        data = {
            "name": name,
            "ip": ip,
            "sport": str(sport),
            "dport": str(dport),
            "proto": str(proto)
        }
        if force:
            data["force"] = "1"
        res = self._nat_request("add_redirect", method="POST", data=data)
        if res.get("code") == 0:
            self._apply_nat_redirect()
        return res

    def add_range_redirect(self, name: str, ip: str, fport: int, tport: int, proto: int = 1, force: int = 0) -> Dict[str, Any]:
        """Dodaje lub aktualizuje regułę przekierowania zakresu portów (fport=od, tport=do)."""
        data = {
            "name": name,
            "ip": ip,
            "fport": str(fport),
            "tport": str(tport),
            "proto": str(proto)
        }
        if force:
            data["force"] = "1"
        res = self._nat_request("add_range_redirect", method="POST", data=data)
        if res.get("code") == 0:
            self._apply_nat_redirect()
        return res

    def delete_redirect(self, port: int, proto: Optional[int] = None) -> Dict[str, Any]:
        """Usuwa regułę przekierowania portu lub zakresu."""
        data = {"port": str(port)}
        if proto is not None:
            data["proto"] = str(proto)
        res = self._nat_request("delete_redirect", method="POST", data=data)
        if res.get("code") == 0:
            self._apply_nat_redirect()
        return res

    def get_dmz(self) -> Dict[str, Any]:
        """Pobiera status strefy DMZ."""
        try:
            return self._nat_request("dmz")
        except Exception as e:
            return {"error": str(e)}

    def set_dmz(self, ip: str) -> Dict[str, Any]:
        """Włącza DMZ i ustawia docelowy adres IP."""
        return self._nat_request("set_dmz", method="POST", data={"ip": ip})

    def disable_dmz(self) -> Dict[str, Any]:
        """Wyłącza strefę DMZ."""
        res = self._nat_request("dmz_off")
        try:
            self._nat_request("dmz_reload")
        except Exception:
            pass
        return res

    def get_upnp(self) -> Dict[str, Any]:
        """Pobiera status UPnP i listę aktywnych reguł."""
        try:
            return self.api_request("api/xqsystem/upnp")
        except Exception as e:
            return {"error": str(e), "list": []}

    def set_upnp(self, switch_on: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) usługę UPnP."""
        return self.api_request(f"api/xqsystem/upnp_switch?switch={switch_on}")

    # --- QoS (Zarządzanie Pasmem) ---

    def get_qos_info(self) -> Dict[str, Any]:
        """Pobiera konfigurację QoS, pasmo łącza i limity per urządzenie."""
        try:
            return self.api_request("api/misystem/qos_info")
        except Exception as e:
            return {"error": str(e)}

    def set_qos_switch(self, on: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) usługę QoS."""
        return self.api_request(f"api/misystem/qos_switch?on={on}")

    def set_qos_mode(self, mode: int) -> Dict[str, Any]:
        """Ustawia tryb QoS: 0=Automatyczny, 1=Priorytet gier, 2=Przeglądanie stron, 3=Wideo."""
        return self.api_request(f"api/misystem/qos_mode?mode={mode}")

    def set_qos_band(self, upload: int, download: int) -> Dict[str, Any]:
        """Ustawia deklarowane pasmo łącza WAN (w Mbps) - oficjalny POST z manual=1."""
        return self.api_request(
            "api/misystem/set_band",
            method="POST",
            data={"upload": str(upload), "download": str(download), "manual": "1"},
        )

    def set_qos_limits(self, limits: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Ustawia limity prędkości QoS dla urządzeń (oficjalny POST api/misystem/qos_limits)."""
        return self.api_request(
            "api/misystem/qos_limits",
            method="POST",
            data={"data": json.dumps(limits)},
        )

    def set_qos_limit(self, mac: str, up: int, down: int) -> Dict[str, Any]:
        """Kompatybilny wrapper ustawiający limit prędkości dla jednego urządzenia (KB/s -> qos_limits)."""
        return self.set_qos_limits([{"mac": mac, "maxup": up, "maxdown": down}])

    # --- DDNS (Dynamiczny DNS) ---

    DDNS_PROVIDER_IDS = {
        "oray.com": 1, "oray": 1,
        "no-ip.com": 2, "no-ip": 2, "noip": 2,
        "3322.org": 3, "pubyun.com": 3, "pubyun": 3,
        "alidns.com": 4, "alidns": 4,
        "dnspod": 5, "dnspod.cn": 5,
        "huawei": 6, "huaweicloud": 6, "huaweicloud.com": 6,
        "baidu": 7, "baidu.com": 7,
        "cloudflare.com": 8, "cloudflare": 8,
        "dyndns.com": 9, "dyndns": 9,
    }

    DDNS_LEGACY_PROVIDER_IDS = {
        "no-ip.com": 1, "no-ip": 1, "noip": 1,
        "oray.com": 2, "oray": 2,
        "3322.org": 3, "pubyun.com": 3, "pubyun": 3,
        "dyndns.com": 4, "dyndns": 4,
    }

    def is_legacy_ddns(self) -> bool:
        """Starsze firmware Wi-Fi 6 (bez features) uzywa add_server/del_server/server_switch i ID 1..4."""
        if self._ddns_mode == "legacy":
            return True
        if self._ddns_mode == "modern":
            return False
        return not self.has_features_dict()

    def get_ddns(self) -> Dict[str, Any]:
        """Pobiera listę skonfigurowanych usług DDNS."""
        try:
            return self.api_request("api/xqnetwork/ddns")
        except Exception as e:
            return {"error": str(e), "list": []}

    def set_ddns_switch(self, service_id: int, on: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) daną usługę DDNS."""
        ep_order = (
            ["server_switch", "ddns_switch"]
            if self.is_legacy_ddns()
            else ["ddns_switch", "server_switch"]
        )
        last_err: Optional[Exception] = None
        for idx, ep in enumerate(ep_order):
            try:
                res = self.api_request(f"api/xqnetwork/{ep}?id={service_id}&on={on}")
                if isinstance(res, dict) and res.get("code") == 0:
                    self._ddns_mode = "legacy" if ep == "server_switch" else "modern"
                    return res
                if not isinstance(res, dict) or res.get("code") != 404 or idx == len(ep_order) - 1:
                    return res
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                last_err = e
        if last_err:
            raise last_err
        return {"code": -1}

    def reload_ddns(self, service_id: Optional[int] = None) -> Dict[str, Any]:
        """Wymusza natychmiastowe odświeżenie adresu IP dla aktywnych usług DDNS."""
        return self.api_request("api/xqnetwork/ddns_reload")

    def delete_ddns(self, service_id: int) -> Dict[str, Any]:
        """Usuwa usługę DDNS."""
        ep_order = (
            ["del_server", "ddns_del"]
            if self.is_legacy_ddns()
            else ["ddns_del", "del_server"]
        )
        last_err: Optional[Exception] = None
        for idx, ep in enumerate(ep_order):
            try:
                res = self.api_request(f"api/xqnetwork/{ep}?id={service_id}")
                if isinstance(res, dict) and res.get("code") == 0:
                    self._ddns_mode = "legacy" if ep == "del_server" else "modern"
                    return res
                if not isinstance(res, dict) or res.get("code") != 404 or idx == len(ep_order) - 1:
                    return res
            except urllib.error.HTTPError as e:
                if e.code != 404:
                    raise
                last_err = e
        if last_err:
            raise last_err
        return {"code": -1}

    def add_ddns(
        self,
        data: Optional[Dict[str, Any]] = None,
        *,
        service: Optional[str] = None,
        domain: Optional[str] = None,
        username: Optional[str] = None,
        password: Optional[str] = None,
        checkinterval: int = 10,
        forceinterval: int = 12,
        wanindex: int = 1,
        iptype: int = 0,
    ) -> Dict[str, Any]:
        """Dodaje nową usługę DDNS (Wi-Fi 7: ddns_add ID 1..9; Wi-Fi 6 legacy: add_server ID 1..4)."""
        src = dict(data) if isinstance(data, dict) else {}
        if service is not None:
            src["service"] = service
        if domain is not None:
            src["domain"] = domain
        if username is not None:
            src["username"] = username
        if password is not None:
            src["password"] = password

        prov_raw = str(src.get("service") or src.get("servicename") or src.get("id") or "no-ip.com").strip().lower()
        uname = str(src.get("username") or "").strip()

        def _build_modern_payload() -> Dict[str, str]:
            if prov_raw.isdigit():
                pid = int(prov_raw)
            else:
                if prov_raw not in self.DDNS_PROVIDER_IDS:
                    raise ValueError(f"Nieznany dostawca DDNS: {prov_raw}")
                pid = self.DDNS_PROVIDER_IDS[prov_raw]
            u_val = "Bearer" if (pid == 8 and not uname) else uname
            return {
                "id": str(pid),
                "username": u_val,
                "password": str(src.get("password") or ""),
                "domain": str(src.get("domain") or ""),
                "wanindex": str(src.get("wanindex", wanindex)),
                "iptype": str(src.get("iptype", iptype)),
                "checkinterval": str(src.get("checkinterval", checkinterval)),
                "forceinterval": str(src.get("forceinterval", forceinterval)),
                "enable": str(src.get("enable", 1)),
            }

        def _build_legacy_payload() -> Dict[str, str]:
            if prov_raw.isdigit():
                pid = int(prov_raw)
                if pid not in (1, 2, 3, 4):
                    raise ValueError(
                        "Starsze firmware Xiaomi (Wi-Fi 6) obsluguje tylko dostawcow DDNS: No-IP (1), Oray (2), PubYun/3322 (3), DynDNS (4)."
                    )
            else:
                if prov_raw not in self.DDNS_LEGACY_PROVIDER_IDS:
                    raise ValueError(
                        f"Dostawca '{prov_raw}' nie jest obslugiwany na tym firmware Wi-Fi 6 (dostepni: no-ip.com, dyndns.com, oray.com, pubyun.com / 3322.org)."
                    )
                pid = self.DDNS_LEGACY_PROVIDER_IDS[prov_raw]
            return {
                "id": str(pid),
                "username": uname,
                "password": str(src.get("password") or ""),
                "domain": str(src.get("domain") or ""),
                "checkinterval": str(src.get("checkinterval", checkinterval)),
                "forceinterval": str(src.get("forceinterval", forceinterval)),
                "enable": str(src.get("enable", 1)),
            }

        if self.is_legacy_ddns():
            payload_leg = _build_legacy_payload()
            qs = urllib.parse.urlencode(payload_leg)
            try:
                res = self.api_request(f"api/xqnetwork/add_server?{qs}", method="GET")
                if isinstance(res, dict) and res.get("code") == 0:
                    self._ddns_mode = "legacy"
                    return res
                return res
            except urllib.error.HTTPError as exc:
                if exc.code != 404:
                    raise
                # Numeric provider IDs differ between legacy and modern firmware.
                if prov_raw.isdigit():
                    raise ValueError("Nie można bezpiecznie przenieść liczbowego ID dostawcy DDNS między wariantami firmware") from exc
                res2 = self.api_request("api/xqnetwork/ddns_add", method="POST", data=_build_modern_payload())
                if isinstance(res2, dict) and res2.get("code") == 0:
                    self._ddns_mode = "modern"
                return res2
        else:
            payload_mod = _build_modern_payload()
            try:
                res = self.api_request("api/xqnetwork/ddns_add", method="POST", data=payload_mod)
                if isinstance(res, dict) and res.get("code") == 0:
                    self._ddns_mode = "modern"
                    return res
                return res
            except urllib.error.HTTPError as exc:
                if exc.code != 404:
                    raise
                if prov_raw.isdigit():
                    raise ValueError("Nie można bezpiecznie przenieść liczbowego ID dostawcy DDNS między wariantami firmware") from exc
                payload_leg = _build_legacy_payload()
                qs = urllib.parse.urlencode(payload_leg)
                res2 = self.api_request(f"api/xqnetwork/add_server?{qs}", method="GET")
                if isinstance(res2, dict) and res2.get("code") == 0:
                    self._ddns_mode = "legacy"
                return res2

    def edit_ddns(self, service_id: int, data: Dict[str, Any]) -> Dict[str, Any]:
        """Modyfikuje istniejącą usługę DDNS."""
        payload = dict(data)
        payload["id"] = str(service_id)
        if self.is_legacy_ddns():
            qs = urllib.parse.urlencode(payload)
            try:
                return self.api_request(f"api/xqnetwork/ddns_edit?{qs}", method="GET")
            except urllib.error.HTTPError as exc:
                if exc.code != 404:
                    raise
        return self.api_request("api/xqnetwork/ddns_edit", method="POST", data=payload)

    # --- VPN (Klient VPN i Smart VPN) ---

    def get_vpn_list(self) -> Dict[str, Any]:
        """Pobiera listę skonfigurowanych połączeń VPN klienta."""
        try:
            return self.api_request("api/xqsystem/vpn")
        except Exception as e:
            return {"error": str(e), "list": []}

    def get_vpn_status(self) -> Dict[str, Any]:
        """Pobiera bieżący stan połączenia VPN (0=połączony, 1=łączenie, 2=błąd, 3=rozłączony)."""
        try:
            return self.api_request("api/xqsystem/vpn_status")
        except Exception as e:
            return {"error": str(e)}

    def connect_vpn(self, vpn_id: Any) -> Dict[str, Any]:
        """Nawiązuje połączenie z profilem VPN (oficjalny xqsystem/vpn_switch?conn=1&id=...)."""
        q = urllib.parse.urlencode({"conn": "1", "id": str(vpn_id)})
        return self.api_request(f"api/xqsystem/vpn_switch?{q}")

    def disconnect_vpn(self, vpn_id: Optional[Any] = None) -> Dict[str, Any]:
        """Rozłącza aktywne połączenie VPN (oficjalny xqsystem/vpn_switch?conn=0)."""
        params = {"conn": "0"}
        if vpn_id is not None and str(vpn_id) != "":
            params["id"] = str(vpn_id)
        q = urllib.parse.urlencode(params)
        return self.api_request(f"api/xqsystem/vpn_switch?{q}")

    def set_vpn_auto(self, auto: int) -> Dict[str, Any]:
        """Ustawia automatyczne łączenie VPN po starcie routera (xqsystem/set_vpnauto)."""
        return self.api_request(f"api/xqsystem/set_vpnauto?auto={1 if int(auto) else 0}")

    def set_vpn(
        self,
        proto: str,
        server: str,
        username: str,
        password: str,
        auto: int = 0,
        vpn_id: Optional[Any] = None,
        oname: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Dodaje lub edytuje profil VPN (proto: pptp lub l2tp) zgodnie z oficjalnym LuCI (z polem oname)."""
        data = {
            "oname": (oname or server or "VPN").strip(),
            "proto": proto,
            "server": server,
            "username": username,
            "password": password,
        }
        if vpn_id is not None and str(vpn_id) != "":
            data["id"] = str(vpn_id)
        res = self.api_request("api/xqsystem/set_vpn", method="POST", data=data)
        if isinstance(res, dict) and res.get("code") == 0:
            try:
                self.set_vpn_auto(1 if auto else 0)
            except Exception:
                pass
        return res

    def delete_vpn(self, vpn_id: Any) -> Dict[str, Any]:
        """Usuwa profil VPN."""
        q = urllib.parse.urlencode({"id": str(vpn_id)})
        return self.api_request(f"api/xqsystem/del_vpn?{q}")

    def get_smartvpn_info(self) -> Dict[str, Any]:
        """Pobiera stan inteligentnego dzielenia tunelu VPN (Smart VPN)."""
        try:
            return self.api_request("api/misystem/smartvpn_info")
        except Exception as e:
            return {"error": str(e)}

    def set_smartvpn_switch(self, enable: int, mode: int = 1) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) dzielenie ruchu Smart VPN (mode: 1=usługi/domeny, 2=urządzenia MAC)."""
        return self.api_request(f"api/misystem/smartvpn_switch?enable={enable}&mode={mode}")

    # --- Funkcje Portów Fizycznych (Dual WAN, LAG, IPTV, Gaming Port) ---

    def get_ps_map(self) -> Dict[str, Any]:
        """Pobiera mapowanie fizycznych portów sieciowych routera (np. 4x 2.5G)."""
        try:
            return self.api_request("api/misystem/get_ps_map")
        except Exception as e:
            return {"error": str(e), "ports": []}

    def get_ps_service(self, service: str) -> Dict[str, Any]:
        """Pobiera stan konkretnej usługi przypisanej do portów fizycznych (multiwan, lag, iptv, game)."""
        try:
            return self.api_request(f"api/misystem/get_ps_service?service={service}")
        except Exception as e:
            return {"error": str(e)}

    def set_ps_service(self, service: str, **kwargs) -> Dict[str, Any]:
        """Konfiguruje usługę portów fizycznych (multiwan, lag, iptv, game)."""
        data = {"service": service}
        for k, v in kwargs.items():
            if v is not None:
                data[k] = str(v)

        # Normalizacja parametrów pod specyfikację Xiaomi kernel/LuCI
        if service == "iptv":
            if "port" in kwargs and "ports" not in kwargs:
                data["ports"] = str(kwargs["port"])
                data.pop("port", None)
            if "profile" not in data:
                data["profile"] = "0"
            if "priority" not in data:
                data["priority"] = "-1"
            if "vid" not in data:
                data["vid"] = "-1"
        elif service == "game":
            if "port" in kwargs and "ports" not in kwargs:
                data["ports"] = str(kwargs["port"])
                data.pop("port", None)
        elif service == "lag":
            if "ports" in data and "," in data["ports"]:
                data["ports"] = data["ports"].replace(",", " ").strip()
            if "mode" not in data:
                data["mode"] = "2"

        return self.api_request("api/misystem/set_ps_service", method="POST", data=data, timeout=15)

    def get_router_name(self) -> Dict[str, Any]:
        """Pobiera nazwę i lokalizację routera."""
        try:
            return self.api_request("api/misystem/router_name")
        except Exception:
            return {}

    def set_router_name(self, name: str, locale: str = "") -> Dict[str, Any]:
        """Zmienia nazwę i opcjonalną lokalizację routera (misystem/set_router_name)."""
        params = {"name": name.strip()}
        if locale is not None:
            params["locale"] = str(locale).strip()
        q = urllib.parse.urlencode(params)
        return self.api_request(f"api/misystem/set_router_name?{q}", method="GET")

    def get_led_status(self) -> Dict[str, Any]:
        """Pobiera stan diody statusu LED."""
        try:
            return self.api_request("api/misystem/led")
        except Exception:
            return {}

    def get_all_led(self) -> Dict[str, Any]:
        """Pobiera zbiorczy stan wszystkich diod LED (misystem/allled)."""
        try:
            return self.api_request("api/misystem/allled")
        except Exception:
            return {}

    def set_all_led(self, state: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) wszystkie diody LED routera (POST on)."""
        return self.api_request("api/misystem/allled", method="POST", data={"on": str(1 if state else 0)})

    def get_eth_led(self) -> Dict[str, Any]:
        """Pobiera stan diod portów Ethernet (misystem/ethled)."""
        try:
            return self.api_request("api/misystem/ethled")
        except Exception:
            return {}

    def set_eth_led(self, state: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) diody portów Ethernet (POST on)."""
        return self.api_request("api/misystem/ethled", method="POST", data={"on": str(1 if state else 0)})

    def get_effect_light(self) -> Dict[str, Any]:
        """Pobiera stan podświetlenia ambient obudowy (misystem/effect_light)."""
        try:
            return self.api_request("api/misystem/effect_light")
        except Exception:
            return {}

    def set_effect_light(self, enabled: bool) -> Dict[str, Any]:
        """Włącza lub wyłącza podświetlenie ambient obudowy (POST func=on|off)."""
        return self.api_request("api/misystem/effect_light", method="POST", data={"func": "on" if enabled else "off"})

    def get_reboot_task(self) -> Dict[str, Any]:
        """Pobiera harmonogram ponownego uruchamiania (jeśli wspierany przez firmware)."""
        if str(self.get_feature("system", "task", "0")) == "0":
            return {}
        try:
            return self.api_request("api/xqsystem/reboot_task")
        except Exception:
            return {}

    def get_topo_graph(self) -> Dict[str, Any]:
        """Pobiera topologię sieci i węzły Mesh."""
        try:
            return self.api_request("api/misystem/topo_graph")
        except Exception:
            return {}

    # --- Metody sterowania i akcji ---

    def set_led(self, state: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) diodę statusu LED routera (oficjalny POST on=0|1)."""
        val = "1" if state else "0"
        return self.api_request("api/misystem/led", method="POST", data={"on": val})

    def reboot(self) -> Dict[str, Any]:
        """Wykonuje ponowne uruchomienie routera."""
        return self.api_request("api/xqsystem/reboot", method="GET")

    def factory_reset(self, format_data: int = 1) -> Dict[str, Any]:
        """Wykonuje przywrócenie do ustawień fabrycznych (wymaga potwierdzeń w UI!).
        Wysyła format=1 (lub 0) zgodnie z oficjalnym reset_window(format) w LuCI Xiaomi.
        """
        fmt = "1" if format_data else "0"
        return self.api_request(f"api/xqsystem/reset?format={fmt}", method="GET")

    def set_router_password(self, old_pwd: str, new_pwd: str) -> Dict[str, Any]:
        """Zmienia hasło administratora routera z użyciem natywnego szyfrowania AES-CBC."""
        if not self.connected or not self.stok:
            return {"code": -1, "error": "Brak aktywnego połączenia"}
        if not HAVE_CRYPTO:
            return {"code": -2, "error": "Brak biblioteki cryptography w środowisku Python"}
        if not self.init_info or self.init_info.get("code", 0) != 0 or str(self.init_info.get("newEncryptMode")) not in ("0", "1"):
            return {"code": -3, "error": "Nie można potwierdzić trybu zmiany hasła routera; operację wstrzymano"}

        nonce = self._build_nonce()
        old_pwd_val = self._hash_old_pwd(old_pwd, nonce)
        new_pwd_aes, new_pwd_256_aes = self._encrypt_new_pwds(old_pwd, new_pwd)

        data = {
            "nonce": nonce,
            "oldPwd": old_pwd_val,
            "newPwd": new_pwd_aes,
            "newPwd256": new_pwd_256_aes
        }
        return self.api_request("api/xqsystem/set_name_password", method="POST", data=data)

    def create_official_backup(self, keys: str = "mi_wifi_info,mi_network_info,mi_lan_info,mi_basic_info") -> Dict[str, Any]:
        """Zleca routerowi wygenerowanie oficjalnej binarnej kopii konfiguracji (.tar.gz) przez GET query."""
        q = urllib.parse.urlencode({"keys": keys})
        return self.api_request(f"api/misystem/c_backup?{q}", method="GET", timeout=20)

    def download_official_backup(self, filename_or_res: Any, output_path: str) -> bool:
        """Download only a router-provided backup path from the connected host."""
        if not self.stok or not filename_or_res:
            return False
        data = filename_or_res if isinstance(filename_or_res, dict) else {"file": filename_or_res}
        raw_url = str(data.get("url") or "").strip()
        filename = str(data.get("file") or "").strip()
        if raw_url:
            if raw_url.startswith("/"):
                url = urllib.parse.urljoin(f"http://{self.ip}/", raw_url)
            elif "://" not in raw_url:
                url = "http://" + raw_url
            else:
                url = raw_url
            parsed = urllib.parse.urlsplit(url)
            if parsed.scheme != "http" or parsed.netloc != self.ip or parsed.query or parsed.fragment:
                raise ValueError("Niepoprawny adres kopii routera")
            path = parsed.path
            if not re.fullmatch(r"/download/[A-Za-z0-9_-][A-Za-z0-9._-]*", path) or ".." in path:
                raise ValueError("Niepoprawna ścieżka kopii routera")
        else:
            if not re.fullmatch(r"[A-Za-z0-9_-][A-Za-z0-9._-]*", filename) or ".." in filename:
                raise ValueError("Niepoprawna nazwa kopii routera")
            path = f"/cgi-bin/luci/;stok={self.stok}/api/misystem/c_download/{filename}"
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, headers, newurl):
                return None
        req = urllib.request.Request(f"http://{self.ip}{path}", headers={"User-Agent": "MiWiFi-Manager/1.0"})
        with urllib.request.build_opener(NoRedirect).open(req, timeout=20) as r:
            data_bytes = r.read()
        with open(output_path, "wb") as f:
            f.write(data_bytes)
        return True

    def upload_official_backup(self, file_path: str) -> Dict[str, Any]:
        """Wysyła plik oficjalnej kopii Xiaomi (.tar.gz) na router (POST multipart api/misystem/c_upload, pole image)."""
        if not self.stok:
            raise RuntimeError("Brak aktywnego tokena autoryzacji (stok).")
        import os
        boundary = f"----XRMFormBoundary{int(time.time())}{random.randint(1000,9999)}"
        fname = os.path.basename(file_path)
        with open(file_path, "rb") as f:
            raw_bytes = f.read()
        body = (
            f"--{boundary}\r\n"
            f'Content-Disposition: form-data; name="image"; filename="{fname}"\r\n'
            f"Content-Type: application/gzip\r\n\r\n"
        ).encode("utf-8") + raw_bytes + f"\r\n--{boundary}--\r\n".encode("utf-8")

        url = f"http://{self.ip}/cgi-bin/luci/;stok={self.stok}/api/misystem/c_upload"
        req = urllib.request.Request(
            url,
            data=body,
            headers={
                "User-Agent": "MiWiFi-Manager/1.0",
                "Content-Type": f"multipart/form-data; boundary={boundary}",
                "Content-Length": str(len(body)),
            },
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read().decode("utf-8", errors="ignore"))

    def restore_official_backup(self, keys: str) -> Dict[str, Any]:
        """Przywraca wybrane sekcje z wcześniej wgranego archiwum Xiaomi (GET api/misystem/c_restore?keys=...)."""
        q = urllib.parse.urlencode({"keys": keys})
        return self.api_request(f"api/misystem/c_restore?{q}", method="GET", timeout=30)

    def restore_selective_snapshot(self, snapshot_data: Dict[str, Any], sections: Dict[str, bool]) -> Dict[str, Any]:
        """
        Selektywnie przywraca wybrane sekcje konfiguracji z kopii JSON w bezpiecznej kolejności
        (usługi i reguły najpierw, WAN / Wi-Fi / LAN IP na końcu):
        - router_name, sys_time, led_nfc, mac_bind, port_forward, dmz_upnp,
          ps_services, qos, ddns, vpn, lan_dhcp, wan, wifi, lan_ip.
        """
        results = {"success": [], "errors": []}

        # 1. Nazwa i lokalizacja routera
        if sections.get("router_name"):
            rn = snapshot_data.get("router_name", {})
            init = snapshot_data.get("init_info", {})
            r_name = (rn.get("name") if isinstance(rn, dict) else None) or (init.get("routername") if isinstance(init, dict) else None)
            r_loc = (rn.get("locale") if isinstance(rn, dict) else "") or ""
            if r_name:
                try:
                    res = self.set_router_name(str(r_name), str(r_loc))
                    if res.get("code") == 0:
                        results["success"].append(f"Nazwa routera: {r_name}")
                    else:
                        results["errors"].append(f"Nazwa routera: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"Nazwa routera: {e}")

        # 2. Strefa czasowa
        if sections.get("sys_time"):
            st = snapshot_data.get("sys_time", {}).get("time", {}) if isinstance(snapshot_data.get("sys_time"), dict) else {}
            tz_str = st.get("timezone")
            tz_idx = st.get("index")
            if tz_str:
                try:
                    res = self.set_sys_time(timezone_str=str(tz_str), tz_index=str(tz_idx) if tz_idx else None)
                    if res.get("code") == 0:
                        results["success"].append(f"Strefa czasowa: {tz_str}")
                    else:
                        results["errors"].append(f"Strefa czasowa: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"Strefa czasowa: {e}")

        # 3. Diody LED i NFC
        if sections.get("led_nfc"):
            led_ok = []
            led_d = snapshot_data.get("led_status", {})
            if isinstance(led_d, dict) and "status" in led_d:
                try:
                    r = self.set_led(int(led_d["status"]))
                    if r.get("code") == 0:
                        led_ok.append("LED status")
                except Exception as e:
                    results["errors"].append(f"LED status: {e}")
            eth_d = snapshot_data.get("eth_led", {})
            if isinstance(eth_d, dict) and "status" in eth_d:
                try:
                    r = self.set_eth_led(int(eth_d["status"]))
                    if r.get("code") == 0:
                        led_ok.append("LED Ethernet")
                except Exception:
                    pass
            eff_d = snapshot_data.get("effect_light", {})
            if isinstance(eff_d, dict) and "status" in eff_d:
                try:
                    r = self.set_effect_light(int(eff_d["status"]) == 1)
                    if r.get("code") == 0:
                        led_ok.append("LED Ambient")
                except Exception:
                    pass
            nfc_d = snapshot_data.get("nfc", {})
            if isinstance(nfc_d, dict) and str(self.get_feature("apps", "nfc", "0")) == "1":
                nfc_val = nfc_d.get("nfc_enable", nfc_d.get("status"))
                if nfc_val is not None:
                    try:
                        r = self.set_nfc_status(int(nfc_val) == 1)
                        if r.get("code") == 0:
                            led_ok.append("NFC")
                    except Exception as e:
                        results["errors"].append(f"NFC: {e}")
            if led_ok:
                results["success"].append(f"LED / NFC: {', '.join(led_ok)}")

        # 4. Rezerwacje DHCP (mac_bind)
        if sections.get("mac_bind"):
            bind_list = snapshot_data.get("mac_bind", {}).get("list", [])
            restored_count = 0
            for b in bind_list:
                mac = b.get("mac")
                ip = b.get("ip")
                name = b.get("name") or "Host"
                if mac and ip:
                    try:
                        res = self.add_mac_bind(mac=mac, ip=ip, name=name)
                        if res.get("code") == 0:
                            restored_count += 1
                        else:
                            results["errors"].append(f"Rezerwacja {name} ({ip}): kod {res.get('code')}")
                    except Exception as e:
                        results["errors"].append(f"Rezerwacja {name} ({ip}): {e}")
            results["success"].append(f"Rezerwacje DHCP: {restored_count} z {len(bind_list)}")

        # 5. Przekierowania portów i zakresów (port_forward)
        if sections.get("port_forward"):
            pf_data = snapshot_data.get("port_forward", {})
            single_list = pf_data.get("single", [])
            range_list = pf_data.get("range", [])
            restored_single = 0
            restored_range = 0

            for r in single_list:
                name = r.get("name") or "Reguła"
                ip = r.get("destip")
                sport = r.get("srcport")
                dport = r.get("destport")
                proto = int(r.get("proto", 1))
                if ip and sport and dport:
                    try:
                        res = self.add_port_redirect(name=name, ip=ip, sport=int(sport), dport=int(dport), proto=proto, force=1)
                        if res.get("code") == 0:
                            restored_single += 1
                        else:
                            results["errors"].append(f"Port {name} ({sport}): kod {res.get('code')}")
                    except Exception as e:
                        results["errors"].append(f"Port {name} ({sport}): {e}")

            for r in range_list:
                name = r.get("name") or "Zakres"
                ip = r.get("destip")
                proto = int(r.get("proto", 1))
                src_obj = r.get("srcport", {})
                fport = src_obj.get("f") if isinstance(src_obj, dict) else src_obj
                tport = src_obj.get("t") if isinstance(src_obj, dict) else src_obj
                if ip and fport and tport:
                    try:
                        res = self.add_range_redirect(name=name, ip=ip, fport=int(fport), tport=int(tport), proto=proto, force=1)
                        if res.get("code") == 0:
                            restored_range += 1
                        else:
                            results["errors"].append(f"Zakres {name} ({fport}-{tport}): kod {res.get('code')}")
                    except Exception as e:
                        results["errors"].append(f"Zakres {name} ({fport}-{tport}): {e}")

            results["success"].append(f"Przekierowania portów: {restored_single} pojedynczych, {restored_range} zakresów")

        # 6. DMZ i UPnP
        if sections.get("dmz_upnp"):
            pf_data = snapshot_data.get("port_forward", {})
            dmz_d = snapshot_data.get("dmz") or pf_data.get("dmz") or {}
            upnp_d = snapshot_data.get("upnp") or pf_data.get("upnp") or {}
            if isinstance(dmz_d, dict) and "status" in dmz_d:
                try:
                    if int(dmz_d.get("status", 0)) == 1 and (dmz_d.get("ip") or dmz_d.get("lanip")):
                        r = self.set_dmz(str(dmz_d.get("ip") or dmz_d.get("lanip")))
                        if r.get("code") == 0:
                            results["success"].append(f"DMZ: włączone ({dmz_d.get('ip') or dmz_d.get('lanip')})")
                        else:
                            results["errors"].append(f"DMZ: kod {r.get('code')} (uwaga: kolizja z przekierowaniami portów)")
                    else:
                        r = self.disable_dmz()
                        if r.get("code") == 0:
                            results["success"].append("DMZ: wyłączone")
                except Exception as e:
                    results["errors"].append(f"DMZ: {e}")
            if isinstance(upnp_d, dict) and "status" in upnp_d:
                try:
                    r = self.set_upnp(int(upnp_d.get("status", 0)))
                    if r.get("code") == 0:
                        results["success"].append(f"UPnP: {'włączone' if int(upnp_d.get('status', 0)) == 1 else 'wyłączone'}")
                    else:
                        results["errors"].append(f"UPnP: kod {r.get('code')}")
                except Exception as e:
                    results["errors"].append(f"UPnP: {e}")

        # 7. Usługi portów fizycznych (ps_services)
        if sections.get("ps_services"):
            services = snapshot_data.get("ps_services", {})
            for svc_name in ["multiwan", "lag", "iptv", "game"]:
                svc_data = services.get(svc_name, {}).get(svc_name, {})
                if isinstance(svc_data, dict) and "enable" in svc_data:
                    try:
                        payload: Dict[str, Any] = {"enable": svc_data["enable"]}
                        if svc_name == "multiwan":
                            pmap = svc_data.get("port_map", []) or []
                            for pm in pmap:
                                if pm.get("name") == "WAN2":
                                    payload["port"] = pm.get("port", "")
                            payload["mode"] = svc_data.get("policy", {}).get("mode", 0)
                        elif svc_name == "lag":
                            payload["ports"] = svc_data.get("ports", "")
                            payload["mode"] = svc_data.get("mode", 2)
                        elif svc_name == "iptv":
                            payload["ports"] = svc_data.get("ports", "")
                            payload["vid"] = svc_data.get("vid", -1)
                            payload["profile"] = svc_data.get("profile", 0)
                            payload["priority"] = svc_data.get("priority", -1)
                        elif svc_name == "game":
                            payload["ports"] = svc_data.get("ports", "")
                        res = self.set_ps_service(svc_name, **payload)
                        if res.get("code") == 0:
                            results["success"].append(f"Usługa portów: {svc_name}")
                        else:
                            results["errors"].append(f"Usługa {svc_name}: kod {res.get('code')}")
                    except Exception as e:
                        results["errors"].append(f"Usługa {svc_name}: {e}")

        # 8. QoS
        if sections.get("qos"):
            qos_data = snapshot_data.get("qos", {})
            st = qos_data.get("status", {})
            band = qos_data.get("band", {})
            try:
                if "on" in st:
                    self.set_qos_switch(int(st["on"]))
                if "mode" in st:
                    self.set_qos_mode(int(st["mode"]))
                if "upload" in band and "download" in band and float(band["upload"]) > 0 and float(band["download"]) > 0:
                    self.set_qos_band(int(float(band["upload"])), int(float(band["download"])))
                results["success"].append("Konfiguracja Inteligentnego QoS")
            except Exception as e:
                results["errors"].append(f"QoS: {e}")

        # 9. DDNS
        if sections.get("ddns"):
            ddns_list = snapshot_data.get("ddns", {}).get("list", []) if isinstance(snapshot_data.get("ddns"), dict) else []
            ok_cnt = 0
            for item in ddns_list:
                if not isinstance(item, dict) or not item.get("domain"):
                    continue
                try:
                    restore_item = dict(item)
                    provider = str(restore_item.get("service") or restore_item.get("servicename") or "").strip()
                    if not provider or provider.isdigit():
                        raise ValueError("Nieznany dostawca DDNS w kopii; identyfikator wpisu nie potwierdza dostawcy")
                    enabled = restore_item.get("enabled", restore_item.get("on", restore_item.get("enable")))
                    if str(enabled) not in ("0", "1"):
                        raise ValueError("Nieznany stan usługi DDNS w kopii")
                    restore_item["enable"] = str(enabled)
                    if not restore_item.get("password") or (not restore_item.get("username") and provider.lower() not in ("cloudflare", "cloudflare.com")):
                        raise ValueError("Brak danych logowania DDNS w kopii")
                    res = self.add_ddns(restore_item)
                    if res.get("code") == 0:
                        ok_cnt += 1
                    else:
                        results["errors"].append(f"DDNS {item.get('domain')}: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"DDNS {item.get('domain')}: {e}")
            results["success"].append(f"Usługi DDNS: {ok_cnt} z {len(ddns_list)}")

        # 10. VPN i Smart VPN
        if sections.get("vpn"):
            vpn_list = snapshot_data.get("vpn", {}).get("list", []) if isinstance(snapshot_data.get("vpn"), dict) else []
            ok_cnt = 0
            for v in vpn_list:
                if not isinstance(v, dict) or not v.get("server"):
                    continue
                try:
                    res = self.set_vpn(
                        proto=str(v.get("proto") or "pptp"),
                        server=str(v.get("server")),
                        username=str(v.get("username") or ""),
                        password=str(v.get("password") or ""),
                        auto=int(v.get("auto", 0) or 0),
                        oname=str(v.get("oname") or v.get("server")),
                    )
                    if res.get("code") == 0:
                        ok_cnt += 1
                    else:
                        results["errors"].append(f"VPN {v.get('server')}: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"VPN {v.get('server')}: {e}")
            svpn = snapshot_data.get("smartvpn", {})
            sv_info = svpn.get("info", svpn) if isinstance(svpn, dict) else {}
            if isinstance(sv_info, dict) and ("switch" in sv_info or "enable" in sv_info):
                try:
                    en = int(sv_info.get("switch", sv_info.get("enable", 0)) or 0)
                    md = int(sv_info.get("mode", 1) or 1)
                    self.set_smartvpn_switch(enable=en, mode=md)
                except Exception:
                    pass
            results["success"].append(f"Profile VPN: {ok_cnt} z {len(vpn_list)}")

        # 11. Serwer DHCP LAN (pula, dzierżawa, lokalne DNS)
        if sections.get("lan_dhcp"):
            dhcp_info = snapshot_data.get("lan_dhcp", {}).get("info", {}) if isinstance(snapshot_data.get("lan_dhcp"), dict) else {}
            if isinstance(dhcp_info, dict) and "start" in dhcp_info and "limit" in dhcp_info:
                try:
                    res = self.set_lan_dhcp(
                        start=int(dhcp_info["start"]),
                        limit=int(dhcp_info["limit"]),
                        leasetime=str(dhcp_info.get("leasetime") or "720m"),
                        dns1=str(dhcp_info.get("dns1") or ""),
                        dns2=str(dhcp_info.get("dns2") or ""),
                    )
                    if res.get("code") == 0:
                        results["success"].append("Ustawienia serwera DHCP LAN")
                    else:
                        results["errors"].append(f"DHCP LAN: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"DHCP LAN: {e}")

        # 12. Łącze WAN (PPPoE / DHCP / Static, MTU, DNS, klon MAC)
        if sections.get("wan"):
            wan_root = snapshot_data.get("wan_info", {})
            wan_d = wan_root.get("info", wan_root) if isinstance(wan_root, dict) else {}
            det = wan_d.get("details", {}) if isinstance(wan_d, dict) else {}
            w_type = str(det.get("wanType") or "").lower()
            if w_type in ("pppoe", "dhcp", "static"):
                try:
                    kw: Dict[str, Any] = {}
                    mtu_val = det.get("mtu") or wan_d.get("mtu")
                    if mtu_val:
                        kw["mtu"] = str(mtu_val)
                    dns_raw = wan_d.get("dnsServer") or det.get("dns") or []
                    if isinstance(dns_raw, list) and dns_raw and str(det.get("peerdns", "1")) == "0":
                        kw["peerdns"] = "0"
                        kw["dns1"] = str(dns_raw[0])
                        if len(dns_raw) > 1:
                            kw["dns2"] = str(dns_raw[1])
                    else:
                        kw["peerdns"] = "1"
                    if w_type == "pppoe":
                        kw["pppoeName"] = str(det.get("username") or "")
                        kw["pppoePwd"] = str(det.get("password") or "")
                    elif w_type == "static":
                        ipv4 = wan_d.get("ipv4", [{}])
                        kw["staticIp"] = str((ipv4[0].get("ip") if isinstance(ipv4, list) and ipv4 else "") or det.get("ip") or "")
                        kw["staticMask"] = str((ipv4[0].get("mask") if isinstance(ipv4, list) and ipv4 else "") or det.get("netmask") or "")
                        kw["staticGateway"] = str(wan_d.get("gateWay") or det.get("gateway") or "")
                    res = self.set_wan(w_type, **kw)
                    if res.get("code") == 0:
                        results["success"].append(f"Ustawienia WAN ({w_type.upper()})")
                    else:
                        results["errors"].append(f"WAN: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"WAN: {e}")

        # 13. Wi-Fi (2.4G, 5G, opcjonalnie 5G-2 Tri-Band + opcje zaawansowane i MLO)
        if sections.get("wifi"):
            wifi_info = snapshot_data.get("wifi_detail", {}).get("info", [])
            bsd = snapshot_data.get("wifi_detail", {}).get("bsd", 0)
            if len(wifi_info) >= 2:
                def _wpack(w: Dict[str, Any]) -> Dict[str, Any]:
                    return {
                        "ssid": w.get("ssid", ""),
                        "pwd": w.get("password", ""),
                        "encryption": w.get("encryption", "psk2+ccmp"),
                        "channel": int(w.get("channel", 0) or 0),
                        "bandwidth": int(w.get("bandwidth", 0) or 0),
                        "txpwr": w.get("txpwr", "max"),
                        "hidden": int(w.get("hidden", 0) or 0),
                        "on": int(w.get("status", 1) if w.get("status") is not None else 1),
                    }
                w3 = _wpack(wifi_info[2]) if len(wifi_info) >= 3 and int(wifi_info[2].get("wifiIndex", 0) or 0) == 3 else None
                try:
                    res = self.set_all_wifi(bsd=int(bsd), wifi1=_wpack(wifi_info[0]), wifi2=_wpack(wifi_info[1]), wifi3=w3)
                    if res.get("code") == 0:
                        results["success"].append("Konfiguracja Wi-Fi (2.4G / 5G" + (" / 5G-2)" if w3 else ")"))
                    else:
                        results["errors"].append(f"Wi-Fi: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"Wi-Fi: {e}")

                # Opcje zaawansowane Wi-Fi (TWT, MLO, Mi Connect, Roaming)
                try:
                    twt_d = snapshot_data.get("twt", {})
                    if isinstance(twt_d, dict) and "status" in twt_d:
                        self.set_twt(int(twt_d["status"]))
                except Exception:
                    pass
                try:
                    mlo_d = snapshot_data.get("mlo", {})
                    if isinstance(mlo_d, dict) and "mlo_enable" in mlo_d and str(self.get_feature("wifi", "mlo", "0")) == "1":
                        self.set_mlo(int(mlo_d["mlo_enable"]))
                except Exception:
                    pass
                try:
                    miot_d = snapshot_data.get("miotrelay", {})
                    if isinstance(miot_d, dict) and ("enabled" in miot_d or "switch" in miot_d):
                        val = int(miot_d.get("enabled", miot_d.get("switch", 0)) or 0)
                        self.set_miotrelay_switch(val)
                except Exception:
                    pass
                try:
                    ai_d = snapshot_data.get("aimesh", {})
                    if isinstance(ai_d, dict) and "manual_roaming_setting" in ai_d:
                        m_set = int(ai_d.get("manual_roaming_setting", 0) or 0)
                        self.set_aimesh_config(
                            m_set,
                            ai_d.get("roam_rssi_threshold1"),
                            ai_d.get("roam_rssi_threshold2"),
                        )
                except Exception:
                    pass

        # 14. Adres IP bramy LAN (zawsze jako ostatni - restartuje router!)
        if sections.get("lan_ip"):
            lan_ipv4 = snapshot_data.get("lan_info", {}).get("info", {}).get("ipv4", []) if isinstance(snapshot_data.get("lan_info"), dict) else []
            if isinstance(lan_ipv4, list) and lan_ipv4 and lan_ipv4[0].get("ip"):
                try:
                    res = self.set_lan_ip(str(lan_ipv4[0]["ip"]), str(lan_ipv4[0].get("mask") or "255.255.255.0"))
                    if res.get("code") == 0:
                        results["success"].append(f"Adres IP bramy LAN: {lan_ipv4[0]['ip']} (router uruchamia się ponownie)")
                    else:
                        results["errors"].append(f"IP bramy LAN: kod {res.get('code')}")
                except Exception as e:
                    results["errors"].append(f"IP bramy LAN: {e}")

        return results

    def scan_wifi_channels(self, poll_timeout: int = 35) -> Dict[str, Any]:
        """Uruchamia prawdziwy skan zatloczenia pasm Wi-Fi (api/misystem/channel_scan_start)
        i odpytuje api/misystem/channel_scan_result do zakonczenia (status == 0).
        """
        start_res = self.api_request("api/misystem/channel_scan_start", method="GET", timeout=15)
        if not isinstance(start_res, dict) or start_res.get("code") != 0:
            raise RuntimeError(f"channel_scan_start failed: {start_res}")

        deadline = time.time() + poll_timeout
        time.sleep(2.0)
        last_res: Dict[str, Any] = {}
        while time.time() < deadline:
            res = self.api_request("api/misystem/channel_scan_result", method="GET", timeout=15)
            last_res = res if isinstance(res, dict) else {}
            if last_res.get("code") == 0 and last_res.get("status") == 0:
                return last_res
            time.sleep(2.0)
        return last_res

    def optimize_wifi(self) -> Dict[str, Any]:
        """Wywołuje skanowanie i optymalizację kanałów Wi-Fi przez router."""
        return self.scan_wifi_channels()

    # --- Konfiguracja WAN ---

    def set_wan(self, wan_type: str, **kwargs) -> Dict[str, Any]:
        """
        Konfiguruje parametry łącza WAN:
        - wan_type: 'pppoe', 'dhcp', 'static'
        - kwargs dla pppoe: pppoeName, pppoePwd, mtu (np. 1472), dns1, dns2, peerdns ('0' lub '1')
        - kwargs dla dhcp: mtu (1500), dns1, dns2, peerdns ('0' lub '1')
        - kwargs dla static: staticIp, staticMask, staticGateway, mtu, dns1, dns2
        """
        data = {"wanType": wan_type}
        for k, v in kwargs.items():
            if v is not None:
                data[k] = str(v)
        return self.api_request("api/xqnetwork/set_wan", method="POST", data=data)

    def clone_mac(self, mac: str) -> Dict[str, Any]:
        """Klonuje adres MAC na interfejsie WAN (lub przywraca domyślny przy mac='')."""
        return self.api_request("api/xqnetwork/mac_clone", method="POST", data={"mac": mac})

    def pppoe_restart(self) -> Dict[str, Any]:
        """Restartuje sesję PPPoE."""
        try:
            self.api_request("api/xqnetwork/pppoe_stop")
            time.sleep(1)
        except Exception:
            pass
        return self.api_request("api/xqnetwork/pppoe_start")

    # --- Konfiguracja LAN i DHCP ---

    def set_lan_ip(self, ip: str, mask: str = "255.255.255.0") -> Dict[str, Any]:
        """Zmienia adres IP i maskę podsieci routera LAN."""
        return self.api_request("api/xqnetwork/set_lan_ip", method="POST", data={"ip": ip, "mask": mask})

    def set_lan_dhcp(self, start: int = 5, limit: Optional[int] = None, end: Optional[int] = None, leasetime: str = "720m", dns1: str = "", dns2: str = "") -> Dict[str, Any]:
        """
        Konfiguruje serwer DHCP LAN.
        Wysyła komplet parametrów wymaganych przez router Xiaomi BE7000:
        start, end, limit, leasetime (np. 120m), leasetimeNum, leasetimeUnit, ignore='0'.
        """
        start_val = int(start)
        if end is not None:
            end_val = int(end)
            limit_val = end_val - start_val + 1
        elif limit is not None:
            limit_val = int(limit)
            end_val = start_val + limit_val - 1
        else:
            end_val = 254
            limit_val = end_val - start_val + 1

        # Ograniczenia puli IP w OpenWrt/Xiaomi (zakres 2..254)
        start_val = max(2, min(start_val, 254))
        end_val = max(start_val, min(end_val, 254))
        limit_val = end_val - start_val + 1

        # Bezpieczne parsowanie leasetime (np. '120', '120m', '2h', '1d')
        lease_str = str(leasetime).strip()
        m = re.match(r"^(\d+)\s*([mhsd]?)$", lease_str, re.IGNORECASE)
        if m:
            lease_num = int(m.group(1))
            unit_raw = m.group(2).lower() if m.group(2) else "m"
            if unit_raw == "d":
                lease_num = lease_num * 24
                unit = "h"
            elif unit_raw == "s":
                lease_num = max(2, lease_num // 60)
                unit = "m"
            elif unit_raw in ("h", "m"):
                unit = unit_raw
            else:
                unit = "m"
        else:
            lease_num = 720
            unit = "m"

        # Walidacja limitów firmware Xiaomi:
        # unit == 'h' -> 1..48 godzin
        # unit == 'm' -> 2..2880 minut (od 2 min do 48h)
        if unit == "h":
            if lease_num < 1:
                lease_num = 1
            elif lease_num > 48:
                lease_num = 48
        else:
            if lease_num < 2:
                lease_num = 2
            elif lease_num > 2880:
                lease_num = 2880

        full_lease = f"{lease_num}{unit}"

        data = {
            "start": str(start_val),
            "end": str(end_val),
            "limit": str(limit_val),
            "leasetime": full_lease,
            "leasetimeNum": str(lease_num),
            "leasetimeUnit": unit,
            "ignore": "0"
        }
        if dns1:
            data["dns1"] = dns1
        if dns2:
            data["dns2"] = dns2
        return self.api_request("api/xqnetwork/set_lan_dhcp", method="POST", data=data, timeout=25)

    def add_mac_bind(self, mac: str, ip: str, name: str) -> Dict[str, Any]:
        """Dodaje rezerwację stałego adresu IP dla zadanego adresu MAC (DHCP Static Binding)."""
        data_json = json.dumps([{"ip": ip, "mac": mac, "name": name}])
        return self.api_request("api/xqnetwork/mac_bind", method="POST", data={"data": data_json})

    def remove_mac_bind(self, mac: str) -> Dict[str, Any]:
        """Usuwa rezerwację stałego adresu IP (DHCP Static Binding)."""
        return self.api_request("api/xqnetwork/mac_unbind", method="POST", data={"mac": mac})

    # --- Kontrola dostępu urządzeń ---

    def set_device_wan_access(self, mac: str, allow: bool) -> Dict[str, Any]:
        """Włącza (allow=True) lub blokuje (allow=False) dostęp do Internetu dla danego urządzenia po MAC."""
        wan_flag = "1" if allow else "0"
        return self.api_request("api/xqsystem/set_mac_filter", method="POST", data={"mac": mac, "wan": wan_flag})

    # --- Konfiguracja Wi-Fi ---

    def set_wifi(self, wifi_idx: int, ssid: str, password: str, encryption: str = "psk2", hidden: int = 0, txpwr: str = "max", on: int = 1, channel: int = 0, bandwidth: int = 0) -> Dict[str, Any]:
        """
        Zmienia parametry pojedynczego pasma Wi-Fi:
        - wifi_idx: 1 (2.4 GHz) lub 2 (5 GHz)
        - encryption: 'none', 'psk2' (WPA2 Personal), 'ccmp' (WPA3 Personal), 'psk2+ccmp' (WPA2/WPA3 Personal Mixed), 'mixed-psk' (WPA/WPA2 Mixed)
        - hidden: 0 (widoczne) lub 1 (ukryte)
        - txpwr: 'max' (wzmocniona), 'mid' (standardowa), 'min' (niska)
        - on: 1 (włączone) lub 0 (wyłączone)
        - channel: 0 (Auto) lub konkretny kanał
        - bandwidth: 0 (Auto) lub 20, 40, 80, 160
        """
        data = {
            "wifiIndex": str(wifi_idx),
            "ssid": ssid,
            "pwd": password,
            "encryption": encryption,
            "hidden": str(hidden),
            "txpwr": txpwr,
            "on": str(on),
            "channel": str(channel),
            "bandwidth": str(bandwidth)
        }
        return self.api_request("api/xqnetwork/set_wifi", method="POST", data=data)

    def set_all_wifi(self, bsd: int, wifi1: Dict[str, Any], wifi2: Dict[str, Any], wifi3: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Konfiguruje pasma Wi-Fi (2.4G, 5G, opcjonalnie 5G-2 Tri-Band dla BE7000) oraz Smart Connect (BSD):
        - bsd: 1 (Smart Connect włączony - wspólne SSID), 0 (pasma rozdzielone)
        - wifi1: parametry pasma 2.4 GHz
        - wifi2: parametry pasma 5 GHz (lub 5G-1)
        - wifi3: opcjonalne parametry 3. radia 5G-2 (gdy router pracuje w trybie split5g)
        """
        c1 = str(wifi1.get("channel", 0))
        b1 = str(wifi1.get("bandwidth", 0))
        t1 = wifi1.get("txpwr", "max")
        c2 = str(wifi2.get("channel", 0))
        b2 = str(wifi2.get("bandwidth", 0))
        t2 = wifi2.get("txpwr", "max")

        data = {
            "bsd": str(bsd),
            # Pola konwencjonalne (kompatybilne z AX3600 i nowszymi)
            "on1": str(wifi1.get("on", 1)),
            "ssid1": wifi1.get("ssid", ""),
            "pwd1": wifi1.get("pwd", wifi1.get("password", "")),
            "encryption1": wifi1.get("encryption", "psk2+ccmp"),
            "channel1": c1,
            "bandwidth1": b1,
            "hidden1": str(wifi1.get("hidden", 0)),
            "txpwr1": t1,
            "on2": str(wifi2.get("on", 1)),
            "ssid2": wifi2.get("ssid", ""),
            "pwd2": wifi2.get("pwd", wifi2.get("password", "")),
            "encryption2": wifi2.get("encryption", "psk2+ccmp"),
            "channel2": c2,
            "bandwidth2": b2,
            "hidden2": str(wifi2.get("hidden", 0)),
            "txpwr2": t2,
            # Pola LuCI dla nowszych modeli (BE7000 / BE6500)
            "channel": c1,
            "bandwidth": b1,
            "txpwr": t1,
            "channel50": c2,
            "bandwidth50": b2,
            "txpwr50": t2,
            "isDFS": "0"
        }
        if isinstance(wifi3, dict):
            data.update({
                "on3": str(wifi3.get("on", 1)),
                "ssid3": wifi3.get("ssid", ""),
                "pwd3": wifi3.get("pwd", wifi3.get("password", "")),
                "encryption3": wifi3.get("encryption", "psk2+ccmp"),
                "channel3": str(wifi3.get("channel", 0)),
                "bandwidth3": str(wifi3.get("bandwidth", 0)),
                "hidden3": str(wifi3.get("hidden", 0)),
                "txpwr3": wifi3.get("txpwr", "max"),
            })
        return self.api_request("api/xqnetwork/set_all_wifi", method="POST", data=data, timeout=40)

    # --- Zaawansowane opcje Wi-Fi ---

    def set_wifi_ax(self, ax: int) -> Dict[str, Any]:
        """
        Przełącza tryb Wi-Fi 6 (802.11ax) / Wi-Fi 5 kompatybilności:
        - ax: 1 = Wi-Fi 6 włączone (tryb zgodności Wi-Fi 5 wyłączony)
        - ax: 0 = Tryb zgodności Wi-Fi 5 włączony (wyłącza Wi-Fi 6 / OFDMA / TWT)
        """
        return self.api_request("api/xqnetwork/set_wifi_ax", method="POST", data={"ax": str(ax), "isDFS": "0"})

    def get_mlo(self) -> Dict[str, Any]:
        """Pobiera stan Wi-Fi 7 MLO (xqnetwork/get_hostap_mlo -> mlo_enable)."""
        if str(self.get_feature("wifi", "mlo", "0")) != "1":
            return {}
        try:
            return self.api_request("api/xqnetwork/get_hostap_mlo")
        except Exception as e:
            return {"error": str(e)}

    def set_mlo(self, enable: int) -> Dict[str, Any]:
        """Włącza (1) lub wyłącza (0) Wi-Fi 7 MLO (POST xqnetwork/set_hostap_mlo)."""
        return self.api_request("api/xqnetwork/set_hostap_mlo", method="POST", data={"mlo_enable": str(1 if enable else 0)})

    def set_wifi_split(self, split: int) -> Dict[str, Any]:
        """Przełącza tryb Dual-Band (0) / Tri-Band 5G-1 + 5G-2 (1) na BE7000 (POST xqsystem/set_wifi_split)."""
        return self.api_request("api/xqsystem/set_wifi_split", method="POST", data={"wifi_split": str(1 if split else 0)}, timeout=40)

    def get_twt(self) -> Dict[str, Any]:
        """Pobiera stan trybu oszczędzania energii TWT (Target Wake Time)."""
        return self.api_request("api/xqnetwork/get_twt")

    def set_twt(self, status: int) -> Dict[str, Any]:
        """Ustawia tryb oszczędzania energii TWT: 1 = włączony, 0 = wyłączony (oficjalny POST on=0|1)."""
        return self.api_request("api/xqnetwork/set_twt", method="POST", data={"on": str(1 if status else 0)})

    def set_wifi_txbf(self, txbf: int) -> Dict[str, Any]:
        """Ustawia MU-MIMO / Beamforming: 1 = włączony, 0 = wyłączony."""
        return self.api_request("api/xqnetwork/set_wifi_txbf", method="POST", data={"txbf": str(txbf), "isDFS": "0"})

    def get_miotrelay_switch(self) -> Dict[str, Any]:
        """Pobiera stan usługi szybkiego parowania Xiaomi (Changkuailian / Miot Relay -> rsp.enabled)."""
        return self.api_request("api/xqnetwork/get_miotrelay_switch")

    def set_miotrelay_switch(self, switch_on: int) -> Dict[str, Any]:
        """Ustawia szybkie parowanie Xiaomi (Changkuailian): 1 = włączone, 0 = wyłączone (oficjalny POST on=0|1)."""
        return self.api_request("api/xqnetwork/miotrelay_switch", method="POST", data={"on": str(1 if switch_on else 0)})

    def get_wifi_silence(self) -> Dict[str, Any]:
        """Pobiera stan trybu cichego Wi-Fi (rsp.on; tylko jeśli wspierany przez firmware)."""
        if str(self.get_feature("wifi", "silence_switch", "0")) != "1":
            return {}
        return self.api_request("api/xqnetwork/get_wifi_silence")

    def set_wifi_silence(self, status: int) -> Dict[str, Any]:
        """Ustawia tryb cichy: 1 = wyłącza całe Wi-Fi do restartu routera, 0 = normalny stan (oficjalny POST on=0|1)."""
        return self.api_request("api/xqnetwork/set_wifi_silence", method="POST", data={"on": str(1 if status else 0)})

    def get_aimesh_config(self) -> Dict[str, Any]:
        """Pobiera parametry roamingu Mesh i progi sygnału RSSI."""
        return self.api_request("api/xqnetwork/get_aimesh_config")

    def set_aimesh_config(self, manual_setting: int, threshold_2g: Optional[int] = None, threshold_5g: Optional[int] = None) -> Dict[str, Any]:
        """
        Ustawia parametry roamingu Mesh:
        - manual_setting: 0 = wyłączone (automatyczne), 1 = włączone ręczne progi
        - threshold_2g: próg roamingu RSSI dla 2.4 GHz (np. -65 dBm)
        - threshold_5g: próg roamingu RSSI dla 5 GHz (np. -70 dBm)
        """
        data = {"manual_roaming_setting": str(manual_setting)}
        if threshold_2g is not None:
            data["roam_rssi_thr_2g"] = str(threshold_2g)
            data["roam_rssi_threshold1"] = str(threshold_2g)
        if threshold_5g is not None:
            data["roam_rssi_thr_5g"] = str(threshold_5g)
            data["roam_rssi_threshold2"] = str(threshold_5g)
        return self.api_request("api/xqnetwork/set_aimesh_config", method="POST", data=data)

    def set_wifi_txpwr(self, txpwr: str = "max") -> Dict[str, Any]:
        """Ustawia poziom mocy nadawania Wi-Fi: 'max' (wzmocniona), 'mid' (standardowa), 'min' (niska)."""
        return self.api_request("api/xqnetwork/set_wifi_txpwr", method="POST", data={"txpwr": txpwr})

    def get_country_code(self) -> Dict[str, Any]:
        """Pobiera aktualny kod kraju (region regulacyjny Wi-Fi) i listę dozwolonych krajów."""
        try:
            return self.api_request("api/xqsystem/country_code")
        except Exception as e:
            return {"error": str(e)}

    def set_country_code(self, country: str) -> Dict[str, Any]:
        """Ustawia kod kraju (region regulacyjny) dla radia Wi-Fi (np. 'EU', 'PL' lub 'CN').
        Uwzglednia liste obslugiwanych kodow firmware (np. BE7000 CN akceptuje CN/HK/TW/KR/EU,
        wiec kody europejskie typu PL automatycznie mapuje na EU) oraz wykonuje weryfikacje
        odczytem (read-back) przez get_country_code().
        """
        eu_codes = {
            "PL", "DE", "FR", "CZ", "AT", "NL", "SE", "FI", "IT", "ES", "PT",
            "GR", "RO", "HU", "SK", "BE", "DK", "IE", "BG", "HR", "LT", "LV",
            "EE", "SI", "LU", "MT", "CY", "GB", "CH", "NO", "UA",
        }
        requested = (country or "").strip().upper()
        target = requested
        mapped_from = None
        supported: list = []

        try:
            pre = self.get_country_code()
            raw_list = pre.get("list") if isinstance(pre, dict) else None
            if isinstance(raw_list, list):
                supported = [
                    str(item.get("code", "")).strip().upper()
                    for item in raw_list
                    if isinstance(item, dict) and item.get("code")
                ]
            if supported and target not in supported:
                if target in eu_codes and "EU" in supported:
                    mapped_from = target
                    target = "EU"
        except Exception:
            pass

        payload = {"country": target, "countrycode": target, "code": target}
        try:
            res = self.api_request("api/xqsystem/set_country_code", method="POST", data=payload)
        except Exception as e:
            res = {"error": str(e)}

        if not (isinstance(res, dict) and res.get("code") == 0):
            try:
                qs = urllib.parse.urlencode(payload)
                res_get = self.api_request(f"api/xqsystem/set_country_code?{qs}")
                if isinstance(res_get, dict) and res_get.get("code") == 0:
                    res = res_get
            except Exception:
                pass

        if isinstance(res, dict) and res.get("code") == 0:
            res.setdefault("country", target)
            if mapped_from:
                res["mapped_from"] = mapped_from
            return res

        try:
            check = self.get_country_code()
            actual = (check.get("current") or check.get("country") or "").strip().upper()
            if actual == target and target:
                out = {
                    "code": 0,
                    "verified": True,
                    "country": target,
                    "raw_response": res,
                }
                if mapped_from:
                    out["mapped_from"] = mapped_from
                return out
        except Exception:
            pass

        if isinstance(res, dict):
            if supported:
                res["supported_codes"] = supported
            raw_msg = str(res.get("msg") or res.get("error") or "")
            err_code = res.get("code")
            if supported and target not in supported:
                sup_txt = ", ".join(supported)
                res["error_kind"] = "unsupported_code"
                res["error"] = f"Router firmware does not support country code '{target}'. Supported codes: {sup_txt}."
            elif err_code == 1606 or "操作失败" in raw_msg or "国家码" in raw_msg:
                res["error_kind"] = "firmware_locked"
                res["error"] = (
                    f"Router firmware blocks changing Wi-Fi region to '{target}' via API (code {err_code}). "
                    "On Chinese/stock builds, CountryCode is usually factory-locked in the bdata partition."
                )
            return res
        return {"error": str(res)}

    def check_firmware_update(self) -> Dict[str, Any]:
        """Sprawdza dostępność aktualizacji oprogramowania (OTA) w chmurze Xiaomi."""
        try:
            return self.api_request("api/xqsystem/check_rom_update")
        except Exception as e:
            return {"error": str(e)}

    def reboot_mesh_node(self, node_ip: str) -> Dict[str, Any]:
        """Wysyła polecenie restartu do węzła satelickiego Mesh."""
        try:
            url = f"http://{node_ip}/cgi-bin/luci/api/xqsystem/reboot"
            req = urllib.request.Request(url, headers={"User-Agent": "MiWiFi-Manager/1.0"})
            with urllib.request.urlopen(req, timeout=5) as resp:
                return json.loads(resp.read().decode("utf-8", errors="ignore"))
        except Exception as e:
            return {"error": str(e)}

    def get_sys_time(self) -> Dict[str, Any]:
        """Pobiera czas systemowy i strefę czasową routera."""
        try:
            return self.api_request("api/misystem/sys_time")
        except Exception as e:
            return {"error": str(e)}

    def set_sys_time(self, time_str: Optional[str] = None, timezone_str: Optional[str] = None, tz_index: Optional[str] = None) -> Dict[str, Any]:
        """Ustawia strefę czasową i/lub czas systemowy na routerze zgodnie z oficjalnym LuCI Xiaomi:
        - strefa czasowa: POST api/misystem/set_sys_time z {timezone, index}
        - czas: osobny POST api/misystem/set_sys_time z {time}
        """
        last_res: Dict[str, Any] = {"code": 0}

        if timezone_str:
            tz_payload: Dict[str, Any] = {"timezone": timezone_str}
            if tz_index:
                tz_payload["index"] = str(tz_index)
            last_res = self.api_request("api/misystem/set_sys_time", method="POST", data=tz_payload)
            if isinstance(last_res, dict) and last_res.get("code") not in (0, None):
                return last_res

        if time_str:
            res_time = self.api_request("api/misystem/set_sys_time", method="POST", data={"time": time_str})
            return res_time if isinstance(res_time, dict) else last_res

        return last_res

    def get_nfc_info(self) -> Dict[str, Any]:
        """Pobiera stan fizycznego modułu NFC (xqnetwork/get_nfc_info)."""
        if str(self.get_feature("apps", "nfc", "0")) != "1":
            return {}
        try:
            return self.api_request("api/xqnetwork/get_nfc_info")
        except Exception as e:
            return {"error": str(e)}

    def set_nfc_status(self, enabled: bool = True) -> Dict[str, Any]:
        """Włącza lub wyłącza fizyczny tag NFC (oficjalny POST xqnetwork/set_nfc_status z nfc_enable)."""
        st = "1" if enabled else "0"
        return self.api_request("api/xqnetwork/set_nfc_status", method="POST", data={"nfc_enable": st})

    def get_miscan_switch(self) -> Dict[str, Any]:
        """Pobiera stan skanowania inteligentnej anteny AIoT (xqnetwork/get_miscan_switch)."""
        try:
            return self.api_request("api/xqnetwork/get_miscan_switch")
        except Exception as e:
            return {"error": str(e)}

    def set_miscan_switch(self, enabled: int) -> Dict[str, Any]:
        """Wlacza (1) lub wylacza (0) skanowanie AIoT Smart Antenna (xqnetwork/miscan_switch)."""
        return self.api_request("api/xqnetwork/miscan_switch", method="POST", data={"on": str(1 if enabled else 0), "isDFS": "0"})

    def get_wan_port_status(self, mode: str = "2.5G") -> Dict[str, Any]:
        """Pobiera status portu WAN 2.5G/1G (np. AX6000 RA72: xqnetwork/get_wan_port_status)."""
        try:
            q = urllib.parse.urlencode({"mode": mode})
            return self.api_request(f"api/xqnetwork/get_wan_port_status?{q}")
        except Exception as e:
            return {"error": str(e)}

    def set_wan_lan_swap(self, mode: str = "2.5G") -> Dict[str, Any]:
        """Przelacza role portu 2.5G WAN/1G WAN w modelach takich jak AX6000 RA72."""
        return self.api_request("api/xqnetwork/set_wan_lan_swap", method="POST", data={"mode": mode}, timeout=15)

    def get_ps_services_summary(self) -> Dict[str, Any]:
        """Pobiera zbiorczy status wszystkich 4 usług portów fizycznych."""
        if not self.has_features_dict():
            return {}
        res = {}
        for s in ["multiwan", "lag", "iptv", "game"]:
            try:
                res[s] = self.get_ps_service(s)
            except Exception as e:
                res[s] = {"error": str(e)}
        return res

    # --- Kompletna migawka stanu routera (Snapshot) ---

    def fetch_full_snapshot(self) -> Dict[str, Any]:
        """Zbiera kompletny zrzut konfiguracji i parametrów ze wszystkich modułów routera."""
        try:
            fresh_init = self.probe()
        except Exception:
            fresh_init = self.init_info
        snapshot = {
            "fetch_timestamp": int(time.time()),
            "fetch_date": time.strftime("%Y-%m-%d %H:%M:%S"),
            "router_ip": self.ip,
            "init_info": fresh_init,
            "status": {},
            "wan_info": {},
            "lan_info": {},
            "lan_dhcp": {},
            "wifi_detail": {},
            "device_list": {},
            "mac_bind": {},
            "port_forward": {},
            "storage_info": {},
            "router_name": {},
            "led_status": {},
            "all_led": {},
            "eth_led": {},
            "effect_light": {},
            "nfc": {},
            "reboot_task": {},
            "topo_graph": {},
            "twt": {},
            "mlo": {},
            "miotrelay": {},
            "wifi_silence": {},
            "aimesh": {},
            "qos": {},
            "ddns": {},
            "vpn": {},
            "vpn_status": {},
            "smartvpn": {},
            "ps_map": {},
            "ps_services": {},
            "miscan": {}
        }

        # Bezpieczne pobieranie poszczególnych modułów
        for key, func in [
            ("status", self.get_status),
            ("wan_info", self.get_wan_info),
            ("lan_info", self.get_lan_info),
            ("lan_dhcp", self.get_lan_dhcp),
            ("wifi_detail", self.get_wifi_detail),
            ("device_list", self.get_device_list),
            ("mac_bind", self.get_mac_bind),
            ("port_forward", self.get_port_forward),
            ("storage_info", self.get_storage_info),
            ("router_name", self.get_router_name),
            ("led_status", self.get_led_status),
            ("all_led", self.get_all_led),
            ("eth_led", self.get_eth_led),
            ("effect_light", self.get_effect_light),
            ("nfc", self.get_nfc_info),
            ("reboot_task", self.get_reboot_task),
            ("topo_graph", self.get_topo_graph),
            ("twt", self.get_twt),
            ("mlo", self.get_mlo),
            ("miotrelay", self.get_miotrelay_switch),
            ("wifi_silence", self.get_wifi_silence),
            ("aimesh", self.get_aimesh_config),
            ("qos", self.get_qos_info),
            ("ddns", self.get_ddns),
            ("vpn", self.get_vpn_list),
            ("vpn_status", self.get_vpn_status),
            ("smartvpn", self.get_smartvpn_info),
            ("ps_map", self.get_ps_map),
            ("ps_services", self.get_ps_services_summary),
            ("miscan", self.get_miscan_switch),
            ("country_code", self.get_country_code),
            ("rom_update", self.check_firmware_update),
            ("sys_time", self.get_sys_time)
        ]:
            try:
                res = func()
                if isinstance(res, dict) and res.get("code") == 0:
                    snapshot[key] = res
                else:
                    snapshot[key] = res
            except Exception as e:
                snapshot[key] = {"error": str(e)}

        return snapshot
