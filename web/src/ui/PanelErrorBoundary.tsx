import { Component, type ReactNode } from 'react';
import { tx } from '../i18n/strings';

/**
 * A lazy sheet / canvas chunk that fails to load (stale WebView cache after an
 * update, storage pressure) used to take the whole app down with it — React
 * unmounts the tree and the player gets a blank screen with no way back.
 * This keeps the failure inside the panel: dismiss it, or reload the game.
 * The save on device is untouched either way.
 */
export class PanelErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="sheet-backdrop top-layer" role="alertdialog" aria-modal="true" aria-label={tx("Something went wrong")}>
        <div className="modal-card">
          <h2>{tx("Something went wrong")}</h2>
          <p className="modal-sub">
            {tx("This panel could not load. Your yard is saved on this device.")}
          </p>
          <div className="exit-actions">
            <button
              type="button"
              className="menu-btn"
              onClick={() => this.setState({ failed: false })}
            >
              {tx("Close panel")}
            </button>
            <button
              type="button"
              className="menu-btn primary"
              onClick={() => window.location.reload()}
            >
              {tx("Reload the game")}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
