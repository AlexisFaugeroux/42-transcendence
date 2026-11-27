import { CanvasUnitPainter } from '@opendaw/studio-core';
import { type RefObject, useEffect } from 'react';
import { type Band, bandParameters } from './bands';
import {
  computeBandResponse,
  createNormalizedFrequencies,
  FREQUENCY_AXIS,
  GAIN_AXIS,
} from './response';

interface Buffers {
  frequencies: Float32Array;
  magnitudes: Float32Array;
  phases: Float32Array;
  total: Float32Array;
}

const createBuffers = (width: number): Buffers => ({
  frequencies: createNormalizedFrequencies(width),
  magnitudes: new Float32Array(width),
  phases: new Float32Array(width),
  total: new Float32Array(width),
});

// Draws one filled curve per enabled band plus their sum, the response actually applied.
// Repaints only when a band parameter changes, never on React renders.
export function useCurvesPainter(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  bands: readonly Band[],
): void {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let buffers: Buffers | null = null;

    const painter = new CanvasUnitPainter(canvas, FREQUENCY_AXIS, GAIN_AXIS, (unitPainter) => {
      const { actualHeight, context } = unitPainter;
      const width = Math.ceil(unitPainter.actualWidth);
      buffers = buffers?.frequencies.length === width ? buffers : createBuffers(width);
      const { frequencies, magnitudes, phases, total } = buffers;
      const zeroY = unitPainter.unitToY(0);

      context.lineWidth = 1;
      context.globalCompositeOperation = 'lighten';
      total.fill(0);

      for (const band of bands) {
        if (!band.params.enabled.getControlledValue()) continue;
        computeBandResponse(band, frequencies, magnitudes, phases);

        const curve = new Path2D();
        for (let x = 0; x < width; x++) {
          total[x] += magnitudes[x];
          const y = unitPainter.unitToY(magnitudes[x]);
          if (x === 0) curve.moveTo(x, y);
          else curve.lineTo(x, y);
        }

        const area = new Path2D(curve);
        area.lineTo(width, zeroY);
        area.lineTo(0, zeroY);
        area.closePath();

        const gradient = context.createLinearGradient(0, 0, 0, actualHeight);
        gradient.addColorStop(0, band.color.fillEdge);
        gradient.addColorStop(0.5, band.color.fillCenter);
        gradient.addColorStop(1, band.color.fillEdge);
        context.fillStyle = gradient;
        context.fill(area);
        context.strokeStyle = band.color.line;
        context.stroke(curve);
      }

      const sum = new Path2D();
      for (let x = 0; x < width; x++) {
        const y = Math.round(unitPainter.unitToY(total[x])) - 0.5;
        if (x === 0) sum.moveTo(x, y);
        else sum.lineTo(x, y);
      }
      context.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      context.stroke(sum);
    });

    const subscriptions = bands.flatMap((band) =>
      bandParameters(band).map((param) => param.subscribe(painter.requestUpdate)),
    );

    return () => {
      subscriptions.forEach((subscription) => {
        subscription.terminate();
      });
      painter.terminate();
    };
  }, [canvasRef, bands]);
}
