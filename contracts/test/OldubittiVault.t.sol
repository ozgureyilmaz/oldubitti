// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {OldubittiVault} from "../src/OldubittiVault.sol";

interface Vm {
    function addr(uint256) external returns (address);
    function sign(uint256, bytes32) external returns (uint8, bytes32, bytes32);
    function prank(address) external;
    function warp(uint256) external;
    function chainId(uint256) external;
    function expectRevert() external;
    function expectRevert(bytes4) external;
}

contract TestToken is ERC20 {
    address public failRecipient;
    constructor() ERC20("Test USDC", "USDC") {}

    function decimals() public pure override returns (uint8) {
        return 6;
    }

    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }

    function failTo(address recipient) external {
        failRecipient = recipient;
    }

    function _update(address from, address to, uint256 amount) internal override {
        require(to != failRecipient, "transfer failed");
        super._update(from, to, amount);
    }
}

contract OldubittiVaultTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    uint256 constant A_KEY = 0xa11ce;
    uint256 constant B_KEY = 0xb0b;
    uint256 constant UNIT = 1e6;
    address constant AGENT = address(0x1234);
    address constant PLATFORM = address(0x4567);
    address constant A_PAYOUT = address(0xa01);
    address constant B_PAYOUT = address(0xb01);
    bytes32 constant TASK = keccak256("task");
    bytes32 constant TASK2 = keccak256("task2");
    bytes32 constant TERMS = keccak256("Germany, 7 days, >=5GB");
    bytes32 constant DOMAIN_TYPEHASH =
        keccak256("EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)");
    TestToken token;
    OldubittiVault vault;
    address sellerA;
    address sellerB;
    uint256 expiry;

    function setUp() public {
        vm.chainId(43113);
        vm.warp(1000);
        sellerA = vm.addr(A_KEY);
        sellerB = vm.addr(B_KEY);
        token = new TestToken();
        vault = new OldubittiVault(token, address(this), PLATFORM);
        token.mint(address(vault), 20 * UNIT);
        expiry = block.timestamp + 1 days;
        _grant(10 * UNIT, 20 * UNIT, expiry);
    }

    function _grant(uint256 perTask, uint256 total, uint256 end) internal {
        address[] memory sellers = new address[](2);
        address[] memory payouts = new address[](2);
        sellers[0] = sellerA;
        sellers[1] = sellerB;
        payouts[0] = A_PAYOUT;
        payouts[1] = B_PAYOUT;
        vault.createGrant(AGENT, perTask, total, end, sellers, payouts);
    }

    function _reserve(bytes32 id, uint256 cap) internal {
        vm.prank(AGENT);
        vault.reserveTask(id, TERMS, cap, expiry);
    }

    function _quote(bytes32 id, address seller, address payout) internal view returns (OldubittiVault.Quote memory) {
        return OldubittiVault.Quote(id, TERMS, seller, payout, 9 * UNIT, UNIT / 2, expiry);
    }

    function _sign(OldubittiVault.Quote memory q, uint256 key) internal returns (bytes memory) {
        bytes32 domain = keccak256(
            abi.encode(DOMAIN_TYPEHASH, keccak256("OldubittiVault"), keccak256("1"), block.chainid, address(vault))
        );
        bytes32 structHash = keccak256(
            abi.encode(
                vault.QUOTE_TYPEHASH(), q.taskId, q.termsHash, q.seller, q.payout, q.sellerNet, q.platformFee, q.expiry
            )
        );
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(key, keccak256(abi.encodePacked("\x19\x01", domain, structHash)));
        return abi.encodePacked(r, s, v);
    }

    function _settle(bytes32 id, OldubittiVault.Quote memory q, bytes memory sig) internal {
        vm.prank(AGENT);
        vault.settleTask(id, q, sig);
    }

    function _eq(uint256 a, uint256 b) internal pure {
        require(a == b, "assert equality");
    }

    function _balanceInvariant() internal view {
        _eq(vault.availableBalance() + vault.totalReserved(), token.balanceOf(address(vault)));
    }

    function testMoneyPathAndDuplicateSettlement() public {
        _reserve(TASK, 10 * UNIT);
        _eq(vault.availableBalance(), 10 * UNIT);
        _balanceInvariant();
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        _settle(TASK, q, sig);
        _eq(token.balanceOf(A_PAYOUT), 9 * UNIT);
        _eq(token.balanceOf(PLATFORM), UNIT / 2);
        _eq(token.balanceOf(address(vault)), 10_500_000);
        _eq(vault.availableBalance(), 10_500_000);
        _balanceInvariant();
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        _settle(TASK, q, sig);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        _reserve(TASK, 10 * UNIT);
    }

    function testSellerBCanSettleSameTaskInstead() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerB, B_PAYOUT);
        _settle(TASK, q, _sign(q, B_KEY));
        _eq(token.balanceOf(B_PAYOUT), 9 * UNIT);
        _eq(token.balanceOf(A_PAYOUT), 0);
        _balanceInvariant();
    }

    function testConcurrentReservationsAndAvailableFunds() public {
        _reserve(TASK, 10 * UNIT);
        _reserve(TASK2, 10 * UNIT);
        _eq(vault.totalReserved(), 20 * UNIT);
        _eq(vault.availableBalance(), 0);
        _balanceInvariant();
        vm.expectRevert(OldubittiVault.InsufficientFunds.selector);
        vault.withdraw(address(this), 1);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        _settle(TASK, q, _sign(q, A_KEY));
        _eq(vault.totalReserved(), 10 * UNIT);
        _eq(vault.availableBalance(), UNIT / 2);
        _balanceInvariant();
    }

    function testInsufficientFreeBalanceAndTotalLimit() public {
        _reserve(TASK, 10 * UNIT);
        vault.withdraw(address(this), 10 * UNIT);
        vm.expectRevert(OldubittiVault.InsufficientFunds.selector);
        _reserve(TASK2, UNIT);
        token.mint(address(vault), 20 * UNIT);
        _reserve(TASK2, 10 * UNIT);
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _reserve(keccak256("third"), 1);
    }

    function testSpentCountsTowardGrantLimit() public {
        _grant(10 * UNIT, 10 * UNIT, expiry);
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        _settle(TASK, q, _sign(q, A_KEY));
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _reserve(TASK2, UNIT);
        _reserve(TASK2, UNIT / 2);
    }

    function testUnauthorizedActors() public {
        vm.expectRevert(OldubittiVault.Unauthorized.selector);
        vault.reserveTask(TASK, TERMS, UNIT, expiry);
        vm.prank(AGENT);
        vm.expectRevert(OldubittiVault.Unauthorized.selector);
        vault.withdraw(AGENT, UNIT);
        vm.prank(AGENT);
        vm.expectRevert(OldubittiVault.Unauthorized.selector);
        vault.revokeGrant();
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.Unauthorized.selector);
        vault.settleTask(TASK, q, sig);
    }

    function testRevocationUnlocksAndBlocksSettlement() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        vault.revokeGrant();
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _settle(TASK, q, sig);
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _reserve(TASK2, UNIT);
        vault.releaseTask(TASK);
        _eq(vault.availableBalance(), 20 * UNIT);
        _balanceInvariant();
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        _settle(TASK, q, sig);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        vault.releaseTask(TASK);
    }

    function testNewGenerationRevokesOldReservation() public {
        _reserve(TASK, 10 * UNIT);
        _grant(10 * UNIT, 20 * UNIT, expiry);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _settle(TASK, q, sig);
        vault.releaseTask(TASK);
        _eq(vault.availableBalance(), 20 * UNIT);
        _reserve(TASK2, 10 * UNIT);
        _balanceInvariant();
    }

    function testExpiryReleaseAndNoPrematureRelease() public {
        _reserve(TASK, 10 * UNIT);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        vault.releaseTask(TASK);
        vm.warp(expiry);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _settle(TASK, q, sig);
        vault.releaseTask(TASK);
        _eq(vault.availableBalance(), 20 * UNIT);
        _balanceInvariant();
    }

    function testBadSignaturesAndDomain() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory wrongSig = _sign(q, B_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, wrongSig);
        bytes memory signature = _sign(q, A_KEY);
        vm.chainId(43114);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, signature);
    }

    function testAlteredFeePayeeAndTermsRejected() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        q.platformFee = UNIT;
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
        q = _quote(TASK, sellerA, A_PAYOUT);
        q.payout = B_PAYOUT;
        sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
        q = _quote(TASK, sellerA, A_PAYOUT);
        q.termsHash = keccak256("other");
        sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
    }

    function testQuoteExpiryBudgetAndUnapprovedSeller() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        q.expiry = block.timestamp;
        bytes memory sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
        q = _quote(TASK, sellerA, A_PAYOUT);
        q.platformFee = 2 * UNIT;
        sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
        q = _quote(TASK, address(0x999), A_PAYOUT);
        sig = _sign(q, A_KEY);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
    }

    function testTransferFailureRollsBackFirstTransferAndState() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        token.failTo(PLATFORM);
        vm.expectRevert();
        _settle(TASK, q, sig);
        _eq(token.balanceOf(A_PAYOUT), 0);
        _eq(token.balanceOf(PLATFORM), 0);
        _eq(vault.totalReserved(), 10 * UNIT);
        _eq(vault.availableBalance(), 10 * UNIT);
        _balanceInvariant();
        token.failTo(address(0));
        _settle(TASK, q, sig);
        _eq(token.balanceOf(A_PAYOUT), 9 * UNIT);
    }

    function testWithdrawalAndFailure() public {
        _reserve(TASK, 10 * UNIT);
        token.failTo(address(this));
        vm.expectRevert();
        vault.withdraw(address(this), UNIT);
        _eq(vault.availableBalance(), 10 * UNIT);
        token.failTo(address(0));
        vault.withdraw(address(this), 10 * UNIT);
        _eq(token.balanceOf(address(this)), 10 * UNIT);
        _balanceInvariant();
        vm.expectRevert(OldubittiVault.InsufficientFunds.selector);
        vault.withdraw(address(this), 1);
    }

    function testTaskExpiryBeforeGrant() public {
        uint256 taskExpiry = block.timestamp + 100;
        vm.prank(AGENT);
        vault.reserveTask(TASK, TERMS, 10 * UNIT, taskExpiry);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        vm.warp(taskExpiry);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        _settle(TASK, q, sig);
        vault.releaseTask(TASK);
        _eq(vault.availableBalance(), 20 * UNIT);
    }

    function testReservationValidation() public {
        vm.prank(AGENT);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        vault.reserveTask(TASK, TERMS, UNIT, expiry + 1);
        vm.prank(AGENT);
        vm.expectRevert(OldubittiVault.InvalidTask.selector);
        vault.reserveTask(TASK, bytes32(0), UNIT, expiry);
        vm.expectRevert(OldubittiVault.InvalidGrant.selector);
        _reserve(TASK, 11 * UNIT);
    }

    function testFirstTransferFailurePreservesReservation() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        token.failTo(A_PAYOUT);
        vm.expectRevert();
        _settle(TASK, q, sig);
        _eq(token.balanceOf(address(vault)), 20 * UNIT);
        _eq(vault.totalReserved(), 10 * UNIT);
        _balanceInvariant();
    }

    function testSignatureCannotBeReplayedOnAnotherVault() public {
        _reserve(TASK, 10 * UNIT);
        OldubittiVault.Quote memory q = _quote(TASK, sellerA, A_PAYOUT);
        bytes memory sig = _sign(q, A_KEY);
        OldubittiVault original = vault;
        vault = new OldubittiVault(token, address(this), PLATFORM);
        token.mint(address(vault), 20 * UNIT);
        _grant(10 * UNIT, 20 * UNIT, expiry);
        _reserve(TASK, 10 * UNIT);
        vm.expectRevert(OldubittiVault.InvalidQuote.selector);
        _settle(TASK, q, sig);
        vault = original;
        _settle(TASK, q, sig);
    }

    function testWrongChainDeployment() public {
        vm.chainId(1);
        vm.expectRevert(OldubittiVault.WrongChain.selector);
        new OldubittiVault(token, address(this), PLATFORM);
    }
}
