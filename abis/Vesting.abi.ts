import { ABIDataTypes, BitcoinAbiTypes, OP_NET_ABI } from 'opnet';

export const VestingEvents = [];

export const VestingAbi = [
    {
        name: 'initialise',
        inputs: [
            { name: 'beneficiary', type: ABIDataTypes.ADDRESS },
            { name: 'vestingTokenAddress', type: ABIDataTypes.ADDRESS },
            { name: 'vestingAmount', type: ABIDataTypes.UINT256 },
            { name: 'vestingDeadline', type: ABIDataTypes.UINT256 },
        ],
        outputs: [{ name: 'success', type: ABIDataTypes.BOOL }],
        type: BitcoinAbiTypes.Function,
    },
    {
        name: 'claim',
        inputs: [],
        outputs: [{ name: 'claimedAmount', type: ABIDataTypes.UINT256 }],
        type: BitcoinAbiTypes.Function,
    },
    {
        name: 'unlockedAmount',
        constant: true,
        inputs: [],
        outputs: [{ name: 'unlockedAmount', type: ABIDataTypes.UINT256 }],
        type: BitcoinAbiTypes.Function,
    },
    {
        name: 'cancel',
        inputs: [],
        outputs: [{ name: 'success', type: ABIDataTypes.BOOL }],
        type: BitcoinAbiTypes.Function,
    },
    {
        name: 'vestingInfo',
        constant: true,
        inputs: [],
        outputs: [
            { name: 'beneficiary', type: ABIDataTypes.ADDRESS },
            { name: 'vestedTokenAddress', type: ABIDataTypes.ADDRESS },
            { name: 'vestedAmount', type: ABIDataTypes.UINT256 },
            { name: 'remainingAmount', type: ABIDataTypes.UINT256 },
            { name: 'vestingStartBlock', type: ABIDataTypes.UINT256 },
            { name: 'deadlineBlock', type: ABIDataTypes.UINT256 },
        ],
        type: BitcoinAbiTypes.Function,
    },
    {
        name: 'onOP20Received',
        inputs: [
            { name: 'from', type: ABIDataTypes.ADDRESS },
            { name: 'to', type: ABIDataTypes.ADDRESS },
            { name: 'amount', type: ABIDataTypes.UINT256 },
            { name: 'data', type: ABIDataTypes.BYTES },
        ],
        outputs: [{ name: 'retval', type: ABIDataTypes.UINT32 }],
        type: BitcoinAbiTypes.Function,
    },
    ...VestingEvents,
    ...OP_NET_ABI,
];

export default VestingAbi;
