import { networks } from '@btc-vision/bitcoin';

// ─── Contract & Network Config ──────────────────────────────────────────────

export const NETWORK = networks.opnetTestnet;
export const RPC_URL = 'https://testnet.opnet.org';

// Vesting contract (hex pubkey format)
export const VESTING_CONTRACT_ADDRESS =
    '0x1543017a34c927d4569576e75aeae957671d56dc493823afb490a70d3e425419';

// Token contract
export const TOKEN_CONTRACT_ADDRESS =
    '0xb09fdb76cbad890bae3df8c16ebe545fc901fc423d0ca5dbee0efeaeb9586de4';

// Vesting ABI (matching the contract)
export const VESTING_ABI = [
    {
        name: 'initialise',
        type: 'function',
        constant: false,
        inputs: [
            { name: 'beneficiary', type: 'ADDRESS' },
            { name: 'vestingTokenAddress', type: 'ADDRESS' },
            { name: 'vestingAmount', type: 'UINT256' },
            { name: 'vestingDeadline', type: 'UINT256' },
        ],
        outputs: [{ name: 'success', type: 'BOOL' }],
    },
    {
        name: 'claim',
        type: 'function',
        constant: false,
        inputs: [],
        outputs: [{ name: 'claimedAmount', type: 'UINT256' }],
    },
    {
        name: 'unlockedAmount',
        type: 'function',
        constant: true,
        inputs: [],
        outputs: [{ name: 'unlockedAmount', type: 'UINT256' }],
    },
    {
        name: 'cancel',
        type: 'function',
        constant: false,
        inputs: [],
        outputs: [{ name: 'success', type: 'BOOL' }],
    },
    {
        name: 'vestingInfo',
        type: 'function',
        constant: true,
        inputs: [],
        outputs: [
            { name: 'beneficiary', type: 'ADDRESS' },
            { name: 'vestedTokenAddress', type: 'ADDRESS' },
            { name: 'vestedAmount', type: 'UINT256' },
            { name: 'remainingAmount', type: 'UINT256' },
            { name: 'vestingStartBlock', type: 'UINT256' },
            { name: 'deadlineBlock', type: 'UINT256' },
        ],
    },
    {
        name: 'onOP20Received',
        type: 'function',
        constant: false,
        inputs: [
            { name: 'from', type: 'ADDRESS' },
            { name: 'to', type: 'ADDRESS' },
            { name: 'amount', type: 'UINT256' },
            { name: 'data', type: 'BYTES' },
        ],
        outputs: [{ name: 'retval', type: 'UINT32' }],
    },
];
