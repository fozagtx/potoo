// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Script, VmSafe, console} from "forge-std/Script.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {NightVaultFactory} from "../src/NightVaultFactory.sol";
import {NightVaultUniswap} from "../src/NightVaultUniswap.sol";
import {IFeed} from "../src/interfaces/IFeed.sol";
import {IPool} from "../src/interfaces/IPool.sol";
import {IPositionManager, IUniswapMint} from "../src/interfaces/IPositionManager.sol";
import {MockAggregator} from "../src/mocks/MockAggregator.sol";
import {MockB20} from "../src/mocks/MockB20.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";

interface IPoolCreator {
    function createAndInitializePoolIfNecessary(address, address, uint24, uint160) external returns (address);
}

/// @notice Deploys Potoo to Base Sepolia: test tokens, test feed, a seeded Uniswap V3 pool, and the vault factory.
/// Starting prices are read from Base mainnet, so BASE_RPC_URL must be set as well as --rpc-url.
contract Deploy is Script {
    address constant POSITION_MANAGER = 0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2;
    address constant SWAP_ROUTER = 0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4;
    address constant MAINNET_FEED = 0x5bF49E0ffA937CE2FfF033c739aD7C634c4D34F2;
    address constant MAINNET_POOL = 0xB1987CAD1682841b4b641d50E520777eC5Ab5542;
    uint24 constant FEE = 500;

    /// @dev About the depth of the real Aerodrome pool on 11 Dec 2026, spread wide.
    uint256 constant SEED_STOCK = 32e8;
    uint256 constant SEED_USDC = 8_600e6;

    MockUSDC usdc;
    MockB20 stock;
    MockAggregator feed;
    IPool pool;
    NightVaultUniswap implementation;
    NightVaultFactory factory;

    function run() external {
        require(block.chainid == 84532, "Base Sepolia only");
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address keeper = vm.envAddress("KEEPER_ADDRESS");
        address agent = vm.envAddress("AGENT_ADDRESS");
        (int256 answer, uint256 updatedAt, uint256 price) = _mainnetPrices();

        vm.startBroadcast(deployerKey);
        usdc = new MockUSDC(keeper);
        stock = new MockB20("TEST Alphabet (not a real stock token)", "tGOOGLc", keeper);
        feed = new MockAggregator("TEST copy of Coinbase GOOGL", keeper);
        feed.setAnswer(answer, Math.min(updatedAt, block.timestamp));
        _createPool(price, vm.addr(deployerKey));
        implementation = new NightVaultUniswap(
            pool,
            IPositionManager(POSITION_MANAGER),
            IFeed(address(feed)),
            IERC20(address(stock)),
            IERC20(address(usdc))
        );
        factory = new NightVaultFactory(address(implementation));
        vm.stopBroadcast();

        console.log("Factory", address(factory));
        // A dry run must not leave addresses that do not exist.
        if (vm.isContext(VmSafe.ForgeContext.ScriptBroadcast)) _write(keeper, agent);
    }

    function _write(address keeper, address agent) private {
        string memory o = "deployment";
        vm.serializeUint(o, "chainId", block.chainid);
        vm.serializeUint(o, "startBlock", block.number);
        vm.serializeAddress(o, "stock", address(stock));
        vm.serializeAddress(o, "usdc", address(usdc));
        vm.serializeAddress(o, "feed", address(feed));
        vm.serializeAddress(o, "pool", address(pool));
        vm.serializeAddress(o, "positionManager", POSITION_MANAGER);
        vm.serializeAddress(o, "swapRouter", SWAP_ROUTER);
        vm.serializeAddress(o, "implementation", address(implementation));
        vm.serializeAddress(o, "keeper", keeper);
        vm.serializeAddress(o, "agent", agent);
        string memory json = vm.serializeAddress(o, "factory", address(factory));
        string memory file = vm.envOr("DEPLOYMENT_FILE", string("../deployments/84532.json"));
        vm.writeJson(json, file);
        console.log("Wrote", file);
    }

    function _createPool(uint256 price, address to) private {
        bool stockFirst = address(stock) < address(usdc);
        (address token0, address token1) =
            stockFirst ? (address(stock), address(usdc)) : (address(usdc), address(stock));
        uint160 sqrtPriceX96 =
            uint160(Math.sqrt(stockFirst ? Math.mulDiv(price, 1 << 192, 1e10) : Math.mulDiv(1e10, 1 << 192, price)));
        pool =
            IPool(IPoolCreator(POSITION_MANAGER).createAndInitializePoolIfNecessary(token0, token1, FEE, sqrtPriceX96));

        stock.mint(to, SEED_STOCK);
        usdc.mint(to, SEED_USDC);
        stock.approve(POSITION_MANAGER, SEED_STOCK);
        usdc.approve(POSITION_MANAGER, SEED_USDC);
        _seed(token0, token1, stockFirst, to);
    }

    function _seed(address token0, address token1, bool stockFirst, address to) private {
        (, int24 tick) = pool.slot0();
        int24 mid = tick / 10 * 10;
        (uint256 amount0, uint256 amount1) = stockFirst ? (SEED_STOCK, SEED_USDC) : (SEED_USDC, SEED_STOCK);
        IUniswapMint(POSITION_MANAGER)
            .mint(
                IUniswapMint.MintParams({
                    token0: token0,
                    token1: token1,
                    fee: FEE,
                    tickLower: mid - 10_000,
                    tickUpper: mid + 10_000,
                    amount0Desired: amount0,
                    amount1Desired: amount1,
                    amount0Min: 0,
                    amount1Min: 0,
                    recipient: to,
                    deadline: block.timestamp + 1 hours
                })
            );
    }

    /// @return answer The feed's raw answer. updatedAt When it last moved. price The pool's dollars per stock, 8 decimals.
    function _mainnetPrices() private returns (int256 answer, uint256 updatedAt, uint256 price) {
        uint256 sepolia = vm.activeFork();
        vm.createSelectFork("base");
        (, answer,, updatedAt,) = IFeed(MAINNET_FEED).latestRoundData();
        (uint160 s,) = IPool(MAINNET_POOL).slot0();
        // USDC is token0 on mainnet.
        price = Math.mulDiv(1 << 96, 1e10, Math.mulDiv(s, s, 1 << 96));
        vm.selectFork(sepolia);
    }
}
