import type {
  AutomatableParameterFieldAdapter,
  BellParameters,
  PassParameters,
  RevampDeviceBoxAdapter,
  ShelfParameters,
} from '@opendaw/studio-adapters';
import type { StudioIconLabel } from '../../components/StudioIcon/types';

export interface BandColor {
  full: string;
  line: string;
  fillEdge: string;
  fillCenter: string;
}

interface BandBase {
  icon: StudioIconLabel;
  color: BandColor;
}

export type Band = BandBase &
  (
    | { kind: 'highPass' | 'lowPass'; params: PassParameters }
    | { kind: 'lowShelf' | 'highShelf'; params: ShelfParameters }
    | { kind: 'bell'; params: BellParameters }
  );

// Same palette as openDAW: one hue per band, spread from red to purple.
const bandColor = (index: number): BandColor => {
  const hue = (10 + (320 * index) / 7).toFixed(1);
  const hsl = (alpha: number) => `hsl(${hue} 90% 66% / ${String(alpha)})`;
  return { fillCenter: hsl(0.01), fillEdge: hsl(0.3), full: hsl(1), line: hsl(0.08) };
};

export function getBands(adapter: RevampDeviceBoxAdapter): readonly Band[] {
  const { highBell, highPass, highShelf, lowBell, lowPass, lowShelf, midBell } =
    adapter.namedParameter;

  return [
    { color: bandColor(0), icon: 'highPass', kind: 'highPass', params: highPass },
    { color: bandColor(1), icon: 'lowShelf', kind: 'lowShelf', params: lowShelf },
    { color: bandColor(2), icon: 'peak', kind: 'bell', params: lowBell },
    { color: bandColor(3), icon: 'peak', kind: 'bell', params: midBell },
    { color: bandColor(4), icon: 'peak', kind: 'bell', params: highBell },
    { color: bandColor(5), icon: 'highShelf', kind: 'highShelf', params: highShelf },
    { color: bandColor(6), icon: 'lowPass', kind: 'lowPass', params: lowPass },
  ];
}

export function bandParameters(band: Band): AutomatableParameterFieldAdapter[] {
  return Object.values(band.params);
}

// The values shown under each band, top to bottom, in openDAW's order.
export function bandControls(band: Band): AutomatableParameterFieldAdapter<number>[] {
  switch (band.kind) {
    case 'highPass':
    case 'lowPass':
      return [band.params.frequency, band.params.order, band.params.q];
    case 'lowShelf':
    case 'highShelf':
      return [band.params.frequency, band.params.gain];
    case 'bell':
      return [band.params.frequency, band.params.gain, band.params.q];
  }
}
