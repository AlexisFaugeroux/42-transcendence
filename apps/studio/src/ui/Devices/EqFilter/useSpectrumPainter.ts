import { gainToDb } from '@opendaw/lib-dsp';
import type { Address } from '@opendaw/lib-box';
import { type RefObject, useEffect } from 'react';
import { useProject } from '../../../contexts/ProjectContext';
import { FREQUENCY_AXIS, SPECTRUM_AXIS } from './response';

const STROKE = 'hsl(200 83% 60% / 0.8)';
const FILL = 'hsl(200 83% 60% / 0.04)';

// The bins are linear in frequency but the axis is logarithmic: at the top many bins share one
// pixel column (keep their peak), at the bottom one bin spans many columns (interpolate).
function plotSpectrum(
  context: CanvasRenderingContext2D,
  bins: Float32Array,
  sampleRate: number,
): void {
  const { canvas } = context;
  const width = (canvas.width = canvas.clientWidth * devicePixelRatio);
  const height = (canvas.height = canvas.clientHeight * devicePixelRatio);
  if (width === 0 || height === 0) return;

  const binWidth = sampleRate / (bins.length * 2);
  const toNorm = (energy: number) => Math.max(0, SPECTRUM_AXIS.unitToNorm(gainToDb(energy)));

  const path = new Path2D();
  let x0 = 0;
  let lastNorm = toNorm(bins[0]);
  let peak = 0;
  path.moveTo(0, (1 - lastNorm) * height);

  for (let i = 1; i < bins.length; i++) {
    peak = Math.max(peak, bins[i]);
    const x1 = Math.min(width, Math.floor(FREQUENCY_AXIS.unitToNorm(i * binWidth) * width));
    if (x0 < x1) {
      const norm = toNorm(peak);
      for (let x = 1; x <= x1 - x0; x++) {
        const t = x / (x1 - x0);
        path.lineTo(x0 + x, (1 - (lastNorm + (norm - lastNorm) * t)) * height);
      }
      lastNorm = norm;
      peak = 0;
      x0 = x1;
    }
    if (x1 >= width) break;
  }

  context.lineWidth = 1;
  context.strokeStyle = STROKE;
  context.stroke(path);
  path.lineTo(width, height);
  path.lineTo(0, height);
  path.closePath();
  context.fillStyle = FILL;
  context.fill(path);
}

// The engine only broadcasts the analyser while something listens to its address.
export function useSpectrumPainter(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  address: Address,
): void {
  const { project } = useProject();

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    const subscription = project.liveStreamReceiver.subscribeFloats(address, (bins) => {
      plotSpectrum(context, bins, project.engine.sampleRate);
    });

    return () => {
      subscription.terminate();
    };
  }, [canvasRef, address, project]);
}
