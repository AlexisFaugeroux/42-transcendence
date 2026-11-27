import clsx from 'clsx';
import type { JSX } from 'react';
import styles from './EqGrid.module.scss';
import { FREQUENCY_AXIS, FREQUENCY_TICKS, GAIN_AXIS, GAIN_TICKS } from './response';

const percent = (norm: number): string => `${(norm * 100).toFixed(3)}%`;
const formatHertz = (hz: number): string => (hz >= 1_000 ? `${String(hz / 1_000)}k` : String(hz));

// Coordinates are percentages, so the grid follows the canvases without measuring anything.
// Labels sit outside the plot area, in the screen's padding (`overflow: visible`).
export function EqGrid(): JSX.Element {
  return (
    <svg className={styles.grid} aria-hidden>
      {FREQUENCY_TICKS.map((hz, index) => {
        const x = percent(FREQUENCY_AXIS.unitToNorm(hz));
        const anchor =
          index === 0 ? 'start' : index === FREQUENCY_TICKS.length - 1 ? 'end' : 'middle';
        return (
          <g key={hz}>
            <line className={styles.line} x1={x} x2={x} y1="0" y2="100%" />
            <text className={styles.label} x={x} y={-3} textAnchor={anchor}>
              {formatHertz(hz)}
            </text>
          </g>
        );
      })}
      {GAIN_TICKS.map((db) => {
        const y = percent(1 - GAIN_AXIS.unitToNorm(db));
        return (
          <g key={db}>
            <line
              className={clsx(styles.line, db === 0 && styles.zero)}
              x1="0"
              x2="100%"
              y1={y}
              y2={y}
            />
            <text className={styles.label} x={-3} y={y} textAnchor="end" dominantBaseline="middle">
              {db}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
