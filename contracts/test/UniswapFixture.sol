// SPDX-License-Identifier: MIT
pragma solidity 0.8.34;

import {Test} from "forge-std/Test.sol";
import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {NightVault} from "../src/NightVault.sol";
import {NightVaultFactory} from "../src/NightVaultFactory.sol";
import {NightVaultUniswap} from "../src/NightVaultUniswap.sol";
import {IPool} from "../src/interfaces/IPool.sol";
import {IPositionManager, IUniswapMint} from "../src/interfaces/IPositionManager.sol";
import {MockAggregator} from "../src/mocks/MockAggregator.sol";
import {MockB20} from "../src/mocks/MockB20.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";

interface IPoolCreator {
    function createAndInitializePoolIfNecessary(address, address, uint24, uint160) external returns (address);
}

interface IRouter {
    struct ExactInputSingleParams {
        address tokenIn;
        address tokenOut;
        uint24 fee;
        address recipient;
        uint256 amountIn;
        uint256 amountOutMinimum;
        uint160 sqrtPriceLimitX96;
    }

    function exactInputSingle(ExactInputSingleParams calldata) external returns (uint256);
}

/// @dev Runs the real Uniswap V3 bytecode, copied from Base Sepolia, at its real addresses. No RPC needed.
abstract contract UniswapFixture is Test {
    address constant FACTORY = 0x4752ba5DBc23f44D87826276BF6Fd6b1C372aD24;
    address constant MANAGER = 0x27F971cb582BF9E50F397e4d29a5C7A34f11faA2;
    address constant ROUTER = 0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4;
    uint24 constant FEE = 500;
    uint256 constant PRICE = 270e8; // dollars per stock, 8 decimals

    address keeper = makeAddr("keeper");
    address owner = makeAddr("owner");
    address agent = makeAddr("agent");

    MockB20 stock;
    MockUSDC usdc;
    MockAggregator feed;
    IPool pool;
    NightVaultFactory factory;
    NightVault vault;
    bool stockIsToken0;

    /// @param stockFirst Which side of the pool the stock should land on. Both orders must work.
    function deployAll(bool stockFirst) internal {
        vm.warp(1_797_000_000);
        _etch(FACTORY, "factory");
        _etch(MANAGER, "manager");
        _etch(ROUTER, "router");
        vm.store(FACTORY, keccak256(abi.encode(uint256(FEE), uint256(4))), bytes32(uint256(10))); // tick spacing
        vm.store(MANAGER, bytes32(uint256(13)), bytes32((uint256(1) << 176) | 1)); // first position and pool ids

        usdc = new MockUSDC(keeper);
        do {
            stock = new MockB20("TEST Alphabet", "tGOOGLc", keeper);
        } while ((address(stock) < address(usdc)) != stockFirst);
        stockIsToken0 = stockFirst;
        feed = new MockAggregator("TEST GOOGL", keeper);
        feed.setAnswer(int256(PRICE), block.timestamp);

        (address token0, address token1) = tokens();
        pool = IPool(IPoolCreator(MANAGER).createAndInitializePoolIfNecessary(token0, token1, FEE, sqrtAt(PRICE)));

        // Deep, wide liquidity from someone else, so the vault is never alone in the pool.
        stock.mint(address(this), 1e14);
        usdc.mint(address(this), 1e14);
        stock.approve(MANAGER, type(uint256).max);
        usdc.approve(MANAGER, type(uint256).max);
        (, int24 tick) = pool.slot0();
        int24 mid = (tick / 10) * 10;
        IUniswapMint(MANAGER)
            .mint(
                IUniswapMint.MintParams(
                    token0, token1, FEE, mid - 10_000, mid + 10_000, 1e12, 1e12, 0, 0, address(this), block.timestamp
                )
            );

        factory = new NightVaultFactory(
            address(new NightVaultUniswap(pool, IPositionManager(MANAGER), feed, IERC20(stock), IERC20(usdc)))
        );
        vm.prank(owner);
        vault = NightVault(factory.createVault(agent, NightVault.Limits(6_000e6, 800, 200)));

        stock.mint(owner, 10e8);
        usdc.mint(owner, 2_700e6);
        vm.startPrank(owner);
        stock.approve(address(vault), type(uint256).max);
        usdc.approve(address(vault), type(uint256).max);
        vm.stopPrank();
    }

    function tokens() internal view returns (address, address) {
        return stockIsToken0 ? (address(stock), address(usdc)) : (address(usdc), address(stock));
    }

    /// @dev sqrtPriceX96 for a dollar price with 8 decimals.
    function sqrtAt(uint256 price) internal view returns (uint160) {
        uint256 ratioX192 =
            stockIsToken0 ? Math.mulDiv(price, 1 << 192, 1e10) : Math.mulDiv(1e10, 1 << 192, price);
        return uint160(Math.sqrt(ratioX192));
    }

    function openParams(int24 half) internal view returns (NightVault.OpenParams memory) {
        (, int24 tick) = pool.slot0();
        int24 mid = (tick / 10) * 10;
        (address token0, address token1) = tokens();
        return NightVault.OpenParams({
            tickLower: mid - half,
            tickUpper: mid + half,
            amount0Desired: IERC20(token0).balanceOf(address(vault)),
            amount1Desired: IERC20(token1).balanceOf(address(vault)),
            amount0Min: 0,
            amount1Min: 0,
            deadline: block.timestamp
        });
    }

    /// @dev Someone trades until the pool reaches a dollar price.
    function movePool(uint256 price) internal {
        uint160 target = sqrtAt(price);
        (uint160 current,) = pool.slot0();
        if (target == current) return;
        bool zeroForOne = target < current;
        (address token0, address token1) = tokens();
        address tokenIn = zeroForOne ? token0 : token1;
        IERC20(tokenIn).approve(ROUTER, type(uint256).max);
        IRouter(ROUTER)
            .exactInputSingle(
                IRouter.ExactInputSingleParams(
                    tokenIn, zeroForOne ? token1 : token0, FEE, address(this), 1e13, 0, target
                )
            );
    }

    /// @dev What the vault and its position are worth, in USDC units, at a fixed price.
    function totalValue(uint256 price) internal returns (uint256) {
        uint256 snapshot = vm.snapshotState();
        if (vault.tokenId() != 0) {
            vm.prank(owner);
            vault.close(0, 0, block.timestamp);
        }
        uint256 value = usdc.balanceOf(address(vault)) + stock.balanceOf(address(vault)) * price / 1e10;
        vm.revertToState(snapshot);
        return value;
    }

    function _etch(address where, string memory name) private {
        vm.etch(where, vm.parseBytes(vm.trim(vm.readFile(string.concat("test/fixtures/uniswap-", name, ".hex")))));
    }
}
