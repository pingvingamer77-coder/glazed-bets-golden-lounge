import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface PlayParams {
  betAmount: number;
  choice: 'heads' | 'tails';
}

interface PlayResult {
  win: boolean;
  multiplier: number;
  newBalance: number;
}

interface MinecraftCoinflipProps {
  balance: number;
  ign: string;
  onPlay: (params: PlayParams) => Promise<PlayResult>;
  onClose: () => void;
}

interface ToastState {
  type: 'win' | 'loss';
  message: string;
  subtext?: string;
}

export const MinecraftCoinflip: React.FC<MinecraftCoinflipProps> = ({
  balance,
  ign,
  onPlay,
  onClose,
}) => {
  const [currentBalance, setCurrentBalance] = useState<number>(balance);
  const [betInput, setBetInput] = useState<string>('10k');
  const [selectedSide, setSelectedSide] = useState<'heads' | 'tails' | null>(null);
  const [coinFace, setCoinFace] = useState<'heads' | 'tails'>('heads');
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [multiplier, setMultiplier] = useState<string>('1.00x');
  const [statusText, setStatusText] = useState<string>('Call heads or tails');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setCurrentBalance(balance);
  }, [balance]);

  // Parse shorthand strings like "10k", "1.5m", "500b" into exact numbers
  const parseBetAmount = (input: string): number => {
    const cleaned = input.trim().toLowerCase().replace(/,/g, '');
    if (!cleaned) return 0;

    const match = cleaned.match(/^(\d+(\.\d+)?)([kmb])?$/);
    if (!match) return NaN;

    const num = parseFloat(match[1]!);
    const suffix = match[3];

    if (suffix === 'k') return Math.floor(num * 1_000);
    if (suffix === 'm') return Math.floor(num * 1_000_000);
    if (suffix === 'b') return Math.floor(num * 1_000_000_000);
    return Math.floor(num);
  };

  // Format large numbers cleanly for display
  const formatCurrency = (amount: number): string => {
    if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2)}B`;
    if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
    if (amount >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
    return amount.toLocaleString();
  };

  const handleQuickBet = (action: 'half' | 'double' | 'max') => {
    if (isSpinning) return;
    const current = parseBetAmount(betInput) || 0;
    let next = current;

    if (action === 'half') next = Math.max(1, Math.floor(current / 2));
    if (action === 'double') next = Math.min(currentBalance, current * 2);
    if (action === 'max') next = currentBalance;

    setBetInput(next.toString());
    setErrorMsg(null);
  };

  const triggerToast = (newToast: ToastState) => {
    setToast(newToast);
    setTimeout(() => {
      setToast(null);
    }, 3500);
  };

  const handleFlip = async (choice: 'heads' | 'tails') => {
    if (isSpinning) return;
    setErrorMsg(null);

    const parsedBet = parseBetAmount(betInput);

    if (isNaN(parsedBet) || parsedBet <= 0) {
      setErrorMsg('Enter a valid bet amount (e.g. 10k, 1m)');
      return;
    }

    if (parsedBet > currentBalance) {
      setErrorMsg('Insufficient balance');
      return;
    }

    setSelectedSide(choice);
    setIsSpinning(true);
    setMultiplier('1.00x');
    setStatusText(`Flipping for ${choice.toUpperCase()}...`);
    setToast(null);

    // Minimum 2-second spin animation synced with the async API call
    const spinTimer = new Promise((resolve) => setTimeout(resolve, 2000));

    try {
      const [result] = await Promise.all([
        onPlay({ betAmount: parsedBet, choice }),
        spinTimer,
      ]);

      setCurrentBalance(result.newBalance);
      const landedSide = result.win
        ? choice
        : choice === 'heads'
        ? 'tails'
        : 'heads';
      setCoinFace(landedSide);

      if (result.win) {
        const displayMult = result.multiplier ? `${result.multiplier.toFixed(2)}x` : '1.96x';
        setMultiplier(displayMult);
        setStatusText(`Landed on ${landedSide.toUpperCase()}!`);
        triggerToast({
          type: 'win',
          message: 'You Won!',
          subtext: `+${formatCurrency(Math.floor(parsedBet * (result.multiplier || 1.96)))} Coins`,
        });
      } else {
        setMultiplier('0.00x');
        setStatusText(`Landed on ${landedSide.toUpperCase()}`);
        triggerToast({
          type: 'loss',
          message: 'You Lost',
          subtext: `-${formatCurrency(parsedBet)} Coins`,
        });
      }
    } catch (err) {
      setStatusText('Call heads or tails');
      setErrorMsg('Transaction failed. Please try again.');
    } finally {
      setIsSpinning(false);
    }
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto bg-[#0B0E14] text-white rounded-2xl border border-[#FF1493]/40 shadow-[0_0_40px_rgba(255,20,147,0.15)] overflow-hidden font-sans select-none">
      {/* Ambient Background Glows */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 bg-[#FF1493]/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 bg-[#00FFFF]/10 rounded-full blur-3xl" />

      {/* Top Header Bar */}
      <div className="relative z-10 flex items-center justify-between px-6 py-4 border-b border-white/10 bg-[#0B0E14]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          {/* Minecraft Pixel Steve / Player Avatar */}
          <img
            src={`https://mc-heads.net/avatar/${ign || 'Steve'}/36`}
            alt={ign}
            className="w-9 h-9 rounded-md border border-[#00FFFF]/60 shadow-[0_0_10px_rgba(0,255,255,0.3)]"
          />
          <div>
            <div className="text-xs uppercase tracking-wider text-slate-400">Player</div>
            <div className="font-bold text-sm text-[#00FFFF] tracking-wide">{ign}</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-slate-400">Balance</div>
            <div className="font-mono font-bold text-base sm:text-lg text-white">
              <span className="text-[#FF1493] mr-1">$</span>
              {formatCurrency(currentBalance)}
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close Coinflip"
            className="p-2 rounded-lg bg-white/5 hover:bg-[#FF1493]/20 text-slate-300 hover:text-[#FF1493] border border-white/10 hover:border-[#FF1493]/50 transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 min-h-[480px]">
        {/* Left Sidebar: Dark Glassmorphism Controls Card */}
        <div className="lg:col-span-5 flex flex-col justify-between bg-white/[0.03] backdrop-blur-xl border border-white/10 rounded-xl p-5 shadow-inner">
          <div className="space-y-5">
            {/* Bet Input Section */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Bet Amount
                </label>
                <span className="text-xs font-mono text-[#00FFFF]">
                  Parsed: ${isNaN(parseBetAmount(betInput)) ? '0' : parseBetAmount(betInput).toLocaleString()}
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={betInput}
                  disabled={isSpinning}
                  onChange={(e) => {
                    setBetInput(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="e.g. 10k, 1m"
                  className="w-full bg-[#0B0E14]/90 border border-[#00FFFF]/40 focus:border-[#00FFFF] focus:outline-none rounded-lg px-4 py-3 font-mono text-lg text-white placeholder-slate-600 shadow-[0_0_15px_rgba(0,255,255,0.08)] transition-all disabled:opacity-50"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                  {(['half', 'double', 'max'] as const).map((action) => (
                    <button
                      key={action}
                      type="button"
                      disabled={isSpinning}
                      onClick={() => handleQuickBet(action)}
                      className="px-2 py-1 text-xs font-bold uppercase rounded bg-white/5 hover:bg-[#00FFFF]/20 text-[#00FFFF] border border-[#00FFFF]/30 transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      {action === 'half' ? '1/2' : action === 'double' ? '2x' : 'Max'}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <p className="mt-2 text-xs font-medium text-[#FF1493]">{errorMsg}</p>
              )}
            </div>

            {/* Side Selection Buttons */}
            <div className="space-y-3 pt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Choose Side & Flip
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
                {/* Heads Button */}
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => handleFlip('heads')}
                  className={`group relative flex items-center justify-between px-5 py-4 rounded-xl bg-[#0B0E14]/80 border-2 border-[#FF1493] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    selectedSide === 'heads' && isSpinning
                      ? 'shadow-[0_0_25px_rgba(255,20,147,0.6)] bg-[#FF1493]/15'
                      : 'hover:bg-[#FF1493]/10 hover:shadow-[0_0_20px_rgba(255,20,147,0.4)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#00FFFF]/10 border border-[#00FFFF] flex items-center justify-center font-black text-[#00FFFF] shadow-[0_0_10px_rgba(0,255,255,0.3)]">
                      H
                    </div>
                    <div className="text-left">
                      <div className="font-extrabold tracking-wide text-white group-hover:text-[#FF1493] transition-colors">
                        HEADS
                      </div>
                      <div className="text-xs text-slate-400">1.96x Payout</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono uppercase tracking-widest text-[#FF1493]">
                    Flip →
                  </span>
                </button>

                {/* Tails Button */}
                <button
                  type="button"
                  disabled={isSpinning}
                  onClick={() => handleFlip('tails')}
                  className={`group relative flex items-center justify-between px-5 py-4 rounded-xl bg-[#0B0E14]/80 border-2 border-[#FF1493] transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    selectedSide === 'tails' && isSpinning
                      ? 'shadow-[0_0_25px_rgba(255,20,147,0.6)] bg-[#FF1493]/15'
                      : 'hover:bg-[#FF1493]/10 hover:shadow-[0_0_20px_rgba(255,20,147,0.4)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#FF1493]/10 border border-[#FF1493] flex items-center justify-center font-black text-[#FF1493] shadow-[0_0_10px_rgba(255,20,147,0.3)]">
                      T
                    </div>
                    <div className="text-left">
                      <div className="font-extrabold tracking-wide text-white group-hover:text-[#FF1493] transition-colors">
                        TAILS
                      </div>
                      <div className="text-xs text-slate-400">1.96x Payout</div>
                    </div>
                  </div>
                  <span className="text-xs font-mono uppercase tracking-widest text-[#FF1493]">
                    Flip →
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Provably Fair Footer Tag */}
          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>House Edge: 2.0%</span>
            <span className="font-mono text-[#00FFFF]/80">MC-RNG VERIFIED</span>
          </div>
        </div>

        {/* Main Center Area: Multiplier + 3D Cyan Coin */}
        <div className="lg:col-span-7 relative flex flex-col items-center justify-center rounded-xl bg-[#0B0E14]/60 border border-white/5 p-8 overflow-hidden">
          {/* Result Toast Notification */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -25, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 350, damping: 25 }}
                className={`absolute top-5 z-30 px-6 py-3 rounded-xl border backdrop-blur-md flex items-center gap-3 ${
                  toast.type === 'win'
                    ? 'bg-emerald-950/80 border-emerald-400 text-emerald-300 shadow-[0_0_25px_rgba(52,211,153,0.65)]'
                    : 'bg-red-950/80 border-red-500 text-red-300 shadow-[0_0_25px_rgba(239,68,68,0.65)]'
                }`}
              >
                <span className="font-black tracking-wide text-base uppercase">
                  {toast.message}
                </span>
                {toast.subtext && (
                  <span className="font-mono text-sm opacity-90 border-l border-current/30 pl-3">
                    {toast.subtext}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Massive Multiplier Text */}
          <motion.div
            key={multiplier}
            initial={{ scale: 0.85, opacity: 0.6 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="text-5xl sm:text-6xl font-black font-mono tracking-tight text-[#FF1493] drop-shadow-[0_0_20px_rgba(255,20,147,0.65)] mb-8"
          >
            {multiplier}
          </motion.div>

          {/* 3D Glowing Cyan Coin Container */}
          <div className="relative flex items-center justify-center my-2" style={{ perspective: 1200 }}>
            {/* Outer Ambient Cyan Aura */}
            <motion.div
              animate={{
                scale: isSpinning ? [1, 1.25, 1] : [1, 1.08, 1],
                opacity: isSpinning ? [0.45, 0.85, 0.45] : [0.3, 0.5, 0.3],
              }}
              transition={{
                duration: isSpinning ? 0.6 : 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-[#00FFFF]/25 blur-2xl pointer-events-none"
            />

            {/* 3D Animated Coin */}
            <motion.div
              animate={
                isSpinning
                  ? {
                      rotateY: [0, 1800],
                      y: [0, -45, 0],
                      scale: [1, 1.12, 1],
                    }
                  : {
                      rotateY: coinFace === 'heads' ? 0 : 180,
                      y: [0, -6, 0],
                      scale: 1,
                    }
              }
              transition={
                isSpinning
                  ? {
                      duration: 2,
                      ease: [0.22, 1, 0.36, 1],
                    }
                  : {
                      rotateY: { duration: 0.4, ease: 'easeOut' },
                      y: { duration: 3, repeat: Infinity, ease: 'easeInOut' },
                    }
              }
              style={{ transformStyle: 'preserve-3d' }}
              className="relative w-40 h-40 sm:w-48 sm:h-48 cursor-pointer"
            >
              {/* FRONT FACE: HEADS (Cyan Diamond / Creeper Emblem) */}
              <div
                style={{ backfaceVisibility: 'hidden' }}
                className="absolute inset-0 rounded-full bg-gradient-to-br from-[#00FFFF] via-[#0891b2] to-[#0B0E14] p-2 shadow-[0_0_40px_rgba(0,255,255,0.65),inset_0_0_20px_rgba(255,255,255,0.5)] flex items-center justify-center"
              >
                <div className="w-full h-full rounded-full bg-[#0B0E14] border-4 border-[#00FFFF] flex flex-col items-center justify-center relative overflow-hidden">
                  {/* Pixel Grid Overlay */}
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'radial-gradient(#00FFFF 1px, transparent 1px)',
                      backgroundSize: '10px 10px',
                    }}
                  />
                  {/* Minecraft Pixel Diamond SVG */}
                  <svg
                    viewBox="0 0 16 16"
                    className="w-16 h-16 sm:w-20 sm:h-20 text-[#00FFFF] drop-shadow-[0_0_12px_rgba(0,255,255,0.9)]"
                    fill="currentColor"
                  >
                    <path d="M6 2h4v1h2v1h1v2h1v4h-1v2h-1v1h-2v1H6v-1H4v-1H3v-2H2V6h1V4h1V3h2V2zm1 2v1H5v2H4v2h1v2h2v1h2v-1h2V9h1V7h-1V5H9V4H7z" />
                  </svg>
                  <span className="mt-1 text-xs font-black tracking-[0.25em] text-[#00FFFF]">
                    HEADS
                  </span>
                </div>
              </div>

              {/* BACK FACE: TAILS (Cyan Pickaxe / Crown Emblem) */}
              <div
                style={{
                  backfaceVisibility: 'hidden',
                  transform: 'rotateY(180deg)',
                }}
                className="absolute inset-0 rounded-full bg-gradient-to-br from-[#00FFFF] via-[#FF1493] to-[#0B0E14] p-2 shadow-[0_0_40px_rgba(0,255,255,0.65),inset_0_0_20px_rgba(255,255,255,0.5)] flex items-center justify-center"
              >
                <div className="w-full h-full rounded-full bg-[#0B0E14] border-4 border-[#00FFFF] flex flex-col items-center justify-center relative overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'radial-gradient(#FF1493 1px, transparent 1px)',
                      backgroundSize: '10px 10px',
                    }}
                  />
                  {/* Pixel Crown / Sword Emblem */}
                  <svg
                    viewBox="0 0 16 16"
                    className="w-16 h-16 sm:w-20 sm:h-20 text-[#00FFFF] drop-shadow-[0_0_12px_rgba(0,255,255,0.9)]"
                    fill="currentColor"
                  >
                    <path d="M2 4h2v2h2V3h4v3h2V4h2v8H2V4zm2 4v2h8V8H4z" />
                  </svg>
                  <span className="mt-1 text-xs font-black tracking-[0.25em] text-[#FF1493]">
                    TAILS
                  </span>
                </div>
              </div>
            </motion.div>
          </div>

          {/* Prompt / Status Callout */}
          <div className="mt-8 text-center">
            <p className="text-lg sm:text-xl font-bold tracking-wide text-slate-200">
              {statusText}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Select Heads or Tails on the left to start the flip
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MinecraftCoinflip;