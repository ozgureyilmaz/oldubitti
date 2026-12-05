"use client";

import { useEffect, useRef, useState } from "react";
import { encodeFunctionData, formatUnits, keccak256, numberToHex } from "viem";
import { acknowledgePersonalFunding, fundPersonalVault } from "./fund.mjs";
import {
  address, client, DEMO_VAULT, deploymentData, EXPLORER, FUJI_HEX, FUJI_ID,
  parseUsdc, PLATFORM, readPersonalVault, releaseInfo, requireWallet, same,
  SELLERS, switchToFuji, txHashPattern, USDC, vaultAbi, verifyReceipt, walletContext,
} from "./vault.mjs";

const key = (owner,field) => `oldubitti.spending.v1.43113.${owner.toLowerCase()}.${field}`;
// Matches the per-owner, per-vault intent persisted by fund.mjs.
const fundingKey = (owner,vault) => `oldubitti:fuji-fund:${owner.toLowerCase()}:${vault.toLowerCase()}`;
const usdc = value => `${formatUnits(value,6)} test USDC`;
const date = seconds => new Date(Number(seconds)*1000).toLocaleString();
const friendly = error => Number(error?.code)===4001
  ? "wallet request declined."
  : error?.shortMessage || error?.message || "the request could not be completed.";
const currentWallet = async provider => {
  const value = await walletContext(provider);
  return {...value,provider};
};
const defaultGrant = {agent:"",perTask:"10",total:"20",hours:"24",sellers:["A","B"]};

export default function Spending() {
  const [wallets,setWallets]=useState([]);
  const [wallet,setWallet]=useState(null);
  const [vault,setVault]=useState(null);
  const [candidate,setCandidate]=useState("");
  const [pending,setPending]=useState(null);
  const [recoveryHash,setRecoveryHash]=useState("");
  const [funding,setFunding]=useState(null);
  const [fundAmount,setFundAmount]=useState("20");
  const [withdrawAmount,setWithdrawAmount]=useState("");
  const [task,setTask]=useState("");
  const [release,setRelease]=useState(null);
  const [grant,setGrant]=useState(defaultGrant);
  const [busy,setBusy]=useState("");
  const [notice,setNotice]=useState(null);
  const [receipt,setReceipt]=useState("");
  const live=useRef(null);
  const inFlight=useRef(false);
  const provider=wallet?.provider;
  const owner=wallet?.owner;
  const chain=wallet?.chain;
  const ready=!!owner && chain===FUJI_ID;

  useEffect(() => {
    const entries=[];
    let disposed=false;
    function add(detail) {
      if (typeof detail?.provider?.request!=="function" || entries.some(item=>item.provider===detail.provider)) return;
      entries.push({provider:detail.provider,name:detail.info?.name || "browser wallet"});
      setWallets([...entries]);
    }
    const announce=event=>add(event.detail);
    window.addEventListener("eip6963:announceProvider",announce);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const fallback=window.setTimeout(()=>{
      for (const item of window.ethereum?.providers ?? [window.ethereum]) add({provider:item});
      const saved=localStorage.getItem("oldubitti.spending.wallet");
      const previous=entries.find(item=>item.name===saved);
      if (previous) currentWallet(previous.provider).then(value=>{
        if (!disposed && value.owner && !live.current?.provider && !inFlight.current) setWallet(value);
      }).catch(()=>{});
    },300);
    return () => {
      disposed=true;
      clearTimeout(fallback);
      window.removeEventListener("eip6963:announceProvider",announce);
    };
  },[]);

  useEffect(()=>{
    if (!provider) return;
    let mounted=true;
    const update=()=>currentWallet(provider).then(value=>{
      if (mounted) setWallet(value);
    }).catch(()=>{ if(mounted) setWallet(null); });
    provider.on?.("accountsChanged",update);
    provider.on?.("chainChanged",update);
    provider.on?.("disconnect",update);
    return ()=>{
      mounted=false;
      provider.removeListener?.("accountsChanged",update);
      provider.removeListener?.("chainChanged",update);
      provider.removeListener?.("disconnect",update);
    };
  },[provider]);

  useEffect(()=>{
    let latest=true;
    live.current={owner,provider,chain};
    setVault(null);
    setPending(null);
    setFunding(null);
    setRelease(null);
    setReceipt("");
    setCandidate("");
    setRecoveryHash("");
    setFundAmount("20");
    setWithdrawAmount("");
    setTask("");
    setGrant(defaultGrant);
    setNotice(null);
    if (ready) {
      try {
        const saved=localStorage.getItem(key(owner,"vault"));
        const record=JSON.parse(localStorage.getItem(key(owner,"pending")) || "null");
        setPending(record);
        const last=localStorage.getItem(key(owner,"receipt"));
        if (txHashPattern.test(last ?? "")) setReceipt(last);

        if (saved) {
          setCandidate(saved);
          readPersonalVault(saved,owner).then(value=>{
            if(latest && !inFlight.current) { setVault(value); restoreFunding(owner,value.address); }
          }).catch(error=>{
            if(latest && !inFlight.current) setNotice({text:friendly(error),error:true});
          });
        }
      } catch (error) { setNotice({text:friendly(error),error:true}); }
    }
    return ()=>{latest=false;};
  },[owner,provider,chain,ready]);

  function isCurrent(account) {
    return same(live.current?.owner,account) && live.current?.chain===FUJI_ID && live.current?.provider===provider;
  }

  async function run(label,operation) {
    if (inFlight.current) return;
    inFlight.current=true;
    setBusy(label);
    setNotice(null);
    try { await operation(); }
    catch(error) { setNotice({text:friendly(error),error:true}); }
    finally { inFlight.current=false;setBusy(""); }
  }

  async function connect(entry) {
    await entry.provider.request({method:"eth_requestAccounts"});
    const value=await currentWallet(entry.provider);
    if (!value.owner) throw Error("select a wallet account.");
    localStorage.setItem("oldubitti.spending.wallet",entry.name);
    setWallet(value);
  }

  function savePending(account,value) {
    if (value) localStorage.setItem(key(account,"pending"),JSON.stringify(value));
    else localStorage.removeItem(key(account,"pending"));
    if (isCurrent(account)) setPending(value);
  }

  function saveReceipt(account,hash) {
    localStorage.setItem(key(account,"receipt"),hash);
    if (isCurrent(account)) setReceipt(hash);
  }

  function restoreFunding(account,vaultAddress) {
    const saved=JSON.parse(localStorage.getItem(fundingKey(account,vaultAddress)) || "null");
    setFunding(saved);
    if (saved?.amount) setFundAmount(formatUnits(BigInt(saved.amount),6));
  }

  async function storeVault(vaultAddress,account) {
    const verified=await readPersonalVault(vaultAddress,account);
    localStorage.setItem(key(account,"vault"),verified.address);
    if (isCurrent(account)) {
      setVault(verified);
      setCandidate(verified.address);
      restoreFunding(account,verified.address);
      setRelease(null);
    }
    return verified;
  }

  async function reconcile(record,hash) {
    const result=await verifyReceipt(record,hash);
    if (result.status!=="success") {
      savePending(record.owner,null);
      throw Error("the transaction reverted on fuji. review the wallet receipt before trying again.");
    }
    const vaultAddress=record.to ?? result.contractAddress;
    if (!vaultAddress) throw Error("fuji did not return the new vault address.");
    await storeVault(vaultAddress,record.owner);
    saveReceipt(record.owner,hash);
    savePending(record.owner,null);
    if (isCurrent(record.owner)) {
      setNotice({text:record.to ? "transaction confirmed on fuji." : "personal vault created and verified."});
    }
  }

  // Persist calldata identity before opening the wallet. After a reload or lost
  // provider response, a verified matching receipt resolves the pending request.
  async function transact(action,{to,data}) {
    if (!navigator.locks?.request) throw Error("this browser does not support wallet locking across tabs.");
    await navigator.locks.request(key(owner,"wallet-lock"),async ()=>{
      if (localStorage.getItem(key(owner,"pending"))) throw Error("check the earlier wallet transaction before opening another.");
      await requireWallet(provider,owner);
      if (await client.getChainId()!==FUJI_ID) throw Error("the configured rpc did not return avalanche fuji.");
      if (to) await readPersonalVault(to,owner);
      const tx={account:owner,to,data,value:0n};
      await client.call(tx);
      const [gas,nonce]=await Promise.all([
        client.estimateGas(tx),client.getTransactionCount({address:owner,blockTag:"pending"})
      ]);
      await requireWallet(provider,owner);
      const record={owner,to:to ?? null,digest:keccak256(data),nonce,action,hash:null};
      savePending(owner,record);
      let hash;
      try {
        hash=await provider.request({method:"eth_sendTransaction",params:[{
          from:owner,...(to ? {to} : {}),data,value:"0x0",chainId:FUJI_HEX,
          nonce:numberToHex(nonce),gas:numberToHex(gas*120n/100n)
        }]});
      } catch(error) {
        if (Number(error?.code)===4001) savePending(owner,null);
        throw error;
      }
      if (!txHashPattern.test(hash ?? "")) throw Error("wallet response is unknown. check wallet activity and enter the transaction hash.");
      const submitted={...record,hash};
      savePending(owner,submitted);
      if (isCurrent(owner)) setNotice({text:"transaction sent. waiting for fuji confirmation."});
      try {
        await client.waitForTransactionReceipt({hash,checkReplacement:false,timeout:20000});
      } catch {
        if (isCurrent(owner)) setNotice({text:"fuji confirmation is pending. check the same transaction below."});
        return;
      }
      await reconcile(submitted,hash);
    });
  }

  function write(action,functionName,args=[]) {
    return transact(action,{to:vault.address,data:encodeFunctionData({abi:vaultAbi,functionName,args})});
  }

  async function checkTransaction(record,hash) {
    if (!navigator.locks?.request) throw Error("this browser does not support wallet locking across tabs.");
    await navigator.locks.request(key(owner,"wallet-lock"),async ()=>{
      const current=JSON.parse(localStorage.getItem(key(owner,"pending")) || "null");
      if (!current || current.nonce!==record.nonce || current.digest!==record.digest) {
        setPending(current);
        throw Error("the pending request changed in another tab. check the current wallet activity.");
      }
      await reconcile(current,hash || current.hash);
    });
  }

  async function resetDismissed() {
    if (!navigator.locks?.request) throw Error("this browser does not support wallet locking across tabs.");
    await navigator.locks.request(key(owner,"wallet-lock"),async ()=>{
      const current=JSON.parse(localStorage.getItem(key(owner,"pending")) || "null");
      if (!current || current.hash) throw Error("check the recorded transaction instead.");
      await requireWallet(provider,owner);
      const nonce=await client.getTransactionCount({address:owner,blockTag:"pending"});
      if(nonce!==current.nonce) throw Error("wallet activity has changed. enter the transaction hash shown in your wallet.");
      savePending(owner,null);
      setNotice({text:"dismissed wallet request cleared."});
    });
  }

  async function topUp() {
    if (!navigator.locks?.request) throw Error("this browser does not support wallet locking across tabs.");
    await navigator.locks.request(key(owner,"wallet-lock"),async ()=>{
      if (localStorage.getItem(key(owner,"pending"))) throw Error("check the pending wallet transaction first.");
      await requireWallet(provider,owner);
      await readPersonalVault(vault.address,owner);
      const saved=JSON.parse(localStorage.getItem(fundingKey(owner,vault.address)) || "null");
      const amount=saved ? BigInt(saved.amount) : parseUsdc(fundAmount);
      try {
        const result=await fundPersonalVault({provider,owner,vault:vault.address,amount,onStatus:update=>{
          if (isCurrent(owner) && typeof update==="string") setNotice({text:update});
        }});
        if (txHashPattern.test(result?.transaction ?? "") && result?.status!=="pending" && !result?.pending) {
          saveReceipt(owner,result.transaction);
          await storeVault(vault.address,owner);
          if (isCurrent(owner)) {
            acknowledgePersonalFunding({owner,vault:vault.address,transaction:result.transaction});
            setNotice({text:"x402 funding confirmed on fuji."});
          }
        } else if (isCurrent(owner)) {
          setNotice({text:result?.message || "funding is pending. check the same request again."});
        }
      } finally {
        if (isCurrent(owner)) restoreFunding(owner,vault.address);
      }
    });
  }

  async function createGrant(event) {
    event.preventDefault();
    await run("grant",async ()=>{
      const agent=address(grant.agent,"agent address");
      const cap=parseUsdc(grant.perTask);
      const total=parseUsdc(grant.total);
      const hours=Number(grant.hours);
      if (cap>total) throw Error("the per-task limit must be at most the total limit.");
      if (!Number.isSafeInteger(hours) || hours<1 || hours>720) throw Error("enter a whole number from 1 to 720 hours.");
      const allowed=SELLERS.filter(seller=>grant.sellers.includes(seller.id));
      if (!allowed.length) throw Error("choose at least one seller.");
      const [code,block]=await Promise.all([client.getCode({address:agent}),client.getBlock()]);
      if (code && code!=="0x") throw Error("use an agent wallet address without contract code.");
      await write("grant","createGrant",[
        agent,cap,total,block.timestamp+BigInt(hours)*3600n,
        allowed.map(seller=>seller.signer),allowed.map(seller=>seller.payout)
      ]);
    });
  }

  const disabled=!!busy || !!pending;
  const activeGrant=vault?.grant;
  const currentFunding=!!funding;
  const updateGrant=(field,value)=>setGrant(previous=>({...previous,[field]:value}));
  return <>
    <section className="guide-step spending-step" aria-labelledby="wallet-title">
      <h2 id="wallet-title">{owner ? "connected wallet" : "connect your wallet"}</h2>
      {owner && <p className="wallet-value"><code>{owner}</code></p>}
      <div className="spending-actions">
        {wallets.length===0 && <div className="wallet-fallback">
          <p>Open this page in a browser with an Ethereum wallet, such as MetaMask, to set up spending. You can still compare demo offers here.</p>
          <a className="connect-action" href="/try">Compare offers without a wallet →</a>
        </div>}
        {wallets.filter(entry=>!owner || entry.provider!==provider).map((entry,index)=>
          <button className={!owner ? "spending-primary" : undefined} key={index} type="button" disabled={!!busy} onClick={()=>run("connect",()=>connect(entry))}>Connect {entry.name}</button>
        )}
        {owner && chain!==FUJI_ID && <button type="button" disabled={!!busy} onClick={()=>run("network",async ()=>{
          await switchToFuji(provider);
          setWallet(await currentWallet(provider));
        })}>Switch to Avalanche Fuji</button>}
        {ready && <span className="spending-muted">Avalanche Fuji · 43113</span>}
      </div>
    </section>

    <div className="spending-status" aria-live="polite">
      {busy && !notice && <p>checking {busy}…</p>}
      {notice && <p className={notice.error ? "error" : ""}>{notice.text}</p>}
      {receipt && <a href={`${EXPLORER}/tx/${receipt}`} target="_blank" rel="noreferrer">view Fuji receipt ↗</a>}
    </div>

    {ready && <>
      <section className="guide-step spending-step" aria-labelledby="vault-title">
        <h2 id="vault-title">personal vault</h2>
        {pending && <div className="spending-pending">
          <p>pending {pending.action}. finish the original wallet request before sending another.</p>
          {pending.hash && <a href={`${EXPLORER}/tx/${pending.hash}`} target="_blank" rel="noreferrer">view pending transaction ↗</a>}
          {pending.hash ? <details>
            <summary>use a replacement transaction hash</summary>
            <label>replacement hash<input value={recoveryHash} onChange={event=>setRecoveryHash(event.target.value)} autoComplete="off" /></label>
          </details> : <label>transaction hash from wallet activity<input value={recoveryHash} onChange={event=>setRecoveryHash(event.target.value)} autoComplete="off" /></label>}
          <div className="spending-actions">
            <button type="button" disabled={!!busy || (!pending.hash && !recoveryHash.trim())} onClick={()=>run("transaction",()=>checkTransaction(pending,recoveryHash.trim()))}>check transaction</button>
            {!pending.hash && <button type="button" disabled={!!busy} onClick={()=>run("wallet request",resetDismissed)}>i dismissed the wallet request</button>}
          </div>
        </div>}
        <div className="spending-actions">
          {!vault && <button className="spending-primary" type="button" disabled={disabled} onClick={()=>run("deployment",()=>transact("deployment",{data:deploymentData(owner)}))}>Create personal vault</button>}
          {vault && <button type="button" disabled={!!busy} onClick={()=>run("vault balance",()=>storeVault(vault.address,owner))}>Refresh balance</button>}
        </div>
        <details className="guide-disclosure">
          <summary>{vault ? "Use a different vault" : "Already have a vault?"}</summary>
          <form onSubmit={event=>{
            event.preventDefault();
            run("vault",async ()=>{await storeVault(candidate,owner);setNotice({text:"Personal vault verified."});});
          }}>
            <label>Existing vault address<input value={candidate} onChange={event=>setCandidate(event.target.value)} placeholder="0x…" autoComplete="off" disabled={disabled} /></label>
            <div className="spending-actions"><button type="submit" disabled={disabled || !candidate.trim()}>Verify vault</button></div>
          </form>
        </details>
        {vault && <>
          <dl className="vault-values">
            <div><dt>vault</dt><dd><a href={`${EXPLORER}/address/${vault.address}`} target="_blank" rel="noreferrer"><code>{vault.address}</code></a></dd></div>
            <div><dt>available</dt><dd>{usdc(vault.free)}</dd></div>
            <div><dt>reserved</dt><dd>{usdc(vault.reserved)}</dd></div>
          </dl>
          <details>
            <summary>verified contract details</summary>
            <dl className="vault-values">
              <div><dt>owner</dt><dd><code>{vault.owner}</code></dd></div>
              <div><dt>token</dt><dd><code>{USDC}</code></dd></div>
              <div><dt>platform</dt><dd><code>{PLATFORM}</code></dd></div>
              <div><dt>runtime code</dt><dd>matches the published vault build</dd></div>
            </dl>
          </details>
        </>}
        <p className="spending-muted">Invited checkout on Try uses the <a href={`${EXPLORER}/address/${DEMO_VAULT}`}>shared demo vault</a>. Your personal vault is for purchases by the agent you approve here.</p>
      </section>

      {vault && <>
        <section className="guide-step spending-step" aria-labelledby="fund-title">
          <h2 id="fund-title">add test USDC</h2>
          <p>Fund this vault from your connected wallet using x402. Review the amount and recipient in your wallet before signing.</p>
          <form onSubmit={event=>{event.preventDefault();run("funding",topUp);}}>
            <label>amount in test USDC<input inputMode="decimal" value={currentFunding ? formatUnits(BigInt(funding.amount),6) : fundAmount} onChange={event=>setFundAmount(event.target.value)} disabled={disabled || !!funding} /></label>
            <div className="spending-actions"><button className="spending-primary" type="submit" disabled={disabled}>{currentFunding ? "Check or retry funding" : "Review funding"}</button></div>
          </form>
        </section>

        <section className="guide-step spending-step" aria-labelledby="grant-title">
          <h2 id="grant-title">set agent spending limits</h2>
          {activeGrant ? <>
            <dl className="vault-values">
              <div><dt>status</dt><dd>{activeGrant.revoked ? "revoked" : activeGrant.active ? "active" : "expired"}</dd></div>
              <div><dt>agent</dt><dd><code>{activeGrant.agent}</code></dd></div>
              <div><dt>per task / total</dt><dd>{usdc(activeGrant.cap)} / {usdc(activeGrant.total)}</dd></div>
              <div><dt>spent / reserved</dt><dd>{usdc(activeGrant.spent)} / {usdc(activeGrant.held)}</dd></div>
              <div><dt>expires</dt><dd>{date(activeGrant.expiry)}</dd></div>
              <div><dt>enabled demo sellers</dt><dd>{SELLERS.filter((seller,index)=>same(seller.payout,activeGrant.payouts[index])).map(seller=>seller.label).join(", ") || "none"}</dd></div>
            </dl>
            {!activeGrant.revoked && <button type="button" disabled={disabled} onClick={()=>run("grant revocation",()=>write("grant revocation","revokeGrant"))}>revoke grant</button>}
          </> : <p>No agent has spending permission yet.</p>}
          <p className="spending-muted">Enter your agent’s wallet address. Set how much it can spend on one order, the total it can spend and when permission expires. The agent wallet needs test AVAX for network fees.</p>
          <form onSubmit={createGrant}>
            <label>agent wallet address<input value={grant.agent} onChange={event=>updateGrant("agent",event.target.value)} placeholder="0x…" autoComplete="off" required disabled={disabled} /></label>
            <div className="spending-grid">
              {[["perTask","per task · test USDC"],["total","total · test USDC"],["hours","valid for · hours"]].map(([id,label])=>
                <label key={id}>{label}<input inputMode={id==="hours" ? "numeric" : "decimal"} value={grant[id]} onChange={event=>updateGrant(id,event.target.value)} required disabled={disabled} /></label>
              )}
            </div>
            <fieldset disabled={disabled}>
              <legend>allowed test sellers</legend>
              {SELLERS.map(seller=><label key={seller.id} className="seller-option">
                <input type="checkbox" checked={grant.sellers.includes(seller.id)} onChange={event=>updateGrant("sellers",event.target.checked ? [...grant.sellers,seller.id] : grant.sellers.filter(id=>id!==seller.id))} />
                <span>{seller.label}<small>signer and payout · <code>{seller.payout}</code></small></span>
              </label>)}
            </fieldset>
            {activeGrant && !activeGrant.revoked && <p className="spending-muted">a new grant revokes the existing one. its remaining reservations can then be released by task id.</p>}
            <div className="spending-actions">
              <button type="button" disabled={disabled || !owner} onClick={()=>updateGrant("agent",owner)}>use connected address</button>
              <button className="spending-primary" type="submit" disabled={disabled}>{activeGrant ? "Review replacement permission" : "Review spending permission"}</button>
            </div>
          </form>
          <p className="spending-muted"><a href="/agents/personal-spending.md">agent integration ↗</a></p>
        </section>

        <section className="guide-step spending-step" aria-labelledby="release-title">
          <h2 id="release-title">release a reservation</h2>
          <p>release an unpaid task after its expiry or after its grant is revoked. the funds return to your available balance.</p>
          <form onSubmit={event=>{
            event.preventDefault();
            run("reservation",async ()=>setRelease(await releaseInfo(vault,task)));
          }}>
            <label>task id<input value={task} onChange={event=>{setTask(event.target.value);setRelease(null);}} placeholder="0x…" autoComplete="off" required disabled={disabled} /></label>
            <div className="spending-actions">
              <button type="submit" disabled={disabled}>check reservation</button>
              {release?.eligible && <button type="button" disabled={disabled} onClick={()=>run("release",()=>write("release","releaseTask",[release.id]))}>review release</button>}
            </div>
          </form>
          {release && <p>{usdc(release.cap)} reserved · {release.eligible ? "eligible to release" : `task deadline ${date(release.expiry)}`}</p>}
        </section>

        <section className="guide-step spending-step" aria-labelledby="withdraw-title">
          <h2 id="withdraw-title">withdraw available funds</h2>
          <p>return available test USDC to the connected owner wallet.</p>
          <form onSubmit={event=>{
            event.preventDefault();
            run("withdrawal",async ()=>{
              const amount=parseUsdc(withdrawAmount);
              if (amount>vault.free) throw Error("the amount exceeds your available balance.");
              await write("withdrawal","withdraw",[owner,amount]);
            });
          }}>
            <label>amount in test USDC<input inputMode="decimal" value={withdrawAmount} onChange={event=>setWithdrawAmount(event.target.value)} required disabled={disabled || !vault.free} /></label>
            <div className="spending-actions">
              <button type="button" disabled={disabled || !vault.free} onClick={()=>setWithdrawAmount(formatUnits(vault.free,6))}>use available balance</button>
              <button type="submit" disabled={disabled || !vault.free}>review withdrawal</button>
            </div>
          </form>
        </section>
      </>}
    </>}
  </>;
}
