import './screens.css';

interface LoadingOverlayProps {
  message?: string;
}

export function LoadingOverlay({ message = 'Generating world…' }: LoadingOverlayProps) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <div className="loading-spinner" />
      <p className="loading-text">{message}</p>
    </div>
  );
}
