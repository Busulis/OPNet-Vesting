# OPNet Vesting

Token vesting smart contract on Bitcoin L1 via OPNet, with a React frontend for claiming vested tokens.

## Overview

- **Smart Contract** (AssemblyScript/WASM) — linear token vesting with beneficiary, deadline block, and claim function
- **Frontend** (React + Vite + TypeScript) — connect OPWallet, view vesting progress, claim unlocked tokens
- **Deployment scripts** — deploy and initialise the contract on OPNet testnet/mainnet

## Project Structure

```
├── src/vesting/          # Smart contract source (AssemblyScript)
├── build/                # Compiled .wasm bytecode
├── abis/                 # Generated contract ABI
├── scripts/
│   ├── deploy.ts         # Deploy contract to OPNet
│   └── initialise.ts     # Initialise vesting parameters
├── frontend/             # React dApp
│   ├── src/
│   │   ├── App.tsx       # Main UI component
│   │   ├── config.ts     # Contract addresses, ABI, network config
│   │   └── hooks/
│   │       └── useVesting.ts  # Vesting contract interaction hook
│   └── ...
├── __test__/             # Unit and integration tests
├── lib/bytecode/         # External contract bytecode dependencies
└── Makefile              # Build/test commands
```

## Prerequisites

- Node.js 25+
- [OPWallet](https://opnet.org) browser extension (for frontend)
- Make (for contract compilation)

## Smart Contract

### Compile

```bash
make compile
```

This installs dependencies and compiles `src/vesting/` to `build/vesting.wasm`.

### Test

```bash
make test
```

Run a specific test:

```bash
make test-only name=vesting
```

### Deploy

1. Copy `.env.template` to `.env` and set your wallet mnemonic
2. Deploy:

```bash
npx tsx scripts/deploy.ts
```

3. Update `VESTING_CONTRACT_ADDRESS` in `.env` with the output address
4. Initialise:

```bash
npx tsx scripts/initialise.ts
```

Use `--skip-approve` if the token allowance was already set.

## Frontend

### Setup

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

Opens at `http://localhost:5173`.

### Build for Production

```bash
npm run build
```

Output goes to `frontend/dist/`.

### Deploy to Vercel

1. Set **Root Directory** to `frontend` in Vercel project settings
2. Build command: `npm run build`
3. Output directory: `dist`
4. Framework preset: Vite

No environment variables are needed — contract addresses are hardcoded in `frontend/src/config.ts`.

## Frontend Features

- Connect/disconnect OPWallet
- Vesting progress bar with current block
- Stats: total vested, remaining, available to claim, deadline block
- Claim button — simulates then sends transaction via OPWallet
- Vesting details: beneficiary, token address, start/end blocks
- Auto-refresh every 30 seconds
- Dark theme with orange accents

## Contract Addresses (Testnet)

| Contract | Address |
|----------|---------|
| Vesting  | `0x1543017a34c927d4569576e75aeae957671d56dc493823afb490a70d3e425419` |
| Token    | `0xb09fdb76cbad890bae3df8c16ebe545fc901fc423d0ca5dbee0efeaeb9586de4` |

## Tech Stack

| Layer    | Technology |
|----------|-----------|
| Contract | AssemblyScript, `@btc-vision/btc-runtime` |
| Frontend | React 19, Vite 7, TypeScript |
| Wallet   | `@btc-vision/walletconnect` (OPWallet) |
| SDK      | `opnet`, `@btc-vision/transaction` |
| Network  | Bitcoin L1 via OPNet |

## License

MIT
