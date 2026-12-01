/**
 * Xiaomi Router Manager (XRM) - Mobilny i Tabletowy Panel Klienta
 * Wersja oparta o architekturę z wersji Windows v1.0.2 z zachowaniem pełnej ergonomii dotykowej.
 */

const PUBLIC_KEY = "a2ffa5c9be07488bbb04a3a47d3c5f6a";

// ==========================================================================
// MAPA STREF CZASOWYCH IANA -> POSIX (dla API routera Xiaomi / OpenWrt)
// Uzupelniaj wedlug potrzeb; klucz = strefa IANA, wartosc = string POSIX
// ==========================================================================
const TZ_POSIX_MAP = {
  "Europe/Warsaw":       "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/London":       "GMT0BST,M3.5.0/1,M10.5.0",
  "Europe/Berlin":       "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Paris":        "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Prague":       "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Vienna":       "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Budapest":     "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Stockholm":    "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Oslo":         "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Copenhagen":   "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Amsterdam":    "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Brussels":     "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Rome":         "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Madrid":       "CET-1CEST,M3.5.0,M10.5.0/3",
  "Europe/Lisbon":       "WET0WEST,M3.5.0/1,M10.5.0",
  "Europe/Helsinki":     "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Riga":         "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Tallinn":      "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Vilnius":      "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Bucharest":    "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Sofia":        "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Athens":       "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Kyiv":         "EET-2EEST,M3.5.0/3,M10.5.0/4",
  "Europe/Moscow":       "MSK-3",
  "Europe/Istanbul":     "<+03>-3",
  "Asia/Shanghai":       "CST-8",
  "Asia/Hong_Kong":      "CST-8",
  "Asia/Singapore":      "<+08>-8",
  "Asia/Tokyo":          "JST-9",
  "Asia/Seoul":          "KST-9",
  "Asia/Taipei":         "CST-8",
  "Asia/Bangkok":        "<+07>-7",
  "Asia/Jakarta":        "WIB-7",
  "Asia/Kolkata":        "IST-5:30",
  "Asia/Dubai":          "<+04>-4",
  "Asia/Riyadh":         "<+03>-3",
  "Asia/Tehran":         "<+0330>-3:30",
  "Asia/Almaty":         "<+06>-6",
  "Asia/Karachi":        "PKT-5",
  "Asia/Dhaka":          "<+06>-6",
  "Asia/Yangon":         "<+0630>-6:30",
  "Asia/Colombo":        "<+0530>-5:30",
  "Asia/Kathmandu":      "<+0545>-5:45",
  "Asia/Vladivostok":    "<+10>-10",
  "Asia/Krasnoyarsk":    "<+07>-7",
  "Asia/Yekaterinburg":  "<+05>-5",
  "Africa/Cairo":        "EET-2",
  "Africa/Johannesburg": "SAST-2",
  "Africa/Lagos":        "WAT-1",
  "Africa/Nairobi":      "EAT-3",
  "Africa/Casablanca":   "<+01>-1",
  "America/New_York":    "EST5EDT,M3.2.0,M11.1.0",
  "America/Chicago":     "CST6CDT,M3.2.0,M11.1.0",
  "America/Denver":      "MST7MDT,M3.2.0,M11.1.0",
  "America/Los_Angeles": "PST8PDT,M3.2.0,M11.1.0",
  "America/Anchorage":   "AKST9AKDT,M3.2.0,M11.1.0",
  "America/Honolulu":    "HST10",
  "America/Phoenix":     "MST7",
  "America/Toronto":     "EST5EDT,M3.2.0,M11.1.0",
  "America/Vancouver":   "PST8PDT,M3.2.0,M11.1.0",
  "America/Sao_Paulo":   "BRT+3BRT,M11.1.0/0,M2.3.0/0",
  "America/Argentina/Buenos_Aires": "ART3",
  "America/Mexico_City": "CST6CDT,M4.1.0,M10.5.0",
  "America/Bogota":      "COT5",
  "America/Lima":        "PET5",
  "America/Santiago":    "CLT4CLST,M10.2.6/24,M3.2.6/24",
  "Pacific/Auckland":    "NZST-12NZDT,M9.5.0,M4.1.0/3",
  "Pacific/Sydney":      "AEST-10AEDT,M10.1.0,M4.1.0/3",
  "Pacific/Melbourne":   "AEST-10AEDT,M10.1.0,M4.1.0/3",
  "Pacific/Brisbane":    "AEST-10",
  "Pacific/Fiji":        "<+12>-12",
  "Pacific/Honolulu":    "HST10",
  "UTC":                 "CST"
};

// Oficjalne indeksy V2 TIMEZONEMAP z panelu LuCI Xiaomi (wymagane przez POST misystem/set_sys_time)
const TZ_INDEX_MAP = {
  "Europe/Warsaw":       "2.54",
  "Europe/London":       "2.50",
  "Europe/Berlin":       "2.54",
  "Europe/Paris":        "2.54",
  "Europe/Prague":       "2.54",
  "Europe/Vienna":       "2.54",
  "Europe/Budapest":     "2.54",
  "Europe/Stockholm":    "2.54",
  "Europe/Oslo":         "2.54",
  "Europe/Copenhagen":   "2.54",
  "Europe/Amsterdam":    "2.54",
  "Europe/Brussels":     "2.54",
  "Europe/Rome":         "2.54",
  "Europe/Madrid":       "2.54",
  "Europe/Lisbon":       "2.49",
  "Europe/Helsinki":     "2.62",
  "Europe/Riga":         "2.62",
  "Europe/Tallinn":      "2.62",
  "Europe/Vilnius":      "2.62",
  "Europe/Bucharest":    "2.62",
  "Europe/Sofia":        "2.62",
  "Europe/Athens":       "2.62",
  "Europe/Kyiv":         "2.62",
  "Europe/Moscow":       "2.68",
  "Europe/Istanbul":     "2.69",
  "Asia/Shanghai":       "2.84",
  "Asia/Hong_Kong":      "2.84",
  "Asia/Singapore":      "2.83",
  "Asia/Tokyo":          "2.93",
  "Asia/Seoul":          "2.92",
  "Asia/Taipei":         "2.85",
  "Asia/Bangkok":        "2.81",
  "Asia/Jakarta":        "2.82",
  "Asia/Kolkata":        "2.77",
  "Asia/Dubai":          "2.71",
  "Asia/Karachi":        "2.74",
  "Asia/Dhaka":          "2.79",
  "Africa/Cairo":        "2.60",
  "Africa/Johannesburg": "2.61",
  "Africa/Nairobi":      "2.67",
  "America/New_York":    "2.27",
  "America/Chicago":     "2.21",
  "America/Denver":      "2.15",
  "America/Los_Angeles": "2.12",
  "America/Honolulu":    "2.3",
  "America/Toronto":     "2.27",
  "America/Vancouver":   "2.12",
  "America/Sao_Paulo":   "2.43",
  "America/Mexico_City": "2.22",
  "Pacific/Auckland":    "2.107",
  "Pacific/Sydney":      "2.97",
  "Pacific/Brisbane":    "2.98",
  "UTC":                 "2.48"
};

// Lista stref do selecta (skrocone etykiety PL/EN dla UI mobilnego)
const TZ_DISPLAY_LIST = [
  { iana: "Europe/Warsaw",       label: "🇵🇱 Polska (CET/CEST, UTC+1/+2)",       en: "🇵🇱 Poland (CET/CEST, UTC+1/+2)" },
  { iana: "Europe/Berlin",       label: "🇩🇪 Niemcy / DE (CET/CEST)",            en: "🇩🇪 Germany / DE (CET/CEST)" },
  { iana: "Europe/London",       label: "🇬🇧 Wielka Brytania / UK (GMT/BST)",    en: "🇬🇧 United Kingdom / UK (GMT/BST)" },
  { iana: "Europe/Paris",        label: "🇫🇷 Francja / FR (CET/CEST)",           en: "🇫🇷 France / FR (CET/CEST)" },
  { iana: "Europe/Prague",       label: "🇨🇿 Czechy / CZ (CET/CEST)",            en: "🇨🇿 Czechia / CZ (CET/CEST)" },
  { iana: "Europe/Vienna",       label: "🇦🇹 Austria / AT (CET/CEST)",           en: "🇦🇹 Austria / AT (CET/CEST)" },
  { iana: "Europe/Stockholm",    label: "🇸🇪 Szwecja / SE (CET/CEST)",           en: "🇸🇪 Sweden / SE (CET/CEST)" },
  { iana: "Europe/Amsterdam",    label: "🇳🇱 Holandia / NL (CET/CEST)",          en: "🇳🇱 Netherlands / NL (CET/CEST)" },
  { iana: "Europe/Rome",         label: "🇮🇹 Włochy / IT (CET/CEST)",            en: "🇮🇹 Italy / IT (CET/CEST)" },
  { iana: "Europe/Madrid",       label: "🇪🇸 Hiszpania / ES (CET/CEST)",         en: "🇪🇸 Spain / ES (CET/CEST)" },
  { iana: "Europe/Lisbon",       label: "🇵🇹 Portugalia / PT (WET/WEST)",        en: "🇵🇹 Portugal / PT (WET/WEST)" },
  { iana: "Europe/Helsinki",     label: "🇫🇮 Finlandia / FI (EET/EEST)",         en: "🇫🇮 Finland / FI (EET/EEST)" },
  { iana: "Europe/Athens",       label: "🇬🇷 Grecja / GR (EET/EEST)",            en: "🇬🇷 Greece / GR (EET/EEST)" },
  { iana: "Europe/Bucharest",    label: "🇷🇴 Rumunia / RO (EET/EEST)",           en: "🇷🇴 Romania / RO (EET/EEST)" },
  { iana: "Europe/Kyiv",         label: "🇺🇦 Ukraina / UA (EET/EEST)",           en: "🇺🇦 Ukraine / UA (EET/EEST)" },
  { iana: "Europe/Moscow",       label: "🇷🇺 Rosja - Moskwa (MSK, UTC+3)",       en: "🇷🇺 Russia - Moscow (MSK, UTC+3)" },
  { iana: "Europe/Istanbul",     label: "🇹🇷 Turcja / TR (TRT, UTC+3)",          en: "🇹🇷 Turkey / TR (TRT, UTC+3)" },
  { iana: "Asia/Dubai",          label: "🇦🇪 ZEA / UAE (GST, UTC+4)",            en: "🇦🇪 UAE (GST, UTC+4)" },
  { iana: "Asia/Karachi",        label: "🇵🇰 Pakistan / PK (PKT, UTC+5)",        en: "🇵🇰 Pakistan / PK (PKT, UTC+5)" },
  { iana: "Asia/Kolkata",        label: "🇮🇳 Indie / IN (IST, UTC+5:30)",        en: "🇮🇳 India / IN (IST, UTC+5:30)" },
  { iana: "Asia/Dhaka",          label: "🇧🇩 Bangladesz / BD (BDT, UTC+6)",      en: "🇧🇩 Bangladesh / BD (BDT, UTC+6)" },
  { iana: "Asia/Bangkok",        label: "🇹🇭 Tajlandia / TH (ICT, UTC+7)",       en: "🇹🇭 Thailand / TH (ICT, UTC+7)" },
  { iana: "Asia/Shanghai",       label: "🇨🇳 Chiny / CN (CST, UTC+8)",           en: "🇨🇳 China / CN (CST, UTC+8)" },
  { iana: "Asia/Singapore",      label: "🇸🇬 Singapur / SG (SGT, UTC+8)",        en: "🇸🇬 Singapore / SG (SGT, UTC+8)" },
  { iana: "Asia/Hong_Kong",      label: "🇭🇰 Hongkong / HK (HKT, UTC+8)",        en: "🇭🇰 Hong Kong / HK (HKT, UTC+8)" },
  { iana: "Asia/Taipei",         label: "🇹🇼 Tajwan / TW (CST, UTC+8)",          en: "🇹🇼 Taiwan / TW (CST, UTC+8)" },
  { iana: "Asia/Tokyo",          label: "🇯🇵 Japonia / JP (JST, UTC+9)",         en: "🇯🇵 Japan / JP (JST, UTC+9)" },
  { iana: "Asia/Seoul",          label: "🇰🇷 Korea Południowa / KR (KST, UTC+9)", en: "🇰🇷 South Korea / KR (KST, UTC+9)" },
  { iana: "Pacific/Sydney",      label: "🇦🇺 Australia - Sydney (AEST/AEDT)",    en: "🇦🇺 Australia - Sydney (AEST/AEDT)" },
  { iana: "Pacific/Brisbane",    label: "🇦🇺 Australia - Brisbane (AEST, UTC+10)", en: "🇦🇺 Australia - Brisbane (AEST, UTC+10)" },
  { iana: "Pacific/Auckland",    label: "🇳🇿 Nowa Zelandia / NZ (NZST/NZDT)",    en: "🇳🇿 New Zealand / NZ (NZST/NZDT)" },
  { iana: "America/New_York",    label: "🇺🇸 USA - Wschód (EST/EDT, UTC-5/-4)",  en: "🇺🇸 USA - Eastern (EST/EDT, UTC-5/-4)" },
  { iana: "America/Chicago",     label: "🇺🇸 USA - Centrum (CST/CDT, UTC-6/-5)", en: "🇺🇸 USA - Central (CST/CDT, UTC-6/-5)" },
  { iana: "America/Denver",      label: "🇺🇸 USA - Góry (MST/MDT, UTC-7/-6)",    en: "🇺🇸 USA - Mountain (MST/MDT, UTC-7/-6)" },
  { iana: "America/Los_Angeles", label: "🇺🇸 USA - Zachód (PST/PDT, UTC-8/-7)",  en: "🇺🇸 USA - Pacific (PST/PDT, UTC-8/-7)" },
  { iana: "America/Honolulu",    label: "🇺🇸 USA - Hawaje (HST, UTC-10)",        en: "🇺🇸 USA - Hawaii (HST, UTC-10)" },
  { iana: "America/Toronto",     label: "🇨🇦 Kanada - Toronto (EST/EDT)",        en: "🇨🇦 Canada - Toronto (EST/EDT)" },
  { iana: "America/Vancouver",   label: "🇨🇦 Kanada - Vancouver (PST/PDT)",      en: "🇨🇦 Canada - Vancouver (PST/PDT)" },
  { iana: "America/Sao_Paulo",   label: "🇧🇷 Brazylia - Sao Paulo (BRT/BRST)",   en: "🇧🇷 Brazil - Sao Paulo (BRT/BRST)" },
  { iana: "America/Mexico_City", label: "🇲🇽 Meksyk (CST/CDT)",                  en: "🇲🇽 Mexico (CST/CDT)" },
  { iana: "Africa/Cairo",        label: "🇪🇬 Egipt / EG (EET, UTC+2)",           en: "🇪🇬 Egypt / EG (EET, UTC+2)" },
  { iana: "Africa/Johannesburg", label: "🇿🇦 RPA / ZA (SAST, UTC+2)",            en: "🇿🇦 South Africa / ZA (SAST, UTC+2)" },
  { iana: "Africa/Nairobi",      label: "🇰🇪 Kenia / KE (EAT, UTC+3)",           en: "🇰🇪 Kenya / KE (EAT, UTC+3)" },
  { iana: "UTC",                 label: "🌍 UTC (Czas Uniwersalny)",            en: "🌍 UTC (Coordinated Universal Time)" }
];

// Lista kodow regionow regulacyjnych (country code -> opis, profil CE/FCC)
const REGION_LIST = [
  { code: "EU", label: "EU - Europa / Polska (CE/ETSI)" },
  { code: "PL", label: "PL - Polska (CE/ETSI, Europa)" },
  { code: "DE", label: "DE - Niemcy (CE/ETSI)" },
  { code: "GB", label: "GB - Wielka Brytania (CE/ETSI)" },
  { code: "FR", label: "FR - Francja (CE/ETSI)" },
  { code: "CZ", label: "CZ - Czechy (CE/ETSI)" },
  { code: "AT", label: "AT - Austria (CE/ETSI)" },
  { code: "NL", label: "NL - Holandia (CE/ETSI)" },
  { code: "SE", label: "SE - Szwecja (CE/ETSI)" },
  { code: "FI", label: "FI - Finlandia (CE/ETSI)" },
  { code: "IT", label: "IT - Wlochy (CE/ETSI)" },
  { code: "ES", label: "ES - Hiszpania (CE/ETSI)" },
  { code: "PT", label: "PT - Portugalia (CE/ETSI)" },
  { code: "GR", label: "GR - Grecja (CE/ETSI)" },
  { code: "RO", label: "RO - Rumunia (CE/ETSI)" },
  { code: "HU", label: "HU - Wegry (CE/ETSI)" },
  { code: "UA", label: "UA - Ukraina (CE/ETSI)" },
  { code: "TR", label: "TR - Turcja" },
  { code: "RU", label: "RU - Rosja" },
  { code: "US", label: "US - USA (FCC, pelna moc)" },
  { code: "CA", label: "CA - Kanada (FCC)" },
  { code: "JP", label: "JP - Japonia" },
  { code: "KR", label: "KR - Korea Poludniowa" },
  { code: "CN", label: "CN - Chiny (fabryczna moc TX)" },
  { code: "TW", label: "TW - Tajwan" },
  { code: "HK", label: "HK - Hongkong" },
  { code: "SG", label: "SG - Singapur" },
  { code: "AU", label: "AU - Australia" },
  { code: "NZ", label: "NZ - Nowa Zelandia" },
  { code: "IN", label: "IN - Indie" },
  { code: "BR", label: "BR - Brazylia" },
  { code: "MX", label: "MX - Meksyk" },
  { code: "ZA", label: "ZA - Republika Poludniowej Afryki" },
  { code: "AE", label: "AE - Zjednoczone Emiraty Arabskie" },
  { code: "SA", label: "SA - Arabia Saudyjska" }
];

const state = {
  ip: localStorage.getItem("xrm_ip") || "192.168.31.1",
  stok: null,
  savedPwd: "",
  connected: false,
  lang: localStorage.getItem("xrm_lang") || "pl",
  layout: localStorage.getItem("xrm_layout") || "auto",
  autoRefreshInterval: null,
  currentView: "dashboard",
  
  // Dane routera z API
  initInfo: {},
  natNamespace: null,
  status: {},
  devices: [],
  binds: [],
  wanInfo: {},
  lanInfo: {},
  lanDhcp: {},
  wifiInfo: [],
  wifiBsd: 1,
  portsStatus: [],
  topoGraph: {},
  aimesh: {},
  ledStatus: null,
  activeEditingIndex: -1
};

const HARDWARE_DISPLAY_NAMES = { RC06:"Xiaomi Router BE7000", RN02:"Xiaomi Router BE6500", RD08:"Xiaomi Router BE6500 Pro", RD04:"Xiaomi Router BE3600", RN04:"Xiaomi Router BE3600", RD15:"Xiaomi Router BE3600 2.5G", RC01:"Xiaomi 10G Router", RA70:"Xiaomi Mi AIoT Router AX9000", RA72:"Xiaomi Mi AIoT Router AX6000", RB06:"Redmi Router AX6000", R3600:"Xiaomi Mi AIoT Router AX3600", RA69:"Xiaomi Mi Router AX3000", RA80:"Xiaomi Router AX3000", RA81:"Redmi Router AX3000", RA82:"Xiaomi Mi Router AX3000", RB01:"Xiaomi Router AX3200", RB03:"Redmi Router AX6S", RD03:"Xiaomi Router AX3000T", RA67:"Redmi Router AX5", RM1800:"Xiaomi Mi Router AX1800", RA74:"Redmi Router AX5400", RB04:"Xiaomi Router AX5400" };
function cleanModelName(raw) {
  const cleaned=String(raw || "Xiaomi").replace(/Xiaomi路由器|小米路由器/g, "Xiaomi Router ").trim();
  const key=cleaned.split(".").pop().toUpperCase();
  return HARDWARE_DISPLAY_NAMES[key] || cleaned;
}

function resolveRouterModel(info) {
  const data=info && typeof info === "object" ? info : {};
  const hardware=String(data.hardware || "").trim();
  const display=String(data.displayName || "").trim();
  if (display && display.toUpperCase() !== hardware.toUpperCase()) return cleanModelName(display);
  return cleanModelName(hardware || data.model || display || "Xiaomi Router");
}

function isFactoryReset(initInfo) {
  if (!initInfo || typeof initInfo !== "object") return false;
  return initInfo.inited === 0 || String(initInfo.inited) === "0";
}

function getFeature(category, key, fallback = null) {
  const f = state.initInfo?.features;
  if (!f || typeof f !== "object") return fallback;
  const cat = f[category];
  if (!cat || typeof cat !== "object" || cat[key] === undefined || cat[key] === null) return fallback;
  return String(cat[key]);
}

const DDNS_PROVIDER_IDS = {
  "oray": 1, "oray.com": 1,
  "no-ip": 2, "no-ip.com": 2, "noip": 2,
  "pubyun": 3, "pubyun.com": 3, "3322": 3, "3322.org": 3,
  "alidns": 4, "alidns.com": 4, "aliyun": 4,
  "dnspod": 5, "dnspod.cn": 5, "dnspod.com": 5,
  "huawei": 6, "huaweicloud": 6, "huaweicloud.com": 6,
  "baidu": 7, "baidu.com": 7,
  "cloudflare": 8, "cloudflare.com": 8,
  "dyndns": 9, "dyndns.com": 9, "dyn.com": 9
};

const DDNS_LEGACY_PROVIDER_IDS = {
  "no-ip.com":1,"no-ip":1,"noip":1,"oray.com":2,"oray":2,
  "3322.org":3,"3322":3,"pubyun.com":3,"pubyun":3,"dyndns.com":4,"dyndns":4
};
function resolveDdnsProviderId(service, legacy=isLegacyRouter()) {
  const key=String(service ?? "").trim().toLowerCase();
  const ids=legacy ? DDNS_LEGACY_PROVIDER_IDS : DDNS_PROVIDER_IDS;
  if (/^\d+$/.test(key)) {
    const id=Number(key);return (legacy ? id>=1 && id<=4 : id>=1 && id<=9) ? id : null;
  }
  if (Object.prototype.hasOwnProperty.call(ids,key)) return ids[key];
  for(const [name,id] of Object.entries(ids).sort((a,b)=>b[0].length-a[0].length)) if(key.includes(name)) return id;
  return null;
}
function ddnsEnabled(item) {
  const v=item?.enabled ?? item?.on;
  return v===0 || v==="0" ? 0 : v===1 || v==="1" ? 1 : null;
}
function ddnsSnapshotProvider(item) {
  // The list record id can identify the service instance rather than its provider.
  // Only an explicit provider name is safe when restoring across firmware families.
  const service=String(item?.servicename || item?.service || "").trim();
  if (!service || /^\d+$/.test(service)) return null;
  return resolveDdnsProviderId(service, true)!==null || resolveDdnsProviderId(service, false)!==null ? service : null;
}

async function addDdnsService(item,provider) {
  const legacy=isLegacyRouter();
  const id=resolveDdnsProviderId(provider,legacy);
  if(id===null) throw Error("Nieobsługiwany dostawca DDNS dla tego routera.");
  const enabled=ddnsEnabled(item);
  if(enabled===null) throw Error("Brak potwierdzonego stanu usługi DDNS.");
  const payload={id:String(id),enable:String(enabled),domain:String(item.domain || ""),username:String(item.username || (id===8 && !legacy ? "Bearer" : "")),password:String(item.password || ""),checkinterval:String(item.checkinterval ?? 10),forceinterval:String(item.forceinterval ?? 12)};
  if(!payload.domain || !payload.username || !payload.password) throw Error("Brak danych wymaganych do dodania DDNS.");
  if(legacy) return apiRequest(`xqnetwork/add_server?${new URLSearchParams(payload)}`);
  payload.wanindex=String(item.wanindex ?? 1);payload.iptype=String(item.iptype ?? 0);
  return apiRequest("xqnetwork/ddns_add","POST",payload);
}

function extractWanDns(wanDetails) {
  if (!wanDetails || typeof wanDetails !== "object") return [];
  const dnsList = [];
  const pushVal = val => {
    if (Array.isArray(val)) {
      val.forEach(item => pushVal(item));
    } else if (typeof val === "string" && val.trim()) {
      val.replace(/;/g, ",").split(",").forEach(part => {
        const s = part.trim();
        if (s && !dnsList.includes(s)) dnsList.push(s);
      });
    }
  };
  pushVal(wanDetails.dnsServer);
  pushVal(wanDetails.details?.dns);
  pushVal(wanDetails.dnsAddrs);
  pushVal(wanDetails.dnsAddrs1);
  pushVal(wanDetails.dnsAddrs2);
  return dnsList;
}

function getRouterRoleInfo() {
  const init = state.initInfo || {};
  const graph = state.topoGraph || {};
  const leafs = Array.isArray(graph.leafs) ? graph.leafs : (Array.isArray(graph.re) ? graph.re : []);
  const hasSats = leafs.length > 0 || (Array.isArray(state.devices) && state.devices.some(d => Number(d.isap) > 0));
  const netmode = Number(init.netmode ?? graph.mode ?? 0);
  let role = "MASTER / STANDALONE";
  if ([1, 2, 3, 4].includes(netmode)) role = "SATELITA / AP";
  else if (hasSats) role = "MASTER (MESH)";
  const model = resolveRouterModel(init);
  const rname = init.routername || graph.name || "-";
  return { role, model, rname, ip: state.ip, netmode, hasSats };
}

async function setRouterTimeAndZone({ time = null, timezone = null, index = null }) {
  let lastRes = { code: 0 };
  if (timezone) {
    const payload = { timezone };
    if (index) payload.index = String(index);
    const resTz = await apiRequest("misystem/set_sys_time", "POST", payload);
    if (resTz.code !== 0) return resTz;
    lastRes = resTz;
  }
  if (time) {
    const resTime = await apiRequest("misystem/set_sys_time", "POST", { time });
    if (resTime.code !== 0) return resTime;
    lastRes = resTime;
  }
  return lastRes;
}

// Słownik tłumaczeń (PL / EN)
const I18N = {
  pl: {
    status_disconnected: "Rozłączony",
    status_connected: "Połączony",
    status_connecting: "Łączenie...",
    btn_connect: "Połącz",
    btn_disconnect: "Rozłącz",
    msg_confirm_reboot: "Czy na pewno chcesz zrestartować router? Spowoduje to chwilowy brak Internetu.",
    msg_confirm_delete_bind: "Czy na pewno chcesz usunąć rezerwację DHCP dla:",
    msg_fill_all_fields: "Wypełnij poprawnie wszystkie wymagane pola!",
    msg_res_saved: "Pomyślnie zapisano rezerwację DHCP dla: ",
    msg_opt_complete: "Optymalizacja Wi-Fi zakończona sukcesem! Router dobrał najczystsze kanały.",
    msg_save_success: "Ustawienia zostały pomyślnie zapisane na routerze!",
    msg_copy_success: "Skopiowano konfigurację JSON do schowka!",
    msg_paste_hint: "Wklej poprawną strukturę JSON z rezerwacjami do pola tekstowego.",
    role_wan1: "Główny Internet (WAN1)",
    role_dualwan: "Drugi Internet (Dual WAN)",
    role_lag: "Agregacja LAN (LAG)",
    role_iptv: "Telewizja IPTV",
    role_game: "Port Gry (Gaming QoS)",
    role_lan: "Lokalna Sieć (LAN)",
    role_down: "Rozłączony / Wolny"
  },
  en: {
    status_disconnected: "Disconnected",
    status_connected: "Connected",
    status_connecting: "Connecting...",
    btn_connect: "Connect",
    btn_disconnect: "Disconnect",
    msg_confirm_reboot: "Are you sure you want to reboot the router? Internet connection will be interrupted.",
    msg_confirm_delete_bind: "Are you sure you want to delete DHCP reservation for:",
    msg_fill_all_fields: "Please fill all required fields correctly!",
    msg_res_saved: "DHCP reservation saved for: ",
    msg_opt_complete: "Wi-Fi channel optimization complete! Cleanest channels selected.",
    msg_save_success: "Settings successfully saved to the router!",
    msg_copy_success: "JSON configuration copied to clipboard!",
    msg_paste_hint: "Paste valid JSON reservation structure into the text area.",
    role_wan1: "Main Internet (WAN1)",
    role_dualwan: "Secondary Internet (Dual WAN)",
    role_lag: "LAN Aggregation (LAG)",
    role_iptv: "IPTV Bridge",
    role_game: "Gaming Port (VIP QoS)",
    role_lan: "Local Network (LAN)",
    role_down: "Disconnected / Idle"
  }
};

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || key;
}

const xrmNativeAlert = window.alert.bind(window), xrmNativeConfirm = window.confirm.bind(window);
window.alert = message => xrmNativeAlert(translatePrompt(message));
window.confirm = message => xrmNativeConfirm(translatePrompt(message));

// Android serves the app from a secure local origin; router HTTP is handled by the native bridge.
let nextRequestId = 0;
const pendingRequests = new Map();
window.xrmNativeResult = (id, ok, result) => {
  const pending = pendingRequests.get(id);
  if (!pending) return;
  pendingRequests.delete(id);
  clearTimeout(pending.timer);
  if (ok) pending.resolve(result); else pending.reject(new Error(result));
};
async function requestRaw(path, method = "GET", body = null) {
  const encoded = body ? new URLSearchParams(body).toString() : "";
  if (window.AndroidRouter) {
    return new Promise((resolve, reject) => {
      const id = ++nextRequestId;
      const timer = setTimeout(() => { pendingRequests.delete(id); reject(new Error("Upłynął czas oczekiwania na router")); }, 65000);
      pendingRequests.set(id, { resolve, reject, timer });
      window.AndroidRouter.request(id, state.ip, path, method, encoded);
    });
  }
  const base = (location.port === "8088" || location.hostname === "localhost") ? "" : `http://${state.ip}`;
  const response = await fetch(base + path, { method, headers: { "Content-Type": "application/x-www-form-urlencoded" }, ...(body ? {body: encoded} : {}) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.text();
}
async function digest(algorithm, value) {
  const hash = await crypto.subtle.digest(algorithm, new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}
async function apiRequest(endpoint, method = "GET", body = null) {
  if (method !== "GET" && endpoint !== "xqsystem/login" && (!state.connected || !state.stok)) throw new Error("Najpierw połącz się z routerem.");
  const prefix = state.stok ? `/cgi-bin/luci/;stok=${state.stok}/api/` : "/cgi-bin/luci/api/";
  return JSON.parse(await requestRaw(prefix + endpoint, method, body));
}

// Bezpieczne parsowanie adresu IP ze stringa lub obiektu
function extractIpString(rawIp) {
  if (!rawIp) return "-";
  if (typeof rawIp === "string") return rawIp;
  if (Array.isArray(rawIp)) {
    const entry = rawIp.find(item => item && Number(item.active) === 1 && item.ip) || rawIp.find(item => item && item.ip);
    return entry ? extractIpString(entry.ip) : "-";
  }
  if (typeof rawIp === "object" && rawIp.ip) return extractIpString(rawIp.ip);
  return "-";
}

function sortNetworkEntries(entries, mode) {
  if (!mode || mode === "original") return entries;
  const byIp=mode.startsWith("ip-"), direction=mode.endsWith("-desc") ? -1 : 1;
  const collator=new Intl.Collator(state.lang === "en" ? "en" : "pl", {sensitivity:"base",numeric:true});
  const nameOf=item=>String(item.name || item.origin_name || item.oname || "");
  const addressOf=item=>{const ip=extractIpString(item.ip);return validIPv4(ip) ? ip.split(".").map(Number) : null;};
  return entries.sort((a,b)=>{
    if (byIp) {
      const ai=addressOf(a), bi=addressOf(b);
      if (!ai || !bi) return ai ? -1 : bi ? 1 : collator.compare(nameOf(a),nameOf(b));
      for(let i=0;i<4;i++) if(ai[i]!==bi[i]) return direction*(ai[i]-bi[i]);
      return collator.compare(nameOf(a),nameOf(b));
    }
    const an=nameOf(a), bn=nameOf(b);
    if (!an || !bn) return an ? -1 : bn ? 1 : 0;
    return direction*collator.compare(an,bn);
  });
}

// Wyciąganie tokena stok z linku lub czystego tekstu
function extractStok(text) {
  if (!text) return null;
  text = text.trim();
  const m = text.match(/;stok=([a-zA-Z0-9_\-]+)/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_\-]+$/.test(text) && text.length >= 16) return text;
  return null;
}

// Logowanie przez gotowy token stok lub pełny link
async function loginWithStok(stokOrUrl) {
  state.deviceId = null; state.initInfo = {}; state.natNamespace = null; state.topoGraph = {}; state.ledStatus = null;
  const token = extractStok(stokOrUrl);
  if (!token) return false;
  state.stok = token;
  try {
    const [initRes, res] = await Promise.all([
      apiRequest("xqsystem/init_info").catch(() => ({})),
      apiRequest("misystem/status")
    ]);
    if (initRes && initRes.code === 0) state.initInfo = initRes;
    if (res.code === 0) {
      setConnected(true);
      void refreshData();
      return true;
    }
  } catch (e) {}
  state.stok = null;
  state.savedPwd = "";
  setConnected(false);
  return false;
}

// Same nonce and hash selection as the tested desktop client. Only one login request.
async function loginWithPassword(pwd, user = "admin", isInit = false) {
  state.stok = null;
  state.deviceId = null;
  state.initInfo = {};
  state.natNamespace = null;
  state.topoGraph = {};
  state.ledStatus = null;
  try {
    const init = await apiRequest("xqsystem/init_info");
    state.initInfo = init;
    let deviceId = init.id || init.routerId;
    if (!deviceId || String(deviceId).includes("/")) {
      try {
        const html = await requestRaw("/cgi-bin/luci/web");
        const match = html.match(/deviceId\s*:\s*['"]([^'"]+)['"]/);
        if (match) deviceId = match[1];
      } catch (_) { /* Use the desktop client's fallback when the page is unavailable. */ }
    }
    if (!deviceId || String(deviceId).includes("/")) deviceId = "00:00:00:00:00:00";
    state.deviceId = deviceId;
    const nonce = `0_${deviceId}_${Math.floor(Date.now() / 1000)}_${Math.floor(Math.random() * 9000 + 1000)}`;
    const algorithm = Number(init.newEncryptMode) === 1 ? "SHA-256" : "SHA-1";
    const inner = await digest(algorithm, pwd + PUBLIC_KEY);
    const pwdHash = await digest(algorithm, nonce + inner);
    const body = { username: user, password: pwdHash, logtype: "2", nonce };
    if (isInit || isFactoryReset(init)) { body.init = "1"; body.privacy = "0"; }
    const resp = await apiRequest("xqsystem/login", "POST", body);
    if (resp.code !== 0) return false;
    state.stok = extractStok(resp.token || resp.url || "");
    if (!state.stok) return false;
    state.savedPwd = pwd;
    setConnected(true);
    void refreshData();
    return true;
  } catch (e) {
    console.warn("Logowanie nie powiodło się");
    return false;
  }
}

// Ustawienie stanu połączenia w UI
function setConnected(val) {
  state.connected = val;
  const dot = document.getElementById("status-dot");
  const txt = document.getElementById("status-text");
  const btn = document.getElementById("btn-connect");
  
  if (val) {
    dot.className = "status-dot connected";
    txt.textContent = t("status_connected");
    btn.textContent = t("btn_disconnect");
    btn.classList.add("connected");
  } else {
    dot.className = "status-dot disconnected";
    txt.textContent = t("status_disconnected");
    btn.textContent = t("btn_connect");
    btn.classList.remove("connected");
  }
}

// Rozłączenie sesji
function disconnect() {
  viewLoaded.clear();
  state.wifiRendered = false; state.wanRendered = false; state.deviceId = null;
  state.initInfo = {}; state.natNamespace = null; state.status = {}; state.devices = []; state.binds = [];
  state.topoGraph = {}; state.ledStatus = null;
  state.wifiInfo = []; state.wanInfo = {}; state.pendingQosBand = null; state.qosActive = false; state.portServices = {}; state.portsStatus = []; state.portLinks = [];
  const led=document.getElementById("led-switch"), ledSave=document.getElementById("btn-save-led");
  if (led) led.disabled=true; if (ledSave) ledSave.disabled=true;
  state.stok = null;
  state.savedPwd = "";
  setConnected(false);
  const resetText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
  resetText("dash-router-title", state.lang === "en" ? "Router: disconnected" : "Router: brak połączenia");
  for (const id of ["dash-model","dash-fw","dash-uptime","dash-routerid","dash-cpu-val","dash-ram-val","dash-down-speed","dash-up-speed","dash-wan-ip","dash-wan-dns","dash-dev-count","dash-led-status","dash-net-mode"]) {
    resetText(id, "--");
  }
  const cpuBar = document.getElementById("dash-cpu-bar"); if (cpuBar) cpuBar.style.width = "0%";
  const ramBar = document.getElementById("dash-ram-bar"); if (ramBar) ramBar.style.width = "0%";
  for (const id of ["wan-pppoe-user","wan-pppoe-pwd","wan-static-ip","wan-static-mask","wan-static-gw","wan-mtu-input","wan-dns1","wan-dns2","wan-mac-clone"]) {
    const el = document.getElementById(id); if (el) el.value = "";
  }
  updateWizardFactoryBanner();
}

// Formatowanie jednostek
function formatSpeed(bytesPerSec) {
  const b = parseFloat(bytesPerSec) || 0;
  if (b >= 1048576) return `${(b / 1048576).toFixed(1)} MB/s`;
  if (b >= 1024) return `${(b / 1024).toFixed(1)} KB/s`;
  return `${b.toFixed(0)} B/s`;
}

function formatBytes(bytes) {
  const b = parseFloat(bytes) || 0;
  if (b >= 1073741824) return `${(b / 1073741824).toFixed(1)} GB`;
  if (b >= 1048576) return `${(b / 1048576).toFixed(0)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${b} B`;
}

function formatUptime(seconds) {
  const s = parseInt(seconds) || 0;
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return `${s}s`;
}

// Rozpoznawanie typu połączenia urządzenia (odwzorowanie 1:1 z gui.py L696-731)
function getDeviceConnInfo(d) {
  if (d.is_offline) {
    return { type: "offline", label: "Offline (DHCP)", cls: "badge-offline" };
  }
  if (d.isap && Number(d.isap) > 0) {
    return { type: "mesh", label: "Węzeł Mesh", cls: "badge-mesh" };
  }
  const typeCode = Number(d.type);
  if (typeCode === 0) {
    return { type: "cable", label: "Kabel (LAN)", cls: "badge-lan-cable" };
  }
  if (typeCode === 1) {
    return { type: "wifi2", label: "Wi-Fi 2.4G", cls: "badge-wifi-2g" };
  }
  if (typeCode === 2) {
    return { type: "wifi5", label: "Wi-Fi 5G", cls: "badge-wifi-5g" };
  }
  if (typeCode === 3) {
    return { type: "wifi_game", label: "Wi-Fi 5G Game", cls: "badge-wifi-game" };
  }
  if (typeCode === 4) {
    return { type: "wifi5_2", label: "Wi-Fi 5G-2", cls: "badge-wifi-5g" };
  }
  if (typeCode === 5) {
    return { type: "wifi6", label: "Wi-Fi 6G", cls: "badge-wifi-7" };
  }
  if (typeCode === 6) {
    return { type: "guest", label: "Wi-Fi Gość", cls: "badge-offline" };
  }
  if (typeCode === 7) {
    return { type: "wifi7", label: "Wi-Fi 7 MLO", cls: "badge-wifi-7" };
  }
  if (typeCode === 8) {
    return { type: "wifi_iot", label: "Wi-Fi IoT", cls: "badge-wifi-iot" };
  }
  return { type: "other", label: "Inne", cls: "badge-offline" };
}

// ==========================================================================
// POBIERANIE I ODŚWIEŻANIE DANYCH Z ROUTERA
// ==========================================================================
async function refreshData() {
  if (!state.connected || !state.stok || state.refreshing) return;
  state.refreshing = true;
  try {
    const [initResp, statusResp, devResp, wanResp, ledResp, topoResp] = await Promise.allSettled([
      apiRequest("xqsystem/init_info"),
      apiRequest("misystem/status"),
      apiRequest("misystem/devicelist"),
      apiRequest("xqnetwork/wan_info"),
      apiRequest("misystem/led"),
      apiRequest("misystem/topo_graph")
    ]);

    if (initResp.status === "fulfilled" && initResp.value.code === 0) {
      state.initInfo = initResp.value;
    }

    if (statusResp.status === "fulfilled" && statusResp.value.code === 0) {
      state.status = statusResp.value;
    }

    if (ledResp.status === "fulfilled" && ledResp.value && (ledResp.value.code === undefined || Number(ledResp.value.code) === 0) && ledResp.value.status !== undefined) {
      state.ledStatus = Number(ledResp.value.status);
    }

    if (topoResp.status === "fulfilled" && topoResp.value && topoResp.value.code === 0 && topoResp.value.graph && typeof topoResp.value.graph === "object") {
      state.topoGraph = topoResp.value.graph;
    }

    if (wanResp.status === "fulfilled" && wanResp.value.code === 0) {
      state.wanInfo = wanResp.value.info || wanResp.value;
      if (state.currentView !== "wan" || !state.wanRendered) { renderWanInfo(state.wanInfo); state.wanRendered = true; }
    }

    if (devResp.status === "fulfilled" && devResp.value.code === 0) {
      state.devices = devResp.value.list || [];
    }

    if (statusResp.status === "fulfilled" && statusResp.value.code === 0) {
      renderDashboardStatus(state.status, state.initInfo, state.wanInfo);
    }

    if (devResp.status === "fulfilled" && devResp.value.code === 0) {
      renderDevices();
    }

    if (state.currentView === "mesh" && state.topoGraph && Object.keys(state.topoGraph).length) {
      renderMesh(state.topoGraph);
    }

    const drawerIp = document.getElementById("drawer-ip-text");
    if (drawerIp) drawerIp.textContent = `${state.lang === "en" ? "Gateway" : "Brama"}: ${state.ip}`;
    updateWizardFactoryBanner();

    // Odczyt rezerwacji, Wi-Fi, portów i zaawansowanych ustawień
    await fetchBindsAndPorts();
  } catch (e) {
    console.warn("Błąd odświeżania danych:", e);
  } finally { state.refreshing = false; }
}

async function fetchBindsAndPorts() {
  if (!state.connected || !state.stok) return;
  const session=state.stok;
  const calls=await Promise.allSettled([
    apiRequest("xqnetwork/macbind_info"), apiRequest("xqnetwork/wifi_detail_all"),
    apiRequest("misystem/get_ps_map"), apiRequest("xqnetwork/lan_info")
  ]);
  if (!state.connected || state.stok !== session) return;
  const available=item=>item.status === "fulfilled" && item.value && typeof item.value === "object" && (item.value.code === undefined || Number(item.value.code) === 0) ? item.value : null;
  const [bindResp,wifiResp,mapResp,lanResp]=calls.map(available);
  if (Array.isArray(bindResp?.list)) { state.binds=bindResp.list; renderBinds(); renderDevices(); }
  if (Array.isArray(wifiResp?.info)) {
    state.wifiInfo=wifiResp.info;
    state.wifiBsd=wifiResp.bsd !== undefined ? wifiResp.bsd : null;
    if (state.currentView !== "wifi" || !state.wifiRendered) { renderWifiInfo(state.wifiInfo,state.wifiBsd); state.wifiRendered=true; }
    if (state.currentView === "wifi" && !viewLoaded.has("wifi")) void loadViewData("wifi");
  }
  const rawPorts=mapResp?.ports ?? mapResp?.list;
  const rawLinks=lanResp?.linkList ?? lanResp?.info?.linkList;
  state.portsStatus=Array.isArray(rawPorts) ? rawPorts : [];
  state.portLinks=Array.isArray(rawLinks) ? rawLinks : [];
  renderPortsStatus(state.portsStatus,state.portLinks);
}

// ==========================================================================
// RENDEROWANIE WIDOKÓW
// ==========================================================================

// 1. Dashboard (Pulpit) - odwzorowanie 1:1 z gui.py L4795-4858
function renderDashboardStatus(s, init, wan) {
  // Model, ROM, Czas pracy i ID Routera
  const model = resolveRouterModel(init);
  const hwCode = init?.hardware ? ` (kod ${init.hardware})` : "";
  const fw = `${init?.romversion || "-"} (${init?.countrycode || "-"})`;
  const routerId = init?.routerId || init?.id || s?.hardware?.mac || "-";
  const rname = init?.routername || "";

  if (document.getElementById("dash-router-title")) {
    document.getElementById("dash-router-title").textContent = `Router: ${model} - '${rname}' (${state.ip})`;
  }
  if (document.getElementById("dash-model")) {
    document.getElementById("dash-model").textContent = `${model}${hwCode}`;
  }
  if (document.getElementById("dash-fw")) {
    document.getElementById("dash-fw").textContent = fw;
  }
  if (document.getElementById("dash-routerid")) {
    document.getElementById("dash-routerid").textContent = routerId;
  }

  const rawUp = s?.upTime || s?.uptime || 0;
  if (rawUp && document.getElementById("dash-uptime")) {
    document.getElementById("dash-uptime").textContent = formatUptime(rawUp);
  }

  // Obciążenie CPU (gui.py L5010-5020)
  const cpuObj = s?.cpu || {};
  let cpuLoad = parseFloat(cpuObj.load !== undefined ? cpuObj.load : (cpuObj.core || 0));
  if (isNaN(cpuLoad)) cpuLoad = 0;
  if (cpuLoad > 1.0) cpuLoad = cpuLoad / 100.0;
  const cpuPctNum = cpuLoad * 100;
  const cpuLabel = cpuPctNum < 1.0 ? "< 1%" : `${cpuPctNum.toFixed(1)}%`;
  const cpuBarWidth = cpuPctNum < 1.0 ? 1 : Math.min(100, cpuPctNum);
  if (document.getElementById("dash-cpu-val")) {
    document.getElementById("dash-cpu-val").textContent = cpuLabel;
  }
  if (document.getElementById("dash-cpu-bar")) {
    document.getElementById("dash-cpu-bar").style.width = `${cpuBarWidth}%`;
  }

  // Pamięć RAM (gui.py L4821-4835)
  const mem = s?.mem || {};
  let memUsage = parseFloat(mem.usage || 0);
  const rawTotal = String(mem.total || "").trim();
  let memTotal = parseFloat(rawTotal) || 0;
  if (/gb/i.test(rawTotal)) {
    memTotal = memTotal * 1024 * 1024 * 1024;
  } else if (/mb/i.test(rawTotal) || (memTotal > 0 && memTotal < 65536)) {
    memTotal = memTotal * 1024 * 1024;
  } else if (/kb/i.test(rawTotal)) {
    memTotal = memTotal * 1024;
  }
  if (memUsage > 1.0) memUsage = memUsage / 100.0;
  const memPct = (memUsage * 100).toFixed(1);
  const usedBytes = memTotal > 0 ? memUsage * memTotal : 0;
  const ramText = memTotal > 0 ? `${formatBytes(usedBytes)} / ${formatBytes(memTotal)} (${memPct}%)` : `${memPct}%`;
  
  if (document.getElementById("dash-ram-val")) {
    document.getElementById("dash-ram-val").textContent = ramText;
  }
  if (document.getElementById("dash-ram-bar")) {
    document.getElementById("dash-ram-bar").style.width = `${Math.min(100, parseFloat(memPct))}%`;
  }

  // Transfer WAN (bieżąca prędkość upspeed, nigdy skumulowany licznik upload!)
  const wanSpeed = s?.wan || {};
  const down = parseFloat(wanSpeed.downspeed || 0);
  const up = parseFloat(wanSpeed.upspeed || 0);
  if (document.getElementById("dash-down-speed")) {
    document.getElementById("dash-down-speed").textContent = formatSpeed(down);
  }
  if (document.getElementById("dash-up-speed")) {
    document.getElementById("dash-up-speed").textContent = formatSpeed(up);
  }

  // WAN IP & Serwery DNS na Dashboardzie
  if (wan) {
    const wanDetails = wan.info || wan;
    const ipv4 = wanDetails.ipv4;
    const wIp = (Array.isArray(ipv4) && ipv4.length > 0 && ipv4[0].ip) ? ipv4[0].ip : (wanDetails.ip || "-");
    const dnsList = extractWanDns(wanDetails);
    const dnsStr = dnsList.join(", ");
    
    if (document.getElementById("dash-wan-ip")) {
      document.getElementById("dash-wan-ip").textContent = wIp;
    }
    if (document.getElementById("dash-wan-dns")) {
      document.getElementById("dash-wan-dns").textContent = dnsStr || "-";
    }
  }

  // Podsumowanie: Diody LED i Tryb sieci
  const ledEl = document.getElementById("dash-led-status");
  if (ledEl) {
    if (state.ledStatus === 1) ledEl.textContent = state.lang === "en" ? "Enabled" : "Włączone";
    else if (state.ledStatus === 0) ledEl.textContent = state.lang === "en" ? "Disabled" : "Wyłączone";
    else ledEl.textContent = "--";
  }
  const modeEl = document.getElementById("dash-net-mode");
  if (modeEl) {
    const { netmode, hasSats } = getRouterRoleInfo();
    if ([1, 2, 3, 4].includes(netmode)) {
      modeEl.textContent = state.lang === "en" ? "Satellite / AP" : "Satelita / AP";
    } else if (hasSats) {
      modeEl.textContent = state.lang === "en" ? "Master (Mesh)" : "Router Główny (Mesh)";
    } else {
      modeEl.textContent = state.lang === "en" ? "Router (Standalone)" : "Router (Standalone)";
    }
  }
}

// 2. Urządzenia w sieci - z uwzględnieniem mapy rezerwacji DHCP i właściwych rodzajów połączeń
function renderDevices() {
  const container = document.getElementById("devices-container");
  if (!container) return;
  const query = (document.getElementById("dev-search-input")?.value || "").toLowerCase().trim();
  const showOffline = document.getElementById("dev-show-offline")?.checked ?? true;

  // Szybka mapa rezerwacji po MAC
  const bindsByMac = new Map();
  if (Array.isArray(state.binds)) {
    state.binds.forEach(b => {
      if (b.mac) bindsByMac.set(b.mac.toUpperCase().trim(), b);
    });
  }

  // Aktywne urządzenia MAC
  const activeMacs = new Set();
  const allList = [];

  state.devices.forEach(d => {
    const m = (d.mac || "").toUpperCase().trim();
    if (m) activeMacs.add(m);

    // Jeśli nazwa jest pusta lub domyślna "device_...", weź nazwę ze statycznej rezerwacji
    let dName = d.name || d.oname || "";
    if ((!dName || dName.toLowerCase().startsWith("device_")) && bindsByMac.has(m)) {
      dName = bindsByMac.get(m).name || dName;
    }
    if (!dName) dName = "Nieznane";

    allList.push({
      ...d,
      name: dName,
      mac: d.mac || "-",
      is_offline: false
    });
  });

  // Dodaj urządzenia offline ze statycznych rezerwacji DHCP
  if (showOffline && Array.isArray(state.binds)) {
    state.binds.forEach(b => {
      const bMac = (b.mac || "").toUpperCase().trim();
      if (!activeMacs.has(bMac)) {
        allList.push({
          name: b.name || b.origin_name || "Rezerwacja DHCP",
          ip: b.ip,
          mac: b.mac,
          is_offline: true,
          type: -1
        });
      }
    });
  }

  // Filtrowanie wyszukiwarki
  const filtered = allList.filter(d => {
    if (!query) return true;
    const name = (d.name || "").toLowerCase();
    const ip = extractIpString(d.ip || (d.ip?.[0]?.ip)).toLowerCase();
    const mac = (d.mac || "").toLowerCase();
    return name.includes(query) || ip.includes(query) || mac.includes(query);
  });
  sortNetworkEntries(filtered, document.getElementById("dev-sort-select")?.value);

  document.getElementById("nav-badge-devs").textContent = state.devices.length;
  if (document.getElementById("dash-dev-count")) {
    document.getElementById("dash-dev-count").textContent = state.devices.length;
  }

  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">Brak pasujących urządzeń w sieci.</div>`;
    return;
  }

  // Mapa węzłów Mesh (parent MAC/id -> nazwa węzła) dla widoku urządzeń
  const graph = state.topoGraph || {};
  const leafs = Array.isArray(graph.leafs) ? graph.leafs : (Array.isArray(graph.re) ? graph.re : []);
  const nodeNameByKey = new Map();
  const hasMeshNodes = leafs.length > 0 || state.devices.some(dev => Number(dev.isap) > 0);
  if (hasMeshNodes) {
    const masterLabel = cleanModelName(graph.hardware === "RC06" ? "BE7000 (Master)" : (graph.name || "Router Główny"));
    if (graph.mac) nodeNameByKey.set(String(graph.mac).toUpperCase().trim(), masterLabel);
    if (graph.id) nodeNameByKey.set(String(graph.id).toUpperCase().trim(), masterLabel);
    leafs.forEach(sat => {
      const sLabel = cleanModelName(sat.name || (sat.hardware === "RN02" ? "BE6500" : sat.hardware) || "Satelita");
      if (sat.mac) nodeNameByKey.set(String(sat.mac).toUpperCase().trim(), sLabel);
      if (sat.id) nodeNameByKey.set(String(sat.id).toUpperCase().trim(), sLabel);
    });
  }

  container.innerHTML = filtered.map(d => {
    const conn = getDeviceConnInfo(d);
    const dMacUpper = (d.mac || "").toUpperCase().trim();
    const isBound = bindsByMac.has(dMacUpper);
    const ipStr = extractIpString(d.ip || (d.ip?.[0]?.ip));

    const ipStats = Array.isArray(d.ip) ? (d.ip.find(item => Number(item?.active) === 1) || d.ip[0] || {}) : {};
    const downSpeed = formatSpeed(d.statistics?.downspeed ?? ipStats.downspeed ?? 0);
    const upSpeed = formatSpeed(d.statistics?.upspeed ?? ipStats.upspeed ?? 0);
    const onlineSec = parseInt(d.statistics?.online || ipStats.online || d.uptime || 0);
    const uptimeStr = d.is_offline ? "Brak w sieci" : (onlineSec > 0 ? formatUptime(onlineSec) : "<1m");

    const auth = d.authority || {};
    const wanAllowed = auth.wan === undefined ? true : (auth.wan === 1);
    const isAdmin = auth.admin === 1 || d.is_cur === 1 || Number(d.isap) > 0;
    const parentKey = String(d.parent || "").toUpperCase().trim();
    const nodeLabel = (!d.is_offline && hasMeshNodes && Number(d.isap || 0) === 0)
      ? (nodeNameByKey.get(parentKey) || (parentKey ? "" : (state.lang === "en" ? "Main Router" : "Router Główny")))
      : "";

    // Przyciski akcji
    let actionButtonsHtml = "";
    if (d.is_offline) {
      actionButtonsHtml = `
        <span class="badge badge-offline">Offline</span>
        <button class="btn-sm btn-secondary" onclick="openReserveModal(${escapeHtml(JSON.stringify(d.mac))}, ${escapeHtml(JSON.stringify(ipStr))}, ${escapeHtml(JSON.stringify(d.name))})">Edytuj</button>
        <button class="btn-sm btn-danger" onclick="deleteMacBind(${escapeHtml(JSON.stringify(d.mac))}, ${escapeHtml(JSON.stringify(d.name))})">Usuń</button>
      `;
    } else {
      // 1. Zarezerwowane vs Rezerwuj IP
      if (isBound) {
        actionButtonsHtml += `
          <span class="badge badge-bound">● Stałe IP</span>
          <button class="btn-sm btn-secondary" onclick="openReserveModal(${escapeHtml(JSON.stringify(d.mac))}, ${escapeHtml(JSON.stringify(ipStr))}, ${escapeHtml(JSON.stringify(d.name))})">Edytuj</button>
        `;
      } else if (d.mac && d.mac !== "-") {
        actionButtonsHtml += `
          <button class="btn-sm btn-primary" onclick="openReserveModal(${escapeHtml(JSON.stringify(d.mac))}, ${escapeHtml(JSON.stringify(ipStr))}, ${escapeHtml(JSON.stringify(d.name))})">+ Rezerwuj IP</button>
        `;
      }

      // 2. Blokada internetu WAN (zabezpieczenie admina i węzłów Mesh/AP)
      if (isAdmin) {
        actionButtonsHtml += `<span class="badge badge-admin">[Stacja Admina / AP]</span>`;
      } else {
        const btnCls = wanAllowed ? "btn-secondary" : "btn-danger";
        const btnTxt = wanAllowed ? "Blokuj Net" : "Odblokuj Net";
        actionButtonsHtml += `
          <button class="btn-sm ${btnCls}" onclick="toggleDeviceWanAccess(${escapeHtml(JSON.stringify(d.mac))}, ${wanAllowed})">${btnTxt}</button>
        `;
      }
    }

    return `
      <div class="device-card ${d.is_offline ? 'offline' : ''}">
        <div class="dev-main">
          <div class="dev-info-left">
            <div class="dev-name-row">
              <span class="dev-name">${escapeHtml(d.name)}</span>
              <span class="badge ${conn.cls}">${conn.label}</span>
              ${nodeLabel ? `<span class="badge badge-node">📡 ${escapeHtml(nodeLabel)}</span>` : ""}
            </div>
            <div class="dev-meta-row">
              <span class="ip-addr">${escapeHtml(ipStr)}</span>
              <span class="mac-addr">${escapeHtml(d.mac)}</span>
              <span class="dev-uptime">Czas: ${uptimeStr}</span>
            </div>
          </div>
          <div class="dev-actions">
            ${!d.is_offline ? `
              <div class="dev-traffic">
                <span class="text-success">↓ ${downSpeed}</span>
                <span class="text-info">↑ ${upSpeed}</span>
              </div>
            ` : ''}
            ${actionButtonsHtml}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// 3. Status i Konfiguracja WAN
function renderWanInfo(info) {
  if (!info) return;
  const det = info.details || {};
  const ipv4 = info.ipv4;
  const wIp = (Array.isArray(ipv4) && ipv4.length > 0 && ipv4[0].ip) ? ipv4[0].ip : (info.ip || "-");
  const wMask = (Array.isArray(ipv4) && ipv4.length > 0 && ipv4[0].mask) ? ipv4[0].mask : (info.mask || "-");
  const wGw = info.gateWay || info.gateway || "-";
  const dnsList = extractWanDns(info);
  const dnsStr = dnsList.join(", ") || "-";
  const wMac = info.mac || "-";
  const wMtu = det.mtu || info.mtu || "";

  // Dashboard WAN
  if (document.getElementById("dash-wan-ip")) document.getElementById("dash-wan-ip").textContent = wIp;
  if (document.getElementById("dash-wan-dns")) document.getElementById("dash-wan-dns").textContent = dnsStr;

  // Widok WAN status
  if (document.getElementById("wan-stat-link")) {
    document.getElementById("wan-stat-link").textContent = info.link == null ? "Brak danych" : String(info.link) === "1" ? "● Połączony (Link UP)" : "○ Rozłączony / Brak kabla";
    document.getElementById("wan-stat-link").className = String(info.link) === "1" ? "val bold text-success" : "val bold text-danger";
  }
  if (document.getElementById("wan-stat-proto")) {
    document.getElementById("wan-stat-proto").textContent = (det.wanType || info.proto || "-").toUpperCase();
  }
  if (document.getElementById("wan-stat-ip")) document.getElementById("wan-stat-ip").textContent = wIp;
  if (document.getElementById("wan-stat-mask")) document.getElementById("wan-stat-mask").textContent = wMask;
  if (document.getElementById("wan-stat-gw")) document.getElementById("wan-stat-gw").textContent = wGw;
  if (document.getElementById("wan-stat-dns")) document.getElementById("wan-stat-dns").textContent = dnsStr;
  if (document.getElementById("wan-stat-mac")) document.getElementById("wan-stat-mac").textContent = wMac;
  if (document.getElementById("wan-stat-mtu")) document.getElementById("wan-stat-mtu").textContent = wMtu || "-";
  if (info.uptime && document.getElementById("wan-stat-uptime")) {
    document.getElementById("wan-stat-uptime").textContent = formatUptime(info.uptime);
  }

  // Wypełnienie formularza konfiguracji WAN
  const wanType = (det.wanType || info.proto || "pppoe").toLowerCase();
  const select = document.getElementById("wan-type-select");
  if (select) {
    select.value = wanType;
    updateWanFormVisibility(wanType);
  }

  // Pola PPPoE
  if (det.username !== undefined && document.getElementById("wan-pppoe-user")) {
    document.getElementById("wan-pppoe-user").value = det.username || "";
  }
  if (det.password !== undefined && document.getElementById("wan-pppoe-pwd")) {
    document.getElementById("wan-pppoe-pwd").value = det.password || "";
  }

  // Pola Static IP
  if (document.getElementById("wan-static-ip")) document.getElementById("wan-static-ip").value = wIp !== "-" ? wIp : "";
  if (document.getElementById("wan-static-mask")) document.getElementById("wan-static-mask").value = wMask !== "-" ? wMask : "";
  if (document.getElementById("wan-static-gw")) document.getElementById("wan-static-gw").value = wGw !== "-" ? wGw : "";

  // MTU
  if (document.getElementById("wan-mtu-input")) {
    document.getElementById("wan-mtu-input").value = wMtu;
  }

  // Własne DNS
  const hasCustomDns = String(det.custom_dns) === "1" || (Array.isArray(dnsList) && dnsList.length > 0 && wanType === "pppoe");
  const dnsChk = document.getElementById("wan-custom-dns-chk");
  const dnsBox = document.getElementById("wan-dns-box");
  if (dnsChk) {
    dnsChk.checked = hasCustomDns;
  }
  if (dnsBox) {
    if (hasCustomDns) {
      dnsBox.classList.remove("hidden");
    } else {
      dnsBox.classList.add("hidden");
    }
  }
  if (Array.isArray(dnsList) && dnsList.length >= 1 && document.getElementById("wan-dns1")) {
    document.getElementById("wan-dns1").value = dnsList[0] || "";
  }
  if (Array.isArray(dnsList) && dnsList.length >= 2 && document.getElementById("wan-dns2")) {
    document.getElementById("wan-dns2").value = dnsList[1] || "";
  }
}

function updateWanFormVisibility(type) {
  const secPppoe = document.getElementById("wan-sec-pppoe");
  const secStatic = document.getElementById("wan-sec-static");
  if (!secPppoe || !secStatic) return;

  if (type === "pppoe") {
    secPppoe.classList.remove("hidden");
    secStatic.classList.add("hidden");
  } else if (type === "static") {
    secPppoe.classList.add("hidden");
    secStatic.classList.remove("hidden");
  } else {
    // dhcp
    secPppoe.classList.add("hidden");
    secStatic.classList.add("hidden");
  }
}

// 4. Rezerwacje DHCP (macbind_info) - układ kart bez przewijania w poziomie
function renderBinds() {
  const container = document.getElementById("binds-list-container");
  if (!container) return;
  const query = (document.getElementById("dhcp-search-input")?.value || "").toLowerCase().trim();
  document.getElementById("nav-badge-binds").textContent = state.binds.length;

  const filtered = state.binds.filter(b => {
    if (!query) return true;
    const name = (b.name || b.origin_name || "").toLowerCase();
    const ip = extractIpString(b.ip).toLowerCase();
    const mac = (b.mac || "").toLowerCase();
    return name.includes(query) || ip.includes(query) || mac.includes(query);
  });
  sortNetworkEntries(filtered, document.getElementById("bind-sort-select")?.value);

  const isEn = state.lang === "en";
  if (filtered.length === 0) {
    container.innerHTML = `<div class="empty-state">${isEn ? "No static DHCP reservations configured." : "Brak skonfigurowanych rezerwacji DHCP."}</div>`;
    return;
  }

  container.innerHTML = filtered.map(b => {
    const ipStr = extractIpString(b.ip);
    const bName = b.name || b.origin_name || (isEn ? "Unnamed" : "Bez nazwy");
    return `
      <div class="device-card">
        <div class="dev-main">
          <div class="dev-info-left">
            <div class="dev-name-row">
              <span class="dev-name">${escapeHtml(bName)}</span>
            </div>
            <div class="dev-meta-row">
              <span class="ip-addr">${escapeHtml(ipStr)}</span>
              <span class="mac-addr">${escapeHtml(b.mac)}</span>
            </div>
          </div>
          <div class="dev-actions">
            <button class="btn-secondary btn-sm" onclick="openReserveModal(${escapeHtml(JSON.stringify(b.mac))}, ${escapeHtml(JSON.stringify(ipStr))}, ${escapeHtml(JSON.stringify(bName))})">${isEn ? "Edit" : "Edytuj"}</button>
            <button class="btn-danger btn-sm" onclick="deleteMacBind(${escapeHtml(JSON.stringify(b.mac))}, ${escapeHtml(JSON.stringify(bName))})">${isEn ? "Delete" : "Usuń"}</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// 5. Wi-Fi i Pasma Radiowe (odwzorowanie 1:1 z Windows gui.py)
function setEncryptionSelect(id, code) {
  const select = document.getElementById(id);
  const value = String(code ?? "");
  if (!select) return;
  if (!value) {
    let option = select.querySelector('option[value=""]');
    if (!option) { option = document.createElement("option"); option.value = ""; option.textContent = "Brak danych o szyfrowaniu"; select.prepend(option); }
  } else if (![...select.options].some(option => option.value === value)) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value === "sae-mixed"
      ? "WPA2/WPA3 Personal (sae-mixed)"
      : (value === "sae" ? "WPA3 Personal (sae)" : `Szyfrowanie: ${value}`);
    select.append(option);
  }
  select.value = value;
}
// Move the same input elements between the shared section and the 2.4 GHz card.
// Reusing them preserves unsaved edits and their event listeners.
function setWifiPresentation(bsdOn) {
  const byId = id => document.getElementById(id);
  const common = byId("wifi-common-credentials");
  const fields = byId("wifi-2g-credentials-fields");
  const slot = byId("wifi-2g-credentials-slot");
  if (common && fields && slot) {
    (bsdOn ? common : slot).appendChild(fields);
    common.classList.toggle("hidden", !bsdOn);
  }
  const banner = byId("wifi-bsd-banner");
  if (banner) {
    banner.classList.toggle("hidden", !bsdOn);
    if (bsdOn) {
      banner.textContent = state.lang === "en"
        ? "★ Smart Connect is ENABLED: 2.4 GHz and 5 GHz bands share the same network name and password."
        : "★ Smart Connect jest WŁĄCZONY: pasma 2.4 GHz i 5 GHz korzystają ze wspólnej nazwy i hasła.";
    }
  }
  byId("wifi-5g-credentials-box")?.classList.toggle("hidden", bsdOn);
  const text = (id, pl, en) => { const el=byId(id); if (el) el.textContent=state.lang === "en" ? en : pl; };
  text("wifi-common-heading", "Wspólna sieć Wi-Fi", "Shared Wi-Fi network");
  text("wifi-2g-card-title", bsdOn ? "Parametry radiowe 2.4 GHz" : "Pasmo 2.4 GHz", bsdOn ? "2.4 GHz radio settings" : "2.4 GHz band");
  text("wifi-5g-card-title", bsdOn ? "Parametry radiowe 5 GHz" : "Pasmo 5 GHz", bsdOn ? "5 GHz radio settings" : "5 GHz band");
  text("wifi-2g-ssid-lbl", bsdOn ? "Wspólna nazwa (SSID):" : "Nazwa sieci (SSID 2.4G):", bsdOn ? "Shared network name (SSID):" : "Network name (SSID 2.4G):");
  text("wifi-2g-enc-lbl", bsdOn ? "Wspólne szyfrowanie:" : "Szyfrowanie 2.4G:", bsdOn ? "Shared encryption:" : "2.4G encryption:");
  text("wifi-2g-pwd-lbl", bsdOn ? "Wspólne hasło Wi-Fi:" : "Hasło Wi-Fi 2.4G:", bsdOn ? "Shared Wi-Fi password:" : "2.4G Wi-Fi password:");
}
function renderWifiInfo(info, bsd) {
  if (!Array.isArray(info)) return;
  const bsdKnown = bsd === 0 || bsd === 1 || bsd === "0" || bsd === "1";
  const bsdOn = (bsd === 1 || bsd === "1");
  state.wifiBsd = bsdKnown ? (bsdOn ? 1 : 0) : null;
  const bsdSwitch = document.getElementById("wifi-switch-smartconnect");
  if (bsdSwitch) { bsdSwitch.checked = bsdOn; bsdSwitch.disabled = !bsdKnown; }
  setWifiPresentation(bsdOn);
  const banner = document.getElementById("wifi-bsd-banner");
  if (banner && !bsdKnown) {
    banner.textContent = state.lang === "en" ? "The router did not report Smart Connect status. Saving Wi-Fi settings is unavailable." : "Router nie podał stanu Smart Connect. Zapis ustawień Wi-Fi jest niedostępny.";
    banner.classList.remove("hidden");
  } else if (banner) {
    banner.textContent = state.lang === "en" ? "Smart Connect is enabled: both bands share the network name and password." : "Smart Connect jest włączony: oba pasma korzystają ze wspólnej nazwy i hasła.";
  }

  // Odnalezienie pasm (2.4G = kanał <= 14 lub index 1, 5G = index 2)
  const wifi2g = info.find(w => parseInt(w.channel || 0) <= 14 && parseInt(w.wifiIndex || 1) === 1) || info[0];
  const wifi5g = info.find(w => parseInt(w.channel || 0) > 14 || parseInt(w.wifiIndex || 0) >= 2) || info[1];

  if (wifi2g) {
    state.wifiRawEnc2g = wifi2g.encryption || "";
    if (document.getElementById("wifi-2g-ssid")) document.getElementById("wifi-2g-ssid").value = wifi2g.ssid || "";
    if (document.getElementById("wifi-2g-pwd")) document.getElementById("wifi-2g-pwd").value = wifi2g.password || "";
    setEncryptionSelect("wifi-2g-enc", wifi2g.encryption);
    if (document.getElementById("wifi-2g-tx")) document.getElementById("wifi-2g-tx").value = wifi2g.txpwr || "max";
    if (document.getElementById("wifi-2g-channel")) document.getElementById("wifi-2g-channel").value = wifi2g.channel || "0";
    if (document.getElementById("wifi-2g-bw")) document.getElementById("wifi-2g-bw").value = wifi2g.bandwidth || "0";
    if (document.getElementById("wifi-2g-hidden")) document.getElementById("wifi-2g-hidden").checked = (Number(wifi2g.hidden) === 1);
    if (document.getElementById("wifi-2g-enable")) {
      const isOn = (Number(wifi2g.status ?? wifi2g.on ?? 1) === 1);
      document.getElementById("wifi-2g-enable").checked = isOn;
      document.getElementById("wifi-2g-enable-txt").textContent = isOn ? "Włączone" : "Wyłączone";
    }

    const status2 = wifi2g.status ?? wifi2g.on;
    const parts2 = [];
    if (wifi2g.channel !== undefined && wifi2g.channel !== null && wifi2g.channel !== "") parts2.push(`${state.lang === "en" ? "Channel" : "Kanał"}: ${String(wifi2g.channel) === "0" ? "Auto" : wifi2g.channel}`);
    if (wifi2g.bandwidth !== undefined && wifi2g.bandwidth !== null && wifi2g.bandwidth !== "") parts2.push(`${state.lang === "en" ? "Width" : "Szerokość"}: ${String(wifi2g.bandwidth) === "0" ? "Auto" : `${wifi2g.bandwidth} MHz`}`);
    if (status2 !== undefined && status2 !== null) parts2.push(`${state.lang === "en" ? "Status" : "Stan"}: ${Number(status2) === 1 ? (state.lang === "en" ? "Enabled" : "Włączone") : (state.lang === "en" ? "Disabled" : "Wyłączone")}`);
    if (document.getElementById("wifi-2g-summary")) document.getElementById("wifi-2g-summary").textContent = parts2.join(" | ") || "--";
  }

  if (wifi5g) {
    state.wifiRawEnc5g = wifi5g.encryption || "";
    if (document.getElementById("wifi-5g-ssid")) document.getElementById("wifi-5g-ssid").value = wifi5g.ssid || "";
    if (document.getElementById("wifi-5g-pwd")) document.getElementById("wifi-5g-pwd").value = wifi5g.password || "";
    setEncryptionSelect("wifi-5g-enc", wifi5g.encryption);
    if (document.getElementById("wifi-5g-tx")) document.getElementById("wifi-5g-tx").value = wifi5g.txpwr || "max";
    if (document.getElementById("wifi-5g-channel")) document.getElementById("wifi-5g-channel").value = wifi5g.channel || "0";
    if (document.getElementById("wifi-5g-bw")) document.getElementById("wifi-5g-bw").value = wifi5g.bandwidth || "0";
    if (document.getElementById("wifi-5g-hidden")) document.getElementById("wifi-5g-hidden").checked = (Number(wifi5g.hidden) === 1);
    if (document.getElementById("wifi-5g-enable")) {
      const isOn = (Number(wifi5g.status ?? wifi5g.on ?? 1) === 1);
      document.getElementById("wifi-5g-enable").checked = isOn;
      document.getElementById("wifi-5g-enable-txt").textContent = isOn ? "Włączone" : "Wyłączone";
    }

    const status5 = wifi5g.status ?? wifi5g.on;
    const parts5 = [];
    if (wifi5g.channel !== undefined && wifi5g.channel !== null && wifi5g.channel !== "") parts5.push(`${state.lang === "en" ? "Channel" : "Kanał"}: ${String(wifi5g.channel) === "0" ? "Auto" : wifi5g.channel}`);
    if (wifi5g.bandwidth !== undefined && wifi5g.bandwidth !== null && wifi5g.bandwidth !== "") parts5.push(`${state.lang === "en" ? "Width" : "Szerokość"}: ${String(wifi5g.bandwidth) === "0" ? "Auto" : `${wifi5g.bandwidth} MHz`}`);
    if (status5 !== undefined && status5 !== null) parts5.push(`${state.lang === "en" ? "Status" : "Stan"}: ${Number(status5) === 1 ? (state.lang === "en" ? "Enabled" : "Włączone") : (state.lang === "en" ? "Disabled" : "Wyłączone")}`);
    if (document.getElementById("wifi-5g-summary")) document.getElementById("wifi-5g-summary").textContent = parts5.join(" | ") || "--";
  }
}

// Konfiguracja Aimesh (Roaming Mesh)
function renderAimeshConfig(data) {
  if (!data) return;
  const isManual = data.manual_roaming_setting === 1 || data.manual_roaming_setting === "1";
  const roamChk = document.getElementById("wifi-adv-roam");
  const roamLbl = document.getElementById("wifi-adv-roam-lbl");
  const roamBox = document.getElementById("wifi-roam-box");

  if (roamChk) roamChk.checked = isManual;
  if (roamLbl) roamLbl.textContent = state.lang === "en" ? (isManual ? "Manual thresholds" : "Default") : (isManual ? "Ręczne progi" : "Domyślne");
  if (roamBox) {
    if (isManual) {
      roamBox.classList.remove("hidden");
    } else {
      roamBox.classList.add("hidden");
    }
  }

  if (data.roam_rssi_threshold1 && document.getElementById("wifi-roam-2g")) {
    document.getElementById("wifi-roam-2g").value = data.roam_rssi_threshold1;
  }
  if (data.roam_rssi_threshold2 && document.getElementById("wifi-roam-5g")) {
    document.getElementById("wifi-roam-5g").value = data.roam_rssi_threshold2;
  }
}

// 6. Porty Fizyczne 2.5G
function portRole(port) {
  const n=Number(port.port), svc=state.portServices || {};
  const includes=(value) => String(value ?? "").split(/[^0-9]+/).filter(Boolean).map(Number).includes(n);
  const wan=svc.multiwan, mapped=(Array.isArray(wan?.port_map) ? wan.port_map : []).find(x => Number(x.port) === n);
  const wanName=String(mapped?.name || "").toUpperCase();
  if (wanName === "WAN1" || wanName === "WAN") return "wan";
  if (Number(wan?.enable) === 1 && wanName === "WAN2") return "wan2";
  for (const role of ["lag","iptv","game"]) if (Number(svc[role]?.enable) === 1 && includes(svc[role]?.ports)) return role;
  const raw=String(port.service || "").toLowerCase();
  return ({multiwan:"wan2",wan1:"wan",gaming:"game"}[raw] || raw);
}
function getPortRecord(index, ports = state.portsStatus, links = state.portLinks) {
  const stored=(Array.isArray(ports) ? ports : []).find(p => p && Number(p.port) === index+1);
  if (stored) return stored;
  const link=links?.[index], candidate={port:index+1};
  // A link-list entry or an explicit service assignment provides evidence for the slot,
  // but neither an unknown role nor an unknown link is guessed.
  if (link !== undefined && link !== null) return candidate;
  if (portRole(candidate)) return candidate;
  return null;
}
function renderPortsStatus(ports, links = []) {
  const isEn = state.lang === "en";
  const roles = {wan:"role_wan1",wan2:"role_dualwan",lag:"role_lag",iptv:"role_iptv",game:"role_game",lan:"role_lan"};
  document.querySelectorAll("#ports-hardware-grid .port-card").forEach((card,idx) => {
    const port=getPortRecord(idx,ports,links), status=card.querySelector(".port-status"), badge=card.querySelector(".port-badge");
    card.className="port-card";
    if (!port) { card.classList.add("port-unknown"); status.textContent=isEn ? "Unknown state" : "Stan nieznany"; badge.textContent=isEn ? "Unknown role" : "Rola nieznana"; return; }
    const role=portRole(port), linkInfo=links[idx];
    let linked=role === "wan" ? state.wanInfo?.link : (linkInfo && typeof linkInfo === "object" ? (linkInfo.link ?? linkInfo.status) : linkInfo);
    if (linked == null) linked=port.link;
    const known=linked !== undefined && linked !== null && (Number(linked) === 0 || Number(linked) === 1), up=known && Number(linked) === 1;
    const speed=(linkInfo && typeof linkInfo === "object" ? (linkInfo.negotiated_speed ?? linkInfo.link_speed) : null) ?? port.negotiated_speed ?? port.link_speed;
    badge.textContent=roles[role] ? t(roles[role]) : (isEn ? "Unknown role" : "Rola nieznana"); badge.className="port-badge";
    card.classList.add(!known ? "port-unknown" : !up ? "port-inactive" : `port-role-${roles[role] ? role : "unknown"}`);
    status.className=`port-status ${up ? "status-up" : "status-down"}`;
    status.textContent=!known ? (isEn ? "Unknown state" : "Stan nieznany") : !up ? (isEn ? "○ Disconnected" : "○ Rozłączony") : `${isEn ? "● Connected" : "● Połączony"}${speed != null && speed !== "" ? ` (${speed})` : ""}`;
  });
}

// ==========================================================================
// OBSŁUGA INTERFEJSU (DRAWER, ZAKŁADKI, DYNAMICZNE FORMULARZE)
// ==========================================================================
function setupUI() {
  // 1. Hamburger i Drawer
  const btnHam = document.getElementById("btn-hamburger");
  const btnCloseDrawer = document.getElementById("btn-close-drawer");
  const drawer = document.getElementById("nav-drawer");
  const backdrop = document.getElementById("drawer-backdrop");

  const openDrawer = () => {
    document.getElementById("app-root").classList.add("drawer-open");
    backdrop.classList.add("open");
    btnHam.classList.remove("nav-pulse");
  };

  const closeDrawer = () => {
    document.getElementById("app-root").classList.remove("drawer-open");
    backdrop.classList.remove("open");
  };

  btnHam.addEventListener("click", openDrawer);
  btnCloseDrawer.addEventListener("click", closeDrawer);
  backdrop.addEventListener("click", closeDrawer);

  // Akordeon w menu bocznym
  document.querySelectorAll(".nav-group-header").forEach(header => {
    header.addEventListener("click", () => {
      const group = header.closest(".nav-group");
      group.classList.toggle("open");
    });
  });

  // Przełączanie widoków (natychmiastowe zamykanie drawera - 200ms)
  document.querySelectorAll(".nav-item, .btn-wizard[data-view]").forEach(item => {
    item.addEventListener("click", () => {
      const viewId = item.dataset.view;
      if (!viewId) return;

      document.querySelectorAll(".nav-item").forEach(i => i.classList.remove("active"));
      item.classList.add("active");

      document.querySelectorAll(".content-view").forEach(v => v.classList.remove("active"));
      const targetView = document.getElementById(`view-${viewId}`);
      if (targetView) targetView.classList.add("active");

      state.currentView = viewId;
      if (state.connected) loadViewData(viewId);
      setTimeout(closeDrawer, 200);
    });
  });

  // 2. Belka górna: Język PL/EN
  document.querySelectorAll("#lang-toggle button").forEach(btn => {
    btn.addEventListener("click", () => {
      state.lang = btn.dataset.lang;
      localStorage.setItem("xrm_lang", state.lang);
      document.querySelectorAll("#lang-toggle button").forEach(item => {
        item.classList.toggle("active", item === btn);
      });
      applyStaticTranslation();
      refreshDynamicTranslations();
    });
  });

  // Belka górna: Przełącznik układu (Auto / Telefon / Tablet)
  document.querySelectorAll("#layout-toggle button").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#layout-toggle button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.layout;
      applyLayoutMode(mode);
    });
  });

  // Belka górna: Odświeżanie
  document.getElementById("btn-global-refresh").addEventListener("click", async () => {
    const btn = document.getElementById("btn-global-refresh");
    btn.style.transform = "rotate(180deg)";
    await refreshData();
    if (state.connected && state.currentView !== "dashboard") { viewLoaded.delete(state.currentView); await loadViewData(state.currentView); }
    setTimeout(() => { btn.style.transform = "none"; }, 300);
  });

  // Belka górna: Auto-odświeżanie (4s)
  const autoChk = document.getElementById("chk-auto-refresh");
  autoChk.addEventListener("change", () => {
    if (autoChk.checked) {
      state.autoRefreshInterval = setInterval(refreshData, 4000);
    } else {
      clearInterval(state.autoRefreshInterval);
      state.autoRefreshInterval = null;
    }
  });

  // Belka górna: Połącz / Rozłącz
  document.getElementById("btn-connect").addEventListener("click", () => {
    if (state.connected) {
      disconnect();
    } else {
      openLoginModal();
    }
  });

  // 3. Widok WAN: Dropdown typu połączenia
  const wanTypeSelect = document.getElementById("wan-type-select");
  if (wanTypeSelect) {
    wanTypeSelect.addEventListener("change", () => {
      updateWanFormVisibility(wanTypeSelect.value);
    });
  }

  // WAN: Checkbox własnych DNS
  const wanCustomDnsChk = document.getElementById("wan-custom-dns-chk");
  const wanDnsBox = document.getElementById("wan-dns-box");
  if (wanCustomDnsChk && wanDnsBox) {
    wanCustomDnsChk.addEventListener("change", () => {
      if (wanCustomDnsChk.checked) {
        wanDnsBox.classList.remove("hidden");
      } else {
        wanDnsBox.classList.add("hidden");
      }
    });
  }

  // WAN: Presety MTU
  document.querySelectorAll(".mtu-presets button").forEach(btn => {
    btn.addEventListener("click", () => {
      const mtu = btn.dataset.mtu;
      document.getElementById("wan-mtu-input").value = mtu;
    });
  });

  // WAN: Zapis parametrów
  document.getElementById("btn-save-wan").addEventListener("click", async () => {
    if (!state.connected || !Object.keys(state.wanInfo).length) { alert("Najpierw odczytaj ustawienia WAN z routera."); return; }
    if (!confirm("Zapisać ustawienia WAN? Może to przerwać dostęp do Internetu.")) return;
    const wanType = document.getElementById("wan-type-select").value;
    const mtu = document.getElementById("wan-mtu-input").value;
    const customDns = document.getElementById("wan-custom-dns-chk").checked ? "1" : "0";
    const dns1 = document.getElementById("wan-dns1").value.trim();
    const dns2 = document.getElementById("wan-dns2").value.trim();

    const payload = { wanType, mtu };
    if (customDns === "1") {
      payload.peerdns = "0";
      payload.dns1 = dns1;
      payload.dns2 = dns2;
    } else {
      payload.peerdns = "1";
    }

    if (wanType === "pppoe") {
      if (!document.getElementById("wan-pppoe-user").value.trim() || !document.getElementById("wan-pppoe-pwd").value) { alert("Podaj nazwę użytkownika i hasło PPPoE."); return; }
      payload.pppoeName = document.getElementById("wan-pppoe-user").value.trim();
      payload.pppoePwd = document.getElementById("wan-pppoe-pwd").value;
    } else if (wanType === "static") {
      payload.staticIp = document.getElementById("wan-static-ip").value.trim();
      payload.staticMask = document.getElementById("wan-static-mask").value.trim();
      payload.staticGateway = document.getElementById("wan-static-gw").value.trim();
    }

    try {
      const res = await apiRequest("xqnetwork/set_wan", "POST", payload);
      if (res.code === 0) {
        alert(t("msg_save_success"));
        refreshData();
      } else {
        alert("Odpowiedź routera: " + (res.msg || res.code));
      }
    } catch (e) {
      alert("Błąd zapisu WAN: " + e.message);
    }
  });

  // 4. Wi-Fi: Przełącznik Smart Connect (BSD)
  const switchSmart = document.getElementById("wifi-switch-smartconnect");
  if (switchSmart) {
    switchSmart.addEventListener("change", () => {
      setWifiPresentation(switchSmart.checked);
    });
  }

  // Wi-Fi: Pokazywanie hasła
  const chkShow2g = document.getElementById("wifi-2g-show-pwd");
  if (chkShow2g) {
    chkShow2g.addEventListener("change", () => {
      const input = document.getElementById("wifi-2g-pwd");
      input.type = chkShow2g.checked ? "text" : "password";
    });
  }
  const btnToggle2g = document.getElementById("btn-toggle-2g-pwd");
  if (btnToggle2g) {
    btnToggle2g.addEventListener("click", () => {
      const input = document.getElementById("wifi-2g-pwd");
      input.type = input.type === "password" ? "text" : "password";
    });
  }
  const chkShow5g = document.getElementById("wifi-5g-show-pwd");
  if (chkShow5g) {
    chkShow5g.addEventListener("change", () => {
      const input = document.getElementById("wifi-5g-pwd");
      input.type = chkShow5g.checked ? "text" : "password";
    });
  }
  const btnToggle5g = document.getElementById("btn-toggle-5g-pwd");
  if (btnToggle5g) {
    btnToggle5g.addEventListener("click", () => {
      const input = document.getElementById("wifi-5g-pwd");
      input.type = input.type === "password" ? "text" : "password";
    });
  }

  // Wi-Fi: Zapis Ustawień Wi-Fi
  document.getElementById("btn-save-wifi").addEventListener("click", async () => {
    if (!state.connected || state.wifiInfo.length < 2 || state.wifiBsd === null) { alert("Najpierw odczytaj pełne ustawienia obu pasm Wi-Fi z routera."); return; }
    if (!confirm("Zapisać ustawienia Wi-Fi? Połączenie może zostać przerwane.")) return;
    const bsd = document.getElementById("wifi-switch-smartconnect").checked ? 1 : 0;
    const ssid2g = document.getElementById("wifi-2g-ssid").value.trim();
    const pwd2g = document.getElementById("wifi-2g-pwd").value;
    const enc2g = document.getElementById("wifi-2g-enc").value;
    const tx2g = document.getElementById("wifi-2g-tx").value;
    const ch2g = document.getElementById("wifi-2g-channel").value;
    const bw2g = document.getElementById("wifi-2g-bw").value;
    const hid2g = document.getElementById("wifi-2g-hidden").checked ? 1 : 0;
    const on2g = document.getElementById("wifi-2g-enable").checked ? 1 : 0;

    const tx5g = document.getElementById("wifi-5g-tx").value;
    const ch5g = document.getElementById("wifi-5g-channel").value;
    const bw5g = document.getElementById("wifi-5g-bw").value;
    const hid5g = document.getElementById("wifi-5g-hidden").checked ? 1 : 0;
    const on5g = document.getElementById("wifi-5g-enable").checked ? 1 : 0;

    let ssid5g = ssid2g;
    let pwd5g = pwd2g;
    let enc5g = enc2g;

    if (bsd === 0) {
      ssid5g = document.getElementById("wifi-5g-ssid").value.trim() || ssid2g;
      pwd5g = document.getElementById("wifi-5g-pwd").value || pwd2g;
      enc5g = document.getElementById("wifi-5g-enc").value || enc2g;
    }

    if (!ssid2g || !enc2g || (enc2g !== "none" && !pwd2g) || !ssid5g || !enc5g || (enc5g !== "none" && !pwd5g)) { alert("Podaj nazwy sieci i hasła dla zabezpieczonych pasm."); return; }
    const payload = {
      bsd: String(bsd), on1: String(on2g), ssid1: ssid2g, pwd1: pwd2g,
      encryption1: enc2g, channel1: ch2g, bandwidth1: bw2g, hidden1: String(hid2g), txpwr1: tx2g,
      on2: String(on5g), ssid2: ssid5g, pwd2: pwd5g, encryption2: enc5g,
      channel2: ch5g, bandwidth2: bw5g, hidden2: String(hid5g), txpwr2: tx5g,
      channel: ch2g, bandwidth: bw2g, txpwr: tx2g, channel50: ch5g,
      bandwidth50: bw5g, txpwr50: tx5g, isDFS: "0"
    };

    try {
      const res = await apiRequest("xqnetwork/set_all_wifi", "POST", payload);
      if (res.code === 0) {
        alert(t("msg_save_success"));
        refreshData();
      } else {
        alert("Odpowiedź routera: " + (res.msg || res.code));
      }
    } catch (e) {
      alert("Błąd zapisu Wi-Fi: " + e.message);
    }
  });

  // Wi-Fi: Zaawansowane przełączniki (Wi-Fi 5, TWT, MU-MIMO, MiConnect, Silence, Roaming)
  setupAdvancedWifiSwitches();

  // Wi-Fi: Karta dostępowa Wi-Fi modal
  setupWifiCardModal();

  // 5. Porty 2.5G: Rozwijany selektor ról
  const roleSelect = document.getElementById("ports-function-select");
  if (roleSelect) {
    roleSelect.addEventListener("change", () => {
      document.querySelectorAll(".port-subview").forEach(s => s.classList.add("hidden"));
      const targetId = `port-sec-${roleSelect.value}`;
      const sec = document.getElementById(targetId);
      if (sec) sec.classList.remove("hidden");
    });
  }

  setupAdditionalControls(); setupNatControls(); setupSystemEnhancements(); setupServices();

  // Wyszukiwarka urządzeń i rezerwacji
  document.getElementById("dev-search-input")?.addEventListener("input", renderDevices);
  document.getElementById("dev-show-offline")?.addEventListener("change", renderDevices);
  document.getElementById("dev-sort-select")?.addEventListener("change", renderDevices);
  document.getElementById("dhcp-search-input")?.addEventListener("input", renderBinds);
  document.getElementById("bind-sort-select")?.addEventListener("change", renderBinds);

  // Inicjalizacja modali
  setupLoginModal();
  setupReserveModal();
  setupSystemTools();
}

function renderMesh(graph) {
  const text = (id, value) => { const el = document.getElementById(id); if (el) el.textContent = String(value ?? "--"); };
  const hardware = {RC06:"Xiaomi Router 7000 (BE7000)", RN02:"Xiaomi Router BE6500"};
  const macByIp = new Map();
  (state.devices || []).forEach(d => {
    const ip = extractIpString(d.ip);
    if (ip && ip !== "-" && d.mac) macByIp.set(ip, d.mac);
  });

  const masterIp = graph.ip || state.ip;
  const masterMac = graph.mac || state.status?.hardware?.mac || state.wanInfo?.mac || macByIp.get(masterIp) || "--";
  const masterKeySet = new Set([masterMac, graph.id].filter(Boolean).map(v => String(v).toUpperCase().trim()));

  const leafs = Array.isArray(graph.leafs) ? graph.leafs : Array.isArray(graph.re) ? graph.re : null;
  const satellites = leafs ? [...leafs] : [];
  const known = new Set(satellites.map(node => extractIpString(node.ip)));
  for (const d of state.devices) {
    const ip = extractIpString(d.ip);
    if (Number(d.isap) > 0 && ip !== "-" && ip !== state.ip && !known.has(ip)) {
      satellites.push({name:d.name || d.oname,ip,mac:d.mac,hardware:d.hardware}); known.add(ip);
    }
  }

  // Przypisanie klientów do Mastera vs Satelitów
  const satKeyToIdx = new Map();
  const satClients = satellites.map((sat, idx) => {
    const sIp = extractIpString(sat.ip);
    const sMac = sat.mac || macByIp.get(sIp) || "";
    if (sMac) satKeyToIdx.set(String(sMac).toUpperCase().trim(), idx);
    if (sat.id) satKeyToIdx.set(String(sat.id).toUpperCase().trim(), idx);
    return [];
  });
  const masterClients = [];
  (state.devices || []).forEach(d => {
    if (Number(d.isap || 0) > 0) return;
    const pKey = String(d.parent || "").toUpperCase().trim();
    if (pKey && satKeyToIdx.has(pKey)) {
      satClients[satKeyToIdx.get(pKey)].push(d);
    } else if (!pKey || masterKeySet.has(pKey) || !satellites.length) {
      masterClients.push(d);
    } else {
      masterClients.push(d);
    }
  });

  const renderClientChips = (targetEl, clients) => {
    if (!targetEl) return;
    targetEl.replaceChildren();
    if (!clients.length) return;
    clients.forEach(c => {
      const chip = document.createElement("span");
      chip.className = "mesh-client-chip";
      const ip = extractIpString(c.ip);
      const name = c.name || c.oname || c.mac || "Klient";
      chip.textContent = `${name}${ip !== "-" ? " (" + ip + ")" : ""}`;
      targetEl.append(chip);
    });
  };

  text("mesh-master-name", [cleanModelName(hardware[graph.hardware] || graph.hardware || state.initInfo?.displayName || "Router"), graph.name].filter(Boolean).join(" - "));
  text("mesh-master-ip", masterIp);
  text("mesh-master-mac", masterMac);
  text("mesh-master-clients", Math.max(Number(graph.onlines ?? 0), masterClients.length));
  renderClientChips(document.getElementById("mesh-master-clients-list"), masterClients);

  const container = document.getElementById("mesh-satellites-list");
  container.replaceChildren();
  if (!satellites.length) {
    const empty = document.createElement("div"); empty.className="empty-state";
    empty.textContent = leafs ? "Nie wykryto dodatkowych węzłów Mesh." : "Router nie podał listy węzłów Mesh.";
    container.append(empty); return;
  }
  satellites.forEach((sat, idx) => {
    const sIp = extractIpString(sat.ip);
    const sMac = sat.mac || macByIp.get(sIp) || "--";
    const sClients = satClients[idx] || [];
    const card=document.createElement("div"); card.className="mesh-node-card satellite";
    const title=document.createElement("h3"); title.textContent=[cleanModelName(hardware[sat.hardware] || sat.hardware || "Satelita"), sat.name].filter(Boolean).join(" - ");
    const info=document.createElement("div"); info.className="node-meta";
    const parts=[`IP: ${sIp}`,`MAC: ${sMac}`];
    const cnt = Math.max(Number(sat.onlines ?? 0), sClients.length);
    parts.push(`Klienci: ${cnt}`);
    const link=String(sat.link_type || sat.backhaul || "").toLowerCase();
    if (link) parts.push(link.includes("wire") || link.includes("lan") ? "Połączenie kablowe" : "Połączenie Wi-Fi");
    info.textContent=parts.join("  |  ");
    card.append(title, info);
    if (sClients.length) {
      const chipsBox = document.createElement("div");
      chipsBox.className = "mesh-clients-list";
      renderClientChips(chipsBox, sClients);
      card.append(chipsBox);
    }
    if (sIp && sIp !== "-" && sIp !== state.ip) {
      const actions = document.createElement("div");
      actions.style.marginTop = "10px";
      const btnSwitch = document.createElement("button");
      btnSwitch.className = "btn-primary btn-sm";
      btnSwitch.textContent = state.lang === "en" ? "🔀 Switch to this node" : "🔀 Przełącz na ten węzeł";
      btnSwitch.onclick = () => switchToMeshNode(sIp, sat.name || "");
      actions.append(btnSwitch);
      card.append(actions);
    }
    container.append(card);
  });
}

async function switchToMeshNode(nodeIp, nodeName = "") {
  const isEn = state.lang === "en";
  const label = nodeName ? `'${nodeName}' (${nodeIp})` : nodeIp;
  const q = isEn
    ? `Switch active session to Mesh node ${label}?\n\nNote: In Mesh satellite mode only local controls (LED, OTA, Rename, LAN LAG, Reboot, Factory Reset) are active. Resetting or reconfiguring a satellite as an independent router while wired via its WAN port will cut off access from the main LAN.`
    : `Przełączyć bieżącą sesję na węzeł Mesh ${label}?\n\nUwaga: W trybie satelity Mesh działają tylko ustawienia lokalne (LED, OTA, Nazwa, LAG LAN, Restart, Reset fabryczny). Reset lub przełączenie satelity w tryb niezależnego routera (wpiętego przez port WAN) przerwie dostęp z sieci głównej.`;
  if (!confirm(q)) return;
  const pwd = state.savedPwd || "";
  disconnect();
  state.ip = nodeIp;
  localStorage.setItem("xrm_ip", nodeIp);
  const ipInput = $id("login-ip-input");
  if (ipInput) ipInput.value = nodeIp;
  const drawerIp = $id("drawer-ip-text");
  if (drawerIp) drawerIp.textContent = `${isEn ? "Gateway" : "Brama"}: ${nodeIp}`;
  if (pwd) {
    const ok = await loginWithPassword(pwd);
    if (!ok) {
      alert(isEn ? `Could not auto-login to ${nodeIp}. Please enter password.` : `Nie udało się zalogować automatycznie do ${nodeIp}. Wpisz hasło.`);
      openLoginModal();
    }
  } else {
    openLoginModal();
  }
}

// Data are loaded on demand so auto-refresh does not overwrite an edited form.
const viewLoaded = new Set();
const $id = id => document.getElementById(id);
async function loadViewData(view) {
  if (viewLoaded.has(view)) return;
  try {
    if (view === "services") {
      const [ddns,vpn,status,smart] = await Promise.allSettled([apiRequest("xqnetwork/ddns"),apiRequest("xqsystem/vpn"),apiRequest("xqsystem/vpn_status"),apiRequest("misystem/smartvpn_info")]);
      state.serviceSnapshot={ddns:ddns.status==="fulfilled" ? ddns.value : null,vpn:vpn.status==="fulfilled" ? vpn.value : null,status:status.status==="fulfilled" ? status.value : null,smart:smart.status==="fulfilled" ? smart.value : null};
      renderServices();
    } else if (view === "mesh") {
      const topo = await apiRequest("misystem/topo_graph");
      if (topo.code !== 0 || !topo.graph || typeof topo.graph !== "object") throw Error("Brak danych topologii");
      state.topoGraph = topo.graph;
      renderMesh(topo.graph);
    } else if (view === "reboot") {
      const isEn = state.lang === "en";
      const ledCtrl = getFeature("apps", "LED_control", "1");
      const hasNfc = getFeature("apps", "nfc", "0") === "1";
      const nfcBox = $id("nfc-controls-box");
      if (nfcBox) nfcBox.classList.toggle("hidden", !hasNfc);
      const reqs = [apiRequest("misystem/sys_time"), apiRequest("misystem/led")];
      if (ledCtrl === "3") {
        reqs.push(apiRequest("misystem/allled"), apiRequest("misystem/ethled"), apiRequest("misystem/effect_light"));
      }
      const results = await Promise.allSettled(reqs);
      const time = results[0].status === "fulfilled" ? results[0].value : null;
      const led = results[1].status === "fulfilled" ? results[1].value : null;
      const allLed = results[2]?.status === "fulfilled" ? results[2].value : null;
      const ethLed = results[3]?.status === "fulfilled" ? results[3].value : null;
      const effLed = results[4]?.status === "fulfilled" ? results[4].value : null;
      if (time && Number(time.code) === 0) {
        let tStr = "--";
        const tObj = (typeof time.time === "object" && time.time !== null) ? time.time : null;
        if (tObj && tObj.year) {
          const y = tObj.year;
          const m = String(tObj.month || 1).padStart(2, "0");
          const d = String(tObj.day || 1).padStart(2, "0");
          const hh = String(tObj.hour || 0).padStart(2, "0");
          const mm = String(tObj.min || 0).padStart(2, "0");
          const ss = String(tObj.sec || 0).padStart(2, "0");
          const tz = String(tObj.timezone || "");
          const tzShort = tz ? tz.split(",")[0] : "";
          const tzIdx = String(tObj.index || "");
          tStr = `${y}-${m}-${d} ${hh}:${mm}:${ss}${tzShort ? " (" + tzShort + ")" : ""}`;
          const tzSel = $id("system-tz-select");
          if (tzSel && (tzIdx || tz)) {
            let matchedIana = null;
            if (tzIdx) {
              const found = TZ_DISPLAY_LIST.find(item => TZ_INDEX_MAP[item.iana] === tzIdx);
              if (found) matchedIana = found.iana;
            }
            if (!matchedIana && tz) {
              const found = TZ_DISPLAY_LIST.find(item => {
                const p = TZ_POSIX_MAP[item.iana] || "";
                return p === tz || p.startsWith(tz);
              });
              if (found) matchedIana = found.iana;
            }
            if (matchedIana) tzSel.value = matchedIana;
          }
        } else if (typeof time.time === "string") {
          tStr = time.time;
        } else if (time.datetime || time.localtime) {
          tStr = String(time.datetime || time.localtime);
        }
        state.routerTimeStr = tStr;
        $id("system-router-time").textContent = `${isEn ? "Router time:" : "Czas routera:"} ${tStr}`;
      }
      const ledAvailable=led && (led.code === undefined || Number(led.code) === 0) && [0,1].includes(Number(led.status)) && led.status !== null && led.status !== undefined;
      $id("led-switch").disabled=!ledAvailable;$id("btn-save-led").disabled=!ledAvailable;
      if (ledAvailable) {
        state.ledStatus = Number(led.status);
        $id("led-switch").checked=state.ledStatus===1;
        $id("led-status-lbl").textContent=state.ledStatus===1 ? (isEn ? "Enabled" : "Włączone") : (isEn ? "Disabled" : "Wyłączone");
        const dashLed = $id("dash-led-status");
        if (dashLed) dashLed.textContent = state.ledStatus===1 ? (isEn ? "Enabled" : "Włączone") : (isEn ? "Disabled" : "Wyłączone");
      }
      const extraBox = $id("extra-leds-box");
      if (extraBox) {
        const showExtra = ledCtrl === "3";
        extraBox.classList.toggle("hidden", !showExtra);
        if (showExtra) {
          if (allLed && allLed.status !== undefined) $id("all-led-switch").checked = Number(allLed.status) === 1;
          if (ethLed && ethLed.status !== undefined) $id("eth-led-switch").checked = Number(ethLed.status) === 1;
          const effRow = $id("effect-light-row");
          if (effRow) {
            const hasEff = effLed && Number(effLed.code) === 0 && (effLed.status !== undefined || effLed.func !== undefined);
            effRow.classList.toggle("hidden", !hasEff);
            if (hasEff) {
              $id("effect-light-switch").checked = Number(effLed.status) === 1 || String(effLed.func || "").toLowerCase() === "on";
            }
          }
        }
      }
    } else if (view === "wifi") {
      if (!state.wifiInfo.length) throw Error("Brak danych Wi-Fi");
      const isEn = state.lang === "en";
      const first = state.wifiInfo[0] || {};
      const hasSilence = getFeature("wifi", "silence_switch", "0") === "1";
      const hasMlo = getFeature("wifi", "mlo", "0") === "1";
      const hasSplit5g = getFeature("wifi", "split5g", "0") === "1";
      $id("wifi-adv-silence-row")?.classList.toggle("hidden", !hasSilence);
      $id("wifi-adv-mlo-row")?.classList.toggle("hidden", !hasMlo);
      $id("wifi-adv-split5g-row")?.classList.toggle("hidden", !hasSplit5g);

      const calls = await Promise.allSettled([
        apiRequest("xqnetwork/get_twt"),
        apiRequest("xqnetwork/get_miotrelay_switch"),
        hasSilence ? apiRequest("xqnetwork/get_wifi_silence") : Promise.resolve({ code: -1 }),
        apiRequest("xqnetwork/get_aimesh_config"),
        hasMlo ? apiRequest("xqnetwork/get_hostap_mlo") : Promise.resolve({ code: -1 })
      ]);
      const set = (id,value) => {
        if (value === undefined || value === null) return;
        const el=$id(`wifi-adv-${id}`);
        if (!el) return;
        el.checked=Boolean(Number(value));
        el.disabled=false;
        const label=$id(`wifi-adv-${id}-lbl`);
        if(label) label.textContent=el.checked ? (isEn ? "Enabled" : "Włączone") : (isEn ? "Disabled" : "Wyłączone");
      };
      if (first.ax !== undefined) set("w5", Number(first.ax) === 0 ? 1 : 0);
      if (first.txbf !== undefined) set("mimo", [1,3].includes(Number(first.txbf)) ? 1 : 0);
      if (calls[0].status === "fulfilled" && calls[0].value.code === 0) set("twt", calls[0].value.status);
      if (calls[1].status === "fulfilled" && calls[1].value.code === 0) set("miotrelay", calls[1].value.enabled ?? calls[1].value.switch);
      if (hasSilence && calls[2].status === "fulfilled" && calls[2].value.code === 0) set("silence", calls[2].value.on ?? calls[2].value.status);
      if (calls[3].status === "fulfilled" && calls[3].value.code === 0 && calls[3].value.manual_roaming_setting !== undefined) {
        state.aimesh = calls[3].value;
        renderAimeshConfig(calls[3].value); $id("wifi-adv-roam").disabled=false;
      }
      if (hasMlo && calls[4].status === "fulfilled" && calls[4].value.code === 0) {
        set("mlo", calls[4].value.mlo_enable);
      }
      if (hasMlo) {
        const mloNeedsTri = hasSplit5g && state.wifiInfo.length < 3;
        const mloEl = $id("wifi-adv-mlo"), mloDesc = $id("wifi-adv-mlo-desc");
        if (mloEl && mloNeedsTri) mloEl.disabled = true;
        if (mloDesc) {
          if (!mloDesc.dataset.orig) mloDesc.dataset.orig = mloDesc.textContent;
          mloDesc.textContent = mloNeedsTri ? (isEn
            ? "MLO is unavailable: on this model it combines two 5 GHz bands and works only in tri-band mode (2.4 + 5.2 + 5.8 GHz). Enable tri-band mode in the router (default is dual-band). The phone must support dual-5 GHz MLO, and range will be shorter."
            : "MLO jest nieaktywne: w tym modelu łączy dwa pasma 5 GHz i działa tylko w trybie trójpasmowym (2.4 + 5.2 + 5.8 GHz). Włącz tryb trójpasmowy w routerze (domyślnie jest dwupasmowy). Telefon musi obsługiwać MLO dual 5 GHz, a zasięg będzie słabszy.") : mloDesc.dataset.orig;
          mloDesc.classList.toggle("text-warning", mloNeedsTri);
        }
      }
      if (hasSplit5g) {
        set("split5g", state.wifiInfo.length >= 3 ? 1 : 0);
      }
    } else if (view === "lan") {
      const [lan, dhcp] = await Promise.all([apiRequest("xqnetwork/lan_info"), apiRequest("xqnetwork/lan_dhcp")]);
      const ipv4 = lan.info?.ipv4?.[0], info = dhcp.info;
      if (!ipv4?.ip || !ipv4.mask || !info || info.start === undefined || info.limit === undefined || !info.leasetime) throw Error("Niepełny odczyt LAN/DHCP");
      $id("lan-ip-input").value = ipv4.ip; $id("lan-mask-input").value = ipv4.mask || "";
      const prefix = ipv4.ip.split(".").slice(0, 3).join(".");
      $id("dhcp-start-input").value = `${prefix}.${info.start}`;
      $id("dhcp-end-input").value = `${prefix}.${Number(info.start) + Number(info.limit) - 1}`;
      const lease = String(info.leasetime || "").match(/^(\d+)\s*([mhsd]?)$/i);
      if (lease) $id("dhcp-lease-input").value = Math.round(Number(lease[1]) * ({h:60,d:1440,s:1/60}[lease[2].toLowerCase()] || 1));
      $id("dhcp-dns1-input").value = typeof info.dns1 === "string" ? info.dns1 : "";
      $id("dhcp-dns2-input").value = typeof info.dns2 === "string" ? info.dns2 : "";
      state.lanInfo = lan; state.lanDhcp = dhcp;
    } else if (view === "ports") {
      const services=["lag","multiwan","iptv","game"];
      state.portServices={};
      for (const id of ["lag","dualwan","iptv","game"]) {
        $id(`btn-save-${id}`).disabled=true;
        const toggle=$id(`${id}-enabled-chk`);toggle.disabled=true;toggle.checked=false;toggle.indeterminate=true;
        document.querySelectorAll(`#view-ports #${id}-port-select, #view-ports #${id}-ports-select, #view-ports #${id}-mode-select, #view-ports #${id}-vid-input`).forEach(control=>control.disabled=true);
      }
      const results=await Promise.allSettled(services.map(service => apiRequest(`misystem/get_ps_service?service=${service}`)));
      const available={};
      services.forEach((service,i) => {
        const r=results[i];
        if (r.status === "fulfilled" && r.value && r.value.code !== undefined && r.value.code !== null && Number(r.value.code) === 0 && readablePortService(service,r.value[service])) available[service]=r.value[service];
      });
      state.portServices=available;
      renderPortsStatus(state.portsStatus || [],state.portLinks || []);
      for (const [id,service] of [["lag","lag"],["dualwan","multiwan"],["iptv","iptv"],["game","game"]]) {
        const ok=readablePortService(service,available[service]);
        $id(`btn-save-${id}`).disabled=!ok;
        const toggle=$id(`${id}-enabled-chk`);toggle.disabled=!ok;toggle.indeterminate=!ok;
        document.querySelectorAll(`#view-ports #${id}-port-select, #view-ports #${id}-ports-select, #view-ports #${id}-mode-select, #view-ports #${id}-vid-input`).forEach(control=>control.disabled=!ok);
      }
      const missing=services.filter(service => !readablePortService(service,available[service]));
      $id("ports-read-status").textContent=missing.length ? `Nie udało się odczytać ustawień: ${missing.join(", ")}.` : "";
      const {lag,multiwan:wan,iptv,game}=available;
      if (lag) {
        $id("lag-enabled-chk").checked = Number(lag.enable) === 1;
        const lagPorts=String(lag.ports || "").match(/\d+/g);
        if (lagPorts?.length >= 2) $id("lag-ports-select").value=lagPorts.slice(0,2).join("+");
        $id("lag-mode-select").value=Number(lag.mode) === 2 ? "lacp" : "static";
      }
      if (wan) {
        $id("dualwan-enabled-chk").checked=Number(wan.enable) === 1;
        const wan2=(Array.isArray(wan.port_map) ? wan.port_map : []).find(p => p.name === "WAN2");
        if (wan2?.port) $id("dualwan-port-select").value=String(wan2.port);
        $id("dualwan-mode-select").value=Number(wan.policy?.mode) === 1 ? "failover" : "load";
      }
      for (const [name,data] of [["iptv",iptv],["game",game]]) if (data) {
        $id(`${name}-enabled-chk`).checked=Number(data.enable) === 1;
        if (data.ports) $id(`${name}-port-select`).value=String(data.ports);
      }
      if (iptv) $id("iptv-vid-input").value=Number(iptv.vid)>0 ? iptv.vid : "";
    } else if (view === "nat") {
      // Each part is independent: a failed DMZ or range request must not hide the others.
      const calls=await Promise.allSettled([
        natApi("dmz","GET",null,true), natApi("portforward?ftype=1","GET",null,true),
        natApi("portforward?ftype=2","GET",null,true), apiRequest("xqsystem/upnp")
      ]);
      const available = item => item.status === "fulfilled" && item.value && typeof item.value === "object" && (item.value.code === undefined || Number(item.value.code) === 0) ? item.value : null;
      const [dmz,singleResponse,rangeResponse,upnpResponse]=calls.map(available);
      const single=Array.isArray(singleResponse?.list) ? singleResponse.list : null;
      const range=Array.isArray(rangeResponse?.list) ? rangeResponse.list : null;
      const upnp=upnpResponse ? {...upnpResponse,code:0} : null;
      const dmzAvailable=dmz !== null && dmz.status !== undefined && dmz.status !== null && Number.isFinite(Number(dmz.status));
      if (dmzAvailable) {
        $id("dmz-enabled-chk").checked = Number(dmz.status) === 1;
        $id("dmz-ip-input").value = dmz.ip || dmz.lanip || "";
      }
      state.natHasRules = single !== null && range !== null ? single.length + range.length > 0 : null;
      state.natSnapshot={single,range,upnp,dmzAvailable};
      renderNat();
      const missing=[];
      if (single === null) missing.push("pojedynczych portów");
      if (range === null) missing.push("zakresów portów");
      if (!dmzAvailable) missing.push("DMZ");
      if (!upnp || upnp.status === undefined || upnp.status === null || ![0,1].includes(Number(upnp.status))) missing.push("UPnP");
      $id("nat-read-status").textContent = missing.length ? `Nie udało się odczytać: ${missing.join(", ")}. Spróbuj odświeżyć.` : "";
      $id("btn-save-dmz").disabled = !dmzAvailable || state.natHasRules === null;
      $id("dmz-enabled-chk").disabled = !dmzAvailable || state.natHasRules === null;
      $id("btn-add-nat-rule").disabled = single === null || !dmzAvailable;
      $id("btn-add-range").disabled = range === null || !dmzAvailable;
    } else if (view === "qos") {
      const qos = await apiRequest("misystem/qos_info");
      if (qos.code !== 0 || !qos.status) throw Error("Brak danych QoS");
      state.qosActive = Number(qos.status.on) === 1;
      $id("qos-enabled-chk").checked = state.qosActive;
      $id("qos-download").value = state.pendingQosBand?.download ?? qos.band?.download ?? "";
      $id("qos-upload").value = state.pendingQosBand?.upload ?? qos.band?.upload ?? "";
      const names = ["auto","game","web","video"];
      document.querySelectorAll("#qos-mode-selector button").forEach(b => b.classList.toggle("active", b.dataset.mode === names[Number(qos.status.mode)]));
    } else return;
    viewLoaded.add(view);
  } catch (e) { console.warn("Nie udało się odczytać danych widoku", view); }
}
function validBinaryState(value) { return value===0 || value===1 || value==="0" || value==="1"; }
function readablePortService(name, value) {
  if (!value || typeof value !== "object" || !validBinaryState(value.enable)) return false;
  if (name === "lag") return (String(value.ports || "").match(/\d+/g) || []).length >= 2 && [1,2,"1","2"].includes(value.mode);
  if (name === "multiwan") return Array.isArray(value.port_map) && value.port_map.some(p=>p?.name === "WAN2" && p.port) && value.policy && [0,1,"0","1"].includes(value.policy.mode);
  if (name === "iptv" || name === "game") return Boolean(value.ports);
  return false;
}
function validIPv4(s) { return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split(".").every(n => Number(n) <= 255); }
async function sendChange(view, endpoint, payload, question, method = "POST") {
  if (!state.connected || !viewLoaded.has(view)) { alert("Najpierw odczytaj bieżące ustawienia tego widoku z routera."); return false; }
  if (!confirm(question)) return false;
  try {
    const result = view === "nat" ? await natApi(endpoint.replace(/^xq(?:system|network)\//,""),method,payload,false) : await apiRequest(endpoint, method, payload);
    if (result.code !== 0) throw Error(result.msg || `kod ${result.code}`);
    alert("Router potwierdził zapis."); viewLoaded.delete(view); await loadViewData(view); return true;
  } catch (e) { alert("Nie udało się potwierdzić zmiany: " + e.message); return false; }
}
function updateWizardFactoryBanner() {
  const banner = $id("wiz-factory-banner");
  if (!banner) return;
  if (!state.connected) {
    banner.classList.add("hidden");
    return;
  }
  if (isFactoryReset(state.initInfo)) {
    banner.textContent = state.lang === "en"
      ? "Factory state detected (inited=0). The wizard will run native Xiaomi first-time initialization."
      : "Wykryto stan fabryczny routera (inited=0). Kreator wykona pełną inicjalizację pierwszego uruchomienia Xiaomi.";
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }
}

function setupAdditionalControls() {
  // Kreator - buduj selektory strefy i regionu (moze byc wywolane przed setupSystemEnhancements)
  buildTzSelect("wiz-tz-select");

  const wizProto = $id("wiz-proto");
  const syncWizProtoBoxes = () => {
    const v = wizProto?.value || "dhcp";
    $id("wiz-pppoe-box")?.classList.toggle("hidden", v !== "pppoe");
    $id("wiz-static-box")?.classList.toggle("hidden", v !== "static");
  };
  wizProto?.addEventListener("change", syncWizProtoBoxes);
  syncWizProtoBoxes();

  const wizSamePwd = $id("wiz-same-pwd");
  const syncWizAdminBox = () => {
    $id("wiz-admin-pwd-box")?.classList.toggle("hidden", wizSamePwd?.checked ?? true);
  };
  wizSamePwd?.addEventListener("change", syncWizAdminBox);
  syncWizAdminBox();

  // Kreator - przycisk Zastosuj i Uruchom Router
  const btnWizApply = $id("btn-wizard-apply");
  if (btnWizApply) {
    btnWizApply.disabled = false;
    btnWizApply.title = "";
    btnWizApply.addEventListener("click", async () => {
      if (!state.connected) return alert("Najpierw połącz się z routerem.");
      const proto = $id("wiz-proto")?.value || "dhcp";
      const ssid = $id("wiz-ssid")?.value.trim() || "";
      const wifiPwd = $id("wiz-pwd")?.value.trim() || "";
      const samePwd = $id("wiz-same-pwd")?.checked ?? true;
      const adminPwd = samePwd ? wifiPwd : ($id("wiz-admin-pwd")?.value.trim() || "");
      const tzIana = $id("wiz-tz-select")?.value || "";
      const tzPosix = TZ_POSIX_MAP[tzIana] || "";
      const tzIdx = TZ_INDEX_MAP[tzIana] || "2.54";

      if (!ssid) return alert("Podaj nazwę sieci Wi-Fi (SSID).");
      if (wifiPwd && wifiPwd.length < 8) return alert("Hasło Wi-Fi musi mieć co najmniej 8 znaków.");
      if (isFactoryReset(state.initInfo) && adminPwd.length < 8) {
        return alert("Dla nowego/zresetowanego routera hasło administratora musi mieć co najmniej 8 znaków.");
      }
      if (proto === "pppoe" && (!$id("wiz-pppoe-user")?.value.trim() || !$id("wiz-pppoe-pwd")?.value)) {
        return alert("Podaj login i hasło PPPoE.");
      }
      if (proto === "static" && (!validIPv4($id("wiz-static-ip")?.value.trim() || "") || !validIPv4($id("wiz-static-mask")?.value.trim() || "") || !validIPv4($id("wiz-static-gw")?.value.trim() || ""))) {
        return alert("Podaj poprawne IP, maskę i bramę dla statycznego WAN.");
      }

      let summary = `Typ WAN: ${proto.toUpperCase()}\nSSID: ${ssid}`;
      if (tzIana) summary += `\nStrefa czasowa: ${tzIana} (${tzPosix || "nieznana"})`;
      if (!confirm(`Zastosować ustawienia na routerze?\n\n${summary}`)) return;

      btnWizApply.disabled = true;
      const errors = [];

      if (isFactoryReset(state.initInfo)) {
        // Protokół fabrycznej inicjalizacji Xiaomi (inited == 0)
        try {
          if (proto === "dhcp") {
            await apiRequest("xqnetwork/set_wan_new", "POST", { wanType: "dhcp", autoset: "1" }).catch(() => {});
          } else if (proto === "pppoe") {
            const wRes = await apiRequest("xqnetwork/set_wan", "POST", {
              wanType: "pppoe",
              pppoeName: $id("wiz-pppoe-user").value.trim(),
              pppoePwd: $id("wiz-pppoe-pwd").value
            });
            if (wRes.code !== 0) errors.push(`WAN: ${wRes.msg || wRes.code}`);
          } else if (proto === "static") {
            const wRes = await apiRequest("xqnetwork/set_wan", "POST", {
              wanType: "static",
              staticIp: $id("wiz-static-ip").value.trim(),
              staticMask: $id("wiz-static-mask").value.trim(),
              staticGateway: $id("wiz-static-gw").value.trim()
            });
            if (wRes.code !== 0) errors.push(`WAN: ${wRes.msg || wRes.code}`);
          }

          const pwdPack = await shaPasswordChange("admin", adminPwd);
          const initPayload = {
            locale: "zh_CN",
            name: ssid,
            encryption: wifiPwd ? "mixed-psk" : "none",
            txpwr: "1",
            update: "0",
            bw160: "1",
            bsd: "1",
            ssid,
            password: wifiPwd,
            nonce: pwdPack.nonce,
            oldPwd: pwdPack.oldPwd,
            newPwd: pwdPack.newPwd,
            newPwd256: pwdPack.newPwd256,
            routerPwd: adminPwd
          };
          const rInit = await apiRequest("misystem/set_router_normal", "POST", initPayload);
          if (rInit.code !== 0) errors.push(`Inicjalizacja: ${rInit.msg || rInit.code}`);
        } catch (e) {
          errors.push(`Inicjalizacja: ${e.message}`);
        }
      } else {
        // Router już zainicjalizowany: WAN + Wi-Fi
        if (proto === "pppoe") {
          try {
            const r = await apiRequest("xqnetwork/set_wan", "POST", {
              wanType: "pppoe",
              pppoeName: $id("wiz-pppoe-user").value.trim(),
              pppoePwd: $id("wiz-pppoe-pwd").value
            });
            if (r.code !== 0) errors.push(`WAN: ${r.msg || r.code}`);
          } catch (e) { errors.push(`WAN: ${e.message}`); }
        } else if (proto === "static") {
          try {
            const r = await apiRequest("xqnetwork/set_wan", "POST", {
              wanType: "static",
              staticIp: $id("wiz-static-ip").value.trim(),
              staticMask: $id("wiz-static-mask").value.trim(),
              staticGateway: $id("wiz-static-gw").value.trim()
            });
            if (r.code !== 0) errors.push(`WAN: ${r.msg || r.code}`);
          } catch (e) { errors.push(`WAN: ${e.message}`); }
        }

        if (ssid) {
          try {
            const r = await apiRequest("xqnetwork/set_all_wifi", "POST", {
              bsd: "1", ssid1: ssid, ssid2: ssid,
              pwd1: wifiPwd, pwd2: wifiPwd,
              encryption1: wifiPwd ? "psk2+ccmp" : "none",
              encryption2: wifiPwd ? "psk2+ccmp" : "none",
              on1: "1", on2: "1", txpwr1: "max", txpwr2: "max",
              channel1: "0", channel2: "0", bandwidth1: "0", bandwidth2: "0",
              hidden1: "0", hidden2: "0", isDFS: "0"
            });
            if (r.code !== 0) errors.push(`Wi-Fi: ${r.msg || r.code}`);
          } catch(e) { errors.push(`Wi-Fi: ${e.message}`); }
        }
      }

      // 2. Ustaw strefę czasową i czas (POST zgodnie z oficjalnym LuCI)
      if (tzPosix) {
        try {
          const d = new Date(), pad = n => String(n).padStart(2, "0");
          const time = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
          const r = await setRouterTimeAndZone({ time, timezone: tzPosix, index: tzIdx });
          if (r.code !== 0) errors.push(`Czas/TZ: ${r.msg || r.code}`);
        } catch(e) { errors.push(`Czas/TZ: ${e.message}`); }
      }

      btnWizApply.disabled = false;
      if (errors.length) {
        alert(`Kreator zakończył z błędami:\n${errors.join("\n")}`);
      } else {
        alert("Kreator zakończył konfigurację routera.");
        void refreshData();
      }
    });
  }
  $id("btn-restart-wan").addEventListener("click", async () => {
    if (!state.connected || !confirm("Zrestartować połączenie WAN? Dostęp do Internetu zostanie przerwany.")) return;
    try {
      await apiRequest("xqnetwork/pppoe_stop");
      await new Promise(resolve => setTimeout(resolve, 1000));
      const result = await apiRequest("xqnetwork/pppoe_start");
      alert(result.code === 0 ? "Router potwierdził uruchomienie połączenia." : "Błąd routera: " + (result.msg || result.code));
    } catch (_) { alert("Nie udało się potwierdzić restartu WAN."); }
  });
  $id("btn-toggle-pppoe-pwd").addEventListener("click", () => { const el=$id("wan-pppoe-pwd"); el.type=el.type === "password" ? "text" : "password"; });
  $id("btn-save-lan-ip").addEventListener("click", () => {
    const ip=$id("lan-ip-input").value.trim(), mask=$id("lan-mask-input").value.trim();
    if (!validIPv4(ip) || !validIPv4(mask)) return alert("Podaj poprawny adres IP i maskę.");
    sendChange("lan", "xqnetwork/set_lan_ip", {ip,mask}, "Zmienić adres LAN? Połączenie z routerem może zostać przerwane.");
  });
  $id("btn-save-dhcp").addEventListener("click", () => {
    if (!state.connected || !state.lanInfo?.info?.ipv4?.[0] || !state.lanDhcp?.info) return alert("Najpierw odczytaj ustawienia LAN i DHCP.");
    const begin=$id("dhcp-start-input").value.trim(), endIP=$id("dhcp-end-input").value.trim(), lease=Number($id("dhcp-lease-input").value);
    if (state.lanInfo.info.ipv4[0].mask !== "255.255.255.0" || !validIPv4(begin) || !validIPv4(endIP) || begin.split(".").slice(0,3).join(".") !== endIP.split(".").slice(0,3).join(".")) return alert("Ta wersja obsługuje pulę DHCP tylko w podsieci /24. Podaj poprawny zakres.");
    const start=Number(begin.split(".")[3]), end=Number(endIP.split(".")[3]);
    if (start < 2 || end > 254 || end < start || !Number.isInteger(lease) || lease < 2 || lease > 2880) return alert("Niepoprawny zakres DHCP lub czas dzierżawy (2-2880 minut).");
    const dns1=$id("dhcp-dns1-input").value.trim(),dns2=$id("dhcp-dns2-input").value.trim(),old=state.lanDhcp.info;
    if ((dns1 && !validIPv4(dns1)) || (dns2 && !validIPv4(dns2))) return alert("Podaj poprawne adresy IPv4 serwerów DNS.");
    if ((old.dns1 && !dns1) || (old.dns2 && !dns2)) return alert("Nie potwierdzono sposobu usuwania adresu DNS. Wpisz adres DNS zamiast pozostawiać wcześniej wypełnione pole puste.");
    const payload={start,end,limit:end-start+1,leasetime:`${lease}m`,leasetimeNum:lease,leasetimeUnit:"m",ignore:"0"};
    if (dns1) payload.dns1=dns1; if (dns2) payload.dns2=dns2;
    sendChange("lan", "xqnetwork/set_lan_dhcp", payload, "Zapisać ustawienia serwera DHCP?");
  });
  for (const name of ["lag","dualwan","iptv","game"]) $id(`btn-save-${name}`).addEventListener("click", () => {
    const service=name === "dualwan" ? "multiwan" : name;
    if (!state.connected || !readablePortService(service,state.portServices?.[service])) return alert("Najpierw odczytaj pełne ustawienia wybranej funkcji portów.");
    const enable=$id(`${name}-enabled-chk`).checked ? 1 : 0;
    const payload={service:name === "dualwan" ? "multiwan" : name,enable};
    if (name === "lag") { payload.ports=$id("lag-ports-select").value.replace("+"," "); payload.mode=$id("lag-mode-select").value === "lacp" ? 2 : 1; }
    if (name === "dualwan") { payload.port=$id("dualwan-port-select").value; payload.mode=$id("dualwan-mode-select").value === "load" ? 0 : 1; }
    if (name === "iptv") { payload.ports=$id("iptv-port-select").value; payload.vid=$id("iptv-vid-input").value || -1; payload.profile=0; payload.priority=-1; }
    if (name === "game") payload.ports=$id("game-port-select").value;
    if (!payload.ports && name !== "dualwan") return alert("Wybierz poprawne porty.");
    sendChange("ports", "misystem/set_ps_service", payload, "Zmienić konfigurację portu? Połączenie sieciowe może zostać przerwane.");
  });
  $id("btn-save-dmz").addEventListener("click", () => {
    if (!state.connected || !viewLoaded.has("nat") || !state.natSnapshot?.dmzAvailable || state.natHasRules === null) return alert("Najpierw odczytaj pełne ustawienia DMZ i przekierowań.");
    const on=$id("dmz-enabled-chk").checked, ip=$id("dmz-ip-input").value.trim();
    if (on && (!validIPv4(ip) || state.natHasRules)) return alert(state.natHasRules ? "Najpierw usuń istniejące reguły przekierowania portów." : "Podaj poprawny adres IP.");
    sendChange("nat", on ? "xqsystem/set_dmz" : "xqsystem/dmz_off", on ? {ip} : null, "Zmienić ustawienia DMZ?", on ? "POST" : "GET");
  });
  $id("btn-add-nat-rule").addEventListener("click", async () => {
    if (!state.connected || !Array.isArray(state.natSnapshot?.single) || !state.natSnapshot?.dmzAvailable) return alert("Najpierw odczytaj reguły portów i stan DMZ.");
    const name=$id("nat-name-input").value.trim(), ip=$id("nat-target-ip").value.trim(), sport=Number($id("nat-ext-port").value), dport=Number($id("nat-int-port").value);
    if (!name || !validIPv4(ip) || !Number.isInteger(sport) || sport<1 || sport>65535 || !Number.isInteger(dport) || dport<1 || dport>65535) return alert("Uzupełnij nazwę, adres IP i numery portów 1-65535.");
    const proto={tcp:1,udp:2,all:3}[$id("nat-proto-select").value];
    if (await sendChange("nat", "xqsystem/add_redirect", {name,ip,sport,dport,proto}, "Dodać przekierowanie portu?")) {
      try { await applyNatAfterAccepted(); } catch (e) { alert(e.message); }
    }
  });
  $id("btn-save-qos-band").addEventListener("click", () => {
    const down=Number($id("qos-download").value), up=Number($id("qos-upload").value);
    if (!Number.isInteger(down) || down < 1 || !Number.isInteger(up) || up < 1) return alert("Podaj prędkości pobierania i wysyłania w Mbps.");
    if (!state.connected || !viewLoaded.has("qos")) return alert("Najpierw odczytaj ustawienia QoS.");
    if (!state.qosActive) { state.pendingQosBand={upload:up,download:down}; return alert("Prędkości zapamiętano w aplikacji. Zostaną wysłane po włączeniu QoS."); }
    sendChange("qos", "misystem/set_band", {upload:String(up),download:String(down),manual:"1"}, "Zapisać deklarowaną prędkość łącza?", "POST");
  });
  document.querySelectorAll("#qos-mode-selector button").forEach(b=>b.addEventListener("click",()=>document.querySelectorAll("#qos-mode-selector button").forEach(x=>x.classList.toggle("active",x===b))));
  $id("btn-save-qos").addEventListener("click", async () => {
    if (!state.connected || !viewLoaded.has("qos")) return alert("Najpierw odczytaj bieżące ustawienia QoS.");
    if (!confirm("Zmienić ustawienia QoS?")) return;
    try {
      const on=$id("qos-enabled-chk").checked ? 1 : 0;
      const mode={auto:0,game:1,web:2,video:3}[document.querySelector("#qos-mode-selector button.active").dataset.mode];
      const a=await apiRequest(`misystem/qos_switch?on=${on}`); if (a.code !== 0) throw Error(a.msg || a.code);
      if (on) {
        const b=await apiRequest(`misystem/qos_mode?mode=${mode}`); if (b.code !== 0) throw Error(b.msg || b.code);
        if (state.pendingQosBand) { const {upload,download}=state.pendingQosBand; const c=await apiRequest("misystem/set_band", "POST", {upload:String(upload),download:String(download),manual:"1"}); if(c.code!==0) throw Error(c.msg || c.code); state.pendingQosBand=null; }
      }
      alert("Router potwierdził zapis QoS."); viewLoaded.delete("qos"); await loadViewData("qos");
    } catch(e) { alert("Nie udało się potwierdzić całej zmiany QoS: " + e.message); }
  });
}

// Obsługa zaawansowanych przełączników Wi-Fi
function setupAdvancedWifiSwitches() {
  const mapping = {
    mlo: ["xqnetwork/set_hostap_mlo", on => ({mlo_enable:String(on)})],
    split5g: ["xqsystem/set_wifi_split", on => ({wifi_split:String(on)})],
    w5: ["xqnetwork/set_wifi_ax", on => ({ax:on ? "0" : "1",isDFS:"0"})],
    twt: ["xqnetwork/set_twt", on => ({on:String(on)})],
    mimo: ["xqnetwork/set_wifi_txbf", on => ({txbf:String(on),isDFS:"0"})],
    miotrelay: ["xqnetwork/miotrelay_switch", on => ({on:String(on)})],
    silence: ["xqnetwork/set_wifi_silence", on => ({on:String(on)})]
  };
  for (const [name,[endpoint,payload]] of Object.entries(mapping)) {
    const el=$id(`wifi-adv-${name}`); if (!el) continue; el.disabled=true;
    el.addEventListener("change", async () => {
      const next=el.checked ? 1 : 0;
      if (!state.connected) { el.checked=!el.checked; return; }
      if (name === "silence" && next && !confirm("Wyłączyć Wi-Fi do restartu routera? Połączenie zostanie przerwane.")) { el.checked=!el.checked; return; }
      if (name === "split5g" && !confirm(state.lang === "en" ? "Changing Dual-Band / Tri-Band (5G-1 + 5G-2) mode will reboot the router and disconnect all devices. Continue?" : "Zmiana trybu Dual-Band / Tri-Band (5G-1 + 5G-2) zrestartuje router i rozłączy urządzenia. Kontynuować?")) { el.checked=!el.checked; return; }
      el.disabled=true;
      try {
        const result=await apiRequest(endpoint,"POST",payload(next));
        if (result.code !== 0) throw Error(result.msg || result.code);
        const lbl = $id(`wifi-adv-${name}-lbl`);
        if (lbl) lbl.textContent = state.lang === "en" ? (next ? "Enabled" : "Disabled") : (next ? "Włączone" : "Wyłączone");
      } catch(e) { el.checked=!el.checked; alert("Nie udało się potwierdzić zmiany: " + e.message); }
      finally { el.disabled=false; }
    });
  }
  const roam=$id("wifi-adv-roam"), box=$id("wifi-roam-box"); roam.disabled=true;
  roam.addEventListener("change", async () => {
    if (!state.connected) { roam.checked=!roam.checked; return; }
    if (roam.checked) { box.classList.remove("hidden"); return; }
    try {
      const result=await apiRequest("xqnetwork/set_aimesh_config","POST",{manual_roaming_setting:"0"});
      if (result.code !== 0) throw Error(result.msg || result.code);
      box.classList.add("hidden");
    } catch(e) { roam.checked=true; alert("Nie udało się wyłączyć progów: " + e.message); }
  });
  $id("btn-save-roam").addEventListener("click", async () => {
    const r1=$id("wifi-roam-2g").value.trim(), r2=$id("wifi-roam-5g").value.trim();
    if (!state.connected || !viewLoaded.has("wifi") || !/^-[0-9]+$/.test(r1) || !/^-[0-9]+$/.test(r2)) return alert("Najpierw odczytaj ustawienia i podaj progi sygnału.");
    try {
      const result=await apiRequest("xqnetwork/set_aimesh_config","POST",{manual_roaming_setting:"1",roam_rssi_thr_2g:r1,roam_rssi_threshold1:r1,roam_rssi_thr_5g:r2,roam_rssi_threshold2:r2});
      alert(result.code === 0 ? "Router potwierdził ustawienia roamingu." : "Błąd routera: " + (result.msg || result.code));
    } catch(e) { alert("Nie udało się zapisać progów roamingu."); }
  });
}

// Obsługa modalu Karty Dostępowej Wi-Fi
function setupWifiCardModal() {
  const modal = document.getElementById("modal-wcard");
  const btnOpen = document.getElementById("btn-wifi-card");
  const btnClose = document.getElementById("btn-wcard-close");
  const btnCancel = document.getElementById("btn-wcard-cancel");
  const btnCopyPwd = document.getElementById("btn-wcard-copy-pwd");
  const btnCopyAll = document.getElementById("btn-wcard-copy-all");

  if (!modal || !btnOpen) return;

  const close = () => modal.classList.remove("open");
  btnClose?.addEventListener("click", close);
  btnCancel?.addEventListener("click", close);

  btnOpen.addEventListener("click", () => {
    const isSmart = document.getElementById("wifi-switch-smartconnect")?.checked ?? true;
    const ssid = document.getElementById("wifi-2g-ssid")?.value || "";
    const pwd = document.getElementById("wifi-2g-pwd")?.value || "";
    const enc = document.getElementById("wifi-2g-enc")?.value || "WPA2/WPA3";

    document.getElementById("wcard-type-badge").textContent = isSmart 
      ? "★ Domowa Sieć Wi-Fi (Smart Connect)" 
      : "★ Domowa Sieć Wi-Fi (Pasmo 2.4 GHz & 5 GHz)";
    document.getElementById("wcard-ssid-val").textContent = ssid;
    document.getElementById("wcard-enc-val").textContent = enc;
    document.getElementById("wcard-pwd-val").textContent = pwd || "(Brak hasła)";

    const qrBox = document.getElementById("wcard-qr-code");
    if (qrBox) qrBox.textContent = "Kod QR jest niedostępny w tej wersji.";

    modal.classList.add("open");
  });

  btnCopyPwd?.addEventListener("click", () => {
    const pwd = document.getElementById("wifi-2g-pwd")?.value || "";
    if (pwd) {
      navigator.clipboard.writeText(pwd).then(() => alert("Skopiowano hasło Wi-Fi!"));
    }
  });

  btnCopyAll?.addEventListener("click", () => {
    const ssid = document.getElementById("wifi-2g-ssid")?.value || "";
    const pwd = document.getElementById("wifi-2g-pwd")?.value || "";
    const text = `Sieć Wi-Fi: ${ssid}\nHasło: ${pwd}`;
    navigator.clipboard.writeText(text).then(() => alert("Skopiowano dane Wi-Fi do schowka!"));
  });
}

function applyLayoutMode(mode) {
  state.layout = mode;
  localStorage.setItem("xrm_layout", mode);
  const root = document.getElementById("app-root");
  root.classList.remove("mode-auto", "mode-phone", "mode-tablet");
  root.classList.add(`mode-${mode}`);
}

// ==========================================================================
// MODAL LOGOWANIA
// ==========================================================================
function setupLoginModal() {
  const modal = document.getElementById("modal-login");
  const btnClose = document.getElementById("btn-login-close");
  const btnCancel = document.getElementById("btn-login-cancel");
  const btnSubmit = document.getElementById("btn-login-submit");
  const pwdToggle = document.getElementById("btn-toggle-login-pwd");
  const pwdInput = document.getElementById("login-pwd-input");

  const close = () => modal.classList.remove("open");
  btnClose.addEventListener("click", close);
  btnCancel.addEventListener("click", close);

  // Przełącznik trybu logowania: Hasło vs Token Stok
  document.querySelectorAll("#login-mode-selector button").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#login-mode-selector button").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      const mode = btn.dataset.mode;
      if (mode === "pwd") {
        document.getElementById("login-sec-pwd").classList.remove("hidden");
        document.getElementById("login-sec-stok").classList.add("hidden");
      } else {
        document.getElementById("login-sec-pwd").classList.add("hidden");
        document.getElementById("login-sec-stok").classList.remove("hidden");
      }
    });
  });

  pwdToggle.addEventListener("click", () => {
    pwdInput.type = pwdInput.type === "password" ? "text" : "password";
  });

  btnSubmit.addEventListener("click", async () => {
    const ip = document.getElementById("login-ip-input").value.trim();
    if (ip) {
      state.ip = ip;
      localStorage.setItem("xrm_ip", ip);
    }

    const activeModeBtn = document.querySelector("#login-mode-selector button.active");
    const mode = activeModeBtn ? activeModeBtn.dataset.mode : "pwd";

    btnSubmit.disabled = true;
    btnSubmit.textContent = t("status_connecting");

    let success = false;
    if (mode === "pwd") {
      const pwd = pwdInput.value;
      success = await loginWithPassword(pwd);
      if (window.AndroidRouter) {
        if (success && document.getElementById("login-remember-pwd").checked) {
          if (!window.AndroidRouter.savePassword(state.ip, pwd)) alert("Zalogowano, ale nie udało się bezpiecznie zapamiętać hasła.");
        } else if (!document.getElementById("login-remember-pwd").checked) window.AndroidRouter.forgetPassword();
      }
    } else {
      const stokVal = document.getElementById("login-stok-input").value.trim();
      success = await loginWithStok(stokVal);
    }

    btnSubmit.disabled = false;
    btnSubmit.textContent = state.lang === "en" ? "Connect and log in" : "Połącz i Zaloguj";

    if (success) {
      close();
    } else {
      alert(`Nieprawidłowe hasło routera lub błąd połączenia z adresem: ${state.ip}`);
    }
  });
}

function openLoginModal() {
  const modal = document.getElementById("modal-login");
  document.getElementById("login-ip-input").value = state.ip;
  const saved = window.AndroidRouter ? window.AndroidRouter.readPassword(state.ip) : "";
  document.getElementById("login-pwd-input").value = saved;
  document.getElementById("login-remember-pwd").checked = Boolean(saved);
  modal.classList.add("open");
}

// ==========================================================================
// MODAL REZERWACJI DHCP (DODAWANIE / EDYCJA - mac_bind / mac_unbind)
// ==========================================================================
function setupReserveModal() {
  const modal = document.getElementById("modal-reserve");
  const btnClose = document.getElementById("btn-reserve-close");
  const btnCancel = document.getElementById("btn-reserve-cancel");
  const btnSave = document.getElementById("btn-reserve-save");

  const close = () => {
    modal.classList.remove("open");
    state.activeEditingIndex = -1;
  };

  btnClose.addEventListener("click", close);
  btnCancel.addEventListener("click", close);

  document.getElementById("btn-add-reserve-manual")?.addEventListener("click", () => {
    openReserveModal("", "192.168.31.", "");
  });

  btnSave.addEventListener("click", async () => {
    const name = document.getElementById("reserve-name-input").value.trim();
    const mac = document.getElementById("reserve-mac-input").value.trim().toUpperCase();
    const ip = document.getElementById("reserve-ip-input").value.trim();

    if (!name || !mac || !ip) {
      alert(t("msg_fill_all_fields"));
      return;
    }

    await saveMacBind(mac, ip, name);
    close();
  });
}

window.openReserveModal = function(mac = "", ip = "", name = "") {
  const isEn = state.lang === "en";
  document.getElementById("modal-reserve-title").textContent = mac
    ? (isEn ? "Edit / Save DHCP Reservation" : "Edycja / Zapis Rezerwacji DHCP")
    : (isEn ? "New DHCP Reservation" : "Nowa Rezerwacja DHCP");
  document.getElementById("reserve-name-input").value = name;
  document.getElementById("reserve-mac-input").value = mac;
  document.getElementById("reserve-ip-input").value = extractIpString(ip);
  document.getElementById("modal-reserve").classList.add("open");
};

// Zapis rezerwacji DHCP (mac_bind)
async function saveMacBind(mac, ip, name) {
  try {
    const dataJson = JSON.stringify([{ ip: ip, mac: mac, name: name }]);
    const res = await apiRequest("xqnetwork/mac_bind", "POST", { data: dataJson });
    if (res.code === 0) {
      alert(`${t("msg_res_saved")} ${name} (${ip})`);
      await fetchBindsAndPorts();
      renderDevices();
    } else {
      alert(`Odpowiedź routera: ${res.msg || res.code}`);
    }
  } catch (e) {
    alert(`Błąd zapisu rezerwacji: ${e.message}`);
  }
}

// Usuwanie rezerwacji DHCP (mac_unbind)
window.deleteMacBind = async function(mac, name) {
  if (!confirm(`${t("msg_confirm_delete_bind")} ${name} (${mac})?`)) return;
  try {
    const res = await apiRequest("xqnetwork/mac_unbind", "POST", { mac: mac });
    if (res.code === 0) {
      await fetchBindsAndPorts();
      renderDevices();
    } else {
      alert(`Odpowiedź routera: ${res.msg || res.code}`);
    }
  } catch (e) {
    alert(`Błąd usuwania rezerwacji: ${e.message}`);
  }
};

// Blokowanie / odblokowywanie WAN dla urządzenia
window.toggleDeviceWanAccess = async function(mac, currentAllowed) {
  const newWan = currentAllowed ? "0" : "1";
  const actionText = currentAllowed ? "zablokować" : "odblokować";
  if (!confirm(`Czy na pewno chcesz ${actionText} dostęp do Internetu dla ${mac}?`)) return;

  try {
    const res = await apiRequest("xqsystem/set_mac_filter", "POST", { mac, wan: newWan });
    if (res.code === 0) {
      await refreshData();
    } else {
      alert(`Odpowiedź routera: ${res.msg || res.code}`);
    }
  } catch (e) {
    alert(`Błąd zmiany uprawnień WAN: ${e.message}`);
  }
};

// ==========================================================================
// MODAL KOPII I PRZYWRACANIA JSON
// ==========================================================================
// ==========================================================================
// NARZĘDZIA SYSTEMOWE (LED, PING, REBOOT)
// ==========================================================================
function setupSystemTools() {
  // LED (główna dioda + dodatkowe LED dla modeli z LED_control == 3)
  const ledSw = document.getElementById("led-switch");
  const ledLbl = document.getElementById("led-status-lbl");
  if (ledSw) {
    ledSw.addEventListener("change", () => {
      ledLbl.textContent = state.lang === "en" ? (ledSw.checked ? "Enabled" : "Disabled") : (ledSw.checked ? "Włączone" : "Wyłączone");
    });
  }

  document.getElementById("btn-save-led")?.addEventListener("click", async () => {
    if (!state.connected || !viewLoaded.has("reboot")) return alert("Najpierw odczytaj stan diod.");
    const stateVal = ledSw.checked ? "1" : "0";
    try {
      const res = await apiRequest("misystem/led", "POST", { on: stateVal });
      const extraBox = $id("extra-leds-box");
      if (extraBox && !extraBox.classList.contains("hidden")) {
        const allSw = $id("all-led-switch");
        const ethSw = $id("eth-led-switch");
        const effRow = $id("effect-light-row");
        const effSw = $id("effect-light-switch");
        if (allSw) await apiRequest("misystem/allled", "POST", { on: allSw.checked ? "1" : "0" }).catch(() => {});
        if (ethSw) await apiRequest("misystem/ethled", "POST", { on: ethSw.checked ? "1" : "0" }).catch(() => {});
        if (effRow && !effRow.classList.contains("hidden") && effSw) {
          await apiRequest("misystem/effect_light", "POST", { func: effSw.checked ? "on" : "off" }).catch(() => {});
        }
      }
      alert(res.code === 0 ? t("msg_save_success") : "Błąd routera: " + (res.msg || res.code));
    } catch (e) { alert("Nie udało się zapisać stanu diod."); }
  });

  // Reboot
  document.getElementById("btn-reboot-router")?.addEventListener("click", async () => {
    if (confirm(t("msg_confirm_reboot"))) {
      try {
        const res = await apiRequest("xqsystem/reboot");
        if (res.code !== 0) { alert("Błąd routera: " + (res.msg || res.code)); return; }
        disconnect();
        alert("Polecenie restartu wysłane. Router uruchamia się ponownie.");
      } catch (e) { alert("Nie udało się potwierdzić polecenia restartu."); }
    }
  });

  // Prawdziwa optymalizacja Wi-Fi (misystem/channel_scan_start -> channel_scan_result -> potwierdzenie ustawienia)
  document.getElementById("btn-wifi-opt")?.addEventListener("click", async () => {
    if (!state.connected) return alert("Najpierw połącz się z routerem.");
    const btn = document.getElementById("btn-wifi-opt");
    btn.disabled = true;
    btn.textContent = state.lang === "en" ? "Scanning spectrum..." : "Skanowanie eteru...";
    try {
      const startRes = await apiRequest("misystem/channel_scan_start");
      if (!startRes || startRes.code !== 0) {
        throw new Error(startRes?.msg || `code ${startRes?.code ?? "?"}`);
      }
      let scanRes = null;
      const deadline = Date.now() + 35000;
      await new Promise(r => setTimeout(r, 2000));
      while (Date.now() < deadline) {
        const poll = await apiRequest("misystem/channel_scan_result");
        if (poll && poll.code === 0 && poll.status === 0) {
          scanRes = poll;
          break;
        }
        await new Promise(r => setTimeout(r, 2000));
      }
      if (!scanRes) {
        throw new Error(state.lang === "en" ? "Scan timed out." : "Przekroczono czas skanowania kanałów.");
      }

      const lines = [];
      let rec2g = null;
      let rec5g = null;
      for (const [key, label] of [["2G", "2.4 GHz"], ["5G", "5 GHz"]]) {
        const info = scanRes[key];
        if (info && info.code === 0) {
          const cc = String(info.cchannel ?? "").trim();
          const sc = String(info.schannel ?? "").trim();
          const cscore = info.cscore ?? "-";
          const sscore = info.sscore ?? "-";
          if (cc && cc.toLowerCase() !== "nil") {
            if (sc && sc.toLowerCase() !== "nil" && /^\d+$/.test(sc) && sc !== "0" && sc !== cc) {
              lines.push(
                state.lang === "en"
                  ? `- ${label}: current ch ${cc} (score ${cscore}) -> recommended ch ${sc} (score ${sscore})`
                  : `- ${label}: bieżący kanał ${cc} (wynik ${cscore}) -> zalecany kanał ${sc} (wynik ${sscore})`
              );
              if (key === "2G") rec2g = sc;
              if (key === "5G") rec5g = sc;
            } else {
              lines.push(
                state.lang === "en"
                  ? `- ${label}: channel ${cc} is already optimal (score ${cscore})`
                  : `- ${label}: kanał ${cc} jest już optymalny (wynik ${cscore})`
              );
            }
          }
        }
      }
      if (!scanRes["5G"]) {
        lines.push(
          state.lang === "en"
            ? "- 5 GHz: router API does not provide 5 GHz spectrum scan (unchanged)"
            : "- 5 GHz: brak skanu tego pasma w API routera (bez zmian)"
        );
      }

      const details = lines.length ? lines.join("\n") : (state.lang === "en" ? "Spectrum scan finished." : "Zakończono skanowanie pasm.");
      if (rec2g || rec5g) {
        const ask = state.lang === "en"
          ? `Wi-Fi spectrum scan complete:\n\n${details}\n\nApply recommended channel(s) now? (Wi-Fi will reconnect for ~10s)`
          : `Skanowanie eteru Wi-Fi zakończone:\n\n${details}\n\nCzy ustawić zalecany kanał teraz? (Wi-Fi rozłączy się na ok. 10 s)`;
        if (confirm(ask)) {
          if (rec2g && $id("wifi-2g-channel")) $id("wifi-2g-channel").value = rec2g;
          if (rec5g && $id("wifi-5g-channel")) $id("wifi-5g-channel").value = rec5g;
          const bsd = $id("wifi-switch-smartconnect").checked ? 1 : 0;
          const ssid2g = $id("wifi-2g-ssid").value.trim();
          const pwd2g = $id("wifi-2g-pwd").value;
          const enc2g = state.wifiRawEnc2g || $id("wifi-2g-enc").value;
          const tx2g = $id("wifi-2g-tx").value;
          const ch2g = rec2g || $id("wifi-2g-channel").value;
          const bw2g = $id("wifi-2g-bw").value;
          const hid2g = $id("wifi-2g-hidden").checked ? 1 : 0;
          const on2g = $id("wifi-2g-enable").checked ? 1 : 0;
          const tx5g = $id("wifi-5g-tx").value;
          const ch5g = rec5g || $id("wifi-5g-channel").value;
          const bw5g = $id("wifi-5g-bw").value;
          const hid5g = $id("wifi-5g-hidden").checked ? 1 : 0;
          const on5g = $id("wifi-5g-enable").checked ? 1 : 0;
          const ssid5g = bsd === 0 ? ($id("wifi-5g-ssid").value.trim() || ssid2g) : ssid2g;
          const pwd5g = bsd === 0 ? ($id("wifi-5g-pwd").value || pwd2g) : pwd2g;
          const enc5g = bsd === 0 ? (state.wifiRawEnc5g || $id("wifi-5g-enc").value || enc2g) : (state.wifiRawEnc5g || enc2g);
          const payload = {
            bsd: String(bsd), on1: String(on2g), ssid1: ssid2g, pwd1: pwd2g,
            encryption1: enc2g, channel1: ch2g, bandwidth1: bw2g, hidden1: String(hid2g), txpwr1: tx2g,
            on2: String(on5g), ssid2: ssid5g, pwd2: pwd5g, encryption2: enc5g,
            channel2: ch5g, bandwidth2: bw5g, hidden2: String(hid5g), txpwr2: tx5g,
            channel: ch2g, bandwidth: bw2g, txpwr: tx2g, channel50: ch5g,
            bandwidth50: bw5g, txpwr50: tx5g, isDFS: "0"
          };
          const saveRes = await apiRequest("xqnetwork/set_all_wifi", "POST", payload);
          if (saveRes && saveRes.code === 0) {
            alert(state.lang === "en" ? "Recommended Wi-Fi channel(s) applied!" : "Zastosowano zalecane kanały Wi-Fi!");
            refreshData();
          } else {
            alert("Błąd zapisu kanału: " + (saveRes?.msg || saveRes?.code || "nieznany"));
          }
        }
      } else {
        alert(state.lang === "en" ? `Wi-Fi spectrum scan complete:\n\n${details}` : `Skanowanie eteru Wi-Fi zakończone:\n\n${details}`);
      }
    } catch (e) {
      alert((state.lang === "en" ? "Wi-Fi scan error: " : "Błąd skanowania Wi-Fi: ") + e.message);
    } finally {
      btn.disabled = false;
      btn.textContent = state.lang === "en" ? "✨ Optimize Wi-Fi channels" : "✨ Optymalizuj kanały Wi-Fi";
      fetchBindsAndPorts();
    }
  });

  // Eksport Markdown
  document.getElementById("btn-export-md")?.addEventListener("click", () => {
    const now = new Date().toISOString();
    const cleanModel = resolveRouterModel(state.initInfo);
    let md = `# Raport Xiaomi Router Manager (${cleanModel})\n\n`;
    md += `- **Data raportu:** ${now}\n`;
    md += `- **Model:** ${cleanModel}\n`;
    md += `- **Adres IP:** ${state.ip}\n`;
    md += `- **Uptime:** ${document.getElementById("dash-uptime")?.textContent || "--"}\n`;
    md += `- **Podłączone urządzenia:** ${state.devices.length}\n\n`;
    md += `## Lista Urządzeń w Sieci\n\n`;
    md += `| Nazwa | Adres IP | Adres MAC | Połączenie |\n|---|---|---|---|\n`;
    state.devices.forEach(d => {
      const conn = getDeviceConnInfo(d);
      const ipStr = extractIpString(d.ip || (d.ip?.[0]?.ip));
      md += `| ${d.name || "Nieznane"} | ${ipStr} | ${d.mac || "--"} | ${conn.label} |\n`;
    });

    saveTextToDevice(`miwifi_raport_${fileStamp()}.md`, "text/markdown", md);
  });
}

function escapeHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function natProto(value) { return ({1:"TCP",2:"UDP",3:"TCP/UDP"})[Number(value)] || String(value || "?"); }
function natPayload(rule, isRange) {
  const src=rule.srcport, proto=Number(rule.proto);
  return isRange ? {name:rule.name || "",ip:rule.destip || "",fport:src?.f,tport:src?.t,proto} :
    {name:rule.name || "",ip:rule.destip || "",sport:src,dport:rule.destport,proto};
}
function isLegacyRouter() {
  const features=state.initInfo?.features;
  return !(features && typeof features === "object" && !Array.isArray(features));
}
function natNamespaceOrder() {
  const first=state.natNamespace || (isLegacyRouter() ? "xqnetwork" : "xqsystem");
  return [first,first === "xqnetwork" ? "xqsystem" : "xqnetwork"];
}
async function natApi(action, method="GET", payload=null, readOnly=false) {
  let lastError;
  for (const ns of natNamespaceOrder()) {
    try {
      const result=await apiRequest(`${ns}/${action}`,method,payload);
      if (!result || typeof result !== "object") throw Error("Nieprawidłowa odpowiedź routera");
      if (Number(result.code) === 404) { lastError=Error("Nieobsługiwany endpoint NAT"); continue; }
      if (result.code !== undefined && result.code !== null && Number(result.code) === 0) state.natNamespace=ns;
      return result;
    } catch (error) {
      if (!readOnly) throw error;
      lastError=error;
    }
  }
  throw lastError || Error("NAT niedostępny");
}
async function natRequest(endpoint, payload) {
  const action=endpoint.replace(/^xq(?:system|network)\//, "");
  const method=action === "redirect_apply" ? "GET" : "POST";
  const result=await natApi(action,method,method === "GET" ? null : payload,false);
  if (Number(result.code) !== 0) throw Error(result.msg || `kod ${result.code}`);
  return result;
}
async function applyNatAfterAccepted() {
  try {
    const namespace=natNamespaceOrder()[0];
    const res=await apiRequest(`${namespace}/redirect_apply`,"GET");
    if (!res || res.code === undefined || res.code === null || Number(res.code)!==0) throw Error();
  } catch (_) {
    throw Error("Router przyjął zmianę reguły, ale nie potwierdził jej aktywacji. Reguła mogła już zostać zmieniona; sprawdź stan routera przed ponowieniem.");
  }
}
function prepareNatEdit(original,payload,range) {
  if (!original) return payload;
  if (Number(range ? original.fport : original.sport)!==Number(range ? payload.fport : payload.sport) || Number(original.proto)!==Number(payload.proto)) throw Error("Zmiana portu zewnętrznego lub protokołu wymaga osobnego usunięcia starej reguły i dodania nowej.");
  payload.force=1;return payload;
}
async function reloadNat() { viewLoaded.delete("nat"); await loadViewData("nat"); }
function renderNat() {
  const snapshot=state.natSnapshot;
  if (!snapshot) return;
  for (const type of ["single","range"]) {
    const target=$id(`nat-${type}-list`), rules=snapshot[type]; target.replaceChildren();
    if (rules === null) { target.textContent=state.lang === "en" ? "Could not load forwarding rules." : "Nie udało się odczytać przekierowań."; continue; }
    if (!rules.length) { target.textContent=state.lang === "en" ? "No forwarding rules." : "Brak przekierowań."; continue; }
    rules.forEach(rule => {
      const row=document.createElement("div"); row.className="nat-rule";
      const label=document.createElement("span"); label.className="nat-rule-info";
      const port=type === "range" && typeof rule.srcport === "object" ? `${rule.srcport.f} - ${rule.srcport.t}` : String(rule.srcport ?? "");
      label.textContent=`${natProto(rule.proto)}  ${rule.name || ""}  ${port} → ${rule.destip || ""}${type === "single" ? `:${rule.destport ?? ""}` : ""}`;
      const edit=document.createElement("button"); edit.className="btn-secondary btn-sm"; edit.textContent=state.lang === "en" ? "Edit" : "Edytuj"; edit.onclick=()=>openNatEditor(type,rule);
      const del=document.createElement("button"); del.className="btn-danger btn-sm"; del.textContent=state.lang === "en" ? "Delete" : "Usuń"; del.onclick=()=>deleteNat(type,rule);
      row.append(label,edit,del); target.append(row);
    });
  }
  const upnp=snapshot.upnp, toggle=$id("upnp-switch"), list=$id("upnp-list"); list.replaceChildren();
  toggle.disabled=!(upnp && (upnp.code === undefined || Number(upnp.code) === 0) && upnp.status !== undefined && upnp.status !== null && (Number(upnp.status) === 0 || Number(upnp.status) === 1));
  const stateText=$id("upnp-state-text");
  if (!toggle.disabled) {
    toggle.checked=Number(upnp.status) === 1;
    stateText.textContent=state.lang === "en" ? (toggle.checked ? "UPnP enabled" : "UPnP disabled") : (toggle.checked ? "UPnP włączone" : "UPnP wyłączone");
  } else {
    toggle.checked=false;
    stateText.textContent=state.lang === "en" ? "UPnP state unavailable" : "Stan UPnP nieodczytany";
  }
  if (!upnp || (upnp.code !== undefined && Number(upnp.code) !== 0) || !Array.isArray(upnp.list)) { list.textContent=state.lang === "en" ? "The router did not provide UPnP mappings." : "Router nie udostępnił listy UPnP."; return; }
  if (!upnp.list.length) { list.textContent=state.lang === "en" ? "No active UPnP mappings." : "Brak aktywnych przekierowań UPnP."; return; }
  upnp.list.forEach(rule => {
    const row=document.createElement("div"); row.className="nat-rule";
    row.textContent=`${rule.desc || rule.name || "UPnP"}: ${rule.ip || rule.destip || ""}  ${rule.ext_port || rule.srcport || ""}`;
    list.append(row);
  });
}
async function deleteNat(type, rule) {
  if (!state.connected || !viewLoaded.has("nat") || !confirm("Usunąć to przekierowanie?")) return;
  const port=type === "range" ? rule.srcport?.f : rule.srcport;
  if (!Number.isInteger(Number(port)) || !Number.isInteger(Number(rule.proto))) return alert("Router nie podał danych potrzebnych do usunięcia.");
  try {
    await natRequest("xqsystem/delete_redirect",{port,proto:rule.proto});
    await applyNatAfterAccepted();
    await reloadNat(); alert("Usunięto przekierowanie.");
  } catch(e) { await reloadNat(); alert("Nie udało się potwierdzić usunięcia: " + e.message); }
}
function openNatEditor(type, rule = null) {
  if (!state.connected || !viewLoaded.has("nat") || !Array.isArray(state.natSnapshot?.[type])) return alert("Najpierw odczytaj wybrane reguły NAT.");
  const range=type === "range", original=rule ? natPayload(rule,range) : null;
  const modal=document.createElement("dialog"); modal.className="nat-dialog";
  modal.innerHTML=`<form method="dialog"><h3></h3><label>Nazwa <input name="name" required></label><label>Protokół <select name="proto"><option value="1">TCP</option><option value="2">UDP</option><option value="3">TCP/UDP</option></select></label><label>Port zewnętrzny <input name="first" type="number" min="1" max="65535" required></label><label class="nat-end-label"></label><label>Adres IP urządzenia <input name="ip" required></label><div class="nat-dialog-actions"><button type="button" class="btn-secondary nat-cancel">Anuluj</button><button type="submit" class="btn-primary">Zapisz</button></div></form>`;
  modal.querySelector("h3").textContent=rule ? "Edytuj przekierowanie" : "Dodaj zakres portów";
  const endLabel=modal.querySelector(".nat-end-label"); endLabel.append(document.createTextNode(range ? "Koniec zakresu " : "Port wewnętrzny "));
  const end=document.createElement("input"); end.name="last"; end.type="number"; end.min="1"; end.max="65535"; end.required=true; endLabel.append(end);
  document.body.append(modal); if (state.lang === "en") applyStaticTranslation(); const form=modal.querySelector("form");
  if (original) { form.elements.name.value=original.name; form.elements.ip.value=original.ip; form.elements.proto.value=String(original.proto); form.elements.first.value=range ? original.fport : original.sport; form.elements.last.value=range ? original.tport : original.dport; }
  const close=()=>{modal.close?.();modal.remove();}; modal.querySelector(".nat-cancel").onclick=close;
  modal.addEventListener("cancel",()=>modal.remove());
  form.addEventListener("submit", async event => {
    event.preventDefault();
    const name=form.elements.name.value.trim(),ip=form.elements.ip.value.trim(),first=Number(form.elements.first.value),last=Number(form.elements.last.value),proto=Number(form.elements.proto.value);
    if (!name || !validIPv4(ip) || !Number.isInteger(first) || first<1 || first>65535 || !Number.isInteger(last) || last<1 || last>65535 || (range && last<first)) return alert("Uzupełnij poprawnie nazwę, adres IP i porty.");
    if (!confirm("Zapisać przekierowanie na routerze?")) return;
    const payload=range ? {name,ip,fport:first,tport:last,proto} : {name,ip,sport:first,dport:last,proto};
    const addEndpoint=range ? "xqsystem/add_range_redirect" : "xqsystem/add_redirect";
    try { prepareNatEdit(original,payload,range); }
    catch(e) { return alert(e.message); }
    try {
      await natRequest(addEndpoint,payload);
      await applyNatAfterAccepted(); close(); await reloadNat(); alert("Router potwierdził zapis przekierowania.");
    } catch(e) { await reloadNat(); alert("Nie udało się potwierdzić zmiany. Sprawdź reguły routera przed ponowieniem: " + e.message); }
  });
  if (modal.showModal) modal.showModal(); else modal.setAttribute("open","");
}
function setupNatControls() {
  $id("btn-add-range").addEventListener("click",()=>openNatEditor("range"));
  $id("upnp-switch").addEventListener("change",async event => {
    const toggle=event.target,on=toggle.checked ? 1 : 0;
    if (!state.connected || !viewLoaded.has("nat") || !confirm("Zmienić ustawienie UPnP?")) {toggle.checked=!toggle.checked;return;}
    toggle.disabled=true;
    try { const res=await apiRequest(`xqsystem/upnp_switch?switch=${on}`); if(res.code!==0) throw Error(res.msg || res.code); await reloadNat(); }
    catch(e) {toggle.checked=!toggle.checked;toggle.disabled=false;alert("Nie udało się zmienić UPnP: " + e.message);}
  });
}

function saveTextToDevice(name, mime, text) {
  if (window.AndroidRouter?.saveTextFile) { window.AndroidRouter.saveTextFile(name,mime,text); return; }
  const blob=new Blob([text],{type:mime}), url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
}
window.xrmSaveComplete = ok => alert(ok ? "Plik został zapisany." : "Nie udało się zapisać pliku.");
function fileStamp() { return new Date().toISOString().replace(/[:.]/g,"-").replace("T","_").slice(0,19); }
async function buildSnapshot() {
  if (!state.connected) throw Error("Najpierw połącz się z routerem.");
  const hasSilence = getFeature("wifi", "silence_switch", "0") === "1";
  const hasNfc = getFeature("apps", "nfc", "0") === "1";
  const hasMlo = getFeature("wifi", "mlo", "0") === "1";
  const hasTask = getFeature("system", "task", "1") !== "0";
  const ledCtrl = getFeature("apps", "LED_control", "1");
  const endpoints={
    status:"misystem/status", wan_info:"xqnetwork/wan_info", lan_info:"xqnetwork/lan_info",
    lan_dhcp:"xqnetwork/lan_dhcp", wifi_detail:"xqnetwork/wifi_detail_all", device_list:"misystem/devicelist",
    mac_bind:"xqnetwork/macbind_info",
    qos:"misystem/qos_info", topo_graph:"misystem/topo_graph", led:"misystem/led",
    ps_map:"misystem/get_ps_map", router_name:"misystem/router_name",
    twt:"xqnetwork/get_twt", miotrelay:"xqnetwork/get_miotrelay_switch",
    aimesh:"xqnetwork/get_aimesh_config", ddns:"xqnetwork/ddns", vpn:"xqsystem/vpn",
    vpn_status:"xqsystem/vpn_status", smartvpn:"misystem/smartvpn_info",
    country_code:"xqsystem/country_code", sys_time:"misystem/sys_time"
  };
  if (hasSilence) endpoints.wifi_silence = "xqnetwork/get_wifi_silence";
  if (hasTask) endpoints.reboot_task = "xqsystem/reboot_task";
  if (hasNfc) endpoints.nfc = "xqnetwork/get_nfc_info";
  if (hasMlo) endpoints.mlo = "xqnetwork/get_hostap_mlo";
  if (ledCtrl === "3") {
    endpoints.all_led = "misystem/allled";
    endpoints.eth_led = "misystem/ethled";
    endpoints.effect_light = "misystem/effect_light";
  }
  const snap={fetch_date:new Date().toISOString(),router_ip:state.ip,init_info:state.initInfo,errors:[]};
  for (const [key,endpoint] of Object.entries(endpoints)) {
    try { const res=await apiRequest(endpoint); if (!res || (res.code !== undefined && Number(res.code) !== 0)) throw Error(); snap[key]=res; }
    catch(e) {
      if (!["effect_light", "smartvpn", "nfc", "mlo"].includes(key)) snap.errors.push(key);
    }
  }
  if (snap.led) snap.led_status = snap.led;
  for (const key of ["dmz","upnp"]) {
    try {const res=key === "upnp" ? await apiRequest("xqsystem/upnp") : await natApi(key,"GET",null,true); if(!res || (res.code !== undefined && Number(res.code)!==0)) throw Error(); snap[key]=res;}
    catch(e) {snap.errors.push(key);}
  }
  snap.port_forward={single:null,range:null};
  if (snap.dmz) snap.port_forward.dmz=snap.dmz;
  if (snap.upnp) snap.port_forward.upnp=snap.upnp;
  for(const [key,ftype] of [["single",1],["range",2]]) {
    try { const res=await natApi(`portforward?ftype=${ftype}`,"GET",null,true); if(!res || (res.code !== undefined && Number(res.code)!==0) || !Array.isArray(res.list)) throw Error(); snap.port_forward[key]=res.list; }
    catch(e) {snap.errors.push(`port_forward_${key}`);}
  }
  snap.ps_services={};
  for(const service of ["multiwan","lag","iptv","game"]) {
    try {const res=await apiRequest(`misystem/get_ps_service?service=${service}`); if(!res || res.code===undefined || res.code===null || Number(res.code)!==0 || !res[service] || !readablePortService(service,res[service])) throw Error(); snap.ps_services[service]=res;}
    catch(e) {snap.errors.push(`ps_${service}`);}
  }
  return snap;
}
async function shaPasswordChange(oldPassword,newPassword) {
  // Re-read the algorithm from this router; a failed init_info must never silently select SHA-1.
  const fresh=await apiRequest("xqsystem/init_info");
  if (!fresh || typeof fresh !== "object" || fresh.code === undefined || fresh.code === null || Number(fresh.code)!==0) throw Error("Nie udało się potwierdzić trybu uwierzytelniania routera.");
  if (![0,1,"0","1"].includes(fresh.newEncryptMode)) throw Error("Router nie potwierdził obsługiwanego trybu uwierzytelniania. Zmiana hasła jest zablokowana.");
  state.initInfo=fresh;
  let id=fresh.id || fresh.routerId || state.deviceId;
  if (!id || String(id).includes("/")) {
    try { const html=await requestRaw("/cgi-bin/luci/web"); id=html.match(/deviceId\s*:\s*['"]([^'"]+)['"]/)?.[1]; } catch (_) {}
  }
  if (!id || String(id).includes("/")) id="00:00:00:00:00:00";
  const nonce=`0_${id}_${Math.floor(Date.now()/1000)}_${Math.floor(Math.random()*9000+1000)}`;
  const algorithm=Number(state.initInfo?.newEncryptMode) === 1 ? "SHA-256" : "SHA-1";
  const oldHash=await digest(algorithm,oldPassword+PUBLIC_KEY);
  const oldPwd=await digest(algorithm,nonce+oldHash);
  const iv=Uint8Array.from("64175472480004614961023454661220".match(/../g),h=>parseInt(h,16));
  async function encrypted(hashAlg) {
    const keyHex=(await digest(hashAlg,oldPassword+PUBLIC_KEY)).slice(0,32);
    const keyBytes=Uint8Array.from(keyHex.match(/../g),h=>parseInt(h,16));
    const key=await crypto.subtle.importKey("raw",keyBytes,{name:"AES-CBC"},false,["encrypt"]);
    const plain=new TextEncoder().encode(await digest(hashAlg,newPassword+PUBLIC_KEY));
    const encrypted=await crypto.subtle.encrypt({name:"AES-CBC",iv},key,plain);
    return btoa(String.fromCharCode(...new Uint8Array(encrypted)));
  }
  return {nonce,oldPwd,newPwd:await encrypted("SHA-1"),newPwd256:await encrypted("SHA-256")};
}
function passwordDialog() {
  if (!state.connected) return alert("Najpierw połącz się z routerem.");
  const dialog=document.createElement("dialog");dialog.className="nat-dialog";
  dialog.innerHTML='<form method="dialog"><h3>Zmiana hasła administratora</h3><label>Obecne hasło<input name="old" type="password" required></label><label>Nowe hasło<input name="next" type="password" required minlength="8"></label><label>Powtórz nowe hasło<input name="repeat" type="password" required minlength="8"></label><div class="nat-dialog-actions"><button type="button" class="btn-secondary cancel">Anuluj</button><button class="btn-primary" type="submit">Zmień hasło</button></div></form>';
  document.body.append(dialog); if (state.lang === "en") applyStaticTranslation(); const form=dialog.querySelector("form"), close=()=>{dialog.close?.();dialog.remove();};
  dialog.querySelector(".cancel").onclick=close;dialog.addEventListener("cancel",()=>dialog.remove());
  form.onsubmit=async event=>{event.preventDefault();const old=form.elements.old.value, next=form.elements.next.value;
    if(next.length<8 || next!==form.elements.repeat.value || old===next) return alert("Hasła muszą być zgodne, nowe musi mieć co najmniej 8 znaków i różnić się od obecnego.");
    if(!confirm("Zmienić hasło administratora routera?")) return;
    try {const payload=await shaPasswordChange(old,next);const res=await apiRequest("xqsystem/set_name_password","POST",payload);if(res.code!==0) throw Error(res.msg || res.code); window.AndroidRouter?.forgetPassword(); close(); alert("Router potwierdził zmianę hasła.");}
    catch(e){alert("Nie udało się potwierdzić zmiany hasła: "+e.message);}
  };
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute("open","");
}
// Buduje select stref czasowych - wywolywane raz przy starcie
function buildTzSelect(selectId) {
  const sel = $id(selectId);
  if (!sel || sel.dataset.built) return;
  sel.dataset.built = "1";
  sel.innerHTML = "";
  const deviceTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  TZ_DISPLAY_LIST.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.iana;
    opt.textContent = state.lang === "en" ? (item.en || item.label) : item.label;
    if (item.iana === deviceTz) opt.selected = true;
    sel.appendChild(opt);
  });
}

function refreshTzSelectLabels() {
  for (const id of ["system-tz-select", "wiz-tz-select"]) {
    const sel = $id(id);
    if (!sel) continue;
    [...sel.options].forEach(opt => {
      const item = TZ_DISPLAY_LIST.find(x => x.iana === opt.value);
      if (item) opt.textContent = state.lang === "en" ? (item.en || item.label) : item.label;
    });
  }
}

function refreshDynamicTranslations() {
  const isEn = state.lang === "en";
  const mloDesc = $id("wifi-adv-mlo-desc"), mlo = $id("wifi-adv-mlo");
  if (mloDesc && mlo?.disabled && mloDesc.classList.contains("text-warning")) {
    mloDesc.textContent = isEn ? "MLO is unavailable: on this model it combines two 5 GHz bands and works only in tri-band mode (2.4 + 5.2 + 5.8 GHz). Enable tri-band mode in the router (default is dual-band). The phone must support dual-5 GHz MLO, and range will be shorter." : "MLO jest nieaktywne: w tym modelu łączy dwa pasma 5 GHz i działa tylko w trybie trójpasmowym (2.4 + 5.2 + 5.8 GHz). Włącz tryb trójpasmowy w routerze (domyślnie jest dwupasmowy). Telefon musi obsługiwać MLO dual 5 GHz, a zasięg będzie słabszy.";
  }
  const drawerIp = $id("drawer-ip-text");
  if (drawerIp) drawerIp.textContent = `${isEn ? "Gateway" : "Brama"}: ${state.ip}`;
  setConnected(state.connected);
  refreshTzSelectLabels();
  updateWizardFactoryBanner();
  if (state.wifiInfo.length) {
    renderWifiInfo(state.wifiInfo, state.wifiBsd);
  } else {
    setWifiPresentation(Boolean($id("wifi-switch-smartconnect")?.checked));
  }
  if (state.aimesh && Object.keys(state.aimesh).length) renderAimeshConfig(state.aimesh);
  for (const key of ["mlo", "split5g", "w5", "twt", "mimo", "miotrelay", "silence"]) {
    const el = $id(`wifi-adv-${key}`), lbl = $id(`wifi-adv-${key}-lbl`);
    if (el && lbl) lbl.textContent = isEn ? (el.checked ? "Enabled" : "Disabled") : (el.checked ? "Włączone" : "Wyłączone");
  }
  if (state.binds.length || state.connected) renderBinds();
  if (state.devices.length) renderDevices();
  if (state.portsStatus.length || state.connected) renderPortsStatus(state.portsStatus, state.portLinks || []);
  if (state.natSnapshot) renderNat();
  if (state.serviceSnapshot) renderServices();
  if (state.topoGraph && Object.keys(state.topoGraph).length) renderMesh(state.topoGraph);
  if (state.routerTimeStr) {
    const rt = $id("system-router-time");
    if (rt) rt.textContent = `${isEn ? "Router time:" : "Czas routera:"} ${state.routerTimeStr}`;
  }
  const ledSw = $id("led-switch"), ledLbl = $id("led-status-lbl");
  if (ledSw && ledLbl && state.ledStatus !== null) {
    ledLbl.textContent = isEn ? (ledSw.checked ? "Enabled" : "Disabled") : (ledSw.checked ? "Włączone" : "Wyłączone");
  }
  const dashLed = $id("dash-led-status");
  if (dashLed && state.ledStatus !== null) {
    dashLed.textContent = state.ledStatus === 1 ? (isEn ? "Enabled" : "Włączone") : (isEn ? "Disabled" : "Wyłączone");
  }
}

function renameRouterDialog() {
  if (!state.connected) return alert("Najpierw połącz się z routerem.");
  const isEn = state.lang === "en";
  const curName = String(state.initInfo?.routername || "");
  const curLoc = String(state.initInfo?.locale || "");
  const allowLoc = getFeature("system", "set_router_location", "1") !== "0";
  const dialog = document.createElement("dialog");
  dialog.className = "nat-dialog";
  dialog.innerHTML = `<form method="dialog">
    <h3>${isEn ? "Rename Router" : "Zmiana nazwy routera"}</h3>
    <label>${isEn ? "Router name" : "Nazwa routera"}<input name="rname" type="text" required value="${escapeHtml(curName)}"></label>
    ${allowLoc ? `<label>${isEn ? "Location (optional)" : "Lokalizacja (opcjonalnie)"}<input name="rloc" type="text" value="${escapeHtml(curLoc)}"></label>` : ""}
    <div class="nat-dialog-actions">
      <button type="button" class="btn-secondary cancel">${isEn ? "Cancel" : "Anuluj"}</button>
      <button type="submit" class="btn-primary">${isEn ? "Save" : "Zapisz"}</button>
    </div>
  </form>`;
  document.body.append(dialog);
  const form = dialog.querySelector("form");
  const close = () => { dialog.close?.(); dialog.remove(); };
  dialog.querySelector(".cancel").onclick = close;
  dialog.addEventListener("cancel", () => dialog.remove());
  form.onsubmit = async ev => {
    ev.preventDefault();
    const name = form.elements.rname.value.trim();
    const locale = allowLoc ? (form.elements.rloc?.value.trim() || "") : "";
    if (!name) return alert(isEn ? "Router name cannot be empty." : "Nazwa routera nie może być pusta.");
    try {
      const q = new URLSearchParams({ name });
      if (locale) q.set("locale", locale);
      const res = await apiRequest(`misystem/set_router_name?${q.toString()}`);
      if (res.code !== 0) throw Error(res.msg || res.code);
      close();
      alert(isEn ? `Router name changed to '${name}'.` : `Zmieniono nazwę routera na '${name}'.`);
      void refreshData();
    } catch (e) {
      alert((isEn ? "Failed to rename router: " : "Nie udało się zmienić nazwy routera: ") + e.message);
    }
  };
  if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
}

// Buduje select kodow regionow
function buildRegionSelect(selectId, currentCode) {
  const sel = $id(selectId);
  if (!sel) return;
  sel.innerHTML = "";
  REGION_LIST.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.code;
    opt.textContent = item.label;
    if (currentCode && item.code === currentCode.toUpperCase()) opt.selected = true;
    sel.appendChild(opt);
  });
}

function setupSystemEnhancements() {
  $id("system-change-password").onclick=passwordDialog;
  if ($id("system-rename-router")) $id("system-rename-router").onclick=renameRouterDialog;
  for(const [id,on] of [["btn-nfc-enable",1],["btn-nfc-disable",0]]) $id(id).onclick=async()=>{
    const isEn = state.lang === "en";
    const prompt = isEn ? `${on ? "Enable" : "Disable"} NFC on the router?` : `${on ? "Włączyć" : "Wyłączyć"} NFC na routerze?`;
    if(!state.connected || !confirm(prompt)) return;
    try {
      const r=await apiRequest("xqnetwork/set_nfc_status","POST",{nfc_enable:on});
      if(r.code!==0)throw Error(r.msg||r.code);
      alert(isEn ? "Router confirmed NFC change." : "Router potwierdził zmianę NFC.");
    }catch(e){
      alert((isEn ? "Failed to confirm NFC change: " : "Nie udało się potwierdzić zmiany NFC: ")+e.message);
    }
  };
  // Buduj selektory strefy po zaladowaniu DOM
  buildTzSelect("system-tz-select");
  buildTzSelect("wiz-tz-select");

  // Synchronizacja czasu z urzadzeniem + strefa z selecta (POST zgodnie z LuCI Xiaomi)
  $id("btn-sync-time").onclick=async()=>{
    if(!state.connected) return;const isEn = state.lang === "en";
    const d=new Date(),pad=n=>String(n).padStart(2,"0");
    const time=`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    const selEl = $id("system-tz-select");
    const tz = selEl ? selEl.value : Intl.DateTimeFormat().resolvedOptions().timeZone;
    const posix = TZ_POSIX_MAP[tz] || "";
    const tzIdx = TZ_INDEX_MAP[tz] || "2.54";
    const prompt = isEn
      ? `Set router time to ${time}\nTimezone: ${tz}${posix ? " (" + posix + ")" : ""}?`
      : `Ustawić czas routera na ${time}\nStrefa: ${tz}${posix ? " (" + posix + ")" : ""}?`;
    if(!confirm(prompt))return;
    try {
      const r = await setRouterTimeAndZone({ time, timezone: posix || null, index: tzIdx });
      if(r.code!==0)throw Error(r.msg||r.code);
      alert(isEn ? "Router confirmed time and timezone update." : "Router potwierdził ustawienie czasu i strefy.");
      viewLoaded.delete("reboot");
      await loadViewData("reboot");
    }catch(e){alert((isEn ? "Failed to set time: " : "Nie udało się ustawić czasu: ")+e.message);}
  };
  // Zapisz strefę czasową (POST z timezone + index, identycznie jak panel Xiaomi)
  const btnSaveTz = $id("btn-save-tz");
  if (btnSaveTz) btnSaveTz.onclick = async () => {
    const isEn = state.lang === "en";
    if (!state.connected) return alert("Najpierw połącz się z routerem.");
    const selEl = $id("system-tz-select");
    const tz = selEl ? selEl.value : "";
    const posix = TZ_POSIX_MAP[tz] || "";
    const tzIdx = TZ_INDEX_MAP[tz] || "2.54";
    if (!posix) return alert(isEn ? "Unknown timezone. Please select a timezone from the list." : "Nieznana strefa czasowa. Wybierz strefę z listy.");
    const prompt = isEn
      ? `Set router timezone to: ${tz} (${posix})?`
      : `Ustawić strefę czasową routera na: ${tz} (${posix})?`;
    if (!confirm(prompt)) return;
    try {
      const r = await setRouterTimeAndZone({ timezone: posix, index: tzIdx });
      if (r.code !== 0) throw Error(r.msg || r.code);
      alert(isEn ? "Router confirmed timezone change." : "Router potwierdził zmianę strefy czasowej.");
      viewLoaded.delete("reboot");
      await loadViewData("reboot");
    } catch(e) { alert((isEn ? "Failed to change timezone: " : "Nie udało się zmienić strefy: ") + e.message); }
  };
  $id("btn-check-firmware").onclick=async()=>{
    if(!state.connected)return;
    const isEn = state.lang === "en";
    try{
      const r=await apiRequest("xqsystem/check_rom_update");
      if(r.code!==0)throw Error(r.msg||r.code);
      alert(Number(r.needUpdate)===1
        ? (isEn ? "Router reports a new firmware update is available." : "Router zgłasza dostępną aktualizację firmware.")
        : (isEn ? "Router firmware is up to date (no update available)." : "Router nie zgłasza dostępnej aktualizacji firmware."));
    }catch(e){alert((isEn ? "Failed to check updates: " : "Nie udało się sprawdzić aktualizacji: ")+e.message);}
  };
  $id("btn-factory-reset").onclick=()=>{
    if(!state.connected) return alert("Najpierw połącz się z routerem.");
    const { role, model, rname, ip } = getRouterRoleInfo();
    const isEn = state.lang === "en";
    const dialog = document.createElement("dialog");
    dialog.className = "nat-dialog";
    dialog.innerHTML = `<form method="dialog">
      <div class="reset-role-banner">
        <div class="role-title">⚠ ${escapeHtml(role)}</div>
        <div class="role-meta">${escapeHtml(model)} | '${escapeHtml(rname)}' | IP: ${escapeHtml(ip)}</div>
      </div>
      <p style="color:#fca5a5;font-size:13px;">${isEn
        ? "WARNING: This will erase all router settings, Wi-Fi networks and DHCP leases! Make sure you are NOT wiping your main production router."
        : "UWAGA: Ta operacja usunie wszystkie ustawienia, sieci Wi-Fi i konfigurację tego routera! Upewnij się, że NIE resetujesz przypadkiem głównego routera produkcyjnego."}</p>
      <p style="color:#fde68a;font-size:13px;font-weight:bold;">${isEn
        ? "IMPORTANT: After factory reset, the administrator password will be restored to default: admin"
        : "WAŻNE: Po resecie fabrycznym hasło administratora zostanie przywrócone do domyślnego: admin"}</p>
      ${role === "SATELITA / AP" ? `<p style="color:#fde68a;font-size:12px;">${isEn
        ? "MESH TIP: If you want this router to stay in factory state or be configured as an independent router, UNPLUG the LAN cable from the Main Router (Master). Otherwise Xiaomi auto-Mesh will automatically re-pair it as a satellite!"
        : "WSKAZÓWKA MESH: Jeśli router ma pozostać w stanie fabrycznym lub zostać skonfigurowany jako niezależny router, ODŁĄCZ kabel sieciowy od sieci z Masterem. W przeciwnym razie sam ponownie skonfiguruje się jako satelita Mesh!"}</p>` : ""}
      <label>${isEn ? "Type RESET in capital letters to confirm:" : "Aby ostatecznie potwierdzić kasowanie, wpisz słowo RESET wielkimi literami:"}
        <input name="confirmWord" type="text" placeholder="RESET" autocomplete="off" required>
      </label>
      <div class="nat-dialog-actions">
        <button type="button" class="btn-secondary cancel">${isEn ? "Cancel" : "Anuluj"}</button>
        <button type="submit" class="btn-danger">${isEn ? "Confirm RESET" : "Potwierdź RESET"}</button>
      </div>
    </form>`;
    document.body.append(dialog);
    const form = dialog.querySelector("form");
    const close = () => { dialog.close?.(); dialog.remove(); };
    dialog.querySelector(".cancel").onclick = close;
    dialog.addEventListener("cancel", () => dialog.remove());
    form.onsubmit = async ev => {
      ev.preventDefault();
      if (form.elements.confirmWord.value.trim() !== "RESET") {
        alert(isEn ? "Factory reset cancelled (confirmation word mismatch)." : "Operacja resetu została anulowana (błędne słowo potwierdzające).");
        return;
      }
      close();
      try {
        const r = await apiRequest("xqsystem/reset?format=1");
        if (r.code !== 0) throw Error(r.msg || r.code);
        window.AndroidRouter?.forgetPassword();
        disconnect();
        alert(isEn
          ? "Full factory reset (?format=1) confirmed. After ~60-90s the router will boot in factory state (default password: admin)."
          : "Router potwierdził pełny reset fabryczny (?format=1). Po ok. 60-90 s uruchomi się w stanie fabrycznym (domyślne hasło: admin).");
      } catch (e) {
        alert((isEn ? "Failed to confirm factory reset: " : "Nie udało się potwierdzić operacji: ") + e.message);
      }
    };
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
  };
  $id("btn-save-snapshot").onclick=async()=>{
    if(!state.connected || !confirm("Utworzyć kopię? Plik może zawierać hasła i inne wrażliwe dane konfiguracji."))return;
    const button=$id("btn-save-snapshot");button.disabled=true;
    try {const snap=await buildSnapshot();if(snap.errors.length)alert(state.lang === "en" ? `Could not read all sections: ${snap.errors.join(", ")}. Backup will be partial.` : `Nie udało się odczytać wszystkich sekcji: ${snap.errors.join(", ")}. Kopia będzie niepełna.`);saveTextToDevice(`miwifi_backup_${fileStamp()}.json`,"application/json",JSON.stringify(snap,null,2));}catch(e){alert((state.lang === "en" ? "Failed to create backup: " : "Nie udało się utworzyć kopii: ")+e.message);}finally{button.disabled=false;}
  };
  let loadedBackup=null;
  $id("backup-file-input").onchange=async event=>{
    const file=event.target.files?.[0];if(!file)return;
    loadedBackup=null;$id("btn-apply-json").disabled=true;
    try {
      if(file.size>4_000_000)throw Error(state.lang === "en" ? "File is too large." : "Plik jest za duży.");
      const parsed=JSON.parse(await file.text());
      if(!parsed || Array.isArray(parsed) || typeof parsed!=="object" || !["mac_bind","port_forward","dmz","upnp","qos","ps_services","wifi_detail","wan_info","lan_dhcp","lan_info","lan_ip","ddns","vpn","sys_time","init_info"].some(key=>parsed[key])) throw Error(state.lang === "en" ? "No supported backup sections found." : "Nie znaleziono obsługiwanych sekcji kopii.");
      if (parsed.dmz == null && parsed.port_forward?.dmz) parsed.dmz=parsed.port_forward.dmz;
      if (parsed.upnp == null && parsed.port_forward?.upnp) parsed.upnp=parsed.port_forward.upnp;
      loadedBackup=parsed;$id("btn-apply-json").disabled=false;$id("backup-file-status").dataset.filename=file.name;
      $id("backup-file-status").textContent=(state.lang === "en" ? "Loaded: " : "Wczytano: ")+file.name;
    } catch(e) {
      delete $id("backup-file-status").dataset.filename;$id("backup-file-status").textContent=state.lang === "en" ? "No JSON backup loaded." : "Nie wczytano kopii JSON.";
      alert((state.lang === "en" ? "Unable to load backup: " : "Nie udało się wczytać kopii: ")+e.message);
    }
    event.target.value="";
  };
  $id("btn-apply-json").onclick=()=>{if(loadedBackup)openSelectiveRestore(loadedBackup);};
  $id("btn-official-backup").onclick=async()=>{
    if(!state.connected)return;
    const isEn = state.lang === "en";
    try{
      const q=new URLSearchParams({keys:"mi_wifi_info,mi_network_info,mi_lan_info,mi_basic_info"});
      const r=await apiRequest(`misystem/c_backup?${q}`);
      const path=backupDownloadPath(r,state.ip,state.stok);
      if(!window.AndroidRouter?.saveRouterFile) throw Error(isEn ? "File download requires the Android app." : "Pobieranie pliku wymaga aplikacji Android.");
      window.AndroidRouter.saveRouterFile(state.ip,path,`xiaomi_backup_${fileStamp()}.tar.gz`);
    }catch(e){alert((isEn ? "Failed to prepare official backup: " : "Nie udało się przygotować kopii: ")+e.message);}
  };
}

function backupDownloadPath(r,host,stok) {
  if(!r || r.code!==0) throw Error(r?.msg || "Backup unavailable");
  if(r.url) {
    const raw=String(r.url).trim();
    const normalized=raw.startsWith("/") ? `http://${host}${raw}` : (/^https?:\/\//i.test(raw) ? raw : `http://${raw}`);
    const url=new URL(normalized);
    if(url.protocol!=="http:" || url.host!==host || url.search || url.hash || !/^\/download\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(url.pathname) || url.pathname.includes("..")) throw Error("Nieprawidłowa ścieżka kopii routera.");
    return url.pathname;
  }
  const fname=String(r.file || "");
  if(!/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/.test(fname) || fname.includes("..") || !/^[A-Za-z0-9_-]+$/.test(String(stok || ""))) throw Error("Router nie podał prawidłowej nazwy kopii.");
  return `/cgi-bin/luci/;stok=${stok}/api/misystem/c_download/${fname}`;
}

function openSelectiveRestore(snapshot) {
  if (!state.connected) return alert("Najpierw połącz się z routerem.");
  const isEn = state.lang === "en";
  const errors=Array.isArray(snapshot.errors) ? snapshot.errors : [];
  const validSwitch=value=>value===0 || value===1 || value==="0" || value==="1";
  const validResponse=r=>r && typeof r==="object" && !r.error && (r.code===undefined || Number(r.code)===0);
  const wifi=snapshot.wifi_detail, radios=wifi?.info;
  const lanIpv4 = snapshot.lan_info?.info?.ipv4?.[0] || snapshot.lan_ip?.info || null;
  const wanDetails = snapshot.wan_info?.info || null;
  const dmzObj = snapshot.dmz || snapshot.port_forward?.dmz || null;
  const upnpObj = snapshot.upnp || snapshot.port_forward?.upnp || null;
  const ledObj = snapshot.led || snapshot.led_status || null;
  const possible={
    router_name: Boolean(snapshot.init_info?.routername || snapshot.router_name?.name),
    sys_time: Boolean(snapshot.sys_time?.time?.timezone),
    led_nfc: Boolean(validResponse(ledObj) || validResponse(snapshot.all_led) || validResponse(snapshot.eth_led) || validResponse(snapshot.nfc)),
    mac_bind: validResponse(snapshot.mac_bind) && Array.isArray(snapshot.mac_bind?.list) && !errors.includes("mac_bind"),
    port_forward: validResponse(snapshot.port_forward) && Array.isArray(snapshot.port_forward?.single) && Array.isArray(snapshot.port_forward?.range) && !errors.some(x=>String(x).startsWith("port_forward_")),
    dmz: validResponse(dmzObj) && validSwitch(dmzObj?.status) && (Number(dmzObj.status)===0 || validIPv4(String(dmzObj.ip || dmzObj.lanip || ""))),
    upnp: validResponse(upnpObj) && validSwitch(upnpObj?.status),
    ps_services: Boolean(snapshot.ps_services && ["multiwan","lag","iptv","game"].some(name=>validResponse(snapshot.ps_services?.[name]) && readablePortService(name,snapshot.ps_services?.[name]?.[name]))),
    qos: validResponse(snapshot.qos) && validSwitch(snapshot.qos?.status?.on) && !errors.includes("qos"),
    ddns: validResponse(snapshot.ddns) && Array.isArray(snapshot.ddns?.list) && snapshot.ddns.list.length > 0,
    vpn: (validResponse(snapshot.vpn) && Array.isArray(snapshot.vpn?.list) && snapshot.vpn.list.length > 0) || Boolean(validResponse(snapshot.smartvpn)),
    lan_dhcp: validResponse(snapshot.lan_dhcp) && Boolean(snapshot.lan_dhcp?.info?.start !== undefined),
    wan: validResponse(snapshot.wan_info) && Boolean(wanDetails?.details?.wanType),
    wifi: validResponse(wifi) && Array.isArray(radios) && radios.length>=2 && wifi.bsd!==undefined && radios.slice(0,2).every(r=>r && r.ssid && r.encryption && (r.encryption==="none" || r.password)) && !errors.includes("wifi_detail"),
    lan_ip: Boolean(lanIpv4?.ip && validIPv4(String(lanIpv4.ip)))
  };
  const names = isEn ? {
    router_name: "Router Name & Location",
    sys_time: "System Timezone",
    led_nfc: "LED Lights & NFC",
    mac_bind: `DHCP Reservations (${snapshot.mac_bind?.list?.length || 0})`,
    port_forward: `Port Forwarding NAT (${(snapshot.port_forward?.single?.length || 0) + (snapshot.port_forward?.range?.length || 0)})`,
    dmz: "DMZ",
    upnp: "UPnP",
    ps_services: "2.5G Port Functions (Dual WAN, LAG, IPTV, Game)",
    qos: "Smart QoS & Bandwidth",
    ddns: `Dynamic DNS / DDNS (${snapshot.ddns?.list?.length || 0})`,
    vpn: `VPN Profiles & SmartVPN (${snapshot.vpn?.list?.length || 0})`,
    lan_dhcp: "LAN DHCP Server (pool, lease, DNS)",
    wan: "⚠ WAN / Internet Settings",
    wifi: "⚠ Wi-Fi Bands + MLO / TWT / Roaming",
    lan_ip: "⚠ Router LAN Gateway IP (applied last)"
  } : {
    router_name: "Nazwa i lokalizacja routera",
    sys_time: "Strefa czasowa systemu",
    led_nfc: "Diody LED i moduł NFC",
    mac_bind: `Rezerwacje DHCP (${snapshot.mac_bind?.list?.length || 0})`,
    port_forward: `Przekierowania portów NAT (${(snapshot.port_forward?.single?.length || 0) + (snapshot.port_forward?.range?.length || 0)})`,
    dmz: "Strefa DMZ",
    upnp: "Usługa UPnP",
    ps_services: "Funkcje portów 2.5G (Dual WAN, LAG, IPTV, Gry)",
    qos: "Inteligentny QoS i pasmo",
    ddns: `Dynamiczny DNS / DDNS (${snapshot.ddns?.list?.length || 0})`,
    vpn: `Profile VPN i SmartVPN (${snapshot.vpn?.list?.length || 0})`,
    lan_dhcp: "Serwer DHCP LAN (pula, dzierżawa, DNS)",
    wan: "⚠ Ustawienia WAN / Internet",
    wifi: "⚠ Sieć Wi-Fi + MLO / TWT / Roaming",
    lan_ip: "⚠ Adres IP bramy LAN (na końcu)"
  };
  const dialog=document.createElement("dialog");dialog.className="nat-dialog";
  const form=document.createElement("form");form.method="dialog";
  const heading=document.createElement("h3");heading.textContent=isEn ? "Restore selected sections" : "Przywracanie wybranych sekcji";form.append(heading);
  const selectAll=document.createElement("label"), all=document.createElement("input"), allName=document.createElement("span");all.type="checkbox";all.name="select_all";all.disabled=!Object.values(possible).some(Boolean);allName.textContent=isEn ? "Select all available sections" : "Zaznacz wszystkie dostępne sekcje";selectAll.className="restore-option";selectAll.append(all,allName);form.append(selectAll);
  for(const key of Object.keys(possible)) {
    const label=document.createElement("label"), input=document.createElement("input"), name=document.createElement("span");
    label.className="restore-option";input.type="checkbox";input.name=key;input.disabled=!possible[key];
    name.textContent=names[key];label.append(input,name);
    if(!possible[key]){const unavailable=document.createElement("span");unavailable.textContent=isEn ? " (not in backup)" : " (brak w kopii)";label.append(unavailable);}
    form.append(label);
  }
  all.onchange=()=>{for(const key of Object.keys(possible))if(possible[key])form.elements[key].checked=all.checked;};
  form.addEventListener("change",event=>{if(event.target!==all)all.checked=Object.keys(possible).filter(key=>possible[key]).every(key=>form.elements[key].checked);});
  const warn=document.createElement("p");warn.textContent=isEn ? "Changes are applied in safe order. WAN, Wi-Fi and LAN IP are restored last and may interrupt your connection." : "Zmiany są wykonywane w bezpiecznej kolejności. WAN, Wi-Fi i IP LAN są przywracane na końcu i mogą przerwać połączenie.";form.append(warn);
  const actions=document.createElement("div");actions.className="nat-dialog-actions";
  const cancel=document.createElement("button");cancel.type="button";cancel.className="btn-secondary";cancel.textContent=isEn ? "Cancel" : "Anuluj";
  const save=document.createElement("button");save.type="submit";save.className="btn-primary";save.textContent=isEn ? "Restore" : "Przywróć";actions.append(cancel,save);form.append(actions);dialog.append(form);document.body.append(dialog);
  const close=()=>{dialog.close?.();dialog.remove();};cancel.onclick=close;dialog.addEventListener("cancel",()=>dialog.remove());
  form.onsubmit=async event=>{
    event.preventDefault();const selected=Object.keys(possible).filter(key=>form.elements[key].checked);
    if(!selected.length)return alert(isEn ? "Select at least one section." : "Wybierz co najmniej jedną sekcję.");
    if(!confirm(isEn ? "Restore selected sections? Network connectivity may change." : "Przywrócić wybrane sekcje? Operacja może zmienić dostęp do sieci."))return;
    save.disabled=true;const done=[];
    const checked=async(endpoint,method="GET",payload=null)=>{const action=endpoint.match(/^xqsystem\/(add_redirect|add_range_redirect|redirect_apply|set_dmz|dmz_off)(?:\?|$)/);const res=action ? await natApi(endpoint.slice("xqsystem/".length),action[1] === "redirect_apply" ? "GET" : method,action[1] === "redirect_apply" ? null : payload,false) : await apiRequest(endpoint,method,payload);if(res.code!==0)throw Error(res.msg||`kod ${res.code}`);return res;};
    try {
      if(selected.includes("router_name")) {
        const rn = snapshot.init_info?.routername || snapshot.router_name?.name || "";
        const loc = snapshot.init_info?.locale || snapshot.router_name?.locale || "";
        if(rn) { const q=new URLSearchParams({name:rn}); if(loc) q.set("locale",loc); await checked(`misystem/set_router_name?${q.toString()}`); done.push("RouterName"); }
      }
      if(selected.includes("sys_time")) {
        const st = snapshot.sys_time?.time || {};
        if(st.timezone) { const r=await setRouterTimeAndZone({timezone:st.timezone,index:st.index||null}); if(r.code!==0)throw Error(r.msg||r.code); done.push("Timezone"); }
      }
      if(selected.includes("led_nfc")) {
        if(validResponse(ledObj) && ledObj.status !== undefined) await checked("misystem/led","POST",{on:String(ledObj.status)});
        if(validResponse(snapshot.all_led) && snapshot.all_led.status !== undefined) await apiRequest("misystem/allled","POST",{on:String(snapshot.all_led.status)}).catch(()=>{});
        if(validResponse(snapshot.eth_led) && snapshot.eth_led.status !== undefined) await apiRequest("misystem/ethled","POST",{on:String(snapshot.eth_led.status)}).catch(()=>{});
        if(validResponse(snapshot.nfc) && snapshot.nfc.nfc_enable !== undefined && getFeature("apps","nfc","0")==="1") await apiRequest("xqnetwork/set_nfc_status","POST",{nfc_enable:Number(snapshot.nfc.nfc_enable)}).catch(()=>{});
        done.push("LED/NFC");
      }
      if(selected.includes("dmz") && Number(dmzObj.status)===1) {
        const current=await Promise.all([natApi("portforward?ftype=1","GET",null,true),natApi("portforward?ftype=2","GET",null,true)]);
        if(current.some(r=>!r || (r.code!==undefined && Number(r.code)!==0) || !Array.isArray(r.list)))throw Error("Nie udało się sprawdzić istniejących przekierowań przed włączeniem DMZ.");
        if(current.some(r=>r.list.length) || (selected.includes("port_forward") && (snapshot.port_forward.single.length || snapshot.port_forward.range.length)))throw Error("Nie można włączyć DMZ, gdy istnieją lub mają zostać dodane przekierowania.");
      }
      if(selected.includes("mac_bind")) {for(const item of snapshot.mac_bind.list){if(!item.mac || !validIPv4(String(item.ip)))throw Error("Niepoprawna rezerwacja DHCP w kopii.");await checked("xqnetwork/mac_bind","POST",{data:JSON.stringify([{mac:item.mac,ip:item.ip,name:item.name||"Host"}])});}done.push("DHCP");}
      if(selected.includes("port_forward")) {
        for(const rule of snapshot.port_forward.single){const p=natPayload(rule,false);if(!validIPv4(String(p.ip)) || !p.sport || !p.dport)throw Error("Niepoprawna reguła portu w kopii.");await checked("xqsystem/add_redirect","POST",p);}
        for(const rule of snapshot.port_forward.range){const p=natPayload(rule,true);if(!validIPv4(String(p.ip)) || !p.fport || !p.tport)throw Error("Niepoprawny zakres portów w kopii.");await checked("xqsystem/add_range_redirect","POST",p);}
        await applyNatAfterAccepted();done.push("NAT");
      }
      if(selected.includes("dmz")) {if(Number(dmzObj.status)===1)await checked("xqsystem/set_dmz","POST",{ip:dmzObj.ip || dmzObj.lanip});else await checked("xqsystem/dmz_off");done.push("DMZ");}
      if(selected.includes("upnp")) {await checked(`xqsystem/upnp_switch?switch=${Number(upnpObj.status)}`);done.push("UPnP");}
      if(selected.includes("ps_services")) {
        for(const name of ["multiwan","lag","iptv","game"]) {
          const info=snapshot.ps_services?.[name]?.[name];if(!readablePortService(name,info))continue;
          const payload={service:name,enable:info.enable};
          if(name==="multiwan"){payload.port=(info.port_map||[]).find(x=>x.name==="WAN2")?.port ?? "";payload.mode=info.policy?.mode ?? 0;}
          else {payload.ports=info.ports ?? "";if(name==="lag")payload.mode=info.mode ?? 2;if(name==="iptv"){payload.vid=info.vid ?? -1;payload.profile=info.profile ?? 0;payload.priority=info.priority ?? -1;}}
          if(Number(payload.enable)===1 && !(payload.port||payload.ports))continue;
          await checked("misystem/set_ps_service","POST",payload);
        }done.push("Ports");
      }
      if(selected.includes("qos")) {
        const q=snapshot.qos;
        if(q.status.on!==undefined)await checked(`misystem/qos_switch?on=${Number(q.status.on)}`);
        if(q.status.mode!==undefined)await checked(`misystem/qos_mode?mode=${Number(q.status.mode)}`);
        if(q.band?.upload!==undefined&&q.band?.download!==undefined&&Number(q.band.upload)>0&&Number(q.band.download)>0)await checked("misystem/set_band","POST",{upload:String(q.band.upload),download:String(q.band.download),manual:"1"});
        done.push("QoS");
      }
      if(selected.includes("ddns")) {
        for(const item of snapshot.ddns.list) {
          const provider=ddnsSnapshotProvider(item,snapshot);
          if(!provider || ddnsEnabled(item)===null || !item.domain || !item.password || (!item.username && !String(provider).toLowerCase().includes("cloudflare"))) throw Error("Kopia nie zawiera pełnych danych DDNS do bezpiecznego odtworzenia.");
          const res=await addDdnsService(item,provider);
          if(Number(res.code)!==0) throw Error(res.msg || `kod ${res.code}`);
        }done.push("DDNS");
      }
      if(selected.includes("vpn")) {
        if(Array.isArray(snapshot.vpn?.list)) {
          for(const v of snapshot.vpn.list) {
            if(!v.server || !v.username || !v.password) continue;
            await checked("xqsystem/set_vpn","POST",{proto:v.proto||"l2tp",server:v.server,username:v.username,password:v.password,oname:v.oname||v.server,auto:String(v.auto??0)});
          }
        }
        const sv = snapshot.smartvpn;
        if(validResponse(sv) && (sv.enable !== undefined || sv.status !== undefined)) {
          await apiRequest(`misystem/smartvpn_switch?enable=${Number(sv.enable ?? sv.status)}&mode=${Number(sv.mode ?? 1)}`).catch(()=>{});
        }
        done.push("VPN");
      }
      if(selected.includes("lan_dhcp")) {
        const inf = snapshot.lan_dhcp.info;
        const p = {start:inf.start,limit:inf.limit,leasetime:inf.leasetime||"720m",ignore:String(inf.ignore??0)};
        if(inf.dns1) p.dns1=inf.dns1; if(inf.dns2) p.dns2=inf.dns2;
        await checked("xqnetwork/set_lan_dhcp","POST",p); done.push("DHCP-Server");
      }
      if(selected.includes("wan")) {
        const d = wanDetails.details || {};
        const p = {wanType:d.wanType || "dhcp",mtu:String(wanDetails.mtu || 1500)};
        if(p.wanType==="pppoe"){p.pppoeName=d.username||"";p.pppoePwd=d.password||"";}
        else if(p.wanType==="static"){p.staticIp=d.ipaddr||"";p.staticMask=d.netmask||"";p.staticGateway=d.gateway||"";}
        if(d.dns1) p.dns1=d.dns1; if(d.dns2) p.dns2=d.dns2;
        await checked("xqnetwork/set_wan","POST",p); done.push("WAN");
      }
      if(selected.includes("wifi")) {
        const w=snapshot.wifi_detail.info, a=w[0], b=w[1], c=w[2], bsd=snapshot.wifi_detail.bsd;
        const x={bsd:String(bsd),isDFS:"0"};
        const bands=[[1,a],[2,b]]; if(c) bands.push([3,c]);
        for(const [idx,radio] of bands){x[`on${idx}`]=String(radio.status ?? 1);x[`ssid${idx}`]=radio.ssid;x[`pwd${idx}`]=radio.password || "";x[`encryption${idx}`]=radio.encryption;x[`channel${idx}`]=String(radio.channel ?? 0);x[`bandwidth${idx}`]=String(radio.bandwidth ?? 0);x[`hidden${idx}`]=String(radio.hidden ?? 0);x[`txpwr${idx}`]=radio.txpwr || "max";}
        Object.assign(x,{channel:x.channel1,bandwidth:x.bandwidth1,txpwr:x.txpwr1,channel50:x.channel2,bandwidth50:x.bandwidth2,txpwr50:x.txpwr2});
        await checked("xqnetwork/set_all_wifi","POST",x);
        if(validResponse(snapshot.twt) && snapshot.twt.status !== undefined) await apiRequest("xqnetwork/set_twt","POST",{on:String(snapshot.twt.status)}).catch(()=>{});
        if(validResponse(snapshot.mlo) && snapshot.mlo.mlo_enable !== undefined && getFeature("wifi","mlo","0")==="1") await apiRequest("xqnetwork/set_hostap_mlo","POST",{mlo_enable:String(snapshot.mlo.mlo_enable)}).catch(()=>{});
        if(validResponse(snapshot.miotrelay) && (snapshot.miotrelay.enabled !== undefined || snapshot.miotrelay.switch !== undefined)) await apiRequest("xqnetwork/miotrelay_switch","POST",{on:String(snapshot.miotrelay.enabled ?? snapshot.miotrelay.switch)}).catch(()=>{});
        if(validResponse(snapshot.aimesh) && snapshot.aimesh.manual_roaming_setting !== undefined) {
          const ap={manual_roaming_setting:String(snapshot.aimesh.manual_roaming_setting)};
          if(Number(ap.manual_roaming_setting)===1){ap.roam_rssi_thr_2g=String(snapshot.aimesh.roam_rssi_threshold1||-65);ap.roam_rssi_threshold1=ap.roam_rssi_thr_2g;ap.roam_rssi_thr_5g=String(snapshot.aimesh.roam_rssi_threshold2||-70);ap.roam_rssi_threshold2=ap.roam_rssi_thr_5g;}
          await apiRequest("xqnetwork/set_aimesh_config","POST",ap).catch(()=>{});
        }
        done.push("Wi-Fi");
      }
      if(selected.includes("lan_ip")) {
        await checked("xqnetwork/set_lan_ip","POST",{ip:lanIpv4.ip,mask:lanIpv4.mask || "255.255.255.0"});
        done.push("LAN-IP");
      }
      close();viewLoaded.clear();void refreshData();
      alert((isEn ? "Router confirmed restore: " : "Router potwierdził przywrócenie: ")+done.join(", "));
    }catch(e){
      save.disabled=false;viewLoaded.clear();void refreshData();
      alert(isEn
        ? `Operation interrupted. Confirmed sections: ${done.join(", ") || "none"}. Reason: ${e.message}.`
        : `Operacja została przerwana. Potwierdzone sekcje: ${done.join(", ") || "brak"}. Powód: ${e.message}. Sprawdź stan routera.`);
    }
  };
  if(dialog.showModal)dialog.showModal();else dialog.setAttribute("open","");
}

async function serviceAction(endpoint,method="GET",payload=null,question="Wykonać operację?") {
  if (!state.connected || !viewLoaded.has("services")) return alert("Najpierw odczytaj ustawienia usług.");
  if (!confirm(question)) return;
  try {const res=await apiRequest(endpoint,method,payload);if(res.code!==0)throw Error(res.msg||res.code);viewLoaded.delete("services");await loadViewData("services");alert("Router potwierdził operację.");}
  catch(e){alert((state.lang === "en" ? "Operation failed: " : "Nie udało się potwierdzić operacji: ")+e.message);}
}
function serviceButton(text,fn) {const b=document.createElement("button");b.className="btn-secondary btn-sm";b.textContent=text;b.onclick=fn;return b;}
function renderServices() {
  const isEn = state.lang === "en";
  const providerSelect=$id("ddns-provider");
  for (const option of providerSelect.options) {
    const unsupported=isLegacyRouter() && resolveDdnsProviderId(option.value,true)===null;
    option.disabled=unsupported;option.hidden=unsupported;
  }
  if (providerSelect.selectedOptions[0]?.disabled) providerSelect.value="no-ip.com";
  const data=state.serviceSnapshot || {};
  for(const kind of ["ddns","vpn"]) {
    const target=$id(`${kind}-list`),response=data[kind];target.replaceChildren();
    if(!response || response.code!==0 || !Array.isArray(response.list)) {target.textContent=isEn ? "Router did not provide data." : "Router nie udostępnił danych.";continue;}
    if(!response.list.length){target.textContent=kind==="vpn"?(isEn ? "No VPN profiles." : "Brak profili VPN."):(isEn ? "No DDNS services." : "Brak usług DDNS.");continue;}
    response.list.forEach(item=>{
      const row=document.createElement("div");row.className="nat-rule";const label=document.createElement("span");label.className="nat-rule-info";
      const enabled=ddnsEnabled(item);
      const onTxt = enabled===1 ? (isEn ? "enabled" : "włączone") : enabled===0 ? (isEn ? "disabled" : "wyłączone") : (isEn ? "unknown" : "stan nieznany");
      label.textContent=kind==="ddns" ? `${item.servicename || item.service || "DDNS"}: ${item.domain || ""} (${onTxt})` : `${(item.proto || "VPN").toUpperCase()}: ${item.oname || item.server || ""}`;row.append(label);
      const id=String(item.id ?? "");
      if(/^\d+$/.test(id)) {
        if(kind==="ddns") {
          if (enabled!==null) row.append(serviceButton(enabled===1?(isEn?"Disable":"Wyłącz"):(isEn?"Enable":"Włącz"),()=>serviceAction(`xqnetwork/${isLegacyRouter()?"server_switch":"ddns_switch"}?id=${id}&on=${enabled===1?0:1}`)));
          row.append(
            serviceButton(isEn?"Refresh":"Odśwież",()=>serviceAction("xqnetwork/ddns_reload")),
            serviceButton(isEn?"Delete":"Usuń",()=>serviceAction(`xqnetwork/${isLegacyRouter()?"del_server":"ddns_del"}?id=${id}`,"GET",null,"Usunąć usługę DDNS?"))
          );
        } else {
          row.append(
            serviceButton(isEn?"Connect":"Połącz",()=>serviceAction(`xqsystem/vpn_switch?conn=1&id=${id}`)),
            serviceButton(isEn?"Delete":"Usuń",()=>serviceAction(`xqsystem/del_vpn?id=${id}`,"GET",null,"Usunąć profil VPN?"))
          );
        }
      }
      target.append(row);
    });
  }
  const stCode = data.status?.code === 0 ? Number(data.status.status ?? 3) : -1;
  const stMap = isEn
    ? {0: "● Connected", 1: "● Connecting...", 2: "● Connection failed", 3: "○ Disconnected"}
    : {0: "● Połączony", 1: "● Łączenie...", 2: "● Błąd połączenia", 3: "○ Rozłączony"};
  $id("vpn-status").textContent = stCode >= 0
    ? `${isEn ? "VPN Status" : "Stan VPN"}: ${stMap[stCode] || String(stCode)}`
    : (isEn ? "VPN status unavailable" : "Stan VPN niedostępny");
  const smart=data.smart, val=smart?.enable ?? smart?.status;
  $id("smartvpn-enabled").disabled=val===undefined || smart?.code!==0;
  $id("smartvpn-mode").disabled=$id("smartvpn-enabled").disabled; $id("smartvpn-save").disabled=$id("smartvpn-enabled").disabled;
  if(val!==undefined)$id("smartvpn-enabled").checked=Number(val)===1;
  if(smart?.mode!==undefined)$id("smartvpn-mode").value=String(smart.mode);
}
function setupServices() {
  $id("ddns-add").onclick=async()=>{
    const prov = $id("ddns-provider").value;
    const pid=resolveDdnsProviderId(prov);
    let user=$id("ddns-user").value.trim();
    if (!isLegacyRouter() && pid===8 && !user) user="Bearer";
    const domain=$id("ddns-domain").value.trim(),password=$id("ddns-password").value;
    if(pid===null || !domain || !user || !password)return alert("Uzupełnij dane obsługiwanego DDNS.");
    if(!state.connected || !viewLoaded.has("services"))return alert("Najpierw odczytaj ustawienia usług.");
    if(!confirm("Dodać usługę DDNS?"))return;
    try {
      const res=await addDdnsService({enabled:1,domain,username:user,password},prov);
      if(Number(res.code)!==0) throw Error(res.msg || `kod ${res.code}`);
      $id("ddns-password").value="";viewLoaded.delete("services");await loadViewData("services");alert("Router potwierdził operację.");
    } catch(e) {alert("Nie udało się potwierdzić operacji: " + e.message); }
  };
  $id("vpn-add").onclick=async()=>{
    const server=$id("vpn-server").value.trim(), username=$id("vpn-user").value.trim(), password=$id("vpn-password").value;
    const oname=($id("vpn-name")?.value.trim()) || server;
    if(!server || !username || !password)return alert("Uzupełnij dane VPN.");
    const payload={proto:$id("vpn-proto").value,server,username,password,oname,auto:$id("vpn-auto").checked?"1":"0"};
    await serviceAction("xqsystem/set_vpn","POST",payload,"Dodać profil VPN?");$id("vpn-password").value="";
  };
  $id("vpn-disconnect").onclick=()=>serviceAction("xqsystem/vpn_switch?conn=0","GET",null,"Rozłączyć VPN?");
  $id("smartvpn-save").onclick=()=>serviceAction(`misystem/smartvpn_switch?enable=${$id("smartvpn-enabled").checked?1:0}&mode=${Number($id("smartvpn-mode").value)}`,"GET",null,"Zapisać Smart VPN?");
}

// Never keep legacy plain-text credentials or stale tokens in WebView storage.
localStorage.removeItem("xrm_saved_pwd");
localStorage.removeItem("xrm_stok");
document.addEventListener("DOMContentLoaded", () => {
  initStaticTranslation();
  setupUI();
  applyLayoutMode(state.layout);
  document.querySelectorAll("#lang-toggle button").forEach(btn=>btn.classList.toggle("active",btn.dataset.lang===state.lang));
  document.querySelectorAll("#layout-toggle button").forEach(btn=>btn.classList.toggle("active",btn.dataset.layout===state.layout));
  applyStaticTranslation(); refreshDynamicTranslations();
  if (window.AndroidRouter?.isPreview?.()) {
    const banner = document.createElement("div");
    banner.textContent = "WERSJA TESTOWA: podgląd i logowanie. Zmiana ustawień routera jest zablokowana.";
    banner.className = "wifi-banner-info";
    document.getElementById("main-content").prepend(banner);
  }
});
