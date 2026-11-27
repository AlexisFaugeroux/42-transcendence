import { RevampDeviceBoxAdapter } from '@opendaw/studio-adapters';
import clsx from 'clsx';
import { type JSX, useEffect, useMemo, useRef, useState } from 'react';
import { useProject } from '../../contexts/ProjectContext';
import { MsnParamToggle } from '../components/MsnParamToggle/MsnParamToggle';
import { MsnParamValue } from '../components/MsnParamValue/MsnParamValue';
import { StudioIcon } from '../components/StudioIcon/StudioIcon';
import type { DeviceProps } from './deviceRegistry';
import { type Band, bandControls, getBands } from './EqFilter/bands';
import { EqGrid } from './EqFilter/EqGrid';
import { useCurvesPainter } from './EqFilter/useCurvesPainter';
import { useSpectrumPainter } from './EqFilter/useSpectrumPainter';
import styles from './EqFilterDevice.module.scss';

function BandColumn({ band }: { band: Band }): JSX.Element {
  const { enabled } = band.params;
  const [isEnabled, setIsEnabled] = useState(() => enabled.getValue());

  useEffect(() => {
    const sub = enabled.catchupAndSubscribe((obs) => {
      setIsEnabled(obs.getValue());
    });

    return () => {
      sub.terminate();
    };
  }, [enabled]);

  return (
    <div className={clsx(styles.band, !isEnabled && styles.off)}>
      <MsnParamToggle
        param={enabled}
        color={band.color.full}
        label={<StudioIcon name={band.icon} size={12} />}
        size="small"
      />
      <div className={styles.values}>
        {bandControls(band).map((param) => (
          <MsnParamValue key={param.name} param={param} />
        ))}
      </div>
    </div>
  );
}

export function EqFilterDevice({ effect }: DeviceProps): JSX.Element {
  const { project } = useProject();
  const revamp = project.boxAdapters.adapterFor(effect.box, RevampDeviceBoxAdapter);
  const bands = useMemo(() => getBands(revamp), [revamp]);
  const spectrumAddress = useMemo(() => revamp.spectrum, [revamp]);
  const spectrumRef = useRef<HTMLCanvasElement>(null);
  const curvesRef = useRef<HTMLCanvasElement>(null);

  useSpectrumPainter(spectrumRef, spectrumAddress);
  useCurvesPainter(curvesRef, bands);

  return (
    <div className={styles.eq}>
      <div className={styles.screen}>
        <div className={styles.plot}>
          <EqGrid />
          <canvas ref={spectrumRef} />
          <canvas ref={curvesRef} />
        </div>
      </div>
      <div className={styles.bands}>
        {bands.map((band) => (
          <BandColumn key={band.params.frequency.name} band={band} />
        ))}
      </div>
    </div>
  );
}
