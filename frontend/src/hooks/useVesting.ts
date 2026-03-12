import { useState, useEffect, useCallback, useRef } from 'react';
import { useWalletConnect } from '@btc-vision/walletconnect';
import { JSONRpcProvider, getContract } from 'opnet';
import { Address } from '@btc-vision/transaction';
import {
    NETWORK,
    RPC_URL,
    VESTING_CONTRACT_ADDRESS,
    VESTING_ABI,
} from '../config';

declare global {
    interface Window {
        opnet?: unknown;
    }
}

// ─── Types ──────────────────────────────────────────────────────────────────

export interface VestingInfo {
    beneficiary: string;
    tokenAddress: string;
    vestedAmount: bigint;
    remainingAmount: bigint;
    vestingStartBlock: bigint;
    deadlineBlock: bigint;
}

export interface UseVestingReturn {
    vestingInfo: VestingInfo | null;
    unlockedAmount: bigint;
    currentBlock: bigint;
    loading: boolean;
    claiming: boolean;
    error: string | null;
    txHash: string | null;
    refresh: () => Promise<void>;
    claim: () => Promise<void>;
}

// ─── Read-only provider (singleton) ─────────────────────────────────────────

const readProvider = new JSONRpcProvider({ url: RPC_URL, network: NETWORK });

// ─── Hook ───────────────────────────────────────────────────────────────────

export function useVesting(): UseVestingReturn {
    const { publicKey, hashedMLDSAKey, walletAddress, network } =
        useWalletConnect();

    const [vestingInfo, setVestingInfo] = useState<VestingInfo | null>(null);
    const [unlockedAmount, setUnlockedAmount] = useState<bigint>(0n);
    const [currentBlock, setCurrentBlock] = useState<bigint>(0n);
    const [loading, setLoading] = useState(false);
    const [claiming, setClaiming] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [txHash, setTxHash] = useState<string | null>(null);

    // Cache contract instance
    const contractRef = useRef<ReturnType<typeof getContract> | null>(null);

    const getVestingContract = useCallback(() => {
        const contractAddress = Address.fromString(VESTING_CONTRACT_ADDRESS);

        let senderAddress: Address | undefined;
        if (hashedMLDSAKey && publicKey) {
            senderAddress = Address.fromString(hashedMLDSAKey, publicKey);
        }

        // Re-create if sender changed
        const contract = getContract(
            contractAddress,
            VESTING_ABI as never,
            readProvider,
            NETWORK,
            senderAddress,
        );
        contractRef.current = contract;
        return contract;
    }, [hashedMLDSAKey, publicKey]);

    // ─── Fetch vesting data ─────────────────────────────────────────────────

    const refresh = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const contract = getVestingContract();

            // Fetch block number first
            const blockResult = await readProvider.getBlockNumber();
            setCurrentBlock(BigInt(blockResult));

            // Fetch vesting info and unlocked amount in parallel
            const [infoResult, unlockedResult] = await Promise.allSettled([
                (contract as any).vestingInfo(),
                (contract as any).unlockedAmount(),
            ]);

            if (infoResult.status === 'fulfilled' && infoResult.value) {
                const result = infoResult.value;
                const p = result.properties ?? result;
                setVestingInfo({
                    beneficiary: p.beneficiary?.toString() ?? '',
                    tokenAddress: (p.vestedTokenAddress ?? p.tokenAddress)?.toString() ?? '',
                    vestedAmount: p.vestedAmount ?? 0n,
                    remainingAmount: p.remainingAmount ?? 0n,
                    vestingStartBlock: p.vestingStartBlock ?? 0n,
                    deadlineBlock: p.deadlineBlock ?? 0n,
                });
            } else if (infoResult.status === 'rejected') {
                console.warn('vestingInfo call failed:', infoResult.reason);
            }

            if (unlockedResult.status === 'fulfilled' && unlockedResult.value) {
                const result = unlockedResult.value;
                const amount = result.properties?.unlockedAmount ?? result.decoded?.[0] ?? result;
                setUnlockedAmount(typeof amount === 'bigint' ? amount : 0n);
            } else if (unlockedResult.status === 'rejected') {
                console.warn('unlockedAmount call failed:', unlockedResult.reason);
            }
        } catch (err: any) {
            console.error('Failed to fetch vesting info:', err);
            setError(err.message || 'Failed to fetch vesting data');
        } finally {
            setLoading(false);
        }
    }, [getVestingContract]);

    // ─── Claim tokens ───────────────────────────────────────────────────────

    const claim = useCallback(async () => {
        if (!publicKey || !hashedMLDSAKey || !walletAddress) {
            setError('Wallet not connected');
            return;
        }

        if (!window.opnet) {
            setError('OPWallet extension not found. Please install OPWallet.');
            return;
        }

        setClaiming(true);
        setError(null);
        setTxHash(null);

        try {
            const contract = getVestingContract();
            const sim = await (contract as any).claim();

            // Check for simulation errors (both patterns)
            if ('error' in sim) {
                throw new Error(`Simulation failed: ${sim.error}`);
            }
            if (sim.revert) {
                throw new Error(`Contract reverted: ${sim.revert}`);
            }

            // Frontend: signer and mldsaSigner are ALWAYS null — OPWallet handles signing
            const receipt = await sim.sendTransaction({
                signer: null,
                mldsaSigner: null,
                refundTo: walletAddress,
                maximumAllowedSatToSpend: 50_000n,
                network: NETWORK,
            });

            setTxHash(receipt.transactionId);

            // Refresh data after claim
            setTimeout(() => refresh(), 5000);
        } catch (err: any) {
            console.error('Claim failed:', err);
            const msg = err?.message || String(err);
            if (msg.includes('User rejected') || msg.includes('user denied')) {
                setError('Transaction was rejected by user');
            } else {
                setError(msg || 'Claim failed');
            }
        } finally {
            setClaiming(false);
        }
    }, [publicKey, hashedMLDSAKey, walletAddress, getVestingContract, refresh]);

    // ─── Auto-refresh on mount and wallet change ────────────────────────────

    useEffect(() => {
        refresh();
    }, [refresh]);

    // Refresh every 30 seconds
    useEffect(() => {
        const interval = setInterval(refresh, 30_000);
        return () => clearInterval(interval);
    }, [refresh]);

    return {
        vestingInfo,
        unlockedAmount,
        currentBlock,
        loading,
        claiming,
        error,
        txHash,
        refresh,
        claim,
    };
}
