"use strict";

(() => {
  /* ========================================================================
   * Configuration Supabase (clé publique publishable uniquement, zéro secret)
   * ====================================================================== */
  const SUPABASE_URL = "https://nhrnnrpiaddvptqtgpyj.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_ecf74HLbLztMqHudNNKR9g_JS81WTPD";
  const SUPABASE_WS_URL = SUPABASE_URL.replace(/^https:\/\//, "wss://") +
    "/realtime/v1/websocket?apikey=" + encodeURIComponent(SUPABASE_ANON_KEY) + "&vsn=1.0.0";

  /* ========================================================================
   * Constantes & Métadonnées des 30 Juz
   * ====================================================================== */
  const READER_CACHE_PREFIX = "khatma_reader_cache_v1_";
  const READER_FONT_KEY = "khatma_reader_font_v1";
  const SCHEMA_VERSION = 1;
  const DEFAULT_REMINDER_DAYS = 5;
  const MIN_REMINDER_DAYS = 1;
  const MAX_REMINDER_DAYS = 90;
  const FETCH_TIMEOUT_MS = 10000;
  const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
  const MAX_ASSIGNEE_LENGTH = 80;
  const HEARTBEAT_INTERVAL_MS = 25000;
  const MAX_RECONNECT_DELAY_MS = 30000;

  const VALID_STATUSES = new Set(["libre", "en_lecture", "fini"]);
  const STATUS_LABELS = {
    libre: "Libre",
    en_lecture: "En lecture",
    fini: "Fini"
  };

  const JUZ_META = [
    { id: 1, arabic: "آلم", range: "Al-Fatihah 1 → Al-Baqarah 141", arRange: "الفاتحة ١ ← البقرة ١٤١" },
    { id: 2, arabic: "سيقول", range: "Al-Baqarah 142 → Al-Baqarah 252", arRange: "البقرة ١٤٢ ← البقرة ٢٥٢" },
    { id: 3, arabic: "تلك الرسل", range: "Al-Baqarah 253 → Al-Imran 92", arRange: "البقرة ٢٥٣ ← آل عمران ٩٢" },
    { id: 4, arabic: "لن تنالوا", range: "Al-Imran 93 → An-Nisa 23", arRange: "آل عمران ٩٣ ← النساء ٢٣" },
    { id: 5, arabic: "والمحصنات", range: "An-Nisa 24 → An-Nisa 147", arRange: "النساء ٢٤ ← النساء ١٤٧" },
    { id: 6, arabic: "لا يحب الله", range: "An-Nisa 148 → Al-Ma'idah 81", arRange: "النساء ١٤٨ ← المائدة ٨١" },
    { id: 7, arabic: "وإذا سمعوا", range: "Al-Ma'idah 82 → Al-An'am 110", arRange: "المائدة ٨٢ ← الأنعام ١١٠" },
    { id: 8, arabic: "ولو أننا", range: "Al-An'am 111 → Al-A'raf 87", arRange: "الأنعام ١١١ ← الأعراف ٨٧" },
    { id: 9, arabic: "قال الملأ", range: "Al-A'raf 88 → Al-Anfal 40", arRange: "الأعراف ٨٨ ← الأنفال ٤٠" },
    { id: 10, arabic: "واعلموا", range: "Al-Anfal 41 → At-Tawbah 92", arRange: "الأنفال ٤١ ← التوبة ٩٢" },
    { id: 11, arabic: "يعتذرون", range: "At-Tawbah 93 → Hud 5", arRange: "التوبة ٩٣ ← هود ٥" },
    { id: 12, arabic: "وما من دابة", range: "Hud 6 → Yusuf 52", arRange: "هود ٦ ← يوسف ٥٢" },
    { id: 13, arabic: "وما أبرئ", range: "Yusuf 53 → Ibrahim 52", arRange: "يوسف ٥٣ ← إبراهيم ٥٢" },
    { id: 14, arabic: "ربما", range: "Al-Hijr 1 → An-Nahl 128", arRange: "الحجر ١ ← النحل ١٢٨" },
    { id: 15, arabic: "سبحان الذي", range: "Al-Isra 1 → Al-Kahf 74", arRange: "الإسراء ١ ← الكهف ٧٤" },
    { id: 16, arabic: "قال ألم", range: "Al-Kahf 75 → Ta-Ha 135", arRange: "الكهف ٧٥ ← طه ١٣٥" },
    { id: 17, arabic: "اقترب للناس", range: "Al-Anbiya 1 → Al-Hajj 78", arRange: "الأنبياء ١ ← الحج ٧٨" },
    { id: 18, arabic: "قد أفلح", range: "Al-Mu'minun 1 → Al-Furqan 20", arRange: "المؤمنون ١ ← الفرقان ٢٠" },
    { id: 19, arabic: "وقال الذين", range: "Al-Furqan 21 → An-Naml 55", arRange: "الفرقان ٢١ ← النمل ٥٥" },
    { id: 20, arabic: "أمن خلق", range: "An-Naml 56 → Al-Ankabut 45", arRange: "النمل ٥٦ ← العنكبوت ٤٥" },
    { id: 21, arabic: "اتل ما أوحي", range: "Al-Ankabut 46 → Al-Ahzab 30", arRange: "العنكبوت ٤٦ ← الأحزاب ٣٠" },
    { id: 22, arabic: "ومن يقنت", range: "Al-Ahzab 31 → Ya-Sin 27", arRange: "الأحزاب ٣١ ← يس ٢٧" },
    { id: 23, arabic: "ومالي", range: "Ya-Sin 28 → Az-Zumar 31", arRange: "يس ٢٨ ← الزمر ٣١" },
    { id: 24, arabic: "فمن أظلم", range: "Az-Zumar 32 → Fussilat 46", arRange: "الزمر ٣٢ ← فصلت ٤٦" },
    { id: 25, arabic: "إليه يرد", range: "Fussilat 47 → Al-Jathiyah 37", arRange: "فصلت ٤٧ ← الجاثية ٣٧" },
    { id: 26, arabic: "حم", range: "Al-Ahqaf 1 → Adh-Dhariyat 30", arRange: "الأحقاف ١ ← الذاريات ٣٠" },
    { id: 27, arabic: "قال فما خطبكم", range: "Adh-Dhariyat 31 → Al-Hadid 29", arRange: "الذاريات ٣١ ← الحديد ٢٩" },
    { id: 28, arabic: "قد سمع الله", range: "Al-Mujadila 1 → At-Tahrim 12", arRange: "المجادلة ١ ← التحريم ١٢" },
    { id: 29, arabic: "تبارك الذي", range: "Al-Mulk 1 → Al-Mursalat 50", arRange: "الملك ١ ← المرسلات ٥٠" },
    { id: 30, arabic: "عمّ", range: "An-Naba 1 → An-Nas 6", arRange: "النبأ ١ ← الناس ٦" }
  ];

  const EASTERN_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

  /* ========================================================================
   * Utilitaires de validation & dates
   * ====================================================================== */
  function cleanString(value, maxLen) {
    if (typeof value !== "string") return "";
    return value.trim().slice(0, maxLen);
  }

  function normalizeWhatsappPhone(rawValue) {
    if (rawValue === null || rawValue === undefined) {
      return { valid: true, digits: "" };
    }
    const raw = String(rawValue).trim();
    if (!raw) {
      return { valid: true, digits: "" };
    }
    // Autorise espaces, tirets, parenthèses et + initial à la saisie, rejette les lettres/symboles
    if (!/^\+?[\d\s()-]+$/.test(raw)) {
      return {
        valid: false,
        digits: "",
        error: "Le numéro WhatsApp doit contenir uniquement des chiffres (avec indicatif pays, sans lettres)."
      };
    }
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("00")) {
      digits = digits.slice(2);
    }
    if (digits.length < 8 || digits.length > 15) {
      return {
        valid: false,
        digits: "",
        error: "Le numéro WhatsApp doit comporter entre 8 et 15 chiffres (ex. 33612345678)."
      };
    }
    return { valid: true, digits };
  }

  function sanitizeStoredPhone(value) {
    const check = normalizeWhatsappPhone(value);
    return check.valid ? check.digits : "";
  }

  function isValidDateString(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [y, m, d] = value.split("-").map(Number);
    if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) {
      return false;
    }
    const date = new Date(y, m - 1, d);
    return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  }

  function extractLocalDateString(rawValue) {
    if (typeof rawValue !== "string" || !rawValue.trim()) return "";
    const trimmed = rawValue.trim();
    if (isValidDateString(trimmed)) return trimmed;
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return "";
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, "0");
    const d = String(parsed.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function parseLocalMidnight(dateStr) {
    if (!isValidDateString(dateStr)) return null;
    const [y, m, d] = dateStr.split("-").map(Number);
    return new Date(y, m - 1, d).getTime();
  }

  function getElapsedDays(startDate) {
    const startMs = parseLocalMidnight(startDate);
    if (startMs === null) return null;
    const todayMs = parseLocalMidnight(getTodayDateString());
    return Math.floor((todayMs - startMs) / 86400000);
  }

  function formatDateFr(dateStr) {
    if (!isValidDateString(dateStr)) return "";
    const [y, m, d] = dateStr.split("-");
    return `${d}/${m}/${y}`;
  }

  function toArabicDigits(num) {
    return String(num).replace(/\d/g, (d) => EASTERN_DIGITS[Number(d)]);
  }

  function getJuzMeta(id) {
    return JUZ_META[id - 1];
  }

  function getOverdueInfo(entry, reminderDays) {
    if (entry.status !== "en_lecture" || !isValidDateString(entry.startDate)) {
      return { isOverdue: false, elapsed: null, extraDays: 0, label: "" };
    }
    const elapsed = getElapsedDays(entry.startDate);
    if (elapsed === null || elapsed < reminderDays) {
      return { isOverdue: false, elapsed, extraDays: 0, label: "" };
    }
    const extraDays = elapsed - reminderDays;
    const label = extraDays === 0 ? `Délai atteint (${elapsed} j)` : `En retard (+${extraDays} j)`;
    return { isOverdue: true, elapsed, extraDays, label };
  }

  function buildWhatsAppUrl(entry, reminderDays) {
    const meta = getJuzMeta(entry.id);
    const name = entry.assignee || "cher membre";
    const startFr = formatDateFr(entry.startDate);
    const overdue = getOverdueInfo(entry, reminderDays);
    const delayPhrase =
      overdue.extraDays > 0
        ? `dépassant le délai prévu de ${reminderDays} jours (+${overdue.extraDays} j)`
        : `atteignant le délai prévu de ${reminderDays} jours`;

    const message =
      `Salam aleikoum ${name}, petit rappel fraternel et en douceur concernant le Juz ${entry.id} ` +
      `(${meta.arabic} — ${meta.range}) commencé le ${startFr}, ${delayPhrase}. ` +
      `Prends le temps qu'il te faut et qu'Allah te facilite la lecture !`;

    const phone = sanitizeStoredPhone(entry.phone);
    const base = phone ? `https://wa.me/${phone}` : "https://wa.me/";
    return `${base}?text=${encodeURIComponent(message)}`;
  }

  /* ========================================================================
   * Normalisation des lignes Supabase
   * ====================================================================== */
  function createEmptyJuz(id) {
    return {
      id,
      status: "libre",
      assignee: "",
      phone: "",
      startDate: "",
      updatedAt: ""
    };
  }

  function normalizeJuzRow(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const id = Number(raw.juz_number);
    if (!Number.isInteger(id) || id < 1 || id > 30) return null;

    const status = VALID_STATUSES.has(raw.status) ? raw.status : "libre";
    const assignee = status === "libre" ? "" : cleanString(raw.assignee_name, MAX_ASSIGNEE_LENGTH);
    const phone = status === "libre" ? "" : sanitizeStoredPhone(raw.whatsapp_phone);
    const rawStart = raw.started_at || raw.start_date || "";
    const startDate = status === "libre" ? "" : extractLocalDateString(rawStart);
    const updatedAt =
      typeof raw.updated_at === "string" && !Number.isNaN(Date.parse(raw.updated_at))
        ? raw.updated_at
        : "";

    return { id, status, assignee, phone, startDate, updatedAt };
  }

  function normalizeConfigRow(raw) {
    const cycleRaw = Number(raw && raw.cycle_number);
    const cycleNumber = Number.isInteger(cycleRaw) && cycleRaw >= 1 ? cycleRaw : 1;

    const reminderRaw = Number(raw && raw.reminder_days);
    const reminderDays =
      Number.isInteger(reminderRaw) && reminderRaw >= MIN_REMINDER_DAYS && reminderRaw <= MAX_REMINDER_DAYS
        ? reminderRaw
        : DEFAULT_REMINDER_DAYS;

    const allowTxtDownload =
      raw && typeof raw.allow_txt_download === "boolean" ? raw.allow_txt_download : true;

    return { cycleNumber, reminderDays, allowTxtDownload };
  }

  /* ========================================================================
   * Cache localStorage (exclusivement liseuse arabe & taille de police)
   * ====================================================================== */
  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  function safeStorageRemove(key) {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  function validateReaderCacheObject(raw, expectedJuz) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    if (raw.schemaVersion !== SCHEMA_VERSION) return null;
    if (Number(raw.juz) !== expectedJuz) return null;

    const source = raw.source === "fichier" ? "fichier" : raw.source === "api" ? "api" : null;
    if (!source) return null;

    if (raw.kind === "plain") {
      if (typeof raw.text !== "string" || !raw.text.trim()) return null;
      return {
        schemaVersion: SCHEMA_VERSION,
        juz: expectedJuz,
        source,
        kind: "plain",
        fetchedAt: typeof raw.fetchedAt === "string" ? raw.fetchedAt : "",
        text: raw.text
      };
    }

    if (!Array.isArray(raw.surahs) || raw.surahs.length === 0) return null;
    const surahs = [];
    for (const s of raw.surahs) {
      if (!s || typeof s !== "object" || !Array.isArray(s.ayahs)) continue;
      const ayahs = [];
      for (const a of s.ayahs) {
        if (!a || typeof a !== "object" || typeof a.text !== "string") continue;
        const num = Number(a.numberInSurah);
        if (!Number.isInteger(num) || num < 1) continue;
        ayahs.push({ numberInSurah: num, text: a.text });
      }
      if (ayahs.length > 0) {
        surahs.push({
          number: Number.isInteger(Number(s.number)) ? Number(s.number) : 0,
          name: cleanString(s.name, 100),
          ayahs
        });
      }
    }
    if (surahs.length === 0) return null;

    return {
      schemaVersion: SCHEMA_VERSION,
      juz: expectedJuz,
      source,
      kind: "surahs",
      fetchedAt: typeof raw.fetchedAt === "string" ? raw.fetchedAt : "",
      surahs
    };
  }

  function loadReaderCache(juzId) {
    const raw = safeStorageGet(READER_CACHE_PREFIX + juzId);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return validateReaderCacheObject(parsed, juzId);
    } catch {
      safeStorageRemove(READER_CACHE_PREFIX + juzId);
      return null;
    }
  }

  function saveReaderCache(juzId, payload) {
    return safeStorageSet(READER_CACHE_PREFIX + juzId, JSON.stringify(payload));
  }

  function countCachedJuz() {
    let count = 0;
    for (let i = 1; i <= 30; i += 1) {
      if (safeStorageGet(READER_CACHE_PREFIX + i) !== null) {
        count += 1;
      }
    }
    return count;
  }

  function clearAllReaderCache() {
    for (let i = 1; i <= 30; i += 1) {
      safeStorageRemove(READER_CACHE_PREFIX + i);
    }
  }

  /* ========================================================================
   * Client REST PostgREST Supabase (sans dépendance externe)
   * ====================================================================== */
  function buildSupabaseHeaders(isJsonBody = false) {
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Accept: "application/json"
    };
    if (isJsonBody) {
      headers["Content-Type"] = "application/json";
    }
    return headers;
  }

  function parseSupabaseError(status, payload) {
    if (payload && typeof payload === "object") {
      const msg = cleanString(payload.message, 240);
      const hint = cleanString(payload.hint, 160);
      if (msg) return hint ? `${msg} (${hint})` : msg;
    }
    if (status === 401 || status === 403) {
      return "Accès refusé par Supabase (code invalide ou autorisation manquante).";
    }
    return `Erreur Supabase (HTTP ${status}).`;
  }

  function isInvalidCodeError(status, message) {
    if (status === 401 || status === 403) return true;
    const lower = String(message || "").toLowerCase();
    return (
      lower.includes("code groupe invalide") ||
      lower.includes("code admin invalide") ||
      lower.includes("invalid group code") ||
      lower.includes("invalid admin code") ||
      (lower.includes("code") && (lower.includes("invalide") || lower.includes("invalid") || lower.includes("incorrect")))
    );
  }

  async function supabaseRequest(path, options = {}) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(`${SUPABASE_URL}${path}`, {
        method: options.method || "GET",
        headers: buildSupabaseHeaders(options.body !== undefined),
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal
      });

      const contentType = response.headers.get("content-type") || "";
      let payload = null;
      if (contentType.includes("application/json")) {
        payload = await response.json().catch(() => null);
      } else {
        const text = await response.text().catch(() => "");
        if (text) {
          try {
            payload = JSON.parse(text);
          } catch {
            payload = { message: text.slice(0, 200) };
          }
        }
      }

      if (!response.ok) {
        const err = new Error(parseSupabaseError(response.status, payload));
        err.status = response.status;
        err.supabasePayload = payload;
        throw err;
      }

      return payload;
    } catch (err) {
      if (err && err.name === "AbortError") {
        const timeoutErr = new Error("Délai d'attente dépassé lors de la communication avec Supabase.");
        timeoutErr.isTimeout = true;
        throw timeoutErr;
      }
      throw err;
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function fetchKhatmaData({ silent = false } = {}) {
    if (!silent && !app.hasLoadedOnce) {
      app.isLoading = true;
      renderGrid();
    }

    try {
      const [juzRows, configRows] = await Promise.all([
        supabaseRequest("/rest/v1/khatma_juz?select=*&order=juz_number.asc"),
        supabaseRequest("/rest/v1/khatma_config?select=id,cycle_number,reminder_days,allow_txt_download&id=eq.1")
      ]);

      if (!Array.isArray(juzRows)) {
        throw new Error("Réponse invalide pour public.khatma_juz.");
      }

      const byId = new Map();
      for (const row of juzRows) {
        const normalized = normalizeJuzRow(row);
        if (normalized) {
          byId.set(normalized.id, normalized);
        }
      }

      app.juz = Array.from({ length: 30 }, (_, idx) => byId.get(idx + 1) || createEmptyJuz(idx + 1));

      if (Array.isArray(configRows) && configRows.length > 0) {
        app.config = normalizeConfigRow(configRows[0]);
      }

      app.hasLoadedOnce = true;
      app.isLoading = false;
      showInlineAlert("");
      renderAll();
      if (!dom.settingsModal.hidden) {
        syncSettingsModalState();
      }
      return true;
    } catch (err) {
      app.isLoading = false;
      const msg = err && err.message ? err.message : "Impossible de charger les données Supabase.";
      showInlineAlert(`Synchronisation impossible : ${msg}`);
      renderAll();
      if (!silent) {
        showToast(msg, "error");
      }
      return false;
    }
  }

  async function rpcUpdateJuzStatus({ groupCode, juzNumber, status, assigneeName, whatsappPhone }) {
    if (!Number.isInteger(juzNumber) || juzNumber < 1 || juzNumber > 30) {
      throw new Error("Numéro de Juz invalide (attendu : 1 à 30).");
    }
    if (!VALID_STATUSES.has(status)) {
      throw new Error("Statut invalide (attendu : libre, en_lecture ou fini).");
    }

    let finalName = null;
    let finalPhone = null;

    if (status !== "libre") {
      const cleanedName = cleanString(assigneeName, MAX_ASSIGNEE_LENGTH);
      if (!cleanedName) {
        throw new Error("Le nom du membre est obligatoire (max 80 caractères).");
      }
      const phoneCheck = normalizeWhatsappPhone(whatsappPhone);
      if (!phoneCheck.valid) {
        throw new Error(phoneCheck.error);
      }
      finalName = cleanedName;
      finalPhone = phoneCheck.digits || null;
    }

    return supabaseRequest("/rest/v1/rpc/update_juz_status", {
      method: "POST",
      body: {
        p_group_code: String(groupCode || "").trim(),
        p_juz_number: juzNumber,
        p_status: status,
        p_assignee_name: finalName,
        p_whatsapp_phone: finalPhone
      }
    });
  }

  async function rpcResetKhatma(adminCode) {
    const cleaned = String(adminCode || "").trim();
    if (!cleaned) {
      throw new Error("Veuillez saisir le code admin.");
    }
    return supabaseRequest("/rest/v1/rpc/reset_khatma", {
      method: "POST",
      body: {
        p_admin_code: cleaned
      }
    });
  }

  /* ========================================================================
   * Client WebSocket Realtime Supabase (Phoenix Channels v1 natif)
   * ====================================================================== */
  function setSyncStatus(mode, label) {
    dom.syncStatusPill.classList.remove("is-live", "is-connecting", "is-offline");
    if (mode === "live") dom.syncStatusPill.classList.add("is-live");
    else if (mode === "offline") dom.syncStatusPill.classList.add("is-offline");
    else dom.syncStatusPill.classList.add("is-connecting");
    dom.syncStatusLabel.textContent = label;
  }

  function scheduleDebouncedRefresh() {
    if (app.realtimeRefreshTimer) {
      window.clearTimeout(app.realtimeRefreshTimer);
    }
    app.realtimeRefreshTimer = window.setTimeout(() => {
      app.realtimeRefreshTimer = null;
      fetchKhatmaData({ silent: true });
    }, 300);
  }

  function handleRealtimeMessage(rawData) {
    let msg;
    try {
      msg = JSON.parse(String(rawData));
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object") return;

    if (msg.event === "phx_reply" && msg.topic === "realtime:public:khatma") {
      if (msg.payload && msg.payload.status === "ok") {
        app.reconnectAttempts = 0;
        setSyncStatus("live", "Temps réel actif");
      } else {
        setSyncStatus("offline", "Temps réel refusé");
      }
      return;
    }

    if (msg.event === "phx_error" || msg.event === "phx_close") {
      setSyncStatus("offline", "Temps réel interrompu");
      return;
    }

    if (msg.event !== "postgres_changes" || !msg.payload || typeof msg.payload !== "object") {
      return;
    }

    // Supabase Realtime enveloppe parfois les données dans payload.data
    const change = msg.payload.data && typeof msg.payload.data === "object"
      ? msg.payload.data
      : msg.payload;

    const table = change.table;
    const eventType = change.type || change.eventType;
    const record = change.record || change.new;

    if (table === "khatma_juz" && (eventType === "INSERT" || eventType === "UPDATE")) {
      const normalized = normalizeJuzRow(record);
      if (normalized) {
        app.juz[normalized.id - 1] = normalized;
        renderAll();
        return;
      }
      scheduleDebouncedRefresh();
      return;
    }

    if (table === "khatma_config" && (eventType === "INSERT" || eventType === "UPDATE")) {
      if (record && Number(record.id) === 1) {
        app.config = normalizeConfigRow(record);
        renderAll();
        if (!dom.settingsModal.hidden) {
          syncSettingsModalState();
        }
        return;
      }
      scheduleDebouncedRefresh();
      return;
    }

    // DELETE ou événement inconnu : resynchronisation complète de secours
    if (table === "khatma_juz" || table === "khatma_config") {
      scheduleDebouncedRefresh();
    }
  }

  function clearRealtimeTimers() {
    if (app.heartbeatTimer) {
      window.clearInterval(app.heartbeatTimer);
      app.heartbeatTimer = null;
    }
    if (app.reconnectTimer) {
      window.clearTimeout(app.reconnectTimer);
      app.reconnectTimer = null;
    }
  }

  function scheduleReconnect() {
    if (app.isUnloading) return;
    clearRealtimeTimers();
    const delay = Math.min(MAX_RECONNECT_DELAY_MS, 2000 * Math.pow(2, app.reconnectAttempts));
    app.reconnectAttempts = Math.min(app.reconnectAttempts + 1, 5);
    setSyncStatus("offline", "Reconnexion…");
    app.reconnectTimer = window.setTimeout(() => {
      app.reconnectTimer = null;
      connectRealtime();
    }, delay);
  }

  function connectRealtime() {
    if (app.isUnloading) return;
    if (typeof window.WebSocket !== "function") {
      setSyncStatus("offline", "Sans WebSocket");
      return;
    }

    clearRealtimeTimers();
    if (app.ws) {
      try {
        app.ws.close();
      } catch {
        // Ignorer l'erreur de fermeture
      }
      app.ws = null;
    }

    setSyncStatus("connecting", "Connexion…");
    let socket;
    try {
      socket = new window.WebSocket(SUPABASE_WS_URL);
    } catch {
      scheduleReconnect();
      return;
    }

    app.ws = socket;

    const nextRef = () => {
      app.wsRef += 1;
      return String(app.wsRef);
    };

    socket.addEventListener("open", () => {
      if (app.ws !== socket) return;
      const joinRef = nextRef();
      const joinFrame = {
        topic: "realtime:public:khatma",
        event: "phx_join",
        payload: {
          config: {
            broadcast: { ack: false, self: false },
            presence: { key: "" },
            postgres_changes: [
              { event: "*", schema: "public", table: "khatma_juz" },
              { event: "*", schema: "public", table: "khatma_config" }
            ]
          }
        },
        ref: joinRef,
        join_ref: joinRef
      };
      try {
        socket.send(JSON.stringify(joinFrame));
      } catch {
        scheduleReconnect();
        return;
      }

      app.heartbeatTimer = window.setInterval(() => {
        if (app.ws !== socket || socket.readyState !== 1) return;
        try {
          socket.send(
            JSON.stringify({
              topic: "phoenix",
              event: "heartbeat",
              payload: {},
              ref: nextRef()
            })
          );
        } catch {
          // La fermeture déclenchera la reconnexion
        }
      }, HEARTBEAT_INTERVAL_MS);
    });

    socket.addEventListener("message", (event) => {
      if (app.ws !== socket) return;
      handleRealtimeMessage(event.data);
    });

    socket.addEventListener("error", () => {
      if (app.ws !== socket) return;
      setSyncStatus("offline", "Hors ligne");
    });

    socket.addEventListener("close", () => {
      if (app.ws !== socket) return;
      app.ws = null;
      scheduleReconnect();
    });
  }

  /* ========================================================================
   * Helper DOM sûr (exclusivement createElement / textContent / replaceChildren)
   * ====================================================================== */
  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    if (props && typeof props === "object") {
      for (const [key, val] of Object.entries(props)) {
        if (val === undefined || val === null || val === false) continue;
        if (key === "className") {
          node.className = val;
        } else if (key === "text") {
          node.textContent = val;
        } else if (key === "dataset" && typeof val === "object") {
          for (const [dk, dv] of Object.entries(val)) {
            node.dataset[dk] = String(dv);
          }
        } else if (key.startsWith("on") && typeof val === "function") {
          node.addEventListener(key.slice(2).toLowerCase(), val);
        } else {
          node.setAttribute(key, val === true ? "" : String(val));
        }
      }
    }
    for (const child of children.flat()) {
      if (child === null || child === undefined || child === false) continue;
      if (child instanceof Node) {
        node.appendChild(child);
      } else {
        node.appendChild(document.createTextNode(String(child)));
      }
    }
    return node;
  }

  /* ========================================================================
   * État runtime (en mémoire uniquement — codes jamais stockés sur disque)
   * ====================================================================== */
  const savedFont = Number(safeStorageGet(READER_FONT_KEY));

  const app = {
    juz: Array.from({ length: 30 }, (_, idx) => createEmptyJuz(idx + 1)),
    config: {
      cycleNumber: 1,
      reminderDays: DEFAULT_REMINDER_DAYS,
      allowTxtDownload: true
    },
    hasLoadedOnce: false,
    isLoading: true,
    isSaving: false,

    // Codes conservés uniquement en mémoire durant la session courante
    groupCode: "",
    adminCode: "",

    filter: "all",
    search: "",
    selectedMember: "",
    pendingAction: null,
    activeAuthTarget: "group",

    // Liseuse
    readerJuzId: null,
    readerData: null,
    readerFontSize: Number.isInteger(savedFont) && savedFont >= 18 && savedFont <= 46 ? savedFont : 26,
    readerFetchController: null,

    // Realtime
    ws: null,
    wsRef: 0,
    heartbeatTimer: null,
    reconnectTimer: null,
    reconnectAttempts: 0,
    realtimeRefreshTimer: null,
    isUnloading: false
  };

  /* ========================================================================
   * Références DOM
   * ====================================================================== */
  const dom = {
    banner: document.querySelector(".storage-banner"),
    dismissBannerBtn: document.getElementById("dismiss-banner-btn"),
    khatmaTitle: document.getElementById("khatma-title"),
    cycleLabel: document.getElementById("cycle-label"),
    syncStatusPill: document.getElementById("sync-status-pill"),
    syncStatusLabel: document.getElementById("sync-status-label"),
    groupAuthBtn: document.getElementById("group-auth-btn"),
    groupAuthLabel: document.getElementById("group-auth-label"),
    adminAuthBtn: document.getElementById("admin-auth-btn"),
    adminAuthLabel: document.getElementById("admin-auth-label"),
    refreshDataBtn: document.getElementById("refresh-data-btn"),
    openSettingsBtn: document.getElementById("open-settings-btn"),
    progressRatio: document.getElementById("progress-ratio"),
    progressPct: document.getElementById("progress-pct"),
    delaySummary: document.getElementById("delay-summary"),
    downloadSummary: document.getElementById("download-summary"),
    progressBar: document.getElementById("progress-bar"),
    progressFill: document.getElementById("progress-fill"),
    statsRow: document.getElementById("stats-row"),
    filterTabs: document.getElementById("filter-tabs"),
    searchInput: document.getElementById("search-input"),
    membersBar: document.getElementById("members-bar"),
    membersChips: document.getElementById("members-chips"),
    inlineAlert: document.getElementById("inline-alert"),
    juzGrid: document.getElementById("juz-grid"),
    toastContainer: document.getElementById("toast-container"),

    // Modale Juz
    juzModal: document.getElementById("juz-modal"),
    juzModalKicker: document.getElementById("juz-modal-kicker"),
    juzModalTitle: document.getElementById("juz-modal-title"),
    juzForm: document.getElementById("juz-form"),
    juzFormId: document.getElementById("juz-form-id"),
    juzStatus: document.getElementById("juz-status"),
    juzAssignedFields: document.getElementById("juz-assigned-fields"),
    juzAssignee: document.getElementById("juz-assignee"),
    membersDatalist: document.getElementById("members-datalist"),
    juzPhone: document.getElementById("juz-phone"),
    juzServerDateHint: document.getElementById("juz-server-date-hint"),
    multiAssignWrap: document.getElementById("multi-assign-wrap"),
    multiJuzPicker: document.getElementById("multi-juz-picker"),
    juzOverdueBox: document.getElementById("juz-overdue-box"),
    juzOverdueText: document.getElementById("juz-overdue-text"),
    juzModalWaLink: document.getElementById("juz-modal-wa-link"),
    juzFormError: document.getElementById("juz-form-error"),
    juzOpenReaderBtn: document.getElementById("juz-open-reader-btn"),
    juzSubmitBtn: document.getElementById("juz-submit-btn"),

    // Modale Auth
    authModal: document.getElementById("auth-modal"),
    authModalKicker: document.getElementById("auth-modal-kicker"),
    authModalTitle: document.getElementById("auth-modal-title"),
    authModalDesc: document.getElementById("auth-modal-desc"),
    authForm: document.getElementById("auth-form"),
    authCodeLabel: document.getElementById("auth-code-label"),
    authCodeInput: document.getElementById("auth-code-input"),
    authFormError: document.getElementById("auth-form-error"),

    // Modale Paramètres & Admin
    settingsModal: document.getElementById("settings-modal"),
    remoteConfigList: document.getElementById("remote-config-list"),
    cacheStatsText: document.getElementById("cache-stats-text"),
    exportJsonBtn: document.getElementById("export-json-btn"),
    clearCacheBtn: document.getElementById("clear-cache-btn"),
    resetUnlockWrap: document.getElementById("reset-unlock-wrap"),
    unlockAdminFromSettingsBtn: document.getElementById("unlock-admin-from-settings-btn"),
    resetActionWrap: document.getElementById("reset-action-wrap"),
    resetConfirmInput: document.getElementById("reset-confirm-input"),
    resetError: document.getElementById("reset-error"),
    resetKhatmaBtn: document.getElementById("reset-khatma-btn"),

    // Modale Liseuse
    readerModal: document.getElementById("reader-modal"),
    readerModalKicker: document.getElementById("reader-modal-kicker"),
    readerModalTitle: document.getElementById("reader-modal-title"),
    readerModalSubtitle: document.getElementById("reader-modal-subtitle"),
    readerSourceBadge: document.getElementById("reader-source-badge"),
    readerPrevBtn: document.getElementById("reader-prev-btn"),
    readerNextBtn: document.getElementById("reader-next-btn"),
    readerFontDec: document.getElementById("reader-font-dec"),
    readerFontSize: document.getElementById("reader-font-size"),
    readerFontInc: document.getElementById("reader-font-inc"),
    readerRefreshBtn: document.getElementById("reader-refresh-btn"),
    readerLocalFileInput: document.getElementById("reader-local-file-input"),
    readerDownloadBtn: document.getElementById("reader-download-btn"),
    readerStatus: document.getElementById("reader-status"),
    readerBody: document.getElementById("reader-body"),
    readerArabic: document.getElementById("reader-arabic"),
    readerFooterNote: document.getElementById("reader-footer-note"),
    readerMarkDoneBtn: document.getElementById("reader-mark-done-btn")
  };

  /* ========================================================================
   * Notifications Toast & Alerte en ligne
   * ====================================================================== */
  function showToast(message, variant = "info") {
    const toast = el("div", {
      className: `toast${variant === "success" ? " is-success" : variant === "error" ? " is-error" : ""}`,
      text: message
    });
    dom.toastContainer.appendChild(toast);
    window.setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  function showInlineAlert(message) {
    if (!message) {
      dom.inlineAlert.hidden = true;
      dom.inlineAlert.replaceChildren();
      return;
    }
    const closeBtn = el("button", {
      type: "button",
      className: "btn-icon-subtle",
      "aria-label": "Fermer l'alerte",
      text: "×",
      onClick: () => showInlineAlert("")
    });
    dom.inlineAlert.replaceChildren(el("span", { text: message }), closeBtn);
    dom.inlineAlert.hidden = false;
  }

  /* ========================================================================
   * Modales
   * ====================================================================== */
  function openModal(modalEl) {
    modalEl.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(modalEl) {
    modalEl.hidden = true;
    if (modalEl === dom.readerModal && app.readerFetchController) {
      app.readerFetchController.abort();
      app.readerFetchController = null;
    }
    const anyOpen = document.querySelector(".modal-backdrop:not([hidden])");
    if (!anyOpen) {
      document.body.style.overflow = "";
    }
  }

  /* ========================================================================
   * Calcul des membres & rendu principal
   * ====================================================================== */
  function getMembersStats() {
    const map = new Map();
    for (const entry of app.juz) {
      if (entry.status === "libre" || !entry.assignee) continue;
      const key = entry.assignee.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { name: entry.assignee, total: 0, done: 0, reading: 0, phone: entry.phone || "" });
      }
      const stat = map.get(key);
      stat.total += 1;
      if (entry.status === "fini") stat.done += 1;
      if (entry.status === "en_lecture") stat.reading += 1;
      if (!stat.phone && entry.phone) stat.phone = entry.phone;
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, "fr"));
  }

  function renderHeaderAndStats() {
    dom.cycleLabel.textContent = `Cycle n°${app.config.cycleNumber}`;

    const hasGroup = Boolean(app.groupCode);
    dom.groupAuthBtn.classList.toggle("is-unlocked", hasGroup);
    dom.groupAuthBtn.setAttribute("aria-pressed", String(hasGroup));
    dom.groupAuthLabel.textContent = hasGroup
      ? "Code groupe prêt (session)"
      : "Code groupe non saisi";

    const hasAdmin = Boolean(app.adminCode);
    dom.adminAuthBtn.classList.toggle("is-unlocked", hasAdmin);
    dom.adminAuthBtn.setAttribute("aria-pressed", String(hasAdmin));
    dom.adminAuthLabel.textContent = hasAdmin
      ? "Code admin prêt (session)"
      : "Code admin non saisi";

    let countFree = 0;
    let countReading = 0;
    let countDone = 0;
    let countOverdue = 0;

    for (const entry of app.juz) {
      if (entry.status === "libre") countFree += 1;
      else if (entry.status === "fini") countDone += 1;
      else {
        countReading += 1;
        if (getOverdueInfo(entry, app.config.reminderDays).isOverdue) {
          countOverdue += 1;
        }
      }
    }

    const pct = Math.round((countDone / 30) * 100);
    dom.progressRatio.textContent = `${countDone} / 30`;
    dom.progressPct.textContent = `${pct} %`;
    dom.progressBar.setAttribute("aria-valuenow", String(countDone));
    dom.progressFill.style.width = `${pct}%`;

    const delayUnit = app.config.reminderDays > 1 ? "jours" : "jour";
    dom.delaySummary.textContent = `Délai de rappel : ${app.config.reminderDays} ${delayUnit}`;
    dom.downloadSummary.textContent = app.config.allowTxtDownload
      ? "Téléchargement .txt activé"
      : "Téléchargement .txt désactivé";

    dom.statsRow.replaceChildren(
      el("span", { className: "stat-item" },
        el("span", { className: "stat-dot stat-dot--free", "aria-hidden": "true" }),
        el("strong", { text: String(countFree) }),
        countFree > 1 ? " libres" : " libre"
      ),
      el("span", { className: "stat-item" },
        el("span", { className: "stat-dot stat-dot--reading", "aria-hidden": "true" }),
        el("strong", { text: String(countReading) }),
        " en lecture"
      ),
      el("span", { className: "stat-item" },
        el("span", { className: "stat-dot stat-dot--done", "aria-hidden": "true" }),
        el("strong", { text: String(countDone) }),
        countDone > 1 ? " finis" : " fini"
      ),
      el("span", { className: `stat-item${countOverdue > 0 ? " stat-item--overdue" : ""}` },
        el("span", { className: "stat-dot stat-dot--overdue", "aria-hidden": "true" }),
        el("strong", { text: String(countOverdue) }),
        " en retard"
      )
    );
  }

  function renderMembersBar() {
    const members = getMembersStats();
    if (app.selectedMember && !members.some((m) => m.name.toLowerCase() === app.selectedMember.toLowerCase())) {
      app.selectedMember = "";
    }

    dom.membersDatalist.replaceChildren(
      ...members.map((m) => el("option", { value: m.name }))
    );

    if (members.length === 0) {
      dom.membersBar.hidden = true;
      dom.membersChips.replaceChildren();
      return;
    }

    dom.membersBar.hidden = false;
    const chips = members.map((member) => {
      const isActive = app.selectedMember.toLowerCase() === member.name.toLowerCase();
      return el(
        "button",
        {
          type: "button",
          className: `member-chip${isActive ? " is-active" : ""}`,
          "aria-pressed": String(isActive),
          onClick: () => {
            app.selectedMember = isActive ? "" : member.name;
            renderMembersBar();
            renderGrid();
          }
        },
        el("span", { text: member.name }),
        el("span", { className: "member-chip__count", text: String(member.total) })
      );
    });

    if (app.selectedMember) {
      chips.unshift(
        el("button", {
          type: "button",
          className: "member-chip",
          text: "Tous les membres",
          onClick: () => {
            app.selectedMember = "";
            renderMembersBar();
            renderGrid();
          }
        })
      );
    }

    dom.membersChips.replaceChildren(...chips);
  }

  function matchesFilters(entry) {
    const overdue = getOverdueInfo(entry, app.config.reminderDays);
    if (app.filter === "libre" && entry.status !== "libre") return false;
    if (app.filter === "en_lecture" && entry.status !== "en_lecture") return false;
    if (app.filter === "fini" && entry.status !== "fini") return false;
    if (app.filter === "retard" && !overdue.isOverdue) return false;

    if (app.selectedMember) {
      if (entry.assignee.toLowerCase() !== app.selectedMember.toLowerCase()) {
        return false;
      }
    }

    const q = app.search.trim().toLowerCase();
    if (q) {
      const meta = getJuzMeta(entry.id);
      const haystack = [
        `juz ${entry.id}`,
        String(entry.id),
        meta.arabic,
        meta.range,
        entry.assignee,
        STATUS_LABELS[entry.status]
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  }

  function buildJuzCard(entry) {
    const meta = getJuzMeta(entry.id);
    const overdue = getOverdueInfo(entry, app.config.reminderDays);

    const cardClasses = ["juz-card"];
    if (entry.status === "fini") cardClasses.push("is-done");
    else if (entry.status === "en_lecture") cardClasses.push("is-reading");
    if (overdue.isOverdue) cardClasses.push("is-overdue");

    const badges = [
      el("span", {
        className: `status-badge status-badge--${entry.status}`,
        text: STATUS_LABELS[entry.status]
      })
    ];
    if (overdue.isOverdue) {
      badges.push(
        el("span", {
          className: "status-badge status-badge--overdue",
          text: overdue.label
        })
      );
    }

    const metaNodes = [];
    if (entry.status === "libre") {
      metaNodes.push(
        el("div", { className: "juz-card__assignee is-empty", text: "Disponible pour attribution" })
      );
    } else {
      metaNodes.push(
        el("div", {
          className: "juz-card__assignee",
          text: entry.assignee || "Membre non précisé"
        })
      );
      if (isValidDateString(entry.startDate)) {
        const elapsed = getElapsedDays(entry.startDate);
        let dateText = `Début : ${formatDateFr(entry.startDate)}`;
        if (entry.status === "en_lecture" && elapsed !== null) {
          if (elapsed === 0) dateText += " (aujourd'hui)";
          else if (elapsed === 1) dateText += " (hier)";
          else if (elapsed > 1) dateText += ` (il y a ${elapsed} j)`;
        }
        metaNodes.push(
          el("div", {
            className: `juz-card__date${overdue.isOverdue ? " is-overdue" : ""}`,
            text: dateText
          })
        );
      }
    }

    const actionNodes = [
      el("button", {
        type: "button",
        className: "btn btn--sm btn--outline",
        text: "Lire",
        onClick: () => openReader(entry.id)
      }),
      el("button", {
        type: "button",
        className: `btn btn--sm ${entry.status === "libre" ? "btn--primary" : "btn--outline"}`,
        text: entry.status === "libre" ? "Réserver" : "Gérer",
        onClick: () => requestGroupAction(() => openJuzModal(entry.id))
      })
    ];

    if (overdue.isOverdue) {
      actionNodes.push(
        el("a", {
          className: "btn btn--sm btn--whatsapp",
          href: buildWhatsAppUrl(entry, app.config.reminderDays),
          target: "_blank",
          rel: "noopener noreferrer",
          text: "Relancer sur WhatsApp"
        })
      );
    }

    return el(
      "article",
      { className: cardClasses.join(" "), dataset: { juzId: entry.id } },
      el("div", { className: "juz-card__top" },
        el("div", { className: "juz-card__heading" },
          el("span", { className: "juz-card__number", text: `Juz ${entry.id}` }),
          el("span", { className: "juz-card__arabic", dir: "rtl", lang: "ar", text: meta.arabic })
        ),
        el("div", { className: "badges-stack" }, ...badges)
      ),
      el("p", { className: "juz-card__range", text: meta.range }),
      el("div", { className: "juz-card__meta" }, ...metaNodes),
      el("div", { className: "juz-card__actions" }, ...actionNodes)
    );
  }

  function renderGrid() {
    if (app.isLoading && !app.hasLoadedOnce) {
      dom.juzGrid.replaceChildren(
        el("div", { className: "loading-banner", text: "Chargement des 30 Juz depuis Supabase…" })
      );
      return;
    }

    const visible = app.juz.filter(matchesFilters);
    if (visible.length === 0) {
      dom.juzGrid.replaceChildren(
        el("div", { className: "empty-state" },
          el("p", { text: "Aucun Juz ne correspond aux filtres sélectionnés." }),
          el("button", {
            type: "button",
            className: "btn btn--outline",
            text: "Réinitialiser les filtres",
            onClick: () => {
              app.filter = "all";
              app.search = "";
              app.selectedMember = "";
              dom.searchInput.value = "";
              updateFilterTabButtons();
              renderMembersBar();
              renderGrid();
            }
          })
        )
      );
      return;
    }

    dom.juzGrid.replaceChildren(...visible.map(buildJuzCard));
  }

  function updateFilterTabButtons() {
    dom.filterTabs.querySelectorAll(".filter-tab").forEach((btn) => {
      const active = btn.dataset.filter === app.filter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
  }

  function renderAll() {
    renderHeaderAndStats();
    renderMembersBar();
    renderGrid();
    syncReaderToolbarState();
  }

  /* ========================================================================
   * Saisie en mémoire des codes groupe / admin (vérifiés par RPC serveur)
   * ====================================================================== */
  function openAuthModal(target, onSuccess) {
    app.activeAuthTarget = target;
    app.pendingAction = typeof onSuccess === "function" ? onSuccess : null;
    dom.authFormError.hidden = true;
    dom.authCodeInput.value = "";

    if (target === "admin") {
      dom.authModalKicker.textContent = "Administration";
      dom.authModalTitle.textContent = "Code admin";
      dom.authModalDesc.textContent =
        "Ce code sera transmis uniquement au RPC sécurisé PostgreSQL reset_khatma lors de la réinitialisation.";
      dom.authCodeLabel.textContent = "Code admin";
    } else {
      dom.authModalKicker.textContent = "Accès membre";
      dom.authModalTitle.textContent = "Code groupe";
      dom.authModalDesc.textContent =
        "Ce code sera transmis au RPC sécurisé PostgreSQL update_juz_status pour réserver ou mettre à jour un Juz.";
      dom.authCodeLabel.textContent = "Code groupe";
    }

    openModal(dom.authModal);
    window.setTimeout(() => dom.authCodeInput.focus(), 40);
  }

  function requestGroupAction(callback) {
    if (app.groupCode) {
      callback();
    } else {
      openAuthModal("group", callback);
    }
  }

  function handleAuthSubmit(event) {
    event.preventDefault();
    const entered = dom.authCodeInput.value.trim();
    if (!entered) {
      dom.authFormError.textContent = "Veuillez saisir le code d'accès.";
      dom.authFormError.hidden = false;
      return;
    }

    if (app.activeAuthTarget === "admin") {
      app.adminCode = entered;
      showToast("Code admin mémorisé pour la session.");
    } else {
      app.groupCode = entered;
      showToast("Code groupe mémorisé pour la session.");
    }

    const pending = app.pendingAction;
    app.pendingAction = null;
    closeModal(dom.authModal);
    renderHeaderAndStats();
    syncReaderToolbarState();

    if (!dom.settingsModal.hidden) {
      syncSettingsModalState();
    }
    if (pending) pending();
  }

  /* ========================================================================
   * Modale d'attribution / changement de statut (RPC update_juz_status)
   * ====================================================================== */
  function toggleJuzAssignedFields() {
    const isFree = dom.juzStatus.value === "libre";
    dom.juzAssignedFields.hidden = isFree;
    dom.multiAssignWrap.hidden = isFree || dom.multiJuzPicker.children.length === 0;
  }

  function openJuzModal(juzId) {
    const entry = app.juz[juzId - 1];
    const meta = getJuzMeta(juzId);
    dom.juzFormId.value = String(juzId);
    dom.juzModalKicker.textContent = `${meta.arabic} · ${meta.range}`;
    dom.juzModalTitle.textContent = `Juz ${juzId}`;
    dom.juzFormError.hidden = true;
    dom.juzSubmitBtn.disabled = false;
    dom.juzSubmitBtn.textContent = "Enregistrer";

    dom.juzStatus.value = entry.status === "libre" ? "en_lecture" : entry.status;
    dom.juzAssignee.value = entry.assignee;
    dom.juzPhone.value = entry.phone;

    if (entry.status !== "libre" && isValidDateString(entry.startDate)) {
      dom.juzServerDateHint.textContent = `Date de début enregistrée par le serveur : ${formatDateFr(entry.startDate)}.`;
      dom.juzServerDateHint.hidden = false;
    } else {
      dom.juzServerDateHint.hidden = true;
    }

    const otherFree = app.juz.filter((j) => j.status === "libre" && j.id !== juzId);
    if (otherFree.length > 0) {
      dom.multiJuzPicker.replaceChildren(
        ...otherFree.map((j) =>
          el("label", { className: "multi-juz-option" },
            el("input", { type: "checkbox", name: "extraJuz", value: String(j.id) }),
            el("span", { text: `Juz ${j.id}` })
          )
        )
      );
      dom.multiAssignWrap.hidden = false;
    } else {
      dom.multiJuzPicker.replaceChildren();
      dom.multiAssignWrap.hidden = true;
    }

    const overdue = getOverdueInfo(entry, app.config.reminderDays);
    if (overdue.isOverdue) {
      dom.juzOverdueText.textContent = `${overdue.label} — commencé le ${formatDateFr(entry.startDate)}.`;
      dom.juzModalWaLink.setAttribute("href", buildWhatsAppUrl(entry, app.config.reminderDays));
      dom.juzOverdueBox.hidden = false;
    } else {
      dom.juzOverdueBox.hidden = true;
    }

    toggleJuzAssignedFields();
    openModal(dom.juzModal);
    if (dom.juzStatus.value !== "libre") {
      window.setTimeout(() => dom.juzAssignee.focus(), 40);
    }
  }

  async function handleJuzFormSubmit(event) {
    event.preventDefault();
    if (app.isSaving) return;

    if (!app.groupCode) {
      closeModal(dom.juzModal);
      openAuthModal("group", () => openJuzModal(Number(dom.juzFormId.value)));
      return;
    }

    const juzId = Number(dom.juzFormId.value);
    if (!Number.isInteger(juzId) || juzId < 1 || juzId > 30) return;

    const status = dom.juzStatus.value;
    if (!VALID_STATUSES.has(status)) {
      dom.juzFormError.textContent = "Statut invalide.";
      dom.juzFormError.hidden = false;
      return;
    }

    let assigneeName = "";
    let whatsappDigits = "";
    if (status !== "libre") {
      assigneeName = cleanString(dom.juzAssignee.value, MAX_ASSIGNEE_LENGTH);
      if (!assigneeName) {
        dom.juzFormError.textContent = "Indiquez le nom du membre (max 80 caractères).";
        dom.juzFormError.hidden = false;
        dom.juzAssignee.focus();
        return;
      }
      const phoneCheck = normalizeWhatsappPhone(dom.juzPhone.value);
      if (!phoneCheck.valid) {
        dom.juzFormError.textContent = phoneCheck.error;
        dom.juzFormError.hidden = false;
        dom.juzPhone.focus();
        return;
      }
      whatsappDigits = phoneCheck.digits;
    }

    const targetIds = [juzId];
    if (status !== "libre") {
      const extraChecked = Array.from(
        dom.multiJuzPicker.querySelectorAll('input[name="extraJuz"]:checked')
      )
        .map((input) => Number(input.value))
        .filter((id) => Number.isInteger(id) && id >= 1 && id <= 30 && app.juz[id - 1].status === "libre");
      targetIds.push(...extraChecked);
    }

    app.isSaving = true;
    dom.juzFormError.hidden = true;
    dom.juzSubmitBtn.disabled = true;
    dom.juzSubmitBtn.textContent = "Enregistrement…";

    try {
      let updatedCount = 0;
      for (const id of targetIds) {
        await rpcUpdateJuzStatus({
          groupCode: app.groupCode,
          juzNumber: id,
          status,
          assigneeName,
          whatsappPhone: whatsappDigits
        });
        updatedCount += 1;
      }

      closeModal(dom.juzModal);
      if (status === "libre") {
        showToast(`Juz ${juzId} libéré.`, "success");
      } else if (updatedCount > 1) {
        showToast(`${updatedCount} Juz mis à jour pour ${assigneeName}.`, "success");
      } else {
        showToast(`Juz ${juzId} enregistré (${STATUS_LABELS[status]}).`, "success");
      }

      // Rafraîchissement de secours après l'action (en complément de Realtime)
      await fetchKhatmaData({ silent: true });
    } catch (err) {
      const message = err && err.message ? err.message : "Échec de la mise à jour Supabase.";
      dom.juzFormError.textContent = message;
      dom.juzFormError.hidden = false;
      showToast(message, "error");

      if (isInvalidCodeError(err && err.status, message)) {
        app.groupCode = "";
        renderHeaderAndStats();
        syncReaderToolbarState();
      }
    } finally {
      app.isSaving = false;
      dom.juzSubmitBtn.disabled = false;
      dom.juzSubmitBtn.textContent = "Enregistrer";
    }
  }

  /* ========================================================================
   * Modale Configuration distante & Administration (RPC reset_khatma)
   * ====================================================================== */
  function syncSettingsModalState() {
    const delayUnit = app.config.reminderDays > 1 ? "jours" : "jour";
    dom.remoteConfigList.replaceChildren(
      el("div", { className: "config-item" },
        el("dt", { text: "Cycle actuel" }),
        el("dd", { text: `Cycle n°${app.config.cycleNumber}` })
      ),
      el("div", { className: "config-item" },
        el("dt", { text: "Délai de rappel" }),
        el("dd", { text: `${app.config.reminderDays} ${delayUnit}` })
      ),
      el("div", { className: "config-item" },
        el("dt", { text: "Export .txt liseuse" }),
        el("dd", { text: app.config.allowTxtDownload ? "Activé" : "Désactivé" })
      )
    );

    const hasAdmin = Boolean(app.adminCode);
    dom.resetUnlockWrap.hidden = hasAdmin;
    dom.resetActionWrap.hidden = !hasAdmin;
    dom.resetError.hidden = true;
    dom.resetConfirmInput.value = "";
    dom.resetKhatmaBtn.disabled = true;

    const cached = countCachedJuz();
    dom.cacheStatsText.textContent = `Textes arabes en cache local : ${cached} / 30 Juz.`;
  }

  function openSettingsModal() {
    syncSettingsModalState();
    openModal(dom.settingsModal);
  }

  function handleExportJson() {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      source: "supabase",
      config: app.config,
      juz: app.juz
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = el("a", {
      href: url,
      download: `khatma-cycle-${app.config.cycleNumber}-${getTodayDateString()}.json`
    });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast("Instantané JSON exporté.", "success");
  }

  async function handleResetKhatma() {
    if (app.isSaving) return;
    if (dom.resetConfirmInput.value.trim().toUpperCase() !== "REINITIALISER") return;

    if (!app.adminCode) {
      openAuthModal("admin", () => syncSettingsModalState());
      return;
    }

    app.isSaving = true;
    dom.resetError.hidden = true;
    dom.resetKhatmaBtn.disabled = true;
    dom.resetKhatmaBtn.textContent = "Réinitialisation…";

    try {
      await rpcResetKhatma(app.adminCode);
      dom.resetConfirmInput.value = "";
      app.selectedMember = "";
      closeModal(dom.settingsModal);
      showToast("Khatma réinitialisée avec succès.", "success");

      // Rafraîchissement de secours après réinitialisation
      await fetchKhatmaData({ silent: true });
    } catch (err) {
      const message = err && err.message ? err.message : "Échec de la réinitialisation Supabase.";
      dom.resetError.textContent = message;
      dom.resetError.hidden = false;
      showToast(message, "error");

      if (isInvalidCodeError(err && err.status, message)) {
        app.adminCode = "";
        renderHeaderAndStats();
        syncSettingsModalState();
        dom.resetError.textContent = message;
        dom.resetError.hidden = false;
      }
    } finally {
      app.isSaving = false;
      dom.resetKhatmaBtn.textContent = "Réinitialiser toute la Khatma";
      dom.resetKhatmaBtn.disabled =
        !app.adminCode || dom.resetConfirmInput.value.trim().toUpperCase() !== "REINITIALISER";
    }
  }

  /* ========================================================================
   * Liseuse intégrée arabe RTL (fetch + cache local + repli + export .txt)
   * ====================================================================== */
  function syncReaderToolbarState() {
    dom.readerFontSize.textContent = `${app.readerFontSize} px`;
    dom.readerArabic.style.fontSize = `${app.readerFontSize}px`;

    const hasText = Boolean(app.readerData);
    const canDownload = app.config.allowTxtDownload && hasText;
    dom.readerDownloadBtn.disabled = !canDownload;
    dom.readerDownloadBtn.setAttribute("aria-disabled", String(!canDownload));
    dom.readerDownloadBtn.title = app.config.allowTxtDownload
      ? "Télécharger le texte arabe de ce Juz en .txt"
      : "Téléchargement .txt désactivé dans public.khatma_config";

    dom.readerFooterNote.textContent = app.config.allowTxtDownload
      ? "Texte arabe seul · Sens RTL · Téléchargement .txt activé"
      : "Texte arabe seul · Sens RTL · Téléchargement .txt désactivé";

    if (app.readerJuzId !== null) {
      dom.readerPrevBtn.disabled = app.readerJuzId <= 1;
      dom.readerNextBtn.disabled = app.readerJuzId >= 30;
      const entry = app.juz[app.readerJuzId - 1];
      const showMarkDone = Boolean(app.groupCode) && entry && entry.status !== "fini";
      dom.readerMarkDoneBtn.hidden = !showMarkDone;
    }
  }

  function setReaderStatus(message) {
    if (!message) {
      dom.readerStatus.hidden = true;
      dom.readerStatus.textContent = "";
      return;
    }
    dom.readerStatus.textContent = message;
    dom.readerStatus.hidden = false;
  }

  function setSourceBadge(label, isFallback = false) {
    if (!label) {
      dom.readerSourceBadge.hidden = true;
      return;
    }
    dom.readerSourceBadge.textContent = label;
    dom.readerSourceBadge.classList.toggle("is-fallback", isFallback);
    dom.readerSourceBadge.hidden = false;
  }

  function renderReaderContent(data) {
    app.readerData = data;
    syncReaderToolbarState();

    if (data.kind === "plain") {
      dom.readerArabic.replaceChildren(
        el("p", { className: "reader-plain-text", text: data.text })
      );
      dom.readerBody.scrollTop = 0;
      return;
    }

    const fragmentNodes = [];
    for (const surah of data.surahs) {
      if (surah.name) {
        fragmentNodes.push(
          el("h3", { className: "surah-heading", dir: "rtl", lang: "ar", text: surah.name })
        );
      }
      const p = el("p", { className: "surah-paragraph", dir: "rtl", lang: "ar" });
      for (const ayah of surah.ayahs) {
        p.appendChild(el("span", { className: "ayah-text", text: ayah.text }));
        p.appendChild(
          el("span", {
            className: "ayah-marker",
            text: ` ﴿${toArabicDigits(ayah.numberInSurah)}﴾ `
          })
        );
      }
      fragmentNodes.push(p);
    }

    dom.readerArabic.replaceChildren(...fragmentNodes);
    dom.readerBody.scrollTop = 0;
  }

  function renderReaderFallback(juzId, errorMessage) {
    app.readerData = null;
    syncReaderToolbarState();
    const meta = getJuzMeta(juzId);
    setSourceBadge("Repli hors-ligne", true);
    setReaderStatus(errorMessage);

    dom.readerArabic.replaceChildren(
      el("div", { className: "reader-fallback-box" },
        el("p", { className: "reader-fallback-box__ar", dir: "rtl", lang: "ar", text: `الجزء ${toArabicDigits(juzId)} — ${meta.arabic}` }),
        el("p", { text: `Bornes : ${meta.range} (${meta.arRange}).` }),
        el("p", {
          text: "Le texte arabe complet n'a pas pu être récupéré automatiquement (mode hors-ligne, réseau bloqué ou délai dépassé)."
        }),
        el("p", {
          text: "Vous pouvez réessayer la récupération en ligne dès que la connexion est active, ou charger un fichier texte arabe (.txt) local qui sera conservé dans le cache de ce navigateur."
        }),
        el("div", { className: "button-cluster" },
          el("button", {
            type: "button",
            className: "btn btn--primary btn--sm",
            text: "Réessayer le chargement",
            onClick: () => loadJuzText(juzId, { forceRefresh: true })
          })
        )
      )
    );
  }

  function parseAlQuranResponse(json, juzId) {
    if (!json || typeof json !== "object" || json.code !== 200) return null;
    const ayahs = json.data && Array.isArray(json.data.ayahs) ? json.data.ayahs : null;
    if (!ayahs || ayahs.length === 0) return null;

    const surahs = [];
    let current = null;
    for (const raw of ayahs) {
      if (!raw || typeof raw.text !== "string") continue;
      const surahObj = raw.surah && typeof raw.surah === "object" ? raw.surah : {};
      const surahNum = Number(surahObj.number);
      const surahName = cleanString(surahObj.name, 100);
      const numInSurah = Number(raw.numberInSurah);
      if (!Number.isInteger(numInSurah) || numInSurah < 1) continue;

      if (!current || current.number !== surahNum) {
        current = {
          number: Number.isInteger(surahNum) ? surahNum : 0,
          name: surahName,
          ayahs: []
        };
        surahs.push(current);
      }
      current.ayahs.push({ numberInSurah: numInSurah, text: raw.text.trim() });
    }

    if (surahs.length === 0) return null;

    return {
      schemaVersion: SCHEMA_VERSION,
      juz: juzId,
      source: "api",
      kind: "surahs",
      fetchedAt: new Date().toISOString(),
      surahs
    };
  }

  async function loadJuzText(juzId, options = {}) {
    const forceRefresh = Boolean(options.forceRefresh);
    if (app.readerFetchController) {
      app.readerFetchController.abort();
      app.readerFetchController = null;
    }

    app.readerData = null;
    syncReaderToolbarState();

    if (!forceRefresh) {
      const cached = loadReaderCache(juzId);
      if (cached) {
        setSourceBadge(cached.source === "fichier" ? "Fichier local (cache)" : "Cache local", false);
        setReaderStatus("");
        renderReaderContent(cached);
        return;
      }
    }

    setSourceBadge("Chargement…", false);
    setReaderStatus("Récupération du texte arabe via fetch (sans clé API)…");
    dom.readerArabic.replaceChildren(
      el("div", { className: "reader-loading", text: `Chargement du Juz ${juzId}…` })
    );

    const controller = new AbortController();
    app.readerFetchController = controller;
    const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const response = await fetch(
        `https://api.alquran.cloud/v1/juz/${juzId}/quran-uthmani`,
        { signal: controller.signal, method: "GET" }
      );
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = await response.json();
      const normalized = parseAlQuranResponse(json, juzId);
      if (!normalized) {
        throw new Error("Format de réponse inattendu");
      }

      if (app.readerJuzId !== juzId) return;

      const saved = saveReaderCache(juzId, normalized);
      setSourceBadge(saved ? "API (mis en cache)" : "API (non mis en cache)", !saved);
      setReaderStatus(saved ? "" : "Texte affiché, mais le stockage local est plein : mise en cache impossible.");
      renderReaderContent(normalized);
    } catch (err) {
      if (app.readerJuzId !== juzId) return;
      const reason =
        err && err.name === "AbortError"
          ? "Délai d'attente dépassé lors de la récupération."
          : "Impossible de joindre la source en ligne pour ce Juz.";
      const fallbackCache = loadReaderCache(juzId);
      if (fallbackCache) {
        setSourceBadge("Cache local (repli)", true);
        setReaderStatus(`${reason} Affichage de la copie en cache.`);
        renderReaderContent(fallbackCache);
      } else {
        renderReaderFallback(juzId, reason);
      }
    } finally {
      window.clearTimeout(timer);
      if (app.readerFetchController === controller) {
        app.readerFetchController = null;
      }
    }
  }

  function openReader(juzId) {
    if (!Number.isInteger(juzId) || juzId < 1 || juzId > 30) return;
    app.readerJuzId = juzId;
    const meta = getJuzMeta(juzId);
    dom.readerModalKicker.textContent = `Liseuse arabe · ${meta.arabic}`;
    dom.readerModalTitle.textContent = `Juz ${juzId}`;
    dom.readerModalSubtitle.textContent = meta.range;

    syncReaderToolbarState();
    openModal(dom.readerModal);
    loadJuzText(juzId);
  }

  function buildPlainTextForDownload(juzId, data) {
    const meta = getJuzMeta(juzId);
    const lines = [`الجزء ${toArabicDigits(juzId)} - ${meta.arabic}`, ""];

    if (data.kind === "plain") {
      lines.push(data.text);
      return lines.join("\n");
    }

    for (const surah of data.surahs) {
      if (surah.name) lines.push(surah.name);
      const ayahLine = surah.ayahs
        .map((a) => `${a.text} ﴿${toArabicDigits(a.numberInSurah)}﴾`)
        .join(" ");
      lines.push(ayahLine, "");
    }
    return lines.join("\n");
  }

  function handleDownloadReaderTxt() {
    if (!app.config.allowTxtDownload) {
      showToast("Le téléchargement .txt est désactivé dans la configuration.", "error");
      return;
    }
    if (app.readerJuzId === null || !app.readerData) return;

    const text = buildPlainTextForDownload(app.readerJuzId, app.readerData);
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const filename = `juz-${String(app.readerJuzId).padStart(2, "0")}-arabe.txt`;
    const link = el("a", { href: url, download: filename });
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`${filename} téléchargé.`, "success");
  }

  function handleReaderLocalFile(event) {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file || app.readerJuzId === null) return;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast("Fichier texte trop volumineux (max 2 Mo).", "error");
      return;
    }

    const juzId = app.readerJuzId;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "").trim();
      if (!content) {
        showToast("Le fichier texte est vide.", "error");
        return;
      }
      const payload = {
        schemaVersion: SCHEMA_VERSION,
        juz: juzId,
        source: "fichier",
        kind: "plain",
        fetchedAt: new Date().toISOString(),
        text: content
      };
      const saved = saveReaderCache(juzId, payload);
      setSourceBadge(saved ? "Fichier local (cache)" : "Fichier local", !saved);
      setReaderStatus(saved ? "Texte importé et mis en cache localement." : "Texte importé (non mis en cache : stockage plein).");
      renderReaderContent(payload);
    };
    reader.onerror = () => showToast("Impossible de lire le fichier texte.", "error");
    reader.readAsText(file, "UTF-8");
  }

  function updateReaderFontSize(delta) {
    const next = Math.min(46, Math.max(18, app.readerFontSize + delta));
    app.readerFontSize = next;
    safeStorageSet(READER_FONT_KEY, String(next));
    syncReaderToolbarState();
  }

  /* ========================================================================
   * Câblage des événements
   * ====================================================================== */
  function bindEvents() {
    dom.dismissBannerBtn.addEventListener("click", () => {
      dom.banner.hidden = true;
    });

    dom.groupAuthBtn.addEventListener("click", () => {
      if (app.groupCode) {
        app.groupCode = "";
        renderHeaderAndStats();
        syncReaderToolbarState();
        showToast("Code groupe effacé de la mémoire.");
      } else {
        openAuthModal("group");
      }
    });

    dom.adminAuthBtn.addEventListener("click", () => {
      if (app.adminCode) {
        app.adminCode = "";
        renderHeaderAndStats();
        if (!dom.settingsModal.hidden) syncSettingsModalState();
        showToast("Code admin effacé de la mémoire.");
      } else {
        openAuthModal("admin");
      }
    });

    dom.refreshDataBtn.addEventListener("click", async () => {
      const ok = await fetchKhatmaData({ silent: false });
      if (ok) showToast("Données actualisées depuis Supabase.", "success");
    });

    dom.openSettingsBtn.addEventListener("click", openSettingsModal);

    dom.filterTabs.addEventListener("click", (event) => {
      const btn = event.target.closest(".filter-tab");
      if (!btn) return;
      app.filter = btn.dataset.filter || "all";
      updateFilterTabButtons();
      renderGrid();
    });

    dom.searchInput.addEventListener("input", () => {
      app.search = dom.searchInput.value;
      renderGrid();
    });

    // Modale Juz
    dom.juzStatus.addEventListener("change", toggleJuzAssignedFields);
    dom.juzForm.addEventListener("submit", handleJuzFormSubmit);
    dom.juzOpenReaderBtn.addEventListener("click", () => {
      const id = Number(dom.juzFormId.value);
      closeModal(dom.juzModal);
      openReader(id);
    });

    // Modale Auth
    dom.authForm.addEventListener("submit", handleAuthSubmit);

    // Modale Configuration & Administration
    dom.exportJsonBtn.addEventListener("click", handleExportJson);
    dom.clearCacheBtn.addEventListener("click", () => {
      clearAllReaderCache();
      syncSettingsModalState();
      showToast("Cache des textes arabes vidé.", "success");
    });
    dom.unlockAdminFromSettingsBtn.addEventListener("click", () => {
      openAuthModal("admin", () => syncSettingsModalState());
    });
    dom.resetConfirmInput.addEventListener("input", () => {
      dom.resetKhatmaBtn.disabled =
        !app.adminCode || dom.resetConfirmInput.value.trim().toUpperCase() !== "REINITIALISER";
    });
    dom.resetKhatmaBtn.addEventListener("click", handleResetKhatma);

    // Modale Liseuse
    dom.readerPrevBtn.addEventListener("click", () => {
      if (app.readerJuzId > 1) openReader(app.readerJuzId - 1);
    });
    dom.readerNextBtn.addEventListener("click", () => {
      if (app.readerJuzId < 30) openReader(app.readerJuzId + 1);
    });
    dom.readerFontDec.addEventListener("click", () => updateReaderFontSize(-2));
    dom.readerFontInc.addEventListener("click", () => updateReaderFontSize(2));
    dom.readerRefreshBtn.addEventListener("click", () => {
      if (app.readerJuzId !== null) loadJuzText(app.readerJuzId, { forceRefresh: true });
    });
    dom.readerLocalFileInput.addEventListener("change", handleReaderLocalFile);
    dom.readerDownloadBtn.addEventListener("click", handleDownloadReaderTxt);
    dom.readerMarkDoneBtn.addEventListener("click", async () => {
      if (!app.groupCode || app.readerJuzId === null || app.isSaving) return;
      const entry = app.juz[app.readerJuzId - 1];
      if (!entry.assignee) {
        closeModal(dom.readerModal);
        openJuzModal(entry.id);
        return;
      }

      app.isSaving = true;
      dom.readerMarkDoneBtn.disabled = true;
      try {
        await rpcUpdateJuzStatus({
          groupCode: app.groupCode,
          juzNumber: entry.id,
          status: "fini",
          assigneeName: entry.assignee,
          whatsappPhone: entry.phone
        });
        showToast(`Juz ${entry.id} marqué comme fini.`, "success");
        await fetchKhatmaData({ silent: true });
      } catch (err) {
        const message = err && err.message ? err.message : "Échec de la mise à jour.";
        showToast(message, "error");
        if (isInvalidCodeError(err && err.status, message)) {
          app.groupCode = "";
          renderHeaderAndStats();
          syncReaderToolbarState();
        }
      } finally {
        app.isSaving = false;
        dom.readerMarkDoneBtn.disabled = false;
      }
    });

    // Fermeture modales (boutons, clic fond, Escape)
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const modal = document.getElementById(btn.dataset.closeModal);
        if (modal) closeModal(modal);
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
      backdrop.addEventListener("click", (event) => {
        if (event.target === backdrop) closeModal(backdrop);
      });
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const openModals = Array.from(document.querySelectorAll(".modal-backdrop:not([hidden])"));
      if (openModals.length > 0) {
        closeModal(openModals[openModals.length - 1]);
      }
    });

    window.addEventListener("beforeunload", () => {
      app.isUnloading = true;
      clearRealtimeTimers();
      if (app.realtimeRefreshTimer) {
        window.clearTimeout(app.realtimeRefreshTimer);
      }
      if (app.ws) {
        try {
          app.ws.close();
        } catch {
          // Rien
        }
      }
    });
  }

  /* ========================================================================
   * Initialisation
   * ====================================================================== */
  bindEvents();
  renderAll();
  fetchKhatmaData();
  connectRealtime();
})();
