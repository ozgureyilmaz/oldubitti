'use client';

import { useCallback, useEffect, useState } from 'react';

const REQUIREMENTS = { country: 'DE', days: 7, dataGB: 5 };
const STORAGE = 'oldubitti.intent.v1';
const SCENARIOS = ['normal', 'reject', 'lost-accept', 'unresolved', 'lost-delivery'];
const money = (value) => typeof value === 'number' ? (value / 1_000_000).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
const labels = { task_created:'Görev oluşturuldu', budget_reservation_started:'Bütçe ayrılıyor', budget_reserved:'Bütçe ayrıldı', budget_rejected:'Bütçe ayrılamadı', quotes_received:'Teklifler karşılaştırıldı', seller_reservation_started:'Satıcıya sipariş iletildi', seller_reserved:'Satıcı siparişi ayırdı', seller_rejected:'Satıcı siparişi reddetti', seller_status_unresolved:'Satıcı yanıtı bekleniyor', settlement_started:'Ödeme işleniyor', payment_confirmed:'Ödeme doğrulandı', payment_unresolved:'Ödeme durumu kontrol ediliyor', payment_failed:'Ödeme başarısız', payment_rejected:'Ödeme reddedildi', delivery_pending:'Teslimat bekleniyor', delivered:'Test kodu teslim edildi', no_eligible_seller:'Bütçeye uygun teklif bulunamadı', budget_released:'Ayrılan bütçe serbest bırakıldı', budget_release_unresolved:'Bütçenin serbest bırakılması bekleniyor', expiry_reconciliation_pending:'Süre doldu; ödeme durumu kontrol ediliyor', reservation_expired:'Satıcı rezervasyonu süresi doldu' };
const statusText = { created:'Hazırlanıyor', reserving_budget:'Bütçe kontrol ediliyor', budget_reserved:'Bütçe ayrıldı', selecting:'Teklifler değerlendiriliyor', seller_pending:'Satıcı yanıtı bekleniyor', seller_reserved:'Sipariş ayrıldı', settling:'Ödeme kontrol ediliyor', paid:'Ödendi · teslimat bekleniyor', delivered:'Teslim edildi', rejected:'İşlem reddedildi', expired:'Süre doldu', awaiting_expiry:'Uygun teklif yok · bütçe ayrılmış', payment_failed:'Ödeme başarısız', reservation_expired:'Rezervasyon süresi doldu' };
const terminal = new Set(['delivered', 'rejected', 'expired']);

function Glyph({name, size=20}) {
  const paths = {
    globe:<><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.5 5.6 3.5 9s-1 6.4-3.5 9c-2.5-2.6-3.5-5.6-3.5-9s1-6.4 3.5-9Z"/></>,
    shield:<><path d="M12 3 5 6v5c0 4.6 2.8 8 7 10 4.2-2 7-5.4 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/></>,
    sim:<><path d="M7 3h7l4 4v13H6V4a1 1 0 0 1 1-1Z"/><rect x="9" y="10" width="6" height="7" rx="1"/><path d="M12 10v7M9 13.5h6"/></>,
    check:<path d="m5 12 4 4L19 6"/>,
    clock:<><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    wallet:<><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M16 10h5v4h-5a2 2 0 0 1 0-4Z"/></>,
    refresh:<><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 9a7 7 0 0 1 12-3l3 2M19 15a7 7 0 0 1-12 3l-3-2"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

async function api(path, body) {
  const response = await fetch(path, body === undefined ? {cache:'no-store'} : {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify(body)});
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `İstek tamamlanamadı (${response.status})`);
  return data;
}
function loadIntent() { try { return JSON.parse(localStorage.getItem(STORAGE) || 'null'); } catch { return null; } }
function storeIntent(value) { if (value) localStorage.setItem(STORAGE, JSON.stringify(value)); else localStorage.removeItem(STORAGE); }
function validRequirements(value) { return value && value.country === 'DE' && value.days === 7 && value.dataGB === 5; }

export default function Home() {
  const [session,setSession] = useState(null), [intent,setIntent] = useState(null), [order,setOrder] = useState(null);
  const [cap,setCap] = useState(10), [scenario,setScenario] = useState('normal'), [quotes,setQuotes] = useState([]);
  const [busy,setBusy] = useState(''), [error,setError] = useState(''), [visibleMs,setVisibleMs] = useState(null);

  const refreshSession = useCallback(async () => { const value = await api('/api/session'); setSession(value); return value; }, []);
  useEffect(() => {
    let mounted = true;
    refreshSession().then(async currentSession => {
      if (!mounted) return;
      const saved = loadIntent();
      if (!saved) return;
      if (!currentSession.ready || (saved.vaultAddress && saved.vaultAddress !== currentSession.vaultAddress)) {
        storeIntent(null);
        return;
      }
      setIntent(saved); setCap(saved.cap / 1_000_000); setScenario(saved.scenario);
      if (saved.visibleMs != null) setVisibleMs(saved.visibleMs);
      if (saved.taskId) {
        const result = await api(`/api/order?taskId=${encodeURIComponent(saved.taskId)}`);
        if (mounted) setOrder(result);
      }
    }).catch(() => { if (mounted) setError('Yerel demo kaydına ulaşılamadı.'); });
    return () => { mounted = false; };
  }, [refreshSession]);
  useEffect(() => {
    if (order?.status !== 'delivered' || !intent || intent.visibleMs != null) return;
    const start = Number.isFinite(intent.startedAt) ? intent.startedAt : order.createdAtMs;
    const ms = Number.isFinite(start) ? Math.max(0, Date.now() - start) : order.elapsedMs;
    const current = loadIntent();
    if (current?.requestId !== intent.requestId) return;
    const updated = {...current, visibleMs:ms}; storeIntent(updated); setIntent(updated); setVisibleMs(ms);
  }, [order, intent]);

  const prepare = useCallback(async () => {
    setBusy('prepare'); setError('');
    try { await api('/api/prepare', {}); return await refreshSession(); }
    catch (e) { setError(e.message); throw e; } finally { setBusy(''); }
  }, [refreshSession]);
  const quote = useCallback(async (requirements=REQUIREMENTS) => {
    if (!validRequirements(requirements)) throw new Error('Bu provada yalnızca Almanya, 7 gün ve 5 GB destekleniyor.');
    setBusy('quotes'); setError('');
    try { const data = await api('/api/quotes', {requirements}); setQuotes(data.quotes || []); return data; }
    catch (e) { setError(e.message); throw e; } finally { setBusy(''); }
  }, []);
  const purchase = useCallback(async (override) => {
    if (!session?.ready) throw new Error('Önce test kasasını hazırla.');
    const chosenCap = override?.cap ?? cap * 1_000_000;
    const chosenScenario = override?.scenario ?? scenario;
    if (override?.requestId && !/^[A-Za-z0-9_-]{1,128}$/.test(override.requestId)) throw new Error('Geçerli bir istek kimliği gerekli.');
    if (![8_000_000, 9_000_000, 10_000_000].includes(chosenCap) || !SCENARIOS.includes(chosenScenario)) throw new Error('Geçerli bir bütçe ve senaryo seç.');
    if (override?.requirements && !validRequirements(override.requirements)) throw new Error('Bu provada yalnızca Almanya, 7 gün ve 5 GB destekleniyor.');
    // Web Locks serializes the read/create/send sequence across tabs in the same origin.
    if (!navigator.locks?.request) throw new Error('Bu tarayıcı güvenli görev kilidini desteklemiyor.');
    return navigator.locks.request('oldubitti-purchase-intent', async () => {
      let current = loadIntent();
      if (current && (current.cap !== chosenCap || current.scenario !== chosenScenario || (override?.requestId && current.requestId !== override.requestId))) throw new Error('Mevcut isteğin ayarları değiştirilemez. Yeni görev başlatın.');
      if (!current) { current = {vaultAddress:session.vaultAddress,requestId:override?.requestId || crypto.randomUUID(), requirements:REQUIREMENTS, cap:chosenCap, scenario:chosenScenario, startedAt:Date.now()}; storeIntent(current); setIntent(current); }
      setCap(chosenCap / 1_000_000); setScenario(chosenScenario);
      setBusy('purchase'); setError('');
      try {
        const data = current.taskId ? await api('/api/resume', {taskId:current.taskId}) : await api('/api/purchase', {requestId:current.requestId, requirements:current.requirements, cap:current.cap, scenario:current.scenario});
        current = {...current,taskId:data.taskId}; storeIntent(current); setIntent(current); setOrder(data); await refreshSession(); return data;
      } catch (e) { setError(`${e.message} Aynı istek kimliği korunuyor; güvenle tekrar kontrol edebilirsin.`); throw e; }
      finally { setBusy(''); }
    });
  }, [cap, scenario, session, refreshSession]);
  const getOrder = useCallback(async (taskId) => {
    if (typeof taskId !== 'string' || !/^0x[0-9a-fA-F]{64}$/.test(taskId)) throw new Error('Geçerli bir görev kimliği gerekli.');
    const data = await api(`/api/order?taskId=${encodeURIComponent(taskId)}`);
    if (taskId === (loadIntent() || intent)?.taskId) setOrder(data);
    return data;
  }, [intent]);
  const newTask = async () => {
    if (intent && !terminal.has(order?.status)) return;
    if (!navigator.locks?.request) { setError('Bu tarayıcı güvenli görev kilidini desteklemiyor.'); return; }
    await navigator.locks.request('oldubitti-purchase-intent', async () => {
      const current = loadIntent();
      if (current?.requestId !== intent?.requestId) { setError('Başka bir sekmede farklı bir görev açık. O görevi tamamlayın.'); return; }
      storeIntent(null); setIntent(null); setOrder(null); setVisibleMs(null); setQuotes([]); setError('');
    });
  };

  useEffect(() => {
    const registry = document.modelContext || navigator.modelContext;
    if (typeof registry?.registerTool !== 'function') return;
    const lifecycle = new AbortController();
    const register = (tool) => { try { Promise.resolve(registry.registerTool(tool, {signal:lifecycle.signal})).catch(() => {}); } catch {} };
    const requirementsSchema = {type:'object', properties:{country:{type:'string'},days:{type:'integer'},dataGB:{type:'integer'}}, required:['country','days','dataGB'], additionalProperties:false};
    register({name:'get_quotes', title:'eSIM tekliflerini karşılaştır', description:'Almanya için 7 gün ve 5 GB test eSIM tekliflerini alır.', inputSchema:{type:'object',properties:{requirements:requirementsSchema},required:['requirements'],additionalProperties:false}, annotations:{readOnlyHint:true}, execute:({requirements}) => quote(requirements)});
    register({name:'fulfill_purchase', title:'Test eSIM satın al', description:'Yerel test kasasından satın alma başlatır veya aynı istek kimliğini sürdürür. İşlem ödeme yapabilir.', inputSchema:{type:'object',properties:{requirements:requirementsSchema,requestId:{type:'string',minLength:1,maxLength:128},cap:{type:'integer',enum:[8000000,9000000,10000000],description:'Mikro test USDC cinsinden bütçe'},scenario:{type:'string',enum:SCENARIOS}},required:['requirements','requestId','cap'],additionalProperties:false}, annotations:{readOnlyHint:false,consequentialHint:true}, async execute(input) {
      if (!input || !validRequirements(input.requirements) || typeof input.requestId !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(input.requestId) || ![8000000,9000000,10000000].includes(input.cap) || (input.scenario && !SCENARIOS.includes(input.scenario))) throw new Error('Geçerli istek, seyahat ve bütçe bilgileri gerekli.');
      return purchase({requirements:input.requirements,requestId:input.requestId,cap:input.cap,scenario:input.scenario || 'normal'});
    }});
    register({name:'get_order', title:'Sipariş durumunu getir', description:'Bu oturumdaki görevin durumunu ve varsa test teslimatını getirir.', inputSchema:{type:'object',properties:{taskId:{type:'string'}},required:['taskId'],additionalProperties:false}, annotations:{readOnlyHint:true}, execute:({taskId}) => getOrder(taskId)});
    return () => lifecycle.abort();
  }, [quote,purchase,getOrder]);

  const active = !!intent, locked = active && !terminal.has(order?.status), selected = order?.attempts?.findLast?.(x => x.status === 'accepted');
  const currentQuotes = order?.quotes?.map(x => x.quote) || quotes;
  const orderTotal = order?.receipt && Number.isFinite(order.receipt.sellerNet) && Number.isFinite(order.receipt.platformFee) ? order.receipt.sellerNet + order.receipt.platformFee : null;
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/"><span className="brandmark"><i></i><i></i><i></i><i></i></span><span>oldubitti<span className="branddot">.</span></span></a><div className="header-right"><span className="demo-pill"><span/> YEREL TEST PROVASI</span><span className="header-divider"/><span className="header-note">Seyahat kasan</span></div></header>
    <section className="intro"><div><h1>Seyahatin için<br/><em>eSIM seç.</em></h1><p>Bütçen içindeki en hızlı Almanya paketini iki test satıcısından al.</p></div></section>
    <div className="workspace"><section className="left-col"><div className="section-head"><div><h2>Seyahat planın</h2></div></div>
      <div className="trip-card"><div className="trip-top"><div className="flag" aria-label="Almanya bayrağı"><span/><span/><span/></div><div><span className="country-label">VARIŞ NOKTASI</span><h3>Almanya</h3><p>Avrupa <span>·</span> Mobil veri</p></div><div className="trip-icon"><Glyph name="globe" size={23}/></div></div><div className="trip-stats"><div><small>VERİ</small><strong>5 GB <span>minimum</span></strong></div><div><small>SÜRE</small><strong>7 gün</strong></div><div><small>ÖNCELİK</small><strong>En hızlı</strong></div></div></div>
      <div className="setting"><div><h3>Bütçe sınırı</h3><p>Bu görev için harcanabilecek en yüksek tutar.</p></div><div className="amount-options" role="group" aria-label="Bütçe sınırı">{[8,9,10].map(n=><button key={n} className={cap===n?'selected':''} disabled={active} onClick={()=>setCap(n)}>{n} <span>USDC</span></button>)}</div></div>
      <div className="setting compact"><div><h3>Prova senaryosu</h3><p>İki bağımsız test satıcısının davranışı.</p></div><select aria-label="Prova senaryosu" value={scenario} disabled={active} onChange={e=>setScenario(e.target.value)}><option value="normal">Normal akış</option><option value="reject">A reddeder</option><option value="lost-accept">A yanıtı kaybolur</option><option value="unresolved">A durumu belirsiz</option><option value="lost-delivery">Teslimat yanıtı kaybolur</option></select></div>
      <button className="quote-link" disabled={!!busy || active} onClick={()=>quote().catch(()=>{})}>{busy==='quotes'?'Teklifler alınıyor…':'Teklifleri karşılaştır'}</button>
      <div className="safety-note"><span className="safety-icon"><Glyph name="shield" size={20}/></span><p>Bütçe tek bir görev için ayrılır. Satıcı yanıtı belirsizse ikinci sipariş açılmaz.</p></div>
      {error && <div role="alert" className="error">{error}</div>}
      {!session?.ready ? <button className="primary" disabled={!session || !!busy} onClick={()=>prepare().catch(()=>{})}>{busy==='prepare'?'Hazırlanıyor…':'20 test USDC ile kasayı hazırla'}</button> : <button className="primary" disabled={!!busy || (active && terminal.has(order?.status))} onClick={()=>purchase().catch(e=>setError(e.message))}>{busy==='purchase'?'İşlem kontrol ediliyor…':active?'Aynı görevi kontrol et':`${cap} test USDC sınırıyla onayla`}</button>}
      <div className="action-foot"><span><Glyph name="shield" size={15}/> Yerel test fonları kullanılır</span>{active && <button className="text-button" onClick={newTask} disabled={locked}>Yeni görev başlat</button>}</div>
    </section>
    <aside className="right-col"><div className="receipt-head"><div><h2>Görev kasası</h2></div><span className="wallet-icon"><Glyph name="wallet" size={20}/></span></div><div className="balance-card"><div className="balance-top"><span>Kullanılabilir bakiye</span><span className="balance-chip">TEST USDC</span></div><div className="balance-amount">{session?.ready ? money(session.free) : '—'} <small>USDC</small></div><div className="balance-bottom"><span>Ayrılan bütçe</span><strong>{session?.ready ? money(session.reserved) : '—'} USDC</strong></div></div>
      <div className="receipt-section"><div className="receipt-title"><h3>Görev özeti</h3>{order && <span className="status">{statusText[order.status] || order.status}</span>}</div><div className="line"><span>Paket</span><strong>Almanya · 5 GB · 7 gün</strong></div><div className="line"><span>Seçilen satıcı</span><strong>{selected ? `Satıcı ${selected.sellerId}` : '—'}</strong></div><div className="line"><span>Satıcıya</span><strong>{typeof order?.receipt?.sellerNet === 'number' ? `${money(order.receipt.sellerNet)} USDC` : '—'}</strong></div><div className="line"><span>Platform payı</span><strong>{typeof order?.receipt?.platformFee === 'number' ? `${money(order.receipt.platformFee)} USDC` : '—'}</strong></div><div className="line"><span>Serbest bırakılan</span><strong>{typeof order?.receipt?.released === 'number' ? `${money(order.receipt.released)} USDC` : '—'}</strong></div><div className="line total"><span>Toplam ödeme</span><strong>{orderTotal === null ? '—' : `${money(orderTotal)} USDC`}</strong></div></div>
      {currentQuotes.length > 0 && <div className="receipt-section"><div className="receipt-title"><h3>Satıcı teklifleri</h3><span className="subtle">Hız öncelikli</span></div>{currentQuotes.map((q,i)=><div className="line" key={q.sellerId || i}><span>Satıcı {q.sellerId}</span><strong>{q.unavailable || !Number.isFinite(q.sellerNet) || !Number.isFinite(q.platformFee) ? 'Ulaşılamıyor' : <>{money(q.sellerNet + q.platformFee)} USDC <span className="subtle">· {q.etaSeconds} sn</span></>}</strong></div>)}</div>}
      {order?.delivery?.code && <div className="delivery"><div className="delivery-icon"><Glyph name="sim" size={22}/></div><div><span>TEST eSIM KODUN</span><strong>{order.delivery.code}</strong><small>Bu kod yerel prova içindir.</small></div></div>}
      {order?.receipt?.txHash && <div className="transaction"><span>YEREL İŞLEM KİMLİĞİ</span><code>{order.receipt.txHash}</code></div>}
      {session?.stores?.length > 0 && <div className="stores"><span>SATICI PANELLERİ</span>{session.stores.map(store=><a key={store.id} href={store.url} target="_blank" rel="noreferrer">Satıcı {store.id}</a>)}</div>}
      <div className="receipt-section history"><div className="receipt-title"><h3>Görev akışı</h3>{visibleMs != null && <span className="subtle"><Glyph name="clock" size={14}/> {(visibleMs/1000).toLocaleString('tr-TR',{maximumFractionDigits:2})} sn</span>}</div>{order?.timeline?.length ? <ol>{order.timeline.map((item,i)=><li key={`${item.type}-${i}`}><span className="history-dot"/><div><strong>{labels[item.type] || item.type}</strong><small>{new Date(item.at).toLocaleTimeString('tr-TR')} {item.sellerId ? `· Satıcı ${item.sellerId}` : ''}</small></div></li>)}</ol> : <div className="empty-history"><span><Glyph name="clock" size={18}/></span><p>Görev başladığında adımların burada görünecek.</p></div>}</div>
      {order?.taskId && <div className="task-id">GÖREV KİMLİĞİ <span>{order.taskId.slice(0,12)}…{order.taskId.slice(-6)}</span></div>}
    </aside></div><footer><span>oldubitti<span className="branddot">.</span> </span><span>Bu arayüz yerel bir test provasıdır.</span></footer>
  </main>;
}
