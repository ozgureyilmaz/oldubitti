"use client";

import { useCallback, useEffect, useState } from "react";
import { serviceMessage } from "./service-messages";
import ProductNav from "./product-nav";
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
    ? (value / 1_000_000).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6,
      })
    : "—";
const labels = {
  budget_reservation_retried: "Retrying the reservation",
  budget_reservation_unresolved: "Checking the reservation",
  seller_status_checked: "Seller status checked",
  settlement_retried: "Retrying settlement",
  release_notification_pending: "Waiting for the seller to release the order",
  seller_release_confirmed: "Seller released the order",
  task_expired: "Task expired",
  task_created: "Task created",
  budget_reservation_started: "Reserving funds",
  budget_reserved: "Funds reserved",
  budget_rejected: "Reservation declined",
  quotes_received: "Offers compared",
  seller_reservation_started: "Order sent to seller",
  seller_reserved: "Seller reserved the order",
  seller_rejected: "Seller declined the order",
  seller_status_unresolved: "Waiting for the seller",
  settlement_started: "Processing payment",
  payment_confirmed: "Payment confirmed",
  payment_unresolved: "Checking payment status",
  payment_failed: "Payment failed",
  payment_rejected: "Payment declined",
  delivery_pending: "Waiting for delivery",
  delivered: "Delivery complete",
  no_eligible_seller: "No eligible offer",
  budget_released: "Reserved funds released",
  budget_release_unresolved: "Waiting for funds to be released",
  expiry_reconciliation_pending: "Task expired. Checking payment status.",
  reservation_expired: "Seller reservation expired",
};
const statusText = {
  created: "Preparing",
  reserving_budget: "Checking the budget",
  budget_reserved: "Funds reserved",
  selecting: "Comparing offers",
  seller_pending: "Waiting for the seller",
  seller_reserved: "Order reserved",
  settling: "Checking payment",
  paid: "Paid · awaiting delivery",
  delivered: "Delivered",
  rejected: "Request declined",
  expired: "Expired",
  awaiting_expiry: "No eligible offer · funds reserved",
  payment_failed: "Payment failed",
  reservation_expired: "Reservation expired",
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
    throw new Error(serviceMessage(data.error) || `Request failed (${response.status})`);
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
    throw new Error("Enter the requirements as a JSON object.");
  }
  const raw = {
    category: form.category,
    description: form.description,
    constraints,
  };
  if (form.maxDeliverySeconds !== "") {
    const seconds = Number(form.maxDeliverySeconds);
    if (!Number.isSafeInteger(seconds) || seconds <= 0)
      throw new Error("Enter a delivery time in whole seconds greater than zero.");
    raw.maxDeliverySeconds = seconds;
  }
  try {
    return normalizeRequirements(raw);
  } catch (error) {
    throw new Error(error.message || "Check the request and its requirements.");
  }
}

function comparisonPrompt(request, cap) {
  try {
    const { category, description, constraints, maxDeliverySeconds } = readRequest(request);
    if (!/^\d+(?:\.\d{1,6})?$/.test(String(cap)) || Number(cap) <= 0 || Number(cap) > 10) return "";
    const isExample = category === ESIM_PRESET.category && description === ESIM_PRESET.description
      && constraints.country === "DE" && constraints.days === 7 && constraints.dataGB === 5
      && Object.keys(constraints).length === 3;
    const item = isExample ? "5 GB eSIMs for seven days in Germany"
      : `${description} (category: ${category}, requirements: ${JSON.stringify(constraints)})`;
    const deadline = maxDeliverySeconds ? ` Delivery must be within ${maxDeliverySeconds} seconds.` : "";
    return `Compare offers for ${item} on Oldubitti. My budget is ${cap} test USDC including fees.${deadline} Which seller can deliver fastest?`;
  } catch {
    return "";
  }
}

function AgentPrompt({ text }) {
  const [feedback, setFeedback] = useState("");
  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(`${text} Use https://oldubitti.solodot.io/#demo to compare only.`);
      setFeedback("copied");
    } catch {
      setFeedback("select the request to copy it");
    }
  }
  return (
    <div className="agent-prompt">
      <h3>ask your agent</h3>
      <blockquote>{text || "Edit the request to enter valid requirements and a budget up to 10 test USDC."}</blockquote>
      <button type="button" className="text-button" disabled={!text} onClick={copyPrompt}>copy prompt</button>
      <span className="copy-note" role="status">{feedback}</span>
    </div>
  );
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
  const [section, setSection] = useState("home");
  useEffect(() => {
    const sync = () => {
      const name = location.hash.slice(1);
      setSection((name === "demo" || name === "payment") ? "demo" : name === "kaynak" ? "connect" : "home");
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
        if (mounted) setError("Could not load your session.");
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
      setQuotes([]);
      setError("");
      try {
        const data = await api("/api/quotes", { requirements: normalized });
        if (requirements && !loadIntent()) setRequest(formFromRequirements(normalized));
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
        throw new Error(HOSTED ? "The vault is waiting for funding and spending approval." : "Prepare the test vault first.");
      if (!override && !/^\d+(?:\.\d{1,6})?$/.test(String(cap)))
        throw new Error("Enter a budget with up to six decimal places.");
      const chosenCap = override?.cap ?? Math.round(Number(cap) * 1_000_000);
      const chosenScenario = override?.scenario ?? scenario;
      if (
        override?.requestId &&
        !/^[A-Za-z0-9_-]{1,128}$/.test(override.requestId)
      )
        throw new Error("Enter a valid request ID.");
      if (
        !Number.isSafeInteger(chosenCap) ||
        chosenCap <= 0 ||
        chosenCap > 10_000_000 ||
        !SCENARIOS.includes(chosenScenario)
      )
        throw new Error("Enter a budget greater than zero and no more than 10 test USDC.");
      const requirements = override?.requirements
        ? normalizeRequirements(override.requirements)
        : readRequest(request);
      if (!navigator.locks?.request)
        throw new Error("This browser cannot lock a purchase request across tabs.");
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
                  "Start a new task to change these settings.",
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
                `${e.message} Your request ID is saved. You can check this order again.`,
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
        throw new Error("Enter a valid task ID.");
      const data = await api(`/api/order?taskId=${encodeURIComponent(taskId)}`);
      if (taskId === (loadIntent() || intent)?.taskId) setOrder(data);
      return data;
    },
    [intent],
  );
  const newTask = async () => {
    if (intent && !terminal.has(order?.status)) return;
    if (!navigator.locks?.request) {
      setError("This browser cannot lock a purchase request across tabs.");
      return;
    }
    await navigator.locks.request("oldubitti-purchase-intent", async () => {
      const current = loadIntent();
      if (current?.requestId !== intent?.requestId) {
        setError(
          "Finish the task open in the other tab first.",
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
      title: "Compare offers",
      description:
        "Get offers that meet the product or service requirements and delivery deadline.",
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
      title: "Run a purchase",
      description:
        "Start or resume a purchase with the same request ID. This can spend authorized test funds.",
      inputSchema: {
        type: "object",
        properties: {
          requirements: requirementsSchema,
          requestId: { type: "string", minLength: 1, maxLength: 128 },
          cap: {
            type: "integer",
            minimum: 1,
            maximum: 10000000,
            description: "Budget in micro-USDC (test funds)",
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
          throw new Error("Enter a valid request ID and budget.");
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
      title: "Get order status",
      description:
        "Get this session’s order status and delivery, if available.",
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
      location.replace("/#payment");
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
  const prompt = comparisonPrompt(request, cap);
  const eligiblePreviews = order || !prompt ? [] : quotes.filter(q =>
    q.available !== false && !q.unavailable && Number.isFinite(q.etaSeconds)
    && Number.isFinite(q.sellerNet) && Number.isFinite(q.platformFee)
    && q.sellerNet + q.platformFee <= Math.round(Number(cap) * 1_000_000)
    && (!request.maxDeliverySeconds || q.etaSeconds <= Number(request.maxDeliverySeconds))
  ).sort((a,b) => a.etaSeconds - b.etaSeconds
    || (a.sellerNet + a.platformFee) - (b.sellerNet + b.platformFee)
    || a.sellerId.localeCompare(b.sellerId));
  const receipt = order?.receipt;
  const orderTotal =
    receipt &&
    Number.isFinite(receipt.sellerNet) &&
    Number.isFinite(receipt.platformFee)
      ? receipt.sellerNet + receipt.platformFee
      : null;
  const sellerName = (id) => (id === "A" ? "Hızlı Hat" : "Ekonomik Hat");
  function offerReason(id, record) {
    if (!record) return "No offers requested yet.";
    const q = record.quote;
    const attempt = attempts.find((a) => a.sellerId === id);
    const a = attempts.find((a) => a.sellerId === "A");
    const aQuote = records.find((r) => r.sellerId === "A");
    if (attempt?.status === "pending")
      return "Waiting for the seller before placing another order.";
    if (attempt?.status === "rejected") return "The seller declined the order.";
    if (attempt?.status === "cancelled" || attempt?.status === "expired")
      return "The seller closed the reservation.";
    if (selected?.sellerId === id) {
      if (id === "B" && a?.status === "rejected")
        return "Selected after seller A declined.";
      if (
        id === "B" &&
        (aQuote?.rejection === "budget exceeded or invalid amount" ||
          (aQuote?.quote &&
            aQuote.quote.sellerNet + aQuote.quote.platformFee >
              cap * 1_000_000))
      )
        return "Selected because seller A exceeded your budget.";
      return "Fastest eligible offer within your budget.";
    }
    if (
      record.rejection === "budget exceeded or invalid amount" ||
      (q &&
        Number.isFinite(q.sellerNet) &&
        Number.isFinite(q.platformFee) &&
        q.sellerNet + q.platformFee > cap * 1_000_000)
    )
      return "Over budget.";
    if (record.rejection === "requirements not met")
      return "The offer does not meet your requirements.";
    if (record.rejection === "expired or invalid quote")
      return "This offer has expired or is invalid.";
    if (q?.reason && q.available === false) return serviceMessage(q.reason);
    if (record.rejection === "delivery too slow")
      return "Exceeds the delivery deadline.";
    if (record.rejection || q?.unavailable || !Number.isFinite(q?.sellerNet))
      return "Could not verify this offer.";
    if (id === "B" && a?.status === "pending")
      return "Seller A’s response is unclear. No order was placed with B.";
    if (selected) return "Another offer was selected.";
    if (!order && prompt) {
      if (eligiblePreviews[0]?.sellerId === id) return "Fastest within budget";
      if (eligiblePreviews.some(q => q.sellerId === id)) return "Within budget";
    }
    return "Offer received.";
  }
  function updateField(key, value) {
    setRequest((previous) => ({ ...previous, [key]: value }));
    setQuotes([]);
    setError("");
  }
  function constraintSummary(raw) {
    try {
      const entries = Object.entries(JSON.parse(raw));
      if (!entries.length) return "No requirements";
      return entries
        .map(([k, v]) =>
          k === "country" && v === "DE"
            ? "Germany"
            : k === "dataGB"
              ? v + " GB"
              : k === "days"
                ? v + " days"
                : k + " = " + String(v),
        )
        .join(" · ");
    } catch {
      return "Editing";
    }
  }
  return (
    <main className="shell">
      <ProductNav active={section} />
      <header id="home" className="intro">
        <h1 id="proje">oldubitti<span>.</span></h1>
        <p className="lede">give your agent a budget and a deadline.</p>
        <p className="intro-copy">oldubitti compares sellers by delivery time. your agent picks the fastest offer within budget and pays in USDC on Avalanche.</p>
        <p className="intro-copy home-example">imagine booking a room with late check-in after a missed flight. in the live pilot, try buying a simulated eSIM before you board.</p>
        <div className="intro-actions">
          <a className="connect-action" href="#demo">try the demo <span aria-hidden="true">↓</span></a>
          <a href="/connect">connect your agent</a>
          <a href="/sell">sell with oldubitti</a>
        </div>
      </header>
      <section id="demo" className="demo" aria-labelledby="demo-title">
        <div className="chapter"><span>02</span><h2 id="demo-title">try the demo</h2></div>
        <div className="demo-body">
          <AgentPrompt key={prompt} text={prompt} />
          <p className="compare-hint">or compare the two demo stores here. previewing offers is free.</p>
          <button className="quote-action" disabled={!!busy || active || !prompt} onClick={() => quote().catch(() => {})}>
            {busy === "quotes" ? "getting offers…" : records.length ? "refresh offers" : "compare offers"} <span aria-hidden="true">→</span>
          </button>
        <div className="offers" aria-label="Seller offers">

        {records.length > 0 && <table className="offer-comparison">
          <caption>seller offers</caption>
          <thead><tr><th scope="col">seller</th><th scope="col">total incl. fees<br />(test USDC)</th><th scope="col">est. delivery</th></tr></thead>
          <tbody>{["A", "B"].map(id => {
            const record = records.find(r => r.sellerId === id);
            const q = record?.quote;
            const priced = Number.isFinite(q?.sellerNet) && Number.isFinite(q?.platformFee);
            const url = session?.stores?.find(store => store.id === id)?.url;
            return <tr key={id}>
              <th scope="row">
                {url ? <a href={url} target="_blank" rel="noreferrer">{sellerName(id)}</a> : sellerName(id)}
                <small>{offerReason(id, record)}</small>
              </th>
              <td>{priced ? money(q.sellerNet + q.platformFee) : "—"}</td>
              <td>{priced && Number.isFinite(q.etaSeconds) ? `${q.etaSeconds} s` : "—"}</td>
            </tr>;
          })}</tbody>
        </table>}
        {order?.status === "awaiting_expiry" && (
          <p className="state-note">
            No eligible offers remain. Reserved funds can be released when the task expires.
          </p>
        )}
        </div>
          <details className="brief">
            <summary>edit request</summary>
          <div className="field-title">
            <label htmlFor="description">Product or service</label>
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
              Use the Germany eSIM example
            </button>
          </div>
          <input
            id="description"
            value={request.description}
            maxLength={512}
            disabled={active || !!busy}
            placeholder="What would you like to buy?"
            onChange={(e) => updateField("description", e.target.value)}
          />
          <div className="form-row">
            <label>
              Category
              <input
                aria-label="Category"
                value={request.category}
                placeholder="e.g. esim"
                disabled={active || !!busy}
                onChange={(e) => updateField("category", e.target.value)}
              />
            </label>
            <label>
              Delivery time <small>· seconds</small>
              <input
                type="number"
                min="1"
                step="1"
                value={request.maxDeliverySeconds}
                placeholder="Optional"
                disabled={active || !!busy}
                onChange={(e) =>
                  updateField("maxDeliverySeconds", e.target.value)
                }
              />
            </label>
            <label>
              Budget limit <small>· test USDC</small>
              <input
                aria-label="Budget limit"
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
              Requirements{" "}
              <span>{constraintSummary(request.constraints)}</span>
            </summary>
            <label htmlFor="constraints">
              Requirement keys and values (JSON)
            </label>
            <textarea
              id="constraints"
              rows={3}
              value={request.constraints}
              disabled={active || !!busy}
              onChange={(e) => updateField("constraints", e.target.value)}
            />
            <p>
              Demo stores offer a 5 GB eSIM for seven days in Germany. Every requirement must be met.
            </p>
          </details>
        </details>
        <div id="payment" className="action-area">
          {HOSTED && <div className="demo-balance">
            <h3>demo payment balance</h3>
            <p>{session?.chain?.status === "reachable"
              ? `${money(session.free ?? session.chain.free)} available · ${money(session.reserved ?? session.chain.reserved)} reserved (test USDC)`
              : session ? "balance temporarily unavailable" : "loading balance…"}</p>
            <p>shared Fuji vault · funded by the demo operator</p>
            <a className="demo-receipt" href="/spending">set up your own spending vault →</a>
          </div>}
          {HOSTED && showInvite && !session?.canPurchase && (
            <form className="invite" onSubmit={activate}>
              <label htmlFor="invite">Demo invite code</label>
              <input id="invite" type="password" autoComplete="off" value={invite} onChange={e => setInvite(e.target.value)} />
              <button className="primary" disabled={!invite.trim() || !!busy}>Open demo session</button>
            </form>
          )}
          {HOSTED && (!session?.canPurchase || (!session.ready && !intent?.taskId)) ? (
            <p className="action-note">{session?.canPurchase
              ? (session.reason === "agent_gas_required" ? "checkout is waiting for the operator to fund network fees."
                : session.reason === "x402_funding_required" ? "checkout is waiting for the operator to fund the vault."
                : "checkout is waiting for the operator to enable the agent’s spending grant.")
              : <>{showInvite ? "enter your invitation above to use the demo budget." : <><a href="/?rehearsal=1#payment">use a demo invite</a> to check out.</>} quotes are free.</>}</p>
          ) : !HOSTED && !session?.ready ? (
            <button
              className="primary"
              disabled={!session || !!busy}
              onClick={() => prepare().catch(() => {})}
            >
              {busy === "prepare"
                ? "Preparing vault…"
                : "Prepare vault with 20 test USDC"}
            </button>
          ) : (
            <button
              className="primary"
              disabled={!!busy || (active && terminal.has(order?.status))}
              onClick={() => purchase().catch((e) => setError(e.message))}
            >
              {busy === "purchase"
                ? "Checking order…"
                : active
                  ? "Check this order"
                  : `Buy with a ${cap} test USDC limit`}
            </button>
          )}
          {!HOSTED && <p className="action-note">
            {session?.ready ? (
              <>
                Available: {money(session.free)} USDC · Reserved:{" "}
                {money(session.reserved)} USDC
              </>
            ) : (
              "The local demo vault starts with test funds."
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
              Start a new task
            </button>
          )}
        </div>
        {(!HOSTED || session?.presenter) && <details className="settings">
          <summary>demo settings</summary>
          <div className="settings-content">
            <label htmlFor="scenario">Seller response</label>
            <select
              id="scenario"
              value={scenario}
              disabled={active || !!busy}
              onChange={(e) => setScenario(e.target.value)}
            >
              <option value="normal">Normal checkout</option>
              <option value="reject">Seller A declines</option>
              <option value="lost-accept">Seller A’s reply is lost</option>
              <option value="unresolved">Seller A’s status is unknown</option>
              <option value="lost-delivery">Delivery reply is lost</option>
            </select>
            <p>An unknown seller response keeps the original order open.</p>
          </div>
        </details>}
        {!order && <a className="demo-receipt" href="https://build.avax.network/explorer/fuji/c-chain/tx/0x0652720f098f832737b11be33f270fd062dea288cf21c46d13af3df93092a0e5" target="_blank" rel="noreferrer">personal vault receipt · ~27 s from instruction to delivery message ↗</a>}
        {order && <section className="result" aria-labelledby="result-title">
        <div className="section-header">
          <div>
            <h2 id="result-title">delivery and receipt</h2>
            <p role="status">
              {order
                ? statusText[order.status] || order.status
                : "Purchase has not started."}
            </p>
          </div>
          {visibleMs != null && (
            <span className="duration">
              {(visibleMs / 1000).toLocaleString("en-US", {
                maximumFractionDigits: 2,
              })}{" "}
              s
            </span>
          )}
        </div>
        {order?.status === "seller_pending" && (
          <p className="state-note">
            The original order is awaiting confirmation. Check this task for updates.
          </p>
        )}
        {order?.status === "settling" && (
          <p className="state-note">
            Checking the payment outcome. Check this order for updates.
          </p>
        )}
        {order?.status === "paid" && (
          <p className="state-note">
            Payment confirmed. Checking delivery for this order.
          </p>
        )}
        {order?.status === "payment_failed" && (
          <p className="state-note">
            Payment failed. Delivery is on hold.
          </p>
        )}
        {order?.status === "rejected" && (
          <p className="state-note">The task was declined. No payment was made.</p>
        )}
        {(order?.delivery?.value || order?.delivery?.code) && (
          <div className="delivery">
            <span>
              {order.delivery.kind === "esim-code" || order.delivery.code
                ? "Test eSIM code"
                : "Delivery"}
            </span>
            <strong>{order.delivery.value ?? order.delivery.code}</strong>
          </div>
        )}
        <dl className="receipt">
          <div>
            <dt>Seller</dt>
            <dd>
              {selected
                ? `${sellerName(selected.sellerId)} · ${selected.sellerId}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Paid to seller</dt>
            <dd>
              {typeof receipt?.sellerNet === "number"
                ? `${money(receipt.sellerNet)} USDC`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Platform fee</dt>
            <dd>
              {typeof receipt?.platformFee === "number"
                ? `${money(receipt.platformFee)} USDC`
                : "—"}
            </dd>
          </div>
          <div>
            <dt>Funds released</dt>
            <dd>
              {typeof receipt?.released === "number"
                ? `${money(receipt.released)} USDC`
                : "—"}
            </dd>
          </div>
          <div className="receipt-total">
            <dt>Total paid</dt>
            <dd>{orderTotal === null ? "—" : `${money(orderTotal)} USDC`}</dd>
          </div>
        </dl>
        {receipt?.txHash && (
          <div className="transaction">
            <span>{HOSTED ? "Fuji transaction ID" : "Local transaction ID"}</span>
            {HOSTED ? <a href={`https://testnet.snowtrace.io/tx/${receipt.txHash}`} target="_blank" rel="noreferrer"><code>{receipt.txHash}</code></a> : <code>{receipt.txHash}</code>}
          </div>
        )}
        {order?.timeline?.length > 0 && (
          <details className="history">
            <summary>task history</summary>
            <ol>
              {order.timeline.map((item, i) => (
                <li key={`${item.type}-${i}`}>
                  <span>
                    {labels[item.type] || item.type}
                    {item.sellerId ? ` · Seller ${item.sellerId}` : ""}
                  </span>
                  <time>{new Date(item.at).toLocaleTimeString("en-US")}</time>
                </li>
              ))}
            </ol>
          </details>
        )}
        {order?.taskId && (
          <p className="task-id">
            Task ID <code>{order.taskId}</code>
          </p>
        )}
        </section>}
        </div>
      </section>
      <section id="kaynak" aria-label="Integration guides" className="product-paths">
        <div className="product-path">
          <div className="chapter"><span>03</span><h2><a href="/connect">connect your agent</a></h2></div>
          <p>Connect Grok Bot, Muse, Dots or your own agent and ask for a live quote.</p>
        </div>
        <div className="product-path">
          <div className="chapter"><span>04</span><h2><a href="/sell">sell with oldubitti</a></h2></div>
          <p>Use the merchant guide to bring one product and work with us on your first test order.</p>
        </div>
      </section>
      <footer className="product-footer">
        <span>{HOSTED ? "Avalanche Fuji · Testnet" : "Local Anvil rehearsal"}</span>
        {HOSTED && <a href="https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75" target="_blank" rel="noreferrer">demo vault on explorer ↗</a>}
        <a href="/docs">docs</a>
        <a href="https://github.com/ozgureyilmaz/oldubitti">github ↗</a>
      </footer>
    </main>
  );
}
