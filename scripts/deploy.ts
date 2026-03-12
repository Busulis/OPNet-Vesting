/**
 * Deploy script — OPNet Vesting Contract
 * Network: OPNet Testnet  (opt1p… addresses, RPC: testnet.opnet.org)
 *
 * Steps:
 *   1. Load wallet from mnemonic (derives EC + MLDSA keys via deriveOPWallet)
 *   2. Fetch UTXOs for the deployer address
 *   3. Fetch epoch challenge from the OPNet API
 *   4. Build + sign deployment (funding tx + deployment tx)
 *   5. Broadcast both transactions
 *   6. Save the resulting contract address back to .env
 *
 * .env requirements:
 *   WALLET_MNEMONIC=<24 BIP-39 words>
 */

import { networks as btcNetworks } from '@btc-vision/bitcoin';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
    AddressTypes,
    Mnemonic,
    MLDSASecurityLevel,
    OPNetLimitedProvider,
    TransactionFactory,
    type UTXO,
} from '@btc-vision/transaction';
import { JSONRpcProvider } from 'opnet';

// ─── Config ──────────────────────────────────────────────────────────────────

dotenv.config({ path: '.env' });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const phrase = process.env.WALLET_MNEMONIC;
if (!phrase) throw new Error('WALLET_MNEMONIC is not set in .env');

const RPC_URL = 'https://testnet.opnet.org';

// opnetTestnet: bech32 HRP = "opt"  →  addresses look like opt1p…
const NETWORK = btcNetworks.opnetTestnet;

const FEE_RATE = 10;       // sat/vB
const PRIORITY_FEE = 330n; // sat — OPNet priority fee
const GAS_SAT_FEE = 330n;  // sat — OPNet gas fee

// ─── Wallet — derived from mnemonic via OPNet standard path ──────────────────
// Classical path : m/86'/0'/0'/0/0  (Taproot / BIP-86)
// Quantum path   : m/360'/1'/0'/0/0 (OPNet MLDSA, coin-type 1 = testnet)

const mnemonic = new Mnemonic(phrase, '', NETWORK, MLDSASecurityLevel.LEVEL2);
const wallet = mnemonic.deriveOPWallet(AddressTypes.P2TR, 0, 0, false);

console.log('─'.repeat(64));
console.log('Deployer address :', wallet.p2tr);
console.log('MLDSA pubkey     :', '0x' + wallet.quantumPublicKeyHex.slice(0, 16) + '…');
console.log('─'.repeat(64));

// ─── Providers ───────────────────────────────────────────────────────────────

const provider = new JSONRpcProvider({ url: RPC_URL, network: NETWORK });  // challenge + broadcast
const utxoProvider = new OPNetLimitedProvider(RPC_URL);  // UTXO fetching

// ─── Bytecode ────────────────────────────────────────────────────────────────

const wasmPath = path.join(ROOT, 'build', 'vesting.wasm');
if (!fs.existsSync(wasmPath)) {
    throw new Error(`WASM not found at ${wasmPath} — run compilation first`);
}
const bytecode = new Uint8Array(fs.readFileSync(wasmPath));
console.log(`Bytecode         : ${bytecode.length} bytes`);

// ─── UTXOs ───────────────────────────────────────────────────────────────────

console.log('\nFetching UTXOs...');
const utxos: UTXO[] = await utxoProvider.fetchUTXO({
    address: wallet.p2tr,
    minAmount: 10_000n,
    requestedAmount: 600_000n,
});

if (utxos.length === 0) {
    console.error(
        `\n❌ No UTXOs found for ${wallet.p2tr}\n` +
        `   Fund this address via the OPNet Testnet Faucet and retry.\n`,
    );
    process.exit(1);
}
console.log(`UTXOs found      : ${utxos.length}`);

// ─── Epoch challenge ─────────────────────────────────────────────────────────

console.log('\nFetching epoch challenge...');
const challenge = await provider.getChallenge();
console.log(`Epoch            : ${challenge.epochNumber}`);

// ─── Sign deployment ─────────────────────────────────────────────────────────

console.log('\nBuilding deployment transaction...');
const factory = new TransactionFactory();
const result = await factory.signDeployment({
    signer: wallet.keypair,
    mldsaSigner: wallet.mldsaKeypair,
    network: NETWORK,
    from: wallet.p2tr,
    bytecode,
    utxos,
    challenge,
    feeRate: FEE_RATE,
    priorityFee: PRIORITY_FEE,
    gasSatFee: GAS_SAT_FEE,
});

console.log('\n' + '─'.repeat(64));
console.log('Contract address :', result.contractAddress);
console.log('Contract pubkey  :', result.contractPubKey);
console.log('─'.repeat(64));

// ─── Broadcast ───────────────────────────────────────────────────────────────

// 1 — Funding tx (creates the P2TR script UTXO)
console.log('\n[1/2] Broadcasting funding transaction...');
const fundingResult = await provider.sendRawTransaction(result.transaction[0], false);
console.log('Funding result   :', JSON.stringify(fundingResult));

// Wait for mempool propagation before revealing bytecode
await new Promise(r => setTimeout(r, 3_000));

// 2 — Deployment tx (reveals bytecode in witness)
console.log('[2/2] Broadcasting deployment transaction...');
const deployResult = await provider.sendRawTransaction(result.transaction[1], false);
console.log('Deploy result    :', JSON.stringify(deployResult));

// ─── Save contract address to .env ───────────────────────────────────────────

const envPath = path.join(ROOT, '.env');
const envContent = fs.readFileSync(envPath, 'utf8');
const envUpdated = envContent.replace(
    /^VESTING_CONTRACT_ADDRESS=.*$/m,
    `VESTING_CONTRACT_ADDRESS=${result.contractPubKey}`,
);
fs.writeFileSync(envPath, envUpdated, 'utf8');

console.log('\n✅ Contract address saved to .env');
console.log('   Next step: npx tsx scripts/initialise.ts');
