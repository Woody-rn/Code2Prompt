import { ChatSettings } from '../types';

export type TabId = 'files' | 'text' | 'agent' | 'settings';

export interface PanelViewState {
    projectName: string;
    platformName: string;
    activeTab: TabId;
    minimized: boolean;
    attachableCount: number;
    currentPartNum: number;
    totalParts: number;
    agentEnabled: boolean;
    agentStepsCount: number;
    agentLogs: string[];
    settings: ChatSettings;
}

export const PANEL_CSS = `
  .panel {
    width: 310px;
    background: #1e1e2e;
    color: #cdd6f4;
    border: 1px solid #45475a;
    border-radius: 12px;
    font-family: system-ui, -apple-system, sans-serif;
    font-size: 12px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    overflow: hidden;
    user-select: none;
  }
  .panel.minimized {
    width: auto;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #181825;
    border-bottom: 1px solid #313244;
    font-weight: 600;
    cursor: move;
  }
  .panel.minimized .header {
    border-bottom: none;
  }
  .header-actions {
    display: flex;
    gap: 4px;
  }
  .tabs {
    display: flex;
    background: #181825;
    border-bottom: 1px solid #313244;
  }
  .tab {
    flex: 1;
    padding: 6px 4px;
    border: none;
    background: transparent;
    color: #a6adc8;
    cursor: pointer;
    font-size: 11px;
  }
  .tab.active {
    color: #89b4fa;
    border-bottom: 2px solid #89b4fa;
    font-weight: 600;
  }
  .body { padding: 10px 12px; }
  .btn {
    width: 100%;
    padding: 7px 10px;
    border: none;
    border-radius: 8px;
    background: #89b4fa;
    color: #1e1e2e;
    font-weight: 600;
    cursor: pointer;
    margin-top: 6px;
  }
  .btn:hover { opacity: 0.9; }
  .btn-danger { background: #f38ba8; }
  .btn-success { background: #a6e3a1; }
  .btn-sm {
    width: auto;
    padding: 2px 7px;
    margin: 0;
    background: #313244;
    color: #cdd6f4;
    font-size: 11px;
  }
  label {
    display: block;
    margin-top: 6px;
    color: #a6adc8;
    font-size: 11px;
  }
  textarea, input {
    width: 100%;
    box-sizing: border-box;
    background: #181825;
    color: #cdd6f4;
    border: 1px solid #45475a;
    border-radius: 6px;
    padding: 5px;
    font-size: 11px;
    margin-top: 3px;
  }
  .log-box {
    max-height: 120px;
    overflow-y: auto;
    background: #11111b;
    padding: 6px;
    border-radius: 6px;
    font-family: monospace;
    font-size: 10px;
    margin-top: 6px;
    line-height: 1.4;
    user-select: text;
  }
  .status {
    padding: 6px 12px;
    background: #181825;
    color: #a6adc8;
    font-size: 11px;
    border-top: 1px solid #313244;
  }
`;

export function renderPanelHtml(state: PanelViewState): string {
    const bodySection = state.minimized
        ? ''
        : `
      <div class="tabs">
        <button class="tab ${state.activeTab === 'files' ? 'active' : ''}" data-tab="files">📎 Файлы</button>
        <button class="tab ${state.activeTab === 'text' ? 'active' : ''}" data-tab="text">💬 Текст</button>
        <button class="tab ${state.activeTab === 'agent' ? 'active' : ''}" data-tab="agent">🤖 Агент</button>
        <button class="tab ${state.activeTab === 'settings' ? 'active' : ''}" data-tab="settings">⚙️</button>
      </div>
      <div class="body">${renderTabContent(state)}</div>
      <div class="status" id="c2p-status">Платформа: ${escapeHtml(state.platformName)}</div>
    `;

    return `
    <style>${PANEL_CSS}</style>
    <div class="panel ${state.minimized ? 'minimized' : ''}">
      <div class="header" id="c2p-drag-handle" title="Перетащите панель">
        <span>📦 ${escapeHtml(state.projectName)}</span>
        <div class="header-actions">
          ${state.minimized ? '' : '<button class="btn btn-sm" id="btn-sync" title="Обновить с сервера">🔄</button>'}
          <button class="btn btn-sm" id="btn-minimize" title="${state.minimized ? 'Развернуть' : 'Свернуть'}">
            ${state.minimized ? '+' : '–'}
          </button>
        </div>
      </div>
      ${bodySection}
    </div>
  `;
}

function renderTabContent(state: PanelViewState): string {
    switch (state.activeTab) {
        case 'files':
            return `
        <div>Файлов готово: <b>${state.attachableCount}</b> (включая prompt.txt)</div>
        <button class="btn" id="btn-attach">📎 Прикрепить все (${state.attachableCount})</button>
      `;

        case 'text':
            return `
        <div>Часть: <b>${state.currentPartNum} / ${state.totalParts}</b></div>
        <button class="btn" id="btn-send-text">💬 Вставить и отправить</button>
      `;

        case 'agent':
            return `
        <div>Шагов выполнено: <b>${state.agentStepsCount} / ${state.settings.maxAgentSteps}</b></div>
        <button class="btn ${state.agentEnabled ? 'btn-danger' : 'btn-success'}" id="btn-toggle-agent">
          ${state.agentEnabled ? '⏹ Остановить агента' : '▶ Включить авто-агента'}
        </button>
        <div class="log-box">${state.agentLogs.length ? state.agentLogs.join('<br>') : 'Ожидание ответа модели...'}</div>
      `;

        case 'settings':
            return `
        <label>Шаблон промежуточной части:</label>
        <textarea id="set-prefix" rows="2">${escapeHtml(state.settings.partPrefixTemplate)}</textarea>
        <label>Шаблон последней части:</label>
        <textarea id="set-final" rows="2">${escapeHtml(state.settings.finalPartTemplate)}</textarea>
        <label>Пауза человека мин / макс (мс):</label>
        <div style="display:flex;gap:6px;">
          <input id="set-min-delay" type="number" value="${state.settings.minHumanDelayMs}" />
          <input id="set-max-delay" type="number" value="${state.settings.maxHumanDelayMs}" />
        </div>
        <label>Таймаут загрузки файла (мс):</label>
        <input id="set-upload-timeout" type="number" value="${state.settings.uploadFallbackTimeoutMs}" />
        <label>Повтор клика (мс) / макс. попыток:</label>
        <div style="display:flex;gap:6px;">
          <input id="set-retry-ms" type="number" value="${state.settings.sendRetryIntervalMs}" />
          <input id="set-retry-max" type="number" value="${state.settings.maxSendRetries}" />
        </div>
        <label>Макс. шагов агента подряд:</label>
        <input id="set-steps" type="number" value="${state.settings.maxAgentSteps}" />
        <button class="btn btn-success" id="btn-save-settings">💾 Сохранить настройки</button>
      `;
    }
}

function escapeHtml(str: string): string {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
