/**
 * Initialise script — OPNet Vesting Contract
 * Network: OPNet Testnet  (opt1p… addresses, RPC: testnet.opnet.org)
 *
 * Steps:
 *   1. Load wallet from mnemonic
 *   2. Resolve all contract/wallet addresses via the OPNet API
 *   3. Approve the vesting contract to spend the vesting tokens
 *   4. Call initialise() on the vesting contract
 *
 * Prerequisites:
 *   - scripts/deploy.ts must have run successfully
 *   - VESTING_CONTRACT_ADDRESS must be set in .env
 *   - The deployer wallet must own ≥ vestingAmount tokens
 */

import { networks as btcNetworks } from '@btc-vision/bitcoin';
import * as dotenv from 'dotenv';
import {
    AddressTypes,
    Mnemonic,
    MLDSASecurityLevel,
} from '@btc-vision/transaction';
import {
    getContract,
    type IOP20Contract,
    JSONRpcProvider,
    OP_20_ABI,
    type TransactionParameters,
} from 'opnet';
import type { IVesting } from '../abis/Vesting.d.ts';
import VestingContractABI from '../abis/Vesting.abi.json' with { type: 'json' };

// ─── Config ──────────────────────────────────────────────────────────────────

dotenv.config({ path: '.env' });

const phrase = process.env.WALLET_MNEMONIC;
const vestingContractRaw = process.env.VESTING_CONTRACT_ADDRESS;
const tokenContractRaw = process.env.TOKEN_CONTRACT_ADDRESS;

if (!phrase) throw new Error('WALLET_MNEMONIC is not set in .env');
if (!vestingContractRaw) throw new Error('VESTING_CONTRACT_ADDRESS is not set — run deploy.ts first');
if (!tokenContractRaw) throw new Error('TOKEN_CONTRACT_ADDRESS is not set in .env');

const RPC_URL = 'https://testnet.opnet.org';
const NETWORK = btcNetworks.opnetTestnet;  // HRP "opt" → opt1p… addresses

// ─── Vesting parameters ───────────────────────────────────────────────────────

const BENEFICIARY_ADDRESS = 'opt1pspweje3nurl4hs8e3lsf368xyjhy69j5m4h2ex34kh8ndxhzw8ssdruj9u';
const VESTING_AMOUNT = 10_000_000n;    // token base units
const VESTING_DEADLINE_BLOCK = 10000n;  // Bitcoin block number

// ─── Wallet — same derivation as deploy.ts ────────────────────────────────────

const mnemonic = new Mnemonic(phrase, '', NETWORK, MLDSASecurityLevel.LEVEL2);
const wallet = mnemonic.deriveOPWallet(AddressTypes.P2TR, 0, 0, false);

console.log('─'.repeat(64));
console.log('Deployer address :', wallet.p2tr);
console.log('─'.repeat(64));

// ─── Provider ────────────────────────────────────────────────────────────────

const provider = new JSONRpcProvider({ url: RPC_URL, network: NETWORK });

// ─── Resolve addresses ────────────────────────────────────────────────────────

console.log('\nResolving addresses...');
const [vestingContractAddress, tokenAddress, beneficiaryAddress] = await Promise.all([
    provider.getPublicKeyInfo(vestingContractRaw, true),
    provider.getPublicKeyInfo(tokenContractRaw, true),
    provider.getPublicKeyInfo(BENEFICIARY_ADDRESS, false),
]);

console.log('Vesting contract :', vestingContractAddress.toString());
console.log('Token contract   :', tokenAddress.toString());
console.log('Beneficiary      :', beneficiaryAddress.toString());

// ─── Shared transaction parameters ───────────────────────────────────────────

const txParams: TransactionParameters = {
    signer: wallet.keypair,
    mldsaSigner: wallet.mldsaKeypair,
    refundTo: wallet.p2tr,
    maximumAllowedSatToSpend: 50_000n,
    feeRate: 10,
    network: NETWORK,
};

// ─── Step 1: approve ─────────────────────────────────────────────────────────
// initialise() calls transferFrom() internally — we must approve first.

const SKIP_APPROVE = process.argv.includes('--skip-approve');

if (SKIP_APPROVE) {
    console.log('\n[1/2] Skipping approve (--skip-approve flag)');
} else {
    console.log('\n[1/2] Approving vesting contract to spend tokens...');
    console.log(`      spender : ${vestingContractAddress.toString()}`);
    console.log(`      amount  : ${VESTING_AMOUNT} base units`);

    const tokenContract = getContract<IOP20Contract>(
        tokenAddress,
        OP_20_ABI,
        provider,
        NETWORK,
        wallet.address,
    );

    const approveCall = await tokenContract.increaseAllowance(vestingContractAddress, VESTING_AMOUNT);
    const approveTx = await approveCall.sendTransaction(txParams);
    console.log('Approve tx       :', approveTx);

    console.log('\nWaiting 5 s for approve to propagate...');
    await new Promise(r => setTimeout(r, 5_000));
}

// ─── Step 2: initialise ───────────────────────────────────────────────────────

console.log('[2/2] Calling initialise() on the vesting contract...');
console.log(`      beneficiary    : ${beneficiaryAddress.toString()}`);
console.log(`      token          : ${tokenAddress.toString()}`);
console.log(`      amount         : ${VESTING_AMOUNT}`);
console.log(`      deadline block : ${VESTING_DEADLINE_BLOCK}`);

const vestingAbi = [
    ...VestingContractABI.functions.map((fn: any) => ({
        ...fn,
        type: 'function',
        constant: fn.type === 'View',
    })),
    ...VestingContractABI.events.map((ev: any) => ({
        ...ev,
        type: 'event',
    })),
];

const vestingContract = getContract<IVesting>(
    vestingContractAddress,
    vestingAbi as never,
    provider,
    NETWORK,
    wallet.address,
);

const initCall = await vestingContract.initialise(
    beneficiaryAddress,
    tokenAddress,
    VESTING_AMOUNT,
    VESTING_DEADLINE_BLOCK,
);
const initTx = await initCall.sendTransaction(txParams);
console.log('Initialise tx    :', initTx);

console.log('\n' + '─'.repeat(64));
console.log('✅ Vesting contract is live!');
console.log('   Contract    :', vestingContractRaw);
console.log('   Beneficiary :', BENEFICIARY_ADDRESS);
console.log('   Amount      :', VESTING_AMOUNT.toString(), 'base units');
console.log('   Deadline    : block', VESTING_DEADLINE_BLOCK.toString());
console.log('─'.repeat(64));
