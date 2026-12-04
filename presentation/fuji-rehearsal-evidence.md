# Fuji rehearsal evidence

**4 December 2026 · Avalanche Fuji (43113).** Grok Bot used its authorized browser session to purchase one Germany 5 GB, seven-day mock eSIM from Hızlı Hat. The order reached delivered status. Checkout proceeded without an additional user approval after the invitation was activated.

## Slides 4–5 · Timing and settlement

| Measurement | Observed | Start and end |
| --- | ---: | --- |
| Oldubitti order execution | 11.543 s | Server task creation to recorded test-code delivery |
| Grok Bot conversation | About 68 s | Session-ready message at 09:28:56 to the delivery report at 09:30:04, Istanbul time |

Each value describes one rehearsal. The first appearance of the code in the browser was not independently timestamped. [Full run and task ID](../live-demo/README.md#hosted-fuji-rehearsal--4-december-2026)

## Slide 7 · Where the test USDC went

20.00 test USDC in the vault → 10.00 reserved → 9.50 spent. Hızlı Hat received 9.00 and Oldubitti received 0.50 in the same settlement. The vault retained 10.50 available and zero reserved. Merchant fulfillment was simulated. The 0.50 test USDC demonstrates the platform fee flow. [Settlement receipt](https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1)

## Receipt links

- [Agent gas](https://testnet.snowtrace.io/tx/0xda9ec03ccf2d61063308bfd394e226d4ff189942a7e51430c49b7cd2600f8af3) · 0.02 test AVAX transferred
- [Spending grant](https://testnet.snowtrace.io/tx/0xc8414a13d28cec554792eb18bbe7864ff01868c9c6a43920af0864a84f0dd929) · 10 test USDC per task, 20 total
- [x402 exact funding](https://testnet.snowtrace.io/tx/0xa2c5182bb8d2344ed9b666e521343fc98d2046a946808c10a9fc62a988d5daf4) · 20 test USDC deposited
- [Reservation](https://testnet.snowtrace.io/tx/0x594d0928de02f2d71b152ca41ed92aae5096c933d803a972943ca9f0ac73a3c5) · 10 test USDC reserved
- [Settlement](https://testnet.snowtrace.io/tx/0xbb0c58b05b9c77b0a028ffd8d142dde66a5778ffc4b2ca214b389f1ecfe90fb1) · One payment, two recipients
