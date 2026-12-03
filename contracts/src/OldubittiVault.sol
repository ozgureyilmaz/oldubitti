// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {EIP712} from "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice A Fuji-only, owner-controlled budget for single-settlement tasks.
contract OldubittiVault is EIP712, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant QUOTE_TYPEHASH = keccak256(
        "Quote(bytes32 taskId,bytes32 termsHash,address seller,address payout,uint256 sellerNet,uint256 platformFee,uint256 expiry)"
    );

    enum TaskState {
        None,
        Reserved,
        Settled,
        Released
    }

    struct Grant {
        address agent;
        uint256 perTaskCap;
        uint256 totalLimit;
        uint256 expiry;
        uint256 reserved;
        uint256 spent;
        bool revoked;
    }

    struct Task {
        bytes32 termsHash;
        uint256 grantId;
        uint256 cap;
        uint256 expiry;
        TaskState state;
    }

    struct Quote {
        bytes32 taskId;
        bytes32 termsHash;
        address seller;
        address payout;
        uint256 sellerNet;
        uint256 platformFee;
        uint256 expiry;
    }

    error Unauthorized();
    error InvalidInput();
    error InvalidGrant();
    error InvalidTask();
    error InvalidQuote();
    error InsufficientFunds();
    error WrongChain();

    IERC20 public immutable token;
    address public immutable owner;
    address public immutable platform;
    uint256 public currentGrantId;
    uint256 public totalReserved;
    mapping(uint256 => Grant) public grants;
    mapping(uint256 => mapping(address => address)) public sellerPayouts;
    mapping(bytes32 => Task) public tasks;

    event GrantCreated(
        uint256 indexed grantId, address indexed agent, uint256 perTaskCap, uint256 totalLimit, uint256 expiry
    );
    event GrantRevoked(uint256 indexed grantId);
    event TaskReserved(bytes32 indexed taskId, uint256 indexed grantId, bytes32 termsHash, uint256 cap, uint256 expiry);
    event TaskSettled(
        bytes32 indexed taskId,
        address indexed seller,
        address indexed payout,
        uint256 sellerNet,
        uint256 platformFee,
        uint256 released
    );
    event TaskReleased(bytes32 indexed taskId, uint256 amount);
    event Withdrawn(address indexed recipient, uint256 amount);

    modifier onlyOwner() {
        if (msg.sender != owner) revert Unauthorized();
        _;
    }

    constructor(IERC20 token_, address owner_, address platform_) EIP712("OldubittiVault", "1") {
        if (block.chainid != 43113) revert WrongChain();
        if (address(token_) == address(0) || owner_ == address(0) || platform_ == address(0)) revert InvalidInput();
        token = token_;
        owner = owner_;
        platform = platform_;
    }

    /// @dev A new generation revokes the prior grant; its reservations remain locked until released.
    function createGrant(
        address agent,
        uint256 perTaskCap,
        uint256 totalLimit,
        uint256 expiry,
        address[] calldata sellers,
        address[] calldata payouts
    ) external onlyOwner returns (uint256 grantId) {
        if (
            agent == address(0) || perTaskCap == 0 || totalLimit == 0 || expiry <= block.timestamp
                || sellers.length == 0 || sellers.length != payouts.length
        ) revert InvalidInput();
        if (currentGrantId != 0 && !grants[currentGrantId].revoked) {
            grants[currentGrantId].revoked = true;
            emit GrantRevoked(currentGrantId);
        }
        grantId = ++currentGrantId;
        grants[grantId] = Grant(agent, perTaskCap, totalLimit, expiry, 0, 0, false);
        for (uint256 i; i < sellers.length; ++i) {
            if (
                sellers[i] == address(0) || payouts[i] == address(0) || sellerPayouts[grantId][sellers[i]] != address(0)
            ) revert InvalidInput();
            sellerPayouts[grantId][sellers[i]] = payouts[i];
        }
        emit GrantCreated(grantId, agent, perTaskCap, totalLimit, expiry);
    }

    function revokeGrant() external onlyOwner {
        Grant storage grant = grants[currentGrantId];
        if (currentGrantId == 0 || grant.revoked) revert InvalidGrant();
        grant.revoked = true;
        emit GrantRevoked(currentGrantId);
    }

    function availableBalance() public view returns (uint256) {
        return token.balanceOf(address(this)) - totalReserved;
    }

    function reserveTask(bytes32 taskId, bytes32 termsHash, uint256 cap, uint256 expiry) external {
        Grant storage grant = grants[currentGrantId];
        if (msg.sender != grant.agent || grant.agent == address(0)) revert Unauthorized();
        if (grant.revoked || block.timestamp >= grant.expiry) revert InvalidGrant();
        if (
            taskId == bytes32(0) || termsHash == bytes32(0) || tasks[taskId].state != TaskState.None || cap == 0
                || expiry <= block.timestamp || expiry > grant.expiry
        ) revert InvalidTask();
        if (cap > grant.perTaskCap || grant.spent + grant.reserved + cap > grant.totalLimit) revert InvalidGrant();
        if (cap > availableBalance()) revert InsufficientFunds();
        tasks[taskId] = Task(termsHash, currentGrantId, cap, expiry, TaskState.Reserved);
        grant.reserved += cap;
        totalReserved += cap;
        emit TaskReserved(taskId, currentGrantId, termsHash, cap, expiry);
    }

    function settleTask(bytes32 taskId, Quote calldata quote, bytes calldata signature) external nonReentrant {
        Task storage task = tasks[taskId];
        if (task.state != TaskState.Reserved) revert InvalidTask();
        Grant storage grant = grants[task.grantId];
        if (msg.sender != grant.agent) revert Unauthorized();
        if (grant.revoked || block.timestamp >= grant.expiry) revert InvalidGrant();
        if (block.timestamp >= task.expiry) revert InvalidTask();
        if (
            quote.taskId != taskId || quote.termsHash != task.termsHash || quote.seller == address(0)
                || quote.payout == address(0) || sellerPayouts[task.grantId][quote.seller] != quote.payout
                || quote.sellerNet == 0 || quote.expiry <= block.timestamp || quote.sellerNet > task.cap
                || quote.platformFee > task.cap - quote.sellerNet
        ) revert InvalidQuote();
        bytes32 structHash = keccak256(
            abi.encode(
                QUOTE_TYPEHASH,
                quote.taskId,
                quote.termsHash,
                quote.seller,
                quote.payout,
                quote.sellerNet,
                quote.platformFee,
                quote.expiry
            )
        );
        if (ECDSA.recover(_hashTypedDataV4(structHash), signature) != quote.seller) revert InvalidQuote();
        uint256 spent = quote.sellerNet + quote.platformFee;
        task.state = TaskState.Settled;
        grant.reserved -= task.cap;
        totalReserved -= task.cap;
        grant.spent += spent;
        token.safeTransfer(quote.payout, quote.sellerNet);
        if (quote.platformFee != 0) token.safeTransfer(platform, quote.platformFee);
        emit TaskSettled(taskId, quote.seller, quote.payout, quote.sellerNet, quote.platformFee, task.cap - spent);
    }

    /// @notice Anyone may unlock an expired or revoked reservation; funds stay in the vault.
    function releaseTask(bytes32 taskId) external {
        Task storage task = tasks[taskId];
        if (task.state != TaskState.Reserved) revert InvalidTask();
        Grant storage grant = grants[task.grantId];
        if (!grant.revoked && block.timestamp < task.expiry && block.timestamp < grant.expiry) revert InvalidTask();
        task.state = TaskState.Released;
        grant.reserved -= task.cap;
        totalReserved -= task.cap;
        emit TaskReleased(taskId, task.cap);
    }

    function withdraw(address recipient, uint256 amount) external onlyOwner nonReentrant {
        if (recipient == address(0) || amount == 0) revert InvalidInput();
        if (amount > availableBalance()) revert InsufficientFunds();
        token.safeTransfer(recipient, amount);
        emit Withdrawn(recipient, amount);
    }
}
