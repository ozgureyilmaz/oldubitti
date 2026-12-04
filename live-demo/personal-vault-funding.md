# personal vault funding receipt

On 4 December 2026, the owner created a personal Oldubitti vault and funded it with 20.000000 test USDC through the x402 exact flow on Avalanche Fuji C-Chain (43113).

| Operation | Time (UTC) | Block | Receipt |
| --- | --- | ---: | --- |
| Personal vault creation | 12:18:41 | 62084466 | [0x54dc12b3ce115842c47dcd1ba1356fdb5009955bffb2f3ab4ff7355bae60131c](https://testnet.snowtrace.io/tx/0x54dc12b3ce115842c47dcd1ba1356fdb5009955bffb2f3ab4ff7355bae60131c) |
| x402 funding | 12:19:21 | 62084493 | [0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc](https://testnet.snowtrace.io/tx/0x49cd45cb789feec2418c97726917e9895c01e8a3e5ad92783b504d893f7abbdc) |

| Role | Fuji address |
| --- | --- |
| Vault owner and payment authorizer | `0xb79B18be289A8B511Dc00b2eCd07BFB128CEE052` |
| Personal vault and payment recipient | [0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21](https://testnet.snowtrace.io/address/0x3C6F725670854EA8E7eeCf8172f2Eb3Ae3a93E21) |
| Test USDC (6 decimals) | `0x5425890298aed601595a70AB815c96711a31Bc65` |

Both transaction receipts reported success on the [Fuji RPC](https://api.avax-test.network/ext/bc/C/rpc). The creation receipt identifies the personal vault, and its constructor input and deployed runtime matched the published vault build for this owner, token, platform and chain. The deployed bytecode's Keccak-256 hash was `0x83f383c06e2ca1be11b0288672dc0dba366b5845b728b309d84b80ab700c063d`.

In the funding receipt, the USDC contract emitted `AuthorizationUsed` for the owner and a single `Transfer` of 20,000,000 base units from that owner to the personal vault. The authorization was marked used on-chain. The token balance in the vault rose from 0 at block 62084492 to 20.000000 test USDC at block 62084493. At the funding block the vault reported 20.000000 available, zero reserved and zero agent grants.
