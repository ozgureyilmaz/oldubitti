"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { serviceMessage } from "../service-messages";
import ProductNav from "../product-nav";
import { normalizeRequirements } from "@oldubitti/protocol";
import "./try.css";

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
const quoteTotal = quote => quote.sellerNet + quote.platformFee;

function compareOffers(quotes, capMicro, maxDeliverySeconds) {
  const matching = quotes.filter(q => q && q.available !== false && !q.unavailable
    && Number.isFinite(q.etaSeconds) && Number.isFinite(q.sellerNet) && Number.isFinite(q.platformFee)
    && (maxDeliverySeconds == null || q.etaSeconds <= maxDeliverySeconds));
  const eligible = matching.filter(q => quoteTotal(q) <= capMicro).sort((a, b) =>
    a.etaSeconds - b.etaSeconds || quoteTotal(a) - quoteTotal(b) || a.sellerId.localeCompare(b.sellerId));
  return { eligible, lowest: matching.length ? Math.min(...matching.map(quoteTotal)) : null };
}

function noOfferMessage(lowest) {
  return lowest === null ? "Neither store can meet this request. Check the item or delivery deadline and compare again."
    : `No offer fits your budget. The lowest total is ${money(lowest)} test USDC, including fees.`;
}

function selectionReason(best, eligible) {
  const other = eligible.find(q => q.sellerId !== best.sellerId);
  if (!other) return "It’s the only offer that fits your budget and request.";
  const seconds = other.etaSeconds - best.etaSeconds;
  const difference = quoteTotal(best) - quoteTotal(other);
  if (seconds === 0) return difference === 0 ? "Both offers have the same total and delivery estimate."
    : "This offer costs less for the same estimated delivery time.";
  if (difference === 0) return `At the same price, this offer is estimated to arrive ${seconds} s sooner.`;
  return `It costs ${money(Math.abs(difference))} test USDC ${difference > 0 ? "more" : "less"} and is estimated to arrive ${seconds} s sooner.`;
}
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

function validBudget(cap) {
  return /^\d+(?:\.\d{1,6})?$/.test(String(cap)) && Number(cap) > 0 && Number(cap) <= 10;
}

function comparisonPrompt(request, cap) {
  try {
    const { category, description, constraints, maxDeliverySeconds } = readRequest(request);
    if (!validBudget(cap)) return "";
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
      await navigator.clipboard.writeText(`${text} Use https://oldubitti.solodot.io/try to compare only.`);
      setFeedback("copied");
    } catch {
      setFeedback("select the request to copy it");
    }
  }
  return (
    <details className="agent-prompt">
      <summary>Compare using your own agent</summary>
      <blockquote>{text || "Edit the request to enter valid requirements and a budget up to 10 test USDC."}</blockquote>
      <button type="button" className="text-button" disabled={!text} onClick={copyPrompt}>Copy request</button>
      <span className="copy-note" role="status">{feedback}</span>
    </details>
  );
}

export default function TryPage() {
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
  const [quoteError, setQuoteError] = useState("");
  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState("");
  const sessionRequest = useRef(null);
  const budgetInput = useRef(null);
  const needsLocalSession = !HOSTED && !session;

  const refreshSession = useCallback(() => {
    if (!sessionRequest.current) {
      sessionRequest.current = api("/api/session").then(value => {
        setSession(value);
        return value;
      }).finally(() => { sessionRequest.current = null; });
    }
    return sessionRequest.current;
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
        setQuoteError(e.message);
        throw e;
      }
      setBusy("quotes");
      setQuotes([]);
      setQuoteError("");
      try {
        if (needsLocalSession) await refreshSession();
        const data = await api("/api/quotes", { requirements: normalized });
        if (requirements && !loadIntent()) setRequest(formFromRequirements(normalized));
        setQuotes(data.quotes || []);
        return data;
      } catch (e) {
        setQuoteError(e.message);
        throw e;
      } finally {
        setBusy("");
      }
    },
    [request, needsLocalSession, refreshSession],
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
              // Agent calls can supply different requirements without first opening the comparison UI.
              const previews = override ? (await api("/api/quotes", {requirements})).quotes : quotes;
              const comparison = compareOffers(previews, chosenCap, requirements.maxDeliverySeconds);
              if (!comparison.eligible.length) throw new Error(noOfferMessage(comparison.lowest));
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
    [cap, scenario, session, refreshSession, request, quotes],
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
      setQuoteError("");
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
      await sessionRequest.current?.catch(() => {});
      await refreshSession();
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
  const { eligible: eligiblePreviews, lowest } = compareOffers(
    order ? records.filter(r => !r.rejection).map(r => r.quote) : quotes,
    Math.round(Number(cap) * 1_000_000),
    request.maxDeliverySeconds ? Number(request.maxDeliverySeconds) : null,
  );
  const receipt = order?.receipt;
  const bestQuote = selected ? records.find(record => record.sellerId === selected.sellerId)?.quote : (!order && prompt ? eligiblePreviews[0] : null);
  const orderTotal =
    receipt &&
    Number.isFinite(receipt.sellerNet) &&
    Number.isFinite(receipt.platformFee)
      ? receipt.sellerNet + receipt.platformFee
      : null;
  const delivered = order?.status === "delivered";
  const orderStatus = order ? statusText[order.status] || order.status
    : busy === "purchase" ? "Submitting order…"
    : active ? "Order status pending" : null;
  const sellerName = (id) => (id === "A" ? "Hızlı Hat" : "Ekonomik Hat");
  const validCap = validBudget(cap);
  const canUseMinimum = !active && validCap && lowest !== null && lowest <= 10_000_000;
  const canCheckOut = HOSTED
    ? session?.canPurchase && (session.ready || intent?.taskId)
    : session?.ready;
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
        return "Selected after Hızlı Hat declined.";
      if (
        id === "B" &&
        (aQuote?.rejection === "budget exceeded or invalid amount" ||
          (aQuote?.quote &&
            aQuote.quote.sellerNet + aQuote.quote.platformFee >
              cap * 1_000_000))
      )
        return "Selected because Hızlı Hat was over budget.";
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
      return "Still waiting for Hızlı Hat’s response.";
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
    setQuoteError("");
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
                ? v + (v === 1 ? " day" : " days")
                : k + " = " + String(v),
        )
        .join(" · ");
    } catch {
      return "Editing";
    }
  }
  return (
    <main className="shell product-shell try-shell">
      <ProductNav active="demo" />
      <section id="demo" className="demo" aria-labelledby="demo-title">
        <header className="intro">
          <h1 id="demo-title">try the demo</h1>
          <p className="intro-copy">See which seller can deliver fastest within your budget. Comparing offers is free and works without a wallet.</p>
        </header>
        <div className="demo-body">
          <section className="demo-request" aria-labelledby="request-title">
            <p className="demo-context">Simulated purchase · Test funds</p>
            <h2 id="request-title">{request.description || "Your request"}</h2>
            <p className="demo-terms">{constraintSummary(request.constraints)}</p>
            {!active && <form className="compare-form" noValidate onSubmit={event => {
              event.preventDefault();
              if (validCap && !busy) quote().catch(() => {});
            }}>
              <div className="budget-controls">
                <label htmlFor="budget-limit">Budget limit <small>· test USDC</small>
                  <input ref={budgetInput} id="budget-limit" inputMode="decimal" aria-invalid={!validCap} aria-describedby="budget-hint" type="number" min="0.000001" max="10" step="0.000001" value={cap} disabled={!!busy} onChange={e => setCap(e.target.value)} />
                </label>
                <button className="quote-action" type="submit" aria-disabled={!!busy || !validCap}>
                  {busy === "quotes" ? "Comparing…" : records.length ? "Refresh offers" : "Compare offers"} <span aria-hidden="true">→</span>
                </button>
              </div>
              <p id="budget-hint" className={validCap ? "compare-hint" : "error"}>
                {validCap ? "Up to 10 test USDC, including fees." : "Enter a budget above 0 and up to 10, with up to six decimal places."}
              </p>
            </form>}
            {active && <p className="compare-hint">Budget limit <strong>{cap} test USDC</strong></p>}
          </section>
          {quoteError && <p className="error" role="alert">{quoteError}</p>}
          <div className="quote-decision" role="status" aria-live="polite" aria-atomic="true">
            {busy === "quotes" ? <p>Comparing the two demo offers…</p> : orderStatus && <p className="order-summary-status">
              {orderStatus}{delivered && orderTotal !== null && ` · ${money(orderTotal)} test USDC paid`}
            </p>}
            {bestQuote ? <>
              {!orderStatus && <span>Fastest within budget</span>}
              <strong>{sellerName(bestQuote.sellerId)}</strong>
              {!delivered && <p>{money(quoteTotal(bestQuote))} test USDC incl. fees · {bestQuote.etaSeconds} s estimated delivery</p>}
              <p className="selection-reason">{selected && attempts.some(a => a.status === "rejected")
                ? offerReason(selected.sellerId, records.find(r => r.sellerId === selected.sellerId))
                : selectionReason(bestQuote, eligiblePreviews)}</p>
            </> : !orderStatus && records.length > 0 && prompt ? <p>{noOfferMessage(lowest)}</p> : null}
            {delivered && <a className="order-summary-link" href="#delivery-and-receipt">View delivery and receipt <span aria-hidden="true">↓</span></a>}
          </div>
          {records.length > 0 && !bestQuote && canUseMinimum && (
            <button className="text-button budget-suggestion" type="button" disabled={!!busy} onClick={() => {
              setCap(String(lowest / 1_000_000));
              budgetInput.current?.focus({ preventScroll: true });
            }}>Set budget to {money(lowest)} test USDC</button>
          )}
        <div className="offers" aria-label="Seller offers">
        {records.length > 0 && <table className="offer-comparison">
          <caption>Seller offers <span>· totals include fees</span></caption>
          <thead><tr><th scope="col">Seller</th><th scope="col">Test USDC</th><th scope="col">Est. delivery</th></tr></thead>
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
        <section id="payment" className="action-area" aria-label="Demo checkout">
          {HOSTED && !session?.canPurchase && (
            <details className="checkout-details" open={showInvite || undefined}>
              <summary>Use a demo invite</summary>
              <p className="action-note">An invitation lets you use the shared test budget to try checkout and see a simulated delivery.</p>
              <form className="invite" onSubmit={activate}>
                <label htmlFor="invite">Demo invite code</label>
                <input id="invite" type="password" autoComplete="off" value={invite} onChange={e => setInvite(e.target.value)} />
                <button className="primary" type="submit" disabled={!invite.trim() || !!busy}>
                  {busy === "invite" ? "Checking invite…" : "Unlock demo checkout"}
                </button>
              </form>
            </details>
          )}
          {HOSTED && session?.canPurchase && !session.ready && !intent?.taskId && (
            <p className="action-note">{session.reason === "agent_gas_required" ? "The demo operator needs to add test AVAX for network fees."
              : session.reason === "x402_funding_required" ? "The demo operator needs to add test USDC to the shared vault."
              : "The demo operator needs to enable spending for this session."}</p>
          )}
          {!HOSTED && !session?.ready && bestQuote && !active && (
            <button className="primary" type="button" disabled={!session || !!busy} onClick={() => prepare().catch(() => {})}>
              {busy === "prepare" ? "Preparing checkout…" : "Enable local test checkout"}
            </button>
          )}
          {canCheckOut && ((bestQuote && !active) || locked) && (
            <div className="checkout-action">
              <button className="quote-action" type="button" disabled={!!busy}
                onClick={() => purchase().catch((e) => setError(previous => previous || e.message))}>
                {busy === "purchase" ? "Checking order…" : active ? "Check this order" : `Buy with up to ${cap} test USDC`}
              </button>
              {!active && <p className="action-note">Uses the demo budget on {HOSTED ? "Avalanche Fuji" : "the local test network"}. Delivery is simulated.</p>}
            </div>
          )}
          {error && <p role="alert" className="error">{error}</p>}
          {active && !locked && <button className="text-button new-task" type="button" onClick={newTask} disabled={!!busy}>Start a new task</button>}
          {HOSTED && session?.canPurchase && <details className="checkout-details demo-balance">
            <summary>Shared demo balance</summary>
            <p>{session.chain?.status === "reachable"
              ? `${money(session.free ?? session.chain.free)} available · ${money(session.reserved ?? session.chain.reserved)} reserved (test USDC)`
              : "Balance temporarily unavailable"}</p>
          </details>}
        </section>
          <details className="brief">
            <summary>Customize request</summary>
          <div className="field-title">
            <label htmlFor="description">Product or service</label>
            <button
              className="preset"
              type="button"
              disabled={active || !!busy}
              onClick={() => {
                setRequest(formFromRequirements(ESIM_PRESET));
                setQuotes([]);
                setQuoteError("");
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
          </div>
          <details className="conditions">
            <summary>
              Advanced requirements{" "}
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
        <AgentPrompt key={prompt} text={prompt} />
        {(!HOSTED || session?.presenter) && <details className="settings">
          <summary>Demo test scenarios</summary>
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
        {!order && <a className="demo-receipt" href="https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1" target="_blank" rel="noreferrer">View sample receipt · shared demo vault rehearsal ↗</a>}
        {order && <section id="delivery-and-receipt" className="result" aria-labelledby="result-title" tabIndex={-1}>
        <div className="section-header">
          <div>
            <h2 id="result-title">delivery and receipt</h2>
            <p>{orderStatus}</p>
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
      <footer className="product-footer">
        <span>{HOSTED ? "Avalanche Fuji · Testnet" : "Local Anvil rehearsal"}</span>
        {HOSTED && <a href="https://testnet.snowtrace.io/address/0x683E7e563e516F28dAD42d4929C89e11E32f4a75" target="_blank" rel="noreferrer">demo vault on explorer ↗</a>}
        <a href="/docs">docs</a>
        <a href="https://github.com/ozgureyilmaz/oldubitti">github ↗</a>
      </footer>
    </main>
  );
}
