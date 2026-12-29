import type { ReactNode } from 'react';

import './StatusStepper.css';

interface StatusStepperProps<T extends string> {
  steps: readonly T[];
  labels: Record<T, string>;
  current: T;
  icon?: ReactNode;
}

export default function StatusStepper<T extends string>({
  steps,
  labels,
  current,
  icon,
}: StatusStepperProps<T>) {
  const currentIndex = steps.indexOf(current);
  return (
    <div className="ph-status-stepper" aria-label="Estado del seguimiento">
      {steps.map((step, index) => {
        const complete = index < currentIndex;
        const active = index === currentIndex;
        return (
          <div
            className={`ph-status-step${complete ? ' is-complete' : ''}${active ? ' is-active' : ''}`}
            key={step}
          >
            <span className="ph-status-step-dot" aria-hidden="true">
              {complete ? '✓' : icon ?? index + 1}
            </span>
            <span className="ph-status-step-label">{labels[step]}</span>
          </div>
        );
      })}
    </div>
  );
}
