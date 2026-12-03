# Oldubitti spending vault

The Solidity vault accepts a standard ERC-20 balance, reserves task budgets under an owner-created agent grant and settles a seller-signed EIP-712 quote once. It is restricted to Fuji chain ID 43113. Sellers and their payout addresses are fixed for each grant; replacing a grant revokes the previous generation, whose reservations remain locked until released. Amounts use the token's base units (six decimals for USDC).

Install dependencies and run local tests:

```sh
npm ci
forge test -vv
```

The tests simulate chain ID 43113 with a mock ERC-20; they do not deploy to or transact on Fuji. The deployable ABI is produced at `out/OldubittiVault.sol/OldubittiVault.json` by `forge build`. `test/OldubittiVault.t.sol:TestToken` is a test-only mintable token, not USDC.

For quotes, the EIP-712 domain is `OldubittiVault`, version `1`, chain ID `43113`, with the vault as `verifyingContract`. The primary type is:

```text
Quote(bytes32 taskId,bytes32 termsHash,address seller,address payout,uint256 sellerNet,uint256 platformFee,uint256 expiry)
```

Only the grant's agent can reserve and settle. `availableBalance()` is the actual token balance minus all active reservations; the owner may withdraw only that free balance. Anyone can release a reservation after its task or grant expires, or its grant is revoked. A release leaves tokens in the vault. The contract uses OpenZeppelin `SafeERC20`, `ECDSA`, `EIP712` and `ReentrancyGuard` (pinned in `package-lock.json`).
