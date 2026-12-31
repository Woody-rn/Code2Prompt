export const PANEL_CSS = `
  :host {
    color-scheme: dark;
    --bg-main: rgba(24, 24, 37, 0.94);
    --bg-elevated: rgba(30, 30, 46, 0.96);
    --bg-input: #11111b;
    --border: rgba(137, 180, 250, 0.16);
    --border-subtle: rgba(255, 255, 255, 0.08);
    --text-primary: #cdd6f4;
    --text-muted: #9399b2;
    --accent: #89b4fa;
    --success: #a6e3a1;
    --danger: #f38ba8;
  }

  .panel {
    width: 332px;
    background: var(--bg-main);
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    color: var(--text-primary);
    border: 1px solid var(--border);
    border-radius: 14px;
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    font-size: 12px;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.04) inset;
    overflow: hidden;
    user-select: none;
  }

  .panel.minimized {
    width: auto;
    border-radius: 999px;
  }

  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 9px 12px;
    background: rgba(17, 17, 27, 0.65);
    border-bottom: 1px solid var(--border-subtle);
    font-weight: 600;
    cursor: move;
  }

  .panel.minimized .header {
    border-bottom: none;
    padding: 7px 12px;
  }

  .project-title {
    display: flex;
    align-items: center;
    gap: 7px;
    color: #fff;
    font-size: 12.5px;
    max-width: 195px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .pulse-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--success);
    box-shadow: 0 0 8px var(--success);
    flex-shrink: 0;
  }

  .pill-badge {
    background: rgba(166, 227, 161, 0.16);
    color: var(--success);
    border: 1px solid rgba(166, 227, 161, 0.35);
    border-radius: 999px;
    padding: 1px 7px;
    font-size: 10.5px;
    font-weight: 600;
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  .icon-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: none;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.05);
    color: var(--text-muted);
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .icon-btn:hover {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  .tabs {
    display: flex;
    padding: 4px 6px 0;
    gap: 2px;
    background: rgba(17, 17, 27, 0.4);
    border-bottom: 1px solid var(--border-subtle);
  }

  .tab {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    padding: 7px 6px;
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--text-muted);
    cursor: pointer;
    font-size: 11.5px;
    font-weight: 500;
  }

  .tab:hover {
    color: var(--text-primary);
  }

  .tab.active {
    color: var(--accent);
    border-bottom-color: var(--accent);
    font-weight: 600;
  }

  .body {
    padding: 12px;
    background: var(--bg-elevated);
  }

  .info-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
    color: var(--text-muted);
    font-size: 11.5px;
  }

  .info-row b {
    color: #fff;
    font-weight: 600;
  }

  .btn {
    width: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px 12px;
    border: none;
    border-radius: 9px;
    background: var(--accent);
    color: #11111b;
    font-weight: 600;
    font-size: 12px;
    cursor: pointer;
    margin-top: 4px;
  }

  .btn:hover {
    filter: brightness(1.08);
  }

  .btn-danger {
    background: var(--danger);
  }

  .btn-success {
    background: var(--success);
  }

  .log-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 10px;
    margin-bottom: 4px;
    font-size: 10.5px;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .log-box {
    max-height: 155px;
    overflow-y: auto;
    background: var(--bg-input);
    border: 1px solid var(--border-subtle);
    padding: 6px;
    border-radius: 8px;
    font-size: 11px;
    line-height: 1.45;
    user-select: text;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .log-item {
    padding: 5px 7px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.03);
    border-left: 2px solid var(--accent);
    word-break: break-word;
  }

  .log-item.done {
    border-left-color: var(--success);
    background: rgba(166, 227, 161, 0.06);
  }

  .log-item.error {
    border-left-color: var(--danger);
    background: rgba(243, 139, 168, 0.06);
  }

  .log-time {
    color: var(--text-muted);
    font-family: ui-monospace, monospace;
    font-size: 10px;
    margin-right: 4px;
  }

  .tool-badge {
    padding: 0 5px;
    border-radius: 4px;
    background: rgba(137, 180, 250, 0.15);
    color: var(--accent);
    font-family: ui-monospace, monospace;
    font-size: 10px;
    font-weight: 600;
  }

  .settings-group {
    background: rgba(17, 17, 27, 0.55);
    border: 1px solid var(--border-subtle);
    border-radius: 9px;
    padding: 8px 9px;
    margin-bottom: 8px;
  }

  .group-title {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 10.5px;
    font-weight: 600;
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 4px;
  }

  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
  }

  label {
    display: block;
    margin-top: 5px;
    color: var(--text-muted);
    font-size: 10.5px;
  }

  textarea, input {
    width: 100%;
    box-sizing: border-box;
    background: var(--bg-input);
    color: var(--text-primary);
    border: 1px solid var(--border-subtle);
    border-radius: 7px;
    padding: 5px 8px;
    font-size: 11px;
    margin-top: 3px;
    font-family: inherit;
    outline: none;
  }

  textarea {
    resize: none;
  }

  textarea:focus, input:focus {
    border-color: var(--accent);
  }

  input[type="number"]::-webkit-inner-spin-button,
  input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  input[type="number"] {
    -moz-appearance: textfield;
  }

  .status {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 6px 12px;
    background: rgba(17, 17, 27, 0.75);
    color: var(--text-muted);
    font-size: 10.5px;
    border-top: 1px solid var(--border-subtle);
  }

  .platform-pill {
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.06);
    color: var(--text-primary);
    font-family: ui-monospace, monospace;
    font-size: 10px;
  }
  
  .log-empty {
  color: var(--text-muted);
  text-align: center;
  padding: 12px 0;
  }

`;
