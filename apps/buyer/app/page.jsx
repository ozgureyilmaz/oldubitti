"use client";

import { useCallback, useEffect, useState } from "react";
import { normalizeRequirements } from "@oldubitti/protocol";

const requirementsSchema = {
  type: "object",
  additionalProperties: false,
  required: ["category", "description", "constraints"],
  properties: {
    category: { type: "string", pattern: "^[a-z][a-z0-9-]{0,63}$" },
    description: { type: "string", minLength: 1, maxLength: 512 },
    constraints: {
      type: "object",
      maxProperties: 32,
      additionalProperties: {
        anyOf: [{ type: "string" }, { type: "integer" }, { type: "boolean" }],
      },
    },
    maxDeliverySeconds: { type: "integer", minimum: 1 },
  },
};
const ESIM_PRESET = {
  category: "esim",
  description: "eSIM mobile data",
  constraints: { country: "DE", dataGB: 5, days: 7 },
};
const STORAGE = "oldubitti.intent.v1";
const HOSTED = process.env.NEXT_PUBLIC_OLDUBITTI_HOSTED === "1";
const SCENARIOS = [
  "normal",
  "reject",
  "lost-accept",
  "unresolved",
  "lost-delivery",
];
const money = (value) =>
  typeof value === "number"
    ? (value / 1_000_000).toLocaleString("tr-TR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
      })
    : "—";
const labels = {
  task_created: "Görev oluşturuldu",
  budget_reservation_started: "Bütçe ayrılıyor",
  budget_reserved: "Bütçe ayrıldı",
  budget_rejected: "Bütçe ayrılamadı",
  quotes_received: "Teklifler karşılaştırıldı",
  seller_reservation_started: "Satıcıya sipariş iletildi",
  seller_reserved: "Satıcı siparişi ayırdı",
  seller_rejected: "Satıcı siparişi reddetti",
  seller_status_unresolved: "Satıcı yanıtı bekleniyor",
  settlement_started: "Ödeme işleniyor",
  payment_confirmed: "Ödeme doğrulandı",
  payment_unresolved: "Ödeme durumu kontrol ediliyor",
  payment_failed: "Ödeme başarısız",
  payment_rejected: "Ödeme reddedildi",
  delivery_pending: "Teslimat bekleniyor",
  delivered: "Teslimat tamamlandı",
  no_eligible_seller: "Bütçeye uygun teklif bulunamadı",
  budget_released: "Ayrılan bütçe serbest bırakıldı",
  budget_release_unresolved: "Bütçenin serbest bırakılması bekleniyor",
  expiry_reconciliation_pending: "Süre doldu; ödeme durumu kontrol ediliyor",
  reservation_expired: "Satıcı rezervasyonu süresi doldu",
};
const statusText = {
  created: "Hazırlanıyor",
  reserving_budget: "Bütçe kontrol ediliyor",
  budget_reserved: "Bütçe ayrıldı",
  selecting: "Teklifler değerlendiriliyor",
  seller_pending: "Satıcı yanıtı bekleniyor",
  seller_reserved: "Sipariş ayrıldı",
  settling: "Ödeme kontrol ediliyor",
  paid: "Ödendi · teslimat bekleniyor",
  delivered: "Teslim edildi",
  rejected: "İşlem reddedildi",
  expired: "Süre doldu",
  awaiting_expiry: "Uygun teklif yok · bütçe ayrılmış",
  payment_failed: "Ödeme başarısız",
  reservation_expired: "Rezervasyon süresi doldu",
};
const terminal = new Set(["delivered", "rejected", "expired"]);

async function api(path, body) {
  const response = await fetch(
    path,
    body === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.error || `İstek tamamlanamadı (${response.status})`);
  return data;
}
function loadIntent() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE) || "null");
  } catch {
    return null;
  }
}
function storeIntent(value) {
  if (value) localStorage.setItem(STORAGE, JSON.stringify(value));
  else localStorage.removeItem(STORAGE);
}
function formFromRequirements(requirements) {
  return {
    category: requirements.category,
    description: requirements.description,
    constraints: JSON.stringify(requirements.constraints, null, 2),
    maxDeliverySeconds:
      requirements.maxDeliverySeconds == null
        ? ""
        : String(requirements.maxDeliverySeconds),
  };
}
function readRequest(form) {
  let constraints;
  try {
    constraints = JSON.parse(form.constraints);
  } catch {
    throw new Error("Koşullar geçerli bir JSON nesnesi olmalı.");
  }
  const raw = {
    category: form.category,
    description: form.description,
    constraints,
  };
  if (form.maxDeliverySeconds !== "") {
    const seconds = Number(form.maxDeliverySeconds);
    if (!Number.isSafeInteger(seconds) || seconds <= 0)
      throw new Error("Teslimat süresi pozitif bir tam sayı olmalı.");
    raw.maxDeliverySeconds = seconds;
  }
  try {
    return normalizeRequirements(raw);
  } catch (error) {
    throw new Error(error.message || "İsteği ve zorunlu koşulları kontrol et.");
  }
}

export default function Home() {
  const [session, setSession] = useState(null),
    [intent, setIntent] = useState(null),
    [order, setOrder] = useState(null);
  const [cap, setCap] = useState(10),
    [scenario, setScenario] = useState("normal"),
    [quotes, setQuotes] = useState([]);
  const [request, setRequest] = useState(() => formFromRequirements(ESIM_PRESET));
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [visibleMs, setVisibleMs] = useState(null);
  const [section, setSection] = useState("proje");
  useEffect(() => {
    const sync = () => {
      const name = location.hash.slice(1);
      setSection(["proje", "demo", "kaynak"].includes(name) ? name : "proje");
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState("");

  const refreshSession = useCallback(async () => {
    const value = await api("/api/session");
    setSession(value);
    return value;
  }, []);
  useEffect(() => {
    let mounted = true;
    if (HOSTED) {
      const params = new URLSearchParams(location.search);
      if (params.get("rehearsal") === "1") setShowInvite(true);
      if (params.get("preset") === "esim") setRequest(formFromRequirements(ESIM_PRESET));
    }
    refreshSession()
      .then(async (currentSession) => {
        if (!mounted) return;
        const saved = loadIntent();
        if (!saved) return;
        if (
          !(HOSTED ? currentSession.canPurchase : currentSession.ready) ||
          (HOSTED && saved.sessionId !== currentSession.sessionId) ||
          (saved.vaultAddress &&
            saved.vaultAddress !== currentSession.vaultAddress)
        ) {
          storeIntent(null);
          return;
        }
        const restored = {
          ...saved,
          requirements: normalizeRequirements(saved.requirements),
        };
        if (restored.requirements !== saved.requirements) storeIntent(restored);
        setIntent(restored);
        setCap(saved.cap / 1_000_000);
        setScenario(saved.scenario);
        if (restored.requirements?.category)
          setRequest(formFromRequirements(restored.requirements));
        if (saved.visibleMs != null) setVisibleMs(saved.visibleMs);
        if (saved.taskId) {
          const result = await api(
            `/api/order?taskId=${encodeURIComponent(saved.taskId)}`,
          );
          if (mounted) setOrder(result);
        }
      })
      .catch(() => {
        if (mounted) setError("Oturum durumuna ulaşılamadı.");
      });
    return () => {
      mounted = false;
    };
  }, [refreshSession]);
  useEffect(() => {
    if (order?.status !== "delivered" || !intent || intent.visibleMs != null)
      return;
    const start = Number.isFinite(intent.startedAt)
      ? intent.startedAt
      : order.createdAtMs;
    const ms = Number.isFinite(start)
      ? Math.max(0, Date.now() - start)
      : order.elapsedMs;
    const current = loadIntent();
    if (current?.requestId !== intent.requestId) return;
    const updated = { ...current, visibleMs: ms };
    storeIntent(updated);
    setIntent(updated);
    setVisibleMs(ms);
  }, [order, intent]);

  useEffect(() => {
    if (!order?.taskId || terminal.has(order.status)) return;
    let stopped = false,
      timer;
    async function poll() {
      try {
        const next = await api(
          "/api/order?taskId=" + encodeURIComponent(order.taskId),
        );
        if (stopped) return;
        setOrder(next);
        setSession((previous) => ({
          ...previous,
          free: next.free,
          reserved: next.reserved,
        }));
      } catch {
        /* Keep the last confirmed state while offline. */
      }
      if (!stopped) timer = setTimeout(poll, 2500);
    }
    timer = setTimeout(poll, 2500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [order?.taskId, order?.status]);

  const prepare = useCallback(async () => {
    setBusy("prepare");
    setError("");
    try {
      await api("/api/prepare", {});
      return await refreshSession();
    } catch (e) {
      setError(e.message);
      throw e;
    } finally {
      setBusy("");
    }
  }, [refreshSession]);
  const quote = useCallback(
    async (requirements) => {
      let normalized;
      try {
        normalized = requirements
          ? normalizeRequirements(requirements)
          : readRequest(request);
      } catch (e) {
        setError(e.message);
        throw e;
      }
      setBusy("quotes");
      setError("");
      try {
        const data = await api("/api/quotes", { requirements: normalized });
        setQuotes(data.quotes || []);
        return data;
      } catch (e) {
        setError(e.message);
        throw e;
      } finally {
        setBusy("");
      }
    },
    [request],
  );
  const purchase = useCallback(
    async (override) => {
      if (!session?.ready && !(HOSTED && session?.canPurchase && loadIntent()?.taskId))
        throw new Error(HOSTED ? "Kasa fonlama ve harcama onayı bekliyor." : "Önce test kasasını hazırla.");
      if (!override && !/^\d+(?:\.\d{1,6})?$/.test(String(cap)))
        throw new Error("Bütçeyi en fazla altı ondalık basamakla gir.");
      const chosenCap = override?.cap ?? Math.round(Number(cap) * 1_000_000);
      const chosenScenario = override?.scenario ?? scenario;
      if (
        override?.requestId &&
        !/^[A-Za-z0-9_-]{1,128}$/.test(override.requestId)
      )
        throw new Error("Geçerli bir istek kimliği gerekli.");
      if (
        !Number.isSafeInteger(chosenCap) ||
        chosenCap <= 0 ||
        chosenCap > 10_000_000 ||
        !SCENARIOS.includes(chosenScenario)
      )
        throw new Error("Bütçe 0 ile 10 test USDC arasında olmalı.");
      const requirements = override?.requirements
        ? normalizeRequirements(override.requirements)
        : readRequest(request);
      if (!navigator.locks?.request)
        throw new Error("Bu tarayıcı güvenli görev kilidini desteklemiyor.");
      setBusy("purchase");
      setError("");
      try {
        return await navigator.locks.request(
          "oldubitti-purchase-intent",
          async () => {
            let current = loadIntent();
            if (HOSTED && current?.sessionId !== session.sessionId) current = null;
            if (current) {
              const savedRequirements = normalizeRequirements(
                current.requirements,
              );
              if (
                current.cap !== chosenCap ||
                current.scenario !== chosenScenario ||
                JSON.stringify(savedRequirements) !==
                  JSON.stringify(requirements) ||
                (override?.requestId &&
                  current.requestId !== override.requestId)
              )
                throw new Error(
                  "Mevcut görevin ayarları değiştirilemez. Yeni görev başlatın.",
                );
            }
            if (!current) {
              current = {
                vaultAddress: session.vaultAddress,
                sessionId: session.sessionId,
                requestId: override?.requestId || crypto.randomUUID(),
                requirements,
                cap: chosenCap,
                scenario: chosenScenario,
                startedAt: Date.now(),
              };
              storeIntent(current);
              setIntent(current);
            }
            setCap(chosenCap / 1_000_000);
            setScenario(chosenScenario);
            setRequest(formFromRequirements(requirements));
            try {
              const data = current.taskId
                ? await api("/api/resume", { taskId: current.taskId })
                : await api("/api/purchase", {
                    requestId: current.requestId,
                    requirements: current.requirements,
                    cap: current.cap,
                    scenario: current.scenario,
                  });
              current = { ...current, taskId: data.taskId };
              storeIntent(current);
              setIntent(current);
              setOrder(data);
              await refreshSession();
              return data;
            } catch (e) {
              setError(
                `${e.message} Aynı istek kimliği korunuyor; güvenle tekrar kontrol edebilirsin.`,
              );
              throw e;
            }
          },
        );
      } finally {
        setBusy("");
      }
    },
    [cap, scenario, session, refreshSession, request],
  );
  const getOrder = useCallback(
    async (taskId) => {
      if (typeof taskId !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(taskId))
        throw new Error("Geçerli bir görev kimliği gerekli.");
      const data = await api(`/api/order?taskId=${encodeURIComponent(taskId)}`);
      if (taskId === (loadIntent() || intent)?.taskId) setOrder(data);
      return data;
    },
    [intent],
  );
  const newTask = async () => {
    if (intent && !terminal.has(order?.status)) return;
    if (!navigator.locks?.request) {
      setError("Bu tarayıcı güvenli görev kilidini desteklemiyor.");
      return;
    }
    await navigator.locks.request("oldubitti-purchase-intent", async () => {
      const current = loadIntent();
      if (current?.requestId !== intent?.requestId) {
        setError(
          "Başka bir sekmede farklı bir görev açık. O görevi tamamlayın.",
        );
        return;
      }
      storeIntent(null);
      setIntent(null);
      setOrder(null);
      setVisibleMs(null);
      setQuotes([]);
      setError("");
    });
  };

  useEffect(() => {
    const registry = document.modelContext || navigator.modelContext;
    if (typeof registry?.registerTool !== "function") return;
    const lifecycle = new AbortController();
    const register = (tool) => {
      try {
        Promise.resolve(
          registry.registerTool(tool, { signal: lifecycle.signal }),
        ).catch(() => {});
      } catch {}
    };
    register({
      name: "get_quotes",
      title: "Teklifleri karşılaştır",
      description:
        "Ürün veya hizmet için zorunlu koşulları ve varsa teslim süresini karşılayan teklifleri getirir.",
      inputSchema: {
        type: "object",
        properties: { requirements: requirementsSchema },
        required: ["requirements"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: ({ requirements }) => quote(requirements),
    });
    if (!HOSTED || session?.canPurchase) register({
      name: "fulfill_purchase",
      title: "Satın alma görevini yürüt",
      description:
        "Yetkili test kasasından satın alma başlatır veya aynı istek kimliğini sürdürür. İşlem ödeme yapabilir.",
      inputSchema: {
        type: "object",
        properties: {
          requirements: requirementsSchema,
          requestId: { type: "string", minLength: 1, maxLength: 128 },
          cap: {
            type: "integer",
            minimum: 1,
            maximum: 10000000,
            description: "Mikro test USDC cinsinden bütçe",
          },
          ...(!HOSTED || session?.presenter ? { scenario: { type: "string", enum: SCENARIOS } } : {}),
        },
        required: ["requirements", "requestId", "cap"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, consequentialHint: true },
      async execute(input) {
        if (
          !input ||
          !input.requirements ||
          typeof input.requestId !== "string" ||
          !/^[A-Za-z0-9_-]{1,128}$/.test(input.requestId) ||
          !Number.isSafeInteger(input.cap) ||
          (input.scenario && !SCENARIOS.includes(input.scenario))
        )
          throw new Error("Geçerli istek kimliği ve bütçe gerekli.");
        return purchase({
          requirements: input.requirements,
          requestId: input.requestId,
          cap: input.cap,
          scenario: input.scenario || "normal",
        });
      },
    });
    register({
      name: "get_order",
      title: "Sipariş durumunu getir",
      description:
        "Bu oturumdaki görevin durumunu ve varsa test teslimatını getirir.",
      inputSchema: {
        type: "object",
        properties: { taskId: { type: "string" } },
        required: ["taskId"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: ({ taskId }) => getOrder(taskId),
    });
    return () => lifecycle.abort();
  }, [quote, purchase, getOrder, session?.canPurchase, session?.presenter]);

  async function activate(event) {
    event.preventDefault();
    setBusy("invite");
    setError("");
    try {
      await api("/api/activate", {token:invite.trim()});
      setInvite("");
      location.replace("/");
    } catch (e) {
      setError(e.message);
    } finally { setBusy(""); }
  }

  const active = !!intent,
    locked = active && !terminal.has(order?.status);
  const attempts = order?.attempts || [];
  const selected = attempts.findLast?.((x) => x.status === "accepted");
  const records = order?.quotes?.length
    ? order.quotes
    : quotes.map((quote) => ({ sellerId: quote.sellerId, quote }));
  const receipt = order?.receipt;
  const orderTotal =
    receipt &&
    Number.isFinite(receipt.sellerNet) &&
    Number.isFinite(receipt.platformFee)
      ? receipt.sellerNet + receipt.platformFee
      : null;
  const sellerName = (id) => (id === "A" ? "Hızlı Hat" : "Ekonomik Hat");
  function offerReason(id, record) {
    if (!record) return "Henüz teklif istenmedi.";
    const q = record.quote;
    const attempt = attempts.find((a) => a.sellerId === id);
    const a = attempts.find((a) => a.sellerId === "A");
    const aQuote = records.find((r) => r.sellerId === "A");
    if (attempt?.status === "pending")
      return "Yanıt bekleniyor; başka sipariş açılmayacak.";
    if (attempt?.status === "rejected") return "Satıcı siparişi reddetti.";
    if (attempt?.status === "cancelled" || attempt?.status === "expired")
      return "Satıcı rezervasyonu kapandı.";
    if (selected?.sellerId === id) {
      if (id === "B" && a?.status === "rejected")
        return "A reddettiği için seçildi.";
      if (
        id === "B" &&
        (aQuote?.rejection === "budget exceeded or invalid amount" ||
          (aQuote?.quote &&
            aQuote.quote.sellerNet + aQuote.quote.platformFee >
              cap * 1_000_000))
      )
        return "A bütçeyi aştığı için seçildi.";
      return "Bütçeye uygun en hızlı teklif olarak seçildi.";
    }
    if (
      record.rejection === "budget exceeded or invalid amount" ||
      (q &&
        Number.isFinite(q.sellerNet) &&
        Number.isFinite(q.platformFee) &&
        q.sellerNet + q.platformFee > cap * 1_000_000)
    )
      return "Bütçe sınırını aşıyor.";
    if (record.rejection === "requirements not met")
      return "Paket koşulları karşılanmıyor.";
    if (record.rejection === "expired or invalid quote")
      return "Teklifin süresi dolmuş veya teklif geçersiz.";
    if (q?.reason && q.available === false) return q.reason;
    if (record.rejection === "delivery too slow")
      return "Teslim süresi sınırını aşıyor.";
    if (record.rejection || q?.unavailable || !Number.isFinite(q?.sellerNet))
      return "Teklif doğrulanamadı.";
    if (id === "B" && a?.status === "pending")
      return "A yanıtı belirsiz; B için sipariş açılmadı.";
    if (selected) return "Diğer uygun teklif daha hızlıydı.";
    return "Teklif alındı; henüz satın alınmadı.";
  }
  function updateField(key, value) {
    setRequest((previous) => ({ ...previous, [key]: value }));
    setQuotes([]);
    setError("");
  }
  function constraintSummary(raw) {
    try {
      const entries = Object.entries(JSON.parse(raw));
      if (!entries.length) return "Eklenmedi";
      return entries
        .map(([k, v]) =>
          k === "country" && v === "DE"
            ? "Almanya"
            : k === "dataGB"
              ? v + " GB"
              : k === "days"
                ? v + " gün"
                : k + " = " + String(v),
        )
        .join(" · ");
    } catch {
      return "Düzenleniyor";
    }
  }
  return (
    <main className="shell">
      <nav className="index-nav" aria-label="Sayfa bölümleri">
        {[["01", "Proje", "proje"], ["02", "Demo", "demo"], ["03", "Kaynak", "kaynak"]].map(([n, label, id]) =>
          <a key={id} href={`#${id}`} aria-current={section === id ? "location" : undefined}>
            <span>{n}</span>{label}
          </a>
        )}
      </nav>
      <header id="proje" className="intro">
        <h1>oldubitti<span>.</span></h1>
        <p className="lede">Kişisel ajanlar için satın alma altyapısı.</p>
        <p className="intro-copy">Ajan birden fazla satıcıdan teklif alır ve bütçene uyan en hızlı seçeneği bulur. Satıcının yanıtı kaybolursa aynı siparişi sorgular. Her görev için tek ödeme yapılır.</p>
      </header>
      <section id="demo" className="demo" aria-labelledby="demo-title">
        <div className="chapter"><span>02</span><h2 id="demo-title">Demo</h2></div>
        <div className="demo-body">
          <p className="example-title">{request.description === ESIM_PRESET.description ? "Almanya için mobil internet" : request.description || "Satın alma isteği"}</p>
          <p className="example-terms">{constraintSummary(request.constraints)}{request.maxDeliverySeconds && ` · En geç ${request.maxDeliverySeconds} sn`} · En fazla {cap} test USDC</p>
          <details className="brief">
            <summary>İsteği düzenle</summary>
          <div className="field-title">
            <label htmlFor="description">Ürün veya hizmet</label>
            <button
              className="preset"
              type="button"
              disabled={active || !!busy}
              onClick={() => {
                setRequest(formFromRequirements(ESIM_PRESET));
                setQuotes([]);
                setError("");
              }}
            >
              Almanya eSIM örneğini kullan
            </button>
          </div>
          <input
            id="description"
            value={request.description}
            maxLength={512}
            disabled={active || !!busy}
            placeholder="Ne satın almak istiyorsun?"
            onChange={(e) => updateField("description", e.target.value)}
          />
          <div className="form-row">
            <label>
              Kategori
              <input
                aria-label="Kategori"
                value={request.category}
                placeholder="Örn. esim"
                disabled={active || !!busy}
                onChange={(e) => updateField("category", e.target.value)}
              />
            </label>
            <label>
              Teslim süresi <small>· saniye</small>
              <input
                type="number"
                min="1"
                step="1"
                value={request.maxDeliverySeconds}
                placeholder="İsteğe bağlı"
                disabled={active || !!busy}
                onChange={(e) =>
                  updateField("maxDeliverySeconds", e.target.value)
                }
              />
            </label>
            <label>
              Bütçe sınırı <small>· test USDC</small>
              <input
                aria-label="Bütçe sınırı"
                type="number"
                min="0.000001"
                max="10"
                step="0.000001"
                value={cap}
                disabled={active || !!busy}
                onChange={(e) => setCap(e.target.value)}
              />
            </label>
          </div>
          <details className="conditions">
            <summary>
              Zorunlu koşullar{" "}
              <span>{constraintSummary(request.constraints)}</span>
            </summary>
            <label htmlFor="constraints">
              Koşulların anahtar ve değerleri (JSON)
            </label>
            <textarea
              id="constraints"
              rows={3}
              value={request.constraints}
              disabled={active || !!busy}
              onChange={(e) => updateField("constraints", e.target.value)}
            />
            <p>
              Her koşul sağlanmalı. Demo mağazaları Almanya için en çok 7 gün ve
              5 GB eSIM sunar.
            </p>
          </details>
        </details>
        <div className="action-area">
          <button className="quote-action" disabled={!!busy || active} onClick={() => quote().catch(() => {})}>
            {busy === "quotes" ? "Teklifler alınıyor…" : records.length ? "Teklifleri yenile" : "Teklifleri karşılaştır"} <span aria-hidden="true">→</span>
          </button>
          {HOSTED && showInvite && !session?.canPurchase && (
            <form className="invite" onSubmit={activate}>
              <label htmlFor="invite">Prova davet kodu</label>
              <input id="invite" type="password" autoComplete="off" value={invite} onChange={e => setInvite(e.target.value)} />
              <button className="primary" disabled={!invite.trim() || !!busy}>Prova oturumunu aç</button>
            </form>
          )}
          {HOSTED && (!session?.canPurchase || (!session.ready && !intent?.taskId)) ? (
            <p className="action-note">{session?.canPurchase
              ? "Bu prova oturumu kasa fonlama ve harcama onayı bekliyor."
              : "Mağazalar test eSIM’i sunar. Satın alma, davetli oturumlarda açılır."}</p>
          ) : !HOSTED && !session?.ready ? (
            <button
              className="primary"
              disabled={!session || !!busy}
              onClick={() => prepare().catch(() => {})}
            >
              {busy === "prepare"
                ? "Kasa hazırlanıyor…"
                : "20 test USDC ile kasayı hazırla"}
            </button>
          ) : (
            <button
              className="primary"
              disabled={!!busy || (active && terminal.has(order?.status))}
              onClick={() => purchase().catch((e) => setError(e.message))}
            >
              {busy === "purchase"
                ? "İşlem kontrol ediliyor…"
                : active
                  ? "Aynı görevi kontrol et"
                  : `${cap} test USDC sınırıyla satın al`}
            </button>
          )}
          {(!HOSTED || session?.canPurchase) && <p className="action-note">
            {session?.ready ? (
              <>
                Kullanılabilir {money(session.free)} USDC · Ayrılan{" "}
                {money(session.reserved)} USDC
              </>
            ) : (
              HOSTED ? "Avalanche Fuji test USDC kullanılır." : "Kasa, yerel prova için test fonlarıyla hazırlanır."
            )}
          </p>}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
          {active && (
            <button
              className="text-button new-task"
              onClick={newTask}
              disabled={locked || !!busy}
            >
              Yeni görev başlat
            </button>
          )}
        </div>
        {(!HOSTED || session?.presenter) && <details className="settings">
          <summary>Prova ayarları</summary>
          <div className="settings-content">
            <label htmlFor="scenario">Satıcı davranışı</label>
            <select
              id="scenario"
              value={scenario}
              disabled={active || !!busy}
              onChange={(e) => setScenario(e.target.value)}
            >
              <option value="normal">Normal akış</option>
              <option value="reject">A reddeder</option>
              <option value="lost-accept">A yanıtı kaybolur</option>
              <option value="unresolved">A durumu belirsiz</option>
              <option value="lost-delivery">Teslimat yanıtı kaybolur</option>
            </select>
            <p>Satıcı yanıtı belirsizse ikinci sipariş açılmaz.</p>
          </div>
        </details>}
        <div className="offers" aria-label="Satıcı teklifleri">

        {records.length > 0 && ["A", "B"].map((id) => {
          const record = records.find((r) => r.sellerId === id);
          const q = record?.quote;
          const priced =
            Number.isFinite(q?.sellerNet) && Number.isFinite(q?.platformFee);
          const store = session?.stores?.find((x) => x.id === id);
          return (
            <div className="offer" key={id}>
              <div className="offer-main">
                <div>
                  <h3>
                    {sellerName(id)} <span>· Satıcı {id}</span>
                  </h3>
                  <p>{offerReason(id, record)}</p>
                </div>
                <div className="offer-price">
                  <strong>
                    {priced
                      ? `${money(q.sellerNet + q.platformFee)} USDC`
                      : "—"}
                  </strong>
                  <span>
                    {priced && Number.isFinite(q.etaSeconds)
                      ? `${q.etaSeconds} sn tahmini`
                      : q?.available === false || q?.unavailable
                        ? "Teklif yok"
                        : "—"}
                  </span>
                </div>
              </div>
              {store?.url && (
                <a href={store.url} target="_blank" rel="noreferrer">
                  {sellerName(id)} mağazası
                </a>
              )}
            </div>
          );
        })}
        {order?.status === "awaiting_expiry" && (
          <p className="state-note">
            Uygun teklif kalmadı. Ayrılan bütçe, görev süresi dolduktan sonra
            serbest bırakılabilir.
          </p>
        )}
        </div>
        {order && <section className="result" aria-labelledby="result-title">
        <div className="section-header">
          <div>
            <h2 id="result-title">Teslimat ve makbuz</h2>
            <p role="status">
              {order
                ? statusText[order.status] || order.status
                : "Satın alma henüz başlamadı."}
            </p>
          </div>
          {visibleMs != null && (
            <span className="duration">
              {(visibleMs / 1000).toLocaleString("tr-TR", {
                maximumFractionDigits: 2,
              })}{" "}
              sn
            </span>
          )}
        </div>
        {order?.status === "seller_pending" && (
          <p className="state-note">
            Satıcının yanıtı doğrulanana kadar başka sipariş açılmaz. Aynı
            görevi kontrol edebilirsin.
          </p>
        )}
        {order?.status === "settling" && (
          <p className="state-note">
            Ödeme sonucu kontrol ediliyor. Aynı görevi tekrar kontrol et.
          </p>
        )}
        {order?.status === "paid" && (
          <p className="state-note">
            Ödeme doğrulandı. Aynı siparişin teslimatı kontrol ediliyor.
          </p>
        )}
        {order?.status === "payment_failed" && (
          <p className="state-note">
            Ödeme başarısız oldu. Teslimat beklemeye alındı.
          </p>
        )}
        {order?.status === "rejected" && (
          <p className="state-note">Görev reddedildi; ödeme yapılmadı.</p>
        )}
        {(order?.delivery?.value || order?.delivery?.code) && (
          <div className="delivery">
            <span>
              {order.delivery.kind === "esim-code" || order.delivery.code
                ? "Test eSIM kodu"
                : "Teslimat"}
            </span>
            <strong>{order.delivery.value ?? order.delivery.code}</strong>
          </div>
        )}
        <dl className="receipt">
          <div>
            <dt>Satıcı</dt>
            <dd>
              {selected
                ? `${sellerName(selected.sellerId)} · ${selected.sellerId}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Satıcıya ödenen</dt>
            <dd>
              {typeof receipt?.sellerNet === "number"
                ? `${money(receipt.sellerNet)} USDC`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Platform payı</dt>
            <dd>
              {typeof receipt?.platformFee === "number"
                ? `${money(receipt.platformFee)} USDC`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Serbest bırakılan</dt>
            <dd>
              {typeof receipt?.released === "number"
                ? `${money(receipt.released)} USDC`
                : "—"}
            </dd>
          </div>
          <div className="receipt-total">
            <dt>Toplam ödeme</dt>
            <dd>{orderTotal === null ? "—" : `${money(orderTotal)} USDC`}</dd>
          </div>
        </dl>
        {receipt?.txHash && (
          <div className="transaction">
            <span>{HOSTED ? "Fuji işlem kimliği" : "Yerel işlem kimliği"}</span>
            {HOSTED ? <a href={`https://testnet.snowtrace.io/tx/${receipt.txHash}`} target="_blank" rel="noreferrer"><code>{receipt.txHash}</code></a> : <code>{receipt.txHash}</code>}
          </div>
        )}
        {order?.timeline?.length > 0 && (
          <details className="history">
            <summary>Görev adımları</summary>
            <ol>
              {order.timeline.map((item, i) => (
                <li key={`${item.type}-${i}`}>
                  <span>
                    {labels[item.type] || item.type}
                    {item.sellerId ? ` · Satıcı ${item.sellerId}` : ""}
                  </span>
                  <time>{new Date(item.at).toLocaleTimeString("tr-TR")}</time>
                </li>
              ))}
            </ol>
          </details>
        )}
        {order?.taskId && (
          <p className="task-id">
            Görev kimliği <code>{order.taskId}</code>
          </p>
        )}
        </section>}
        </div>
      </section>
      <section id="kaynak" aria-labelledby="source-title" className="sources">
        <div className="chapter"><span>03</span><h2 id="source-title">Kaynak</h2></div>
        <div className="source-content">
          <p>{HOSTED ? "Kasa Avalanche Fuji üzerinde çalışıyor." : "Bu prova yerel Anvil zincirinde çalışıyor."}
            {HOSTED && session?.chain?.status === "reachable" && ` Serbest bakiye: ${money(session.chain.free)} test USDC.`}</p>
          <div className="source-links">
            <a href="https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75" target="_blank" rel="noreferrer">Fuji kasası ↗</a>
            <a href="https://github.com/ozgureyilmaz/oldubitti" target="_blank" rel="noreferrer">GitHub ↗</a>
          </div>
        </div>
      </section>
    </main>
  );
}
