import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingStateProps {
  /** Classes for the wrapper that positions the spinner and copy. */
  className?: string;
  spinnerClassName?: string;
  title?: string;
  titleClassName?: string;
  subtitle?: string;
  subtitleClassName?: string;
}

/** Spinner with optional title/subtitle, used for every loading placeholder. */
const LoadingState: React.FC<LoadingStateProps> = ({
  className,
  spinnerClassName = 'w-12 h-12 text-primary animate-spin',
  title,
  titleClassName,
  subtitle,
  subtitleClassName,
}) => (
  <div className={className}>
    <Loader2 className={spinnerClassName} />
    {title && <h2 className={titleClassName}>{title}</h2>}
    {subtitle && <p className={subtitleClassName}>{subtitle}</p>}
  </div>
);

export default LoadingState;
