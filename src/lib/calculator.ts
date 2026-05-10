/**
 * Core calculation logic for Airdrop Pricing
 * Based on 'Crypto Airdrop Pricing' research paper
 */

export interface AirdropParams {
  St: number;       // Pre-event reference price
  K: number;        // Strike price
  T: number;        // Time to maturity (years)
  r: number;        // Risk-free rate
  sigma: number;    // Diffusive volatility
  lambdaJ: number;  // Jump intensity (per year)
  muJ: number;      // Mean jump size (log return)
  sigmaJ: number;   // Jump volatility
  deltaAlpha: number; // Event dilution parameter
  pt: number;       // Eligibility probability
  Nt: number;       // Expected token allocation
  Gt: number;       // Tradable fraction
}

export interface CalculationResult {
  airdropValueUsd: number;
  optionValueUsd: number;
  monetaryDiscount: number;
  optionToEquityRatio: number;
}

/**
 * Box-Muller transform for generating standard normal random numbers
 */
function randomNormal(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

/**
 * Poisson random number generator
 */
function randomPoisson(lambda: number): number {
  let L = Math.exp(-lambda);
  let p = 1.0;
  let k = 0;
  do {
    k++;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

export function calculateAirdropValue(
  params: AirdropParams,
  numSimulations: number = 10000
): CalculationResult {
  const {
    St, K, T, r, sigma, lambdaJ, muJ, sigmaJ, deltaAlpha, pt, Nt, Gt
  } = params;

  let totalAirdropPayoff = 0;
  let totalOptionPayoff = 0;

  const kappaJ = muJ; // Following formula (54) logic from prompt

  for (let i = 0; i < numSimulations; i++) {
    // Eligibility indicator
    const isEligible = Math.random() < pt;

    if (!isEligible) {
      continue;
    }

    // Gaussian shock
    const Z = randomNormal();

    // Poisson jump count
    const nJumps = randomPoisson(lambdaJ * T);

    // Jump magnitudes
    let jumpSum = 0;
    for (let j = 0; j < nJumps; j++) {
      jumpSum += (muJ + sigmaJ * randomNormal());
    }

    // Formula (54) adaptation
    const exponentTerm = (r - lambdaJ * kappaJ - 0.5 * Math.pow(sigma, 2)) * T
                        + sigma * Math.sqrt(T) * Z
                        + jumpSum;
    
    const ST_a = St * (1 - deltaAlpha) * Math.exp(exponentTerm);
    
    // Mean-scaling approximation
    const effectiveValue = Nt * Gt * ST_a;
    
    totalAirdropPayoff += effectiveValue;
    totalOptionPayoff += Math.max(effectiveValue - K, 0);
  }

  const discountFactor = Math.exp(-r * T);
  const airdropValueUsd = (totalAirdropPayoff / numSimulations) * discountFactor;
  const optionValueUsd = (totalOptionPayoff / numSimulations) * discountFactor;

  return {
    airdropValueUsd,
    optionValueUsd,
    monetaryDiscount: airdropValueUsd - optionValueUsd,
    optionToEquityRatio: airdropValueUsd > 0 ? (optionValueUsd / airdropValueUsd) : 0,
  };
}

export const PAPER_BASELINE = {
  airdropValueUsd: 11650.45,
  optionValueUsd: 4334.86,
  monetaryDiscount: 7315.59,
  optionToEquityRatio: 0.3720,
};

export const DEFAULT_PARAMS: AirdropParams = {
  St: 4.33,
  K: 10000.0,
  T: 30 / 365,
  r: 0.04,
  sigma: 1.10,
  lambdaJ: 4.0,
  muJ: -0.08,
  sigmaJ: 0.18,
  deltaAlpha: 0.10,
  pt: 0.75,
  Nt: 4000.0,
  Gt: 1.00,
};
