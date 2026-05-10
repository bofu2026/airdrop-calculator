/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calculator, 
  TrendingUp, 
  ShieldAlert, 
  Info, 
  RefreshCw, 
  BarChart3, 
  HelpCircle,
  TrendingDown,
  Percent,
  Coins,
  ArrowRight
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { cn } from './lib/utils';
import { 
  AirdropParams, 
  calculateAirdropValue, 
  DEFAULT_PARAMS, 
  PAPER_BASELINE 
} from './lib/calculator';

const TOOLTIPS = {
  St: "Pre-event reference price of the token.",
  K: "Exercise price or acquisition cost of the option.",
  T: "Time until the airdrop event arrives (in days/years).",
  r: "Risk-free interest rate used for discounting.",
  sigma: "Diffusive (daily normal) volatility of the token price.",
  lambdaJ: "Expected number of price jumps per year (Poisson intensity).",
  muJ: "Average magnitude of a price jump (log return).",
  sigmaJ: "Volatility of the jump magnitude.",
  deltaAlpha: "Expected price dilution/selling pressure from the airdrop supply.",
  pt: "Probability that a specific wallet is eligible for the airdrop.",
  Nt: "Total number of tokens expected to be allocated to the wallet.",
  Gt: "Percentage of the allocation that is tradable immediately upon receipt."
};

export default function App() {
  const [params, setParams] = useState<AirdropParams>(DEFAULT_PARAMS);
  const [results, setResults] = useState(calculateAirdropValue(DEFAULT_PARAMS));
  const [isCalculating, setIsCalculating] = useState(false);

  const updateParam = (key: keyof AirdropParams, value: number) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  // Debounced calculation
  useEffect(() => {
    setIsCalculating(true);
    const timer = setTimeout(() => {
      const res = calculateAirdropValue(params, 15000);
      setResults(res);
      setIsCalculating(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [params]);

  const sensitivityData = useMemo(() => {
    // Generate sensitivity for Eligibility Probability (pt)
    const ptRange = Array.from({ length: 11 }, (_, i) => i * 0.1);
    return ptRange.map(ptVal => {
      const sim = calculateAirdropValue({ ...params, pt: ptVal }, 2000);
      return {
        pt: (ptVal * 100).toFixed(0) + '%',
        at: sim.airdropValueUsd,
        ct: sim.optionValueUsd,
      };
    });
  }, [params.St, params.Nt, params.K, params.sigma]); // Critical dependencies only to avoid excessive computation

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-slate-200 font-sans selection:bg-indigo-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-[1600px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Calculator className="text-white w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white leading-none">Airdrop Quant</h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-semibold mt-1">Jump-Diffusion Pricing Model</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium">
              <span className={cn("w-2 h-2 rounded-full", isCalculating ? "bg-amber-400 animate-pulse" : "bg-emerald-400")} />
              {isCalculating ? "Calculating Path..." : "System Ready"}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Sidebar Parameters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="bg-[#141417] border border-white/5 rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-white/5 flex items-center justify-between">
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                Parameters
              </h2>
              <button 
                onClick={() => setParams(DEFAULT_PARAMS)}
                className="text-[10px] text-slate-500 hover:text-white transition-colors flex items-center gap-1 uppercase font-bold"
              >
                <RefreshCw className="w-3 h-3" /> Reset
              </button>
            </div>

            <div className="p-5 space-y-8 max-h-[calc(100vh-220px)] overflow-y-auto custom-scrollbar">
              {/* Market Parameters */}
              <div>
                <LabelGroup title="Token Market" icon={<Coins className="w-3 h-3" />} />
                <div className="space-y-4 mt-4">
                  <Input 
                    label="Reference Price (St)" 
                    value={params.St} 
                    onChange={v => updateParam('St', v)} 
                    step={0.01} 
                    unit="$"
                    tooltip={TOOLTIPS.St}
                  />
                  <Input 
                    label="Volatility (σ)" 
                    value={params.sigma} 
                    onChange={v => updateParam('sigma', v)} 
                    step={0.05} 
                    tooltip={TOOLTIPS.sigma}
                  />
                  <Input 
                    label="Jump Intensity (λ)" 
                    value={params.lambdaJ} 
                    onChange={v => updateParam('lambdaJ', v)} 
                    step={0.1} 
                    tooltip={TOOLTIPS.lambdaJ}
                  />
                  <Input 
                    label="Mean Jump Size (μJ)" 
                    value={params.muJ} 
                    onChange={v => updateParam('muJ', v)} 
                    step={0.01} 
                    tooltip={TOOLTIPS.muJ}
                  />
                </div>
              </div>

              {/* Airdrop Design */}
              <div>
                <LabelGroup title="Airdrop Design" icon={<RefreshCw className="w-3 h-3" />} />
                <div className="space-y-4 mt-4">
                  <Input 
                    label="Tokens Allocation (Nt)" 
                    value={params.Nt} 
                    onChange={v => updateParam('Nt', v)} 
                    step={100} 
                    tooltip={TOOLTIPS.Nt}
                  />
                  <Input 
                    label="Tradable Share (Gt)" 
                    value={params.Gt} 
                    onChange={v => updateParam('Gt', v)} 
                    step={0.05} 
                    max={1}
                    unit="%"
                    tooltip={TOOLTIPS.Gt}
                  />
                  <Input 
                    label="Eligibility Prob (pt)" 
                    value={params.pt} 
                    onChange={v => updateParam('pt', v)} 
                    step={0.05} 
                    max={1}
                    unit="%"
                    tooltip={TOOLTIPS.pt}
                  />
                  <Input 
                    label="Dilution (δα)" 
                    value={params.deltaAlpha} 
                    onChange={v => updateParam('deltaAlpha', v)} 
                    step={0.01} 
                    max={0.5}
                    unit="%"
                    tooltip={TOOLTIPS.deltaAlpha}
                  />
                </div>
              </div>

              {/* Contract Term */}
              <div>
                <LabelGroup title="Contract Terms" icon={<ShieldAlert className="w-3 h-3" />} />
                <div className="space-y-4 mt-4">
                  <Input 
                    label="Strike Price (K)" 
                    value={params.K} 
                    onChange={v => updateParam('K', v)} 
                    step={500} 
                    unit="$"
                    tooltip={TOOLTIPS.K}
                  />
                  <Input 
                    label="Horizon (T)" 
                    value={params.T * 365} 
                    onChange={v => updateParam('T', v / 365)} 
                    step={1} 
                    unit="days"
                    tooltip={TOOLTIPS.T}
                  />
                  <Input 
                    label="Risk-Free Rate (r)" 
                    value={params.r} 
                    onChange={v => updateParam('r', v)} 
                    step={0.01} 
                    max={0.2}
                    unit="%"
                    tooltip={TOOLTIPS.r}
                  />
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Dashboard Content */}
        <section className="lg:col-span-9 space-y-6">
          
          {/* Top Result Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            <StatCard 
              label="Airdrop Equity (At)" 
              value={results.airdropValueUsd} 
              icon={<TrendingUp className="text-emerald-400" />}
              color="emerald"
              description="Expected discounted payout"
            />
            <StatCard 
              label="Option Value (Ct)" 
              value={results.optionValueUsd} 
              icon={<Coins className="text-indigo-400" />}
              color="indigo"
              description="Theoretical pricing via Monte Carlo"
            />
            <StatCard 
              label="Monetary Discount" 
              value={results.monetaryDiscount} 
              icon={<TrendingDown className="text-rose-400" />}
              color="rose"
              description="Gap due to optionality/strike"
            />
            <StatCard 
              label="Ct / At Ratio" 
              value={results.optionToEquityRatio * 100} 
              isPercent
              icon={<Percent className="text-amber-400" />}
              color="amber"
              description="Relative option premium"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            
            {/* Visual Charts */}
            <div className="bg-[#141417] border border-white/5 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="font-bold text-white text-base">Sensitivity Analysis</h3>
                  <p className="text-xs text-slate-500">How Eligibility Probability (pt) affects valuation</p>
                </div>
                <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest">
                  <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Option (Ct)</div>
                  <div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Equity (At)</div>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sensitivityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorAt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis 
                      dataKey="pt" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 10 }}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 10 }}
                      tickFormatter={(v) => `$${v.toLocaleString()}`}
                    />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontSize: '12px' }}
                      itemStyle={{ padding: '0px' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="at" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorAt)" 
                    />
                    <Area 
                      type="monotone" 
                      dataKey="ct" 
                      stroke="#6366f1" 
                      strokeWidth={2}
                      fillOpacity={1} 
                      fill="url(#colorCt)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Baseline Comparison */}
            <div className="bg-[#141417] border border-white/5 rounded-3xl p-6 shadow-xl flex flex-col">
              <div className="mb-6">
                <h3 className="font-bold text-white text-base">Benchmark Comparison</h3>
                <p className="text-xs text-slate-500">Current results vs. Paper Baseline (Hyperliquid Med-Wallet)</p>
              </div>
              
              <div className="flex-1 space-y-4">
                <ComparisonRow 
                  label="Equity Value (At)" 
                  current={results.airdropValueUsd} 
                  baseline={PAPER_BASELINE.airdropValueUsd} 
                />
                <ComparisonRow 
                  label="Option Value (Ct)" 
                  current={results.optionValueUsd} 
                  baseline={PAPER_BASELINE.optionValueUsd} 
                />
                <ComparisonRow 
                  label="Monetary Discount" 
                  current={results.monetaryDiscount} 
                  baseline={PAPER_BASELINE.monetaryDiscount} 
                />
                <ComparisonRow 
                  label="Ct / At Ratio" 
                  current={results.optionToEquityRatio} 
                  baseline={PAPER_BASELINE.optionToEquityRatio} 
                  isPercent
                />
              </div>

              <div className="mt-6 pt-6 border-t border-white/5">
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 transition-all hover:bg-indigo-500/10">
                  <Info className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-indigo-300">Quant Insight</h4>
                    <p className="text-[11px] leading-relaxed text-indigo-100/60 mt-1">
                      The "Monetary Discount" represents the value loss caused by the uncertainty of eligibility 
                      and the required payout threshold (K). In higher volatility regimes, Ct as a % of At 
                      tends to increase significantly.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Model Explanation */}
          <div className="p-8 rounded-[40px] bg-gradient-to-br from-indigo-600 to-purple-800 text-white shadow-2xl relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <BarChart3 className="w-6 h-6" />
                <h3 className="text-xl font-bold tracking-tight">Understanding the Jump-Diffusion Model</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white/90">Monte Carlo Simulation</h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    We simulate 15,000 potential price paths. Each path accounts for normal market fluctuations 
                    plus random "shocks" or jumps that typify crypto token events.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white/90">Airdrop Dilution</h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    The parameter δα captures the price correction occurring upon token release. It models the selling pressure 
                    from recipients rushing to realize gains.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white/90">Option Mechanics</h4>
                  <p className="text-xs text-white/60 leading-relaxed">
                    The calculator treats an airdrop as a derivative. You only realize value if (A) you are eligible and 
                    (B) the token's value exceeds your cumulative effort costs (K).
                  </p>
                </div>
              </div>
            </div>
            {/* Abstract Decorative Element */}
            <div className="absolute top-[-20%] right-[-10%] w-80 h-80 bg-white/10 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute bottom-[-10%] left-[-5%] w-60 h-60 bg-indigo-400/20 blur-[80px] rounded-full pointer-events-none" />
          </div>
        </section>
      </main>
    </div>
  );
}

// Helper Components
function LabelGroup({ title, icon }: { title: string, icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 border-b border-white/5 pb-2">
      {icon}
      {title}
    </div>
  );
}

function Input({ label, value, onChange, step = 1, min = 0, max = 1000000, unit, tooltip }: any) {
  return (
    <div className="group space-y-2">
      <div className="flex justify-between items-center group-focus-within:translate-x-1 transition-transform">
        <div className="flex items-center gap-1.5">
          <label className="text-[11px] font-bold text-slate-400 group-hover:text-slate-200 transition-colors uppercase tracking-tight">{label}</label>
          <div className="relative group/tip">
            <HelpCircle className="w-3 h-3 text-slate-600 hover:text-indigo-400 cursor-help" />
            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-48 p-2 bg-[#18181b] border border-white/10 rounded-lg text-[10px] text-slate-300 opacity-0 group-hover/tip:opacity-100 transition-opacity pointer-events-none z-50 shadow-2xl">
              {tooltip}
            </div>
          </div>
        </div>
      </div>
      <div className="relative">
        <input 
          type="number" 
          value={Number(value.toFixed(4))}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          step={step}
          className="w-full bg-black/40 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500/50 hover:border-white/20 transition-all font-mono"
        />
        {unit && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-500 pointer-events-none uppercase">
            {unit}
          </span>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, color, description, isPercent }: any) {
  const colors: any = {
    emerald: "from-emerald-500/10 to-emerald-500/5 border-emerald-500/20 text-emerald-400",
    indigo: "from-indigo-500/10 to-indigo-500/5 border-indigo-500/20 text-indigo-400",
    rose: "from-rose-500/10 to-rose-500/5 border-rose-500/20 text-rose-400",
    amber: "from-amber-500/10 to-amber-500/5 border-amber-500/20 text-amber-400"
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("bg-gradient-to-br border rounded-3xl p-6 relative overflow-hidden transition-all hover:scale-[1.02]", colors[color])}
    >
      <div className="flex justify-between items-start mb-4">
        <div className="p-2 rounded-xl bg-white/5 border border-white/10">
          {React.cloneElement(icon, { className: "w-5 h-5" })}
        </div>
        <div className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</div>
      </div>
      <div className="text-2xl font-bold text-white tracking-tight flex items-baseline gap-1">
        {!isPercent && <span className="text-sm font-medium text-slate-400">$</span>}
        {value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        {isPercent && <span className="text-sm font-medium text-slate-400">%</span>}
      </div>
      <p className="text-[10px] text-slate-500 font-medium mt-2 flex items-center gap-1.5 uppercase transition-all">
        <ArrowRight className="w-2.5 h-2.5" />
        {description}
      </p>
    </motion.div>
  );
}

function ComparisonRow({ label, current, baseline, isPercent }: any) {
  const diff = current - baseline;
  const pctDiff = (diff / baseline) * 100;
  
  return (
    <div className="group">
      <div className="flex justify-between items-end mb-2">
        <span className="text-xs font-bold text-slate-400 group-hover:text-slate-200 transition-colors uppercase tracking-tight">{label}</span>
        <div className="flex flex-col items-end">
          <span className="text-sm font-bold text-white">
            {isPercent ? `${(current * 100).toFixed(2)}%` : `$${current.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          </span>
          <span className={cn("text-[9px] font-bold uppercase", diff >= 0 ? "text-emerald-400" : "text-rose-400")}>
            {diff >= 0 ? "+" : ""}{isPercent ? `${(diff * 100).toFixed(2)}%` : `$${diff.toLocaleString()}`} ({pctDiff.toFixed(1)}%)
          </span>
        </div>
      </div>
      <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden relative">
        <div 
          className="absolute left-0 top-0 h-full bg-indigo-500/50 rounded-full transition-all duration-500" 
          style={{ width: `${Math.min(100, (current / baseline) * 50)}%` }} 
        />
        <div 
          className="absolute left-1/2 top-0 h-full w-[1px] bg-white/20 z-10"
        />
      </div>
    </div>
  );
}

