import { SunHourInputs, SunHourScore } from "@/types";

/**
 * SunHour scoring (0–100)
 *
 * Inputs:
 * - tempC: Ideal 22°C (18–26°C comfortable). Linear penalty outside this window.
 * - windKmh: Ideal <20km/h. Soft penalty from 20–35, steep after 35.
 * - rainMmOrProb: Ideal 0. Subtract up to 50 points if heavy (>6mm or >60% prob).
 * - uvIndex: Ideal <7. Mild penalty 7–9, steep >9.
 * - cloudPct: Ideal <40%. Linear penalty up to 60 points as cloud grows.
 *
 * Output: weighted blend scaled to 0–100.
 */
export function calculateSunHourScore(inputs: SunHourInputs): SunHourScore {
  const { tempC, windKmh, rainMmOrProb, uvIndex, cloudPct } = inputs;

  const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

  // Temperature: peak at 22, comfortable 18-26, penalise outside.
  const tempDelta = Math.abs(tempC - 22);
  const tempPenalty = clamp(tempDelta * 6, 0, 40); // up to 40 point hit if >28 or <16
  const tempScore = clamp(100 - tempPenalty, 0, 100);

  // Wind: linear penalty after 20km/h, steeper after 35.
  const windPenalty = windKmh <= 20 ? 0 : windKmh <= 35 ? (windKmh - 20) * 1.5 : (windKmh - 35) * 2.5 + 22.5;
  const windScore = clamp(100 - windPenalty, 0, 100);

  // Rain: heavy penalty. If value > 1 treat as mm, otherwise probability 0-1.
  const rainValue = rainMmOrProb > 1 ? rainMmOrProb : rainMmOrProb * 10;
  const rainPenalty = clamp(rainValue * 8, 0, 60);
  const rainScore = clamp(100 - rainPenalty, 0, 100);

  // UV: best <7, penalise above.
  const uvPenalty = uvIndex <= 7 ? 0 : (uvIndex - 7) * 6;
  const uvScore = clamp(100 - uvPenalty, 0, 100);

  // Cloud: best <40%, linear penalty after.
  const cloudPenalty = cloudPct <= 40 ? 0 : (cloudPct - 40) * 1.2;
  const cloudScore = clamp(100 - cloudPenalty, 0, 100);

  const weighted =
    tempScore * 0.32 +
    windScore * 0.18 +
    rainScore * 0.24 +
    uvScore * 0.14 +
    cloudScore * 0.12;

  const score = Math.round(clamp(weighted, 0, 100));
  const band =
    score >= 90 ? "Perfect" : score >= 70 ? "Good" : score >= 50 ? "Fair" : "Indoor";
  const reasons = [
    `Comfort temp score ${tempScore}`,
    `Wind moderation ${windScore}`,
    `Rain impact ${rainScore}`,
    `UV safety ${uvScore}`,
    `Sky clarity ${cloudScore}`,
  ];
  return { score, band, reasons };
}

export const sunHourExplainer = `
SunHour blends live weather into a single suitability score for outdoor activations.

- Temperature: 22°C is the sweet spot. Comfort declines quickly below 16°C or above 28°C.
- Wind: anything above 20km/h gradually reduces comfort; >35km/h is heavily penalised.
- Rain: every mm (or 10% probability) subtracts up to 60 points. Wet days drop quickly.
- UV: below 7 is ideal. Higher UV subtracts points for guest comfort and safety.
- Cloud: light cloud (<40%) is fine; heavy cloudiness reduces vibrancy.

Scores:
- 90–100 Perfect
- 70–89 Good
- 50–69 Fair
- <50 Indoor preferred.
`;
