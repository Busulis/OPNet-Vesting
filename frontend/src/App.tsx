import { useWalletConnect } from '@btc-vision/walletconnect';
import { useVesting } from './hooks/useVesting';
import './App.css';

function App() {
    const {
        publicKey,
        walletAddress,
        walletBalance,
        openConnectModal,
        disconnect,
    } = useWalletConnect();

    const {
        vestingInfo,
        unlockedAmount,
        currentBlock,
        loading,
        claiming,
        error,
        txHash,
        refresh,
        claim,
    } = useVesting();

    const isConnected = publicKey !== null;

    const formatAmount = (val: bigint): string => {
        return val.toLocaleString();
    };

    const shortenAddress = (addr: string): string => {
        if (addr.length <= 16) return addr;
        return `${addr.slice(0, 10)}...${addr.slice(-8)}`;
    };

    const progressPercent = (): number => {
        if (!vestingInfo || vestingInfo.deadlineBlock === 0n) return 0;
        if (currentBlock >= vestingInfo.deadlineBlock) return 100;
        if (currentBlock <= vestingInfo.vestingStartBlock) return 0;
        const elapsed = currentBlock - vestingInfo.vestingStartBlock;
        const total = vestingInfo.deadlineBlock - vestingInfo.vestingStartBlock;
        if (total === 0n) return 100;
        return Number((elapsed * 100n) / total);
    };

    const blocksRemaining = (): bigint => {
        if (!vestingInfo) return 0n;
        if (currentBlock >= vestingInfo.deadlineBlock) return 0n;
        return vestingInfo.deadlineBlock - currentBlock;
    };

    return (
        <div className="app">
            <header className="header">
                <div className="logo">
                    <span className="logo-icon">&#x25C8;</span>
                    <span>OPNet Vesting</span>
                </div>

                {isConnected ? (
                    <div className="wallet-connected">
                        <div className="wallet-info">
                            <span className="wallet-dot" />
                            <span className="wallet-addr">
                                {shortenAddress(walletAddress ?? '')}
                            </span>
                            {walletBalance && (
                                <span className="wallet-bal">
                                    {(Number(walletBalance.confirmed) / 1e8).toFixed(6)} BTC
                                </span>
                            )}
                        </div>
                        <button className="btn btn-outline" onClick={disconnect}>
                            Disconnect
                        </button>
                    </div>
                ) : (
                    <button className="btn btn-primary" onClick={openConnectModal}>
                        Connect OPWallet
                    </button>
                )}
            </header>

            <main className="main">
                <h1 className="title">
                    Token <span className="accent">Vesting</span>
                </h1>
                <p className="subtitle">
                    Claim your vested tokens as they unlock over time
                </p>

                <div className="card">
                    <div className="progress-section">
                        <div className="progress-header">
                            <span>Vesting Progress</span>
                            <span className="accent">{progressPercent()}%</span>
                        </div>
                        <div className="progress-bar">
                            <div
                                className="progress-fill"
                                style={{ width: `${progressPercent()}%` }}
                            />
                        </div>
                        <div className="progress-footer">
                            <span>Block {currentBlock.toString()}</span>
                            <span>
                                {blocksRemaining() > 0n
                                    ? `${blocksRemaining().toString()} blocks remaining`
                                    : 'Fully vested'}
                            </span>
                        </div>
                    </div>

                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-label">Total Vested</div>
                            <div className="stat-value">
                                {vestingInfo
                                    ? formatAmount(vestingInfo.vestedAmount)
                                    : '---'}
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Remaining</div>
                            <div className="stat-value">
                                {vestingInfo
                                    ? formatAmount(vestingInfo.remainingAmount)
                                    : '---'}
                            </div>
                        </div>
                        <div className="stat-card highlight">
                            <div className="stat-label">Available to Claim</div>
                            <div className="stat-value accent">
                                {formatAmount(unlockedAmount)}
                            </div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-label">Deadline Block</div>
                            <div className="stat-value">
                                {vestingInfo
                                    ? vestingInfo.deadlineBlock.toString()
                                    : '---'}
                            </div>
                        </div>
                    </div>

                    <div className="claim-section">
                        {!isConnected ? (
                            <button
                                className="btn btn-primary btn-large"
                                onClick={openConnectModal}
                            >
                                Connect OPWallet to Claim
                            </button>
                        ) : (
                            <button
                                className="btn btn-primary btn-large"
                                onClick={claim}
                                disabled={claiming || unlockedAmount === 0n}
                            >
                                {claiming
                                    ? 'Claiming...'
                                    : unlockedAmount === 0n
                                      ? 'No Tokens Available'
                                      : `Claim ${formatAmount(unlockedAmount)} Tokens`}
                            </button>
                        )}

                        <button
                            className="btn btn-ghost"
                            onClick={refresh}
                            disabled={loading}
                        >
                            {loading ? 'Refreshing...' : 'Refresh Data'}
                        </button>
                    </div>

                    {error && (
                        <div className="alert alert-error">{error}</div>
                    )}

                    {txHash && (
                        <div className="alert alert-success">
                            Claim successful! TX: {shortenAddress(txHash)}
                        </div>
                    )}
                </div>

                {vestingInfo && (
                    <div className="card card-secondary">
                        <h3>Vesting Details</h3>
                        <div className="detail-row">
                            <span className="detail-label">Beneficiary</span>
                            <span className="detail-value mono">
                                {shortenAddress(vestingInfo.beneficiary)}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Token</span>
                            <span className="detail-value mono">
                                {shortenAddress(vestingInfo.tokenAddress)}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">Start Block</span>
                            <span className="detail-value">
                                {vestingInfo.vestingStartBlock.toString()}
                            </span>
                        </div>
                        <div className="detail-row">
                            <span className="detail-label">End Block</span>
                            <span className="detail-value">
                                {vestingInfo.deadlineBlock.toString()}
                            </span>
                        </div>
                    </div>
                )}
            </main>

            <footer className="footer">
                Powered by OPNet &mdash; Bitcoin L1 Smart Contracts
            </footer>
        </div>
    );
}

export default App;
