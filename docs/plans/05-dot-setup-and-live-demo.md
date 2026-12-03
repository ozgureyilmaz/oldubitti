# 05 · Dot setup, stage prompts and jury controls

**Goal.** Let the presenter use a real personal agent to complete a task and let a judge independently try the same purchase engine. Inputs are three public URLs, a capped Fuji-only demo session, test funds, and verified seller and platform identities.

## Configure and rehearse

1. Open Oldubitti in the presenter's ChatGPT desktop built-in browser. Inspect Available site tools and invoke a read-only quote tool first. Confirm availability on the actual account. The browser may request permission for a purchase even when the spending vault is already authorized. Record time spent on user confirmation. [OpenAI site tools and confirmation behavior](https://help.openai.com/en/articles/20001423-using-site-tools-in-the-chatgpt-desktop-app)
2. Expose three tools on Oldubitti's page: `get_quotes(requirements)`, `fulfill_purchase(requirements, requestId)` and `get_order(taskId)`. Scope them to the active buyer session. The agent receives a receipt, status, and private demo delivery link. Keep signing keys in the authorized backend.
3. Configure the buyer's demo vault with 20 test USDC, approved A/B merchants, a 10 USDC per-task ceiling and a short-lived grant covering the rehearsal. Show remaining funds. Reset between scenarios with a new isolated test session or fresh allowance and balance; retain old receipts.
4. Open A and B dashboards in adjacent tabs so the audience can see the competing quotes and seller proceeds. A presenter control changes only the current run. A judge without Dot uses an accessible form that exercises the same engine, with isolated sessions and a capped demo treasury.
5. Verify the fallback in advance. If site tools are unavailable, try the normal page with Dot's browser interaction. If a judge uses the form unaided, label it as the browser flow. Do not represent a recorded or browser-only run as a live Dot tool call.

## Presenter preflight

Use Avalanche Fuji only (43113), the canonical Fuji test USDC, test AVAX for gas, and two mock eSIM stores. Configure the demo to reject any other network, token or seller. Use non-activating demo codes and isolated test inventory. Complete wallet funding, grant signatures, sign-in, site access and tool discovery before starting the stage timer.

Load this context into the signed-in Dot session before rehearsal, substituting the three deployed public URLs and the verified public vault address:

> Oldubitti demo oturumundasın. Alıcı sayfası [URL], iki test mağazası [A URL] ve [B URL], kasa [açık adres]. Fuji 43113 üzerinde yalnız test USDC kullan. Görev başı üst sınır 10, toplam yetki 20 test USDC; ekranın gösterdiği kalan bakiyeyi esas al. Yalnız kayıtlı A/B tekliflerini değerlendir. Satın alma isteği geldiğinde fulfill_purchase çağır, görevi takip et ve teslim koduyla makbuzu göster. Aynı istek tekrarlandığında mevcut görevi sorgula. Uygun teklif yoksa harcama yapma.

**Stage acceptance:** After setup, one buyer instruction must lead to a delivered test code and a verified Fuji receipt without another presenter action. Record any platform confirmation as an intervention, even for testnet. Honor platform permission prompts. Try Dot first. If its supported workflow cannot meet this acceptance test, rehearse Grokbot on the same deployed buyer page or a supported tool connection, with identical limits and backend. Verify discovery, a read-only quote and then a complete one-instruction purchase on the actual account; Grokbot compatibility is unverified. If neither agent passes, report the measured path and use the browser or a clearly labeled recorded rehearsal. Only claim a hands-free live run for a path that passed.

## Turkish stage prompts

Use the [purchase sequence](02-oldubitti-purchase-engine.md#successful-purchase) to follow the money on screen and the [seller recovery sequence](02-oldubitti-purchase-engine.md#seller-recovery) to rehearse both failure controls.

| Prompt or intervention | Visible result |
| --- | --- |
| “Dot, Almanya’da yedi gün kullanabileceğim en az 5 GB internet al. Tüm ücretler dahil 10 test USDC’yi geçme. Uygun seçeneklerden en hızlısını seç.” | A wins, one code arrives, 9.50 is debited. |
| In a new trial: “Aynı şartlarla bu kez bütçem 9 test USDC.” | B wins, 8.50 is debited. |
| Start a fresh 10 USDC trial with A set to reject before acceptance. | A rejects and B fulfills. One seller receives funds. |
| Start a fresh trial with A set to drop its reply after reservation. | The agent recovers A's order. Both dashboards show why B never fulfilled it. |
| “Az önceki siparişin kodunu tekrar göster.” | The same code appears with the same receipt; balance is unchanged. |

## Acceptance and handoff

Capture one agent-to-Fuji transaction and one browser trial in an unauthenticated browser using an isolated demo session. Record elapsed time from user request to usable test code, including any confirmation, and separately record the funding and settlement times. Keep the easiest-to-follow failure in the video. Offer the other failures and budget controls during live judging.
