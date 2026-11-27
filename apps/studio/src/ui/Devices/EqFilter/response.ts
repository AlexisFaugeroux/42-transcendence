import { BiquadCoeff, gainToDb } from '@opendaw/lib-dsp';
import { LinearScale, LogScale } from '@opendaw/studio-core';
import type { Band } from './bands';

export const FREQUENCY_AXIS = new LogScale(20, 20_000);
export const GAIN_AXIS = new LinearScale(-27, 27);
export const SPECTRUM_AXIS = new LinearScale(-60, -3);

export const FREQUENCY_TICKS = [20, 50, 100, 200, 500, 1_000, 2_000, 5_000, 10_000, 20_000];
export const GAIN_TICKS = [-24, -18, -12, -6, 0, 6, 12, 18, 24];

// The curves are computed from the filter coefficients, not measured on the audio, so this rate
// is only the resolution of the math: it must stay above 40 kHz (twice the top of the axis).
const CURVE_SAMPLE_RATE = 96_000;

const biquad = new BiquadCoeff();

export function createNormalizedFrequencies(count: number): Float32Array {
  const frequencies = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    frequencies[i] = FREQUENCY_AXIS.normToUnit(i / (count - 1)) / CURVE_SAMPLE_RATE;
  }
  return frequencies;
}

// Writes the band's magnitude response, in dB, for each normalized frequency.
export function computeBandResponse(
  band: Band,
  frequencies: Float32Array,
  magnitudes: Float32Array,
  phases: Float32Array,
): void {
  const frequency = band.params.frequency.getControlledValue() / CURVE_SAMPLE_RATE;
  let stages = 1;

  switch (band.kind) {
    case 'highPass':
      biquad.setHighpassParams(frequency, band.params.q.getControlledValue());
      stages = band.params.order.getControlledValue() + 1;
      break;
    case 'lowPass':
      biquad.setLowpassParams(frequency, band.params.q.getControlledValue());
      stages = band.params.order.getControlledValue() + 1;
      break;
    case 'lowShelf':
      biquad.setLowShelfParams(frequency, band.params.gain.getControlledValue());
      break;
    case 'highShelf':
      biquad.setHighShelfParams(frequency, band.params.gain.getControlledValue());
      break;
    case 'bell':
      biquad.setPeakingParams(
        frequency,
        band.params.q.getControlledValue(),
        band.params.gain.getControlledValue(),
      );
      break;
  }

  biquad.getFrequencyResponse(frequencies, magnitudes, phases);

  // The engine cascades `order + 1` identical biquads (12 dB/oct each). Cascading multiplies the
  // gains, so in dB one stage's curve is simply scaled by the number of stages.
  for (let i = 0; i < magnitudes.length; i++) {
    magnitudes[i] = gainToDb(magnitudes[i]) * stages;
  }
}
