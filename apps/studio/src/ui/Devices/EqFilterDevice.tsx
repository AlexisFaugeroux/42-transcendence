import type { AutomatableParameterFieldAdapter } from '@opendaw/studio-adapters';
import { RevampDeviceBoxAdapter } from '@opendaw/studio-adapters';
import clsx from 'clsx';
import { type JSX, type ReactNode, useEffect, useState } from 'react';
import { useProject } from '../../contexts/ProjectContext';
import { MsnParamKnob } from '../components/MsnParamKnob/MsnParamKnob';
import { MsnParamSelect } from '../components/MsnParamSelect/MsnParamSelect';
import { MsnParamToggle } from '../components/MsnParamToggle/MsnParamToggle';
import type { DeviceProps } from './deviceRegistry';
import styles from './EqFilterDevice.module.scss';

// Pente des filtres passe-haut / passe-bas : l'index 0..3 du paramètre `order`,
// dans le même ordre que le StringMapping du SDK (12 / 24 / 36 / 48 dB/oct).
const SLOPE_OPTIONS = ['12', '24', '36', '48'].map((db, index) => ({
  label: `${db} dB`,
  value: index,
}));

interface BandProps {
  enabled: AutomatableParameterFieldAdapter<boolean>;
  label: string;
  children: ReactNode;
}

// Une bande désactivée reste éditable : on la grise seulement, pour qu'on puisse
// la régler avant de l'activer.
function Band({ enabled, label, children }: BandProps): JSX.Element {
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
      <MsnParamToggle param={enabled} label={label} column size="small" />
      {children}
    </div>
  );
}

export function EqFilterDevice({ effect }: DeviceProps): JSX.Element {
  const { project } = useProject();
  const revamp = project.boxAdapters.adapterFor(effect.box, RevampDeviceBoxAdapter);
  const { highBell, highPass, highShelf, lowBell, lowPass, lowShelf, midBell } =
    revamp.namedParameter;

  return (
    <div className={styles.eq}>
      <Band enabled={highPass.enabled} label="HP">
        <MsnParamKnob
          param={highPass.frequency}
          label="Freq"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamKnob
          param={highPass.q}
          label="Q"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamSelect param={highPass.order} options={SLOPE_OPTIONS} />
      </Band>
      <Band enabled={lowShelf.enabled} label="LS">
        <MsnParamKnob
          param={lowShelf.frequency}
          label="Freq"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamKnob
          param={lowShelf.gain}
          label="Gain"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
      </Band>
      {[
        { bell: lowBell, label: 'Lo' },
        { bell: midBell, label: 'Mid' },
        { bell: highBell, label: 'Hi' },
      ].map(({ bell, label }) => (
        <Band key={label} enabled={bell.enabled} label={label}>
          <MsnParamKnob
            param={bell.frequency}
            label="Freq"
            size="small"
            disabled={false}
            color="var(--accent)"
          />
          <MsnParamKnob
            param={bell.gain}
            label="Gain"
            size="small"
            disabled={false}
            color="var(--accent)"
          />
          <MsnParamKnob
            param={bell.q}
            label="Q"
            size="small"
            disabled={false}
            color="var(--accent)"
          />
        </Band>
      ))}
      <Band enabled={highShelf.enabled} label="HS">
        <MsnParamKnob
          param={highShelf.frequency}
          label="Freq"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamKnob
          param={highShelf.gain}
          label="Gain"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
      </Band>
      <Band enabled={lowPass.enabled} label="LP">
        <MsnParamKnob
          param={lowPass.frequency}
          label="Freq"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamKnob
          param={lowPass.q}
          label="Q"
          size="small"
          disabled={false}
          color="var(--accent)"
        />
        <MsnParamSelect param={lowPass.order} options={SLOPE_OPTIONS} />
      </Band>
    </div>
  );
}
