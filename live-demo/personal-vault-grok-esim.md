# personal vault purchase receipt

On 4 December 2026, Grok Bot requested one simulated Germany eSIM with 5 GB for seven days. The owner had already funded a personal vault on Avalanche Fuji C-Chain (43113) and authorized the two demo sellers. The purchase request capped the total at 10 test USDC and asked for the fastest eligible delivery. Grok Bot displayed the test code in its conversation approximately **47 seconds** after the instruction. [Personal vault funding](personal-vault-funding.md)

## offers and payment

| Signed test offer | Delivery estimate | Seller | Platform | Total |
| --- | ---: | ---: | ---: | ---: |
| Hızlı Hat · selected | 3 s | 9.00 | 0.50 | 9.50 test USDC |
| Ekonomik Hat | 8 s | 8.00 | 0.50 | 8.50 test USDC |

Grok Bot initiated the request. The one-order signer on the owner's Mac compared the signed offers, reserved 10 test USDC and settled with Hızlı Hat. The settlement receipt contains one `TaskSettled` event and two Fuji USDC `Transfer` events from the personal vault. Hızlı Hat received **9.00** and the platform received **0.50**. Both recipients' token balances increased by those amounts between blocks 62085646 and 62085647. Settlement released the unused 0.50 of the reservation. The vault finished with **10.50 available, zero reserved**. [Settlement receipt](https://testnet.snowtrace.io/tx/0xab9f0bd9618a4909ac9aeae616b2d6bfc82e8d9a399447640206020e91ee90f5)

## timing

| Event | Istanbul time (UTC+3) | Evidence |
| --- | --- | --- |
| Purchase instruction sent | 15:43:06 | Grok Bot conversation. The sending client recorded the Enter action at 15:43:06.780. |
| Authenticated order request received | 15:43:31.206 | One-order receiver on the Mac |
| Reservation included on Fuji | 15:43:34 | Block 62085639 |
| Settlement included on Fuji | 15:43:43 | Block 62085647 |
| Merchant delivery code received by the signer | 15:43:47.878 | Local delivery record for the same task and settlement |
| Grok Bot message containing the complete code | 15:43:53 | Grok Bot conversation |

The **approximately 47 s** measurement uses the two conversation timestamps, which have one-second resolution. The first screen frame containing the code was not independently timestamped. The **16.672 s** interval runs from receipt of the authenticated order to receipt of the merchant's code on the Mac. Wallet setup and gas funding occurred before the purchase instruction. These timings describe one testnet run.

## fuji receipts

The Fuji vault event history for this task contains one reservation and one settlement through block 62085964.

| Operation | Block | Transaction |
| --- | ---: | --- |
| Owner granted 10 test USDC per task and 20 total | 62085469 | [0x9bda4769b97d3ef69fc1340bcd25a5878280bb0fc3c6b0011c2df92a6ed091d1](https://testnet.snowtrace.io/tx/0x9bda4769b97d3ef69fc1340bcd25a5878280bb0fc3c6b0011c2df92a6ed091d1) |
| Owner sent the signer 0.000001 test AVAX for gas | 62085567 | [0xbe604a22509147b8b6bbccea58ace5baf97e7a57585cec58f51158a5bd39e73b](https://testnet.snowtrace.io/tx/0xbe604a22509147b8b6bbccea58ace5baf97e7a57585cec58f51158a5bd39e73b) |
| Signer reserved the task budget | 62085639 | [0x4c31ff949708994eb23884e75649b4ba9bf611c3819e173b70d8d7239d6635b6](https://testnet.snowtrace.io/tx/0x4c31ff949708994eb23884e75649b4ba9bf611c3819e173b70d8d7239d6635b6) |
| Signer settled the purchase | 62085647 | [0xab9f0bd9618a4909ac9aeae616b2d6bfc82e8d9a399447640206020e91ee90f5](https://testnet.snowtrace.io/tx/0xab9f0bd9618a4909ac9aeae616b2d6bfc82e8d9a399447640206020e91ee90f5) |

| Identifier | Value |
| --- | --- |
| Personal vault | `0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21` |
| Fuji signer | `0xC61D0e723bEF61B6F0C8F11e2a573F491Ea466b1` |
| Hızlı Hat payout | `0xEC75cc913ADa6F0693a59AE226d9558e495f2F8A` |
| Platform payout | `0xb79B18be289A8B511Dc00b2eCd07BFB128CEE052` |
| Task ID | `0x4eb0d8dc1ec81cece8722e8c705f8cb1a96f50b3e1655633680d547b8ddf7593` |
| SHA-256 of the delivered code (UTF-8) | `b740a3f37e5aacbd1842c0dce0cbf668755edb097a40e923dd66f4cd2c4499b9` |
