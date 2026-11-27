import type { AutomatableParameterFieldAdapter } from '@opendaw/studio-adapters';
import {
  type JSX,
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useRef,
  useState,
} from 'react';
import clsx from 'clsx';
import { useProject } from '../../../contexts/ProjectContext';
import { useParam } from '../../../hooks/useParam';
import styles from './MsnParamValue.module.scss';

// Same travel as MsnKnob: 150 px of vertical drag sweeps the whole range.
const DRAG_RANGE_PX = 150;
const FINE_FACTOR = 0.1;
const KEY_STEP = 0.01;

interface MsnParamValueProps {
  param: AutomatableParameterFieldAdapter<number>;
}

const clampUnit = (value: number): number => Math.max(0, Math.min(1, value));

export function MsnParamValue({ param }: MsnParamValueProps): JSX.Element {
  const { project } = useProject();
  const { onChange, onChangeEnd, print, value } = useParam(param);
  const dragRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus();
      dragRef.current = value;
      setIsDragging(true);
    },
    [value],
  );

  // Accumulates movementY rather than measuring from the start point, so pressing or releasing
  // Shift mid-drag changes the speed without making the value jump.
  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (dragRef.current === null) return;
      const speed = e.shiftKey ? FINE_FACTOR : 1;
      dragRef.current = clampUnit(dragRef.current - (e.movementY * speed) / DRAG_RANGE_PX);
      onChange(dragRef.current);
    },
    [onChange],
  );

  const onPointerUp = useCallback(() => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    setIsDragging(false);
    onChangeEnd();
  }, [onChangeEnd]);

  const onDoubleClick = useCallback(() => {
    project.editing.modify(() => {
      param.reset();
    });
  }, [project.editing, param]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const direction = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0;
      if (direction === 0) return;
      e.preventDefault();
      const step = e.shiftKey ? KEY_STEP * FINE_FACTOR : KEY_STEP;
      onChange(clampUnit(value + direction * step));
      onChangeEnd();
    },
    [onChange, onChangeEnd, value],
  );

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={param.name}
      aria-valuemin={0}
      aria-valuemax={1}
      aria-valuenow={value}
      aria-valuetext={`${print.value} ${print.unit}`.trim()}
      title={param.name}
      className={clsx(styles.value, isDragging && styles.dragging)}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    >
      {print.value}
      <span className={styles.unit}>{print.unit}</span>
    </div>
  );
}
