import { ChatSettings } from '../types';
import { Icons } from './icons';
import { PANEL_CSS } from './panelCss';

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

export function renderPanelHtml(state: PanelViewState): string {
    const pillIndicator =
        state.minimized && state.agentEnabled
            ? `<span class="pulse-dot"></span><span class="pill-badge">${state.agentStepsCount}/${state.settings.maxAgentSteps}</span>`
            : '';

    const bodySection = state.minimized
        ? ''
        : `
      <div class="tabs">
        <button class="tab ${state.activeTab === 'files' ? 'active' : ''}" data-tab="files">${Icons.paperclip} Файлы</button>
        <button class="tab ${state.activeTab === 'text' ? 'active' : ''}" data-tab="text">${Icons.message} Текст</button>
        <button class="tab ${state.activeTab === 'agent' ? 'active' : ''}" data-tab="agent">${Icons.bot} Агент</button>
        <button class="tab ${state.activeTab === 'settings' ? 'active' : ''}" data-tab="settings" title="Настройки">${Icons.settings}</button>
      </div>
      <div class="body">${renderTabContent(state)}</div>
      <div class="status">
        <span id="c2p-status">Готов к работе</span>
        <span class="platform-pill">${escapeHtml(state.platformName)}</span>
      </div>
    `;

    return `
    <style>${PANEL_CSS}</style>
    <div class="panel ${state.minimized ? 'minimized' : ''}">
      <div class="header" id="c2p-drag-handle" title="Перетащите панель">
        <div class="project-title">
          ${state.agentEnabled ? '<span class="pulse-dot"></span>' : Icons.box}
          <span>${escapeHtml(state.projectName)}</span>
          ${pillIndicator}
        </div>
        <div class="header-actions">
          ${state.minimized ? '' : `<button class="icon-btn" id="btn-sync" title="Обновить">${Icons.refresh}</button>`}
          <button class="icon-btn" id="btn-minimize" title="${state.minimized ? 'Развернуть' : 'Свернуть'}">
            ${state.minimized ? Icons.plus : Icons.minus}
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
        <div class="info-row">
          <span>Подготовлено файлов:</span>
          <b>${state.attachableCount} шт.</b>
        </div>
        <button class="btn" id="btn-attach">${Icons.paperclip} Прикрепить все (${state.attachableCount})</button>
      `;

        case 'text':
            return `
        <div class="info-row">
          <span>Текущий чанк:</span>
          <b>${state.currentPartNum} из ${state.totalParts}</b>
        </div>
        <button class="btn" id="btn-send-text">${Icons.message} Вставить и отправить</button>
      `;

        case 'agent':
            return `
        <div class="info-row">
          <span>Выполнено шагов:</span>
          <b>${state.agentStepsCount} / ${state.settings.maxAgentSteps}</b>
        </div>
        <button class="btn ${state.agentEnabled ? 'btn-danger' : 'btn-success'}" id="btn-toggle-agent">
          ${state.agentEnabled ? `${Icons.stop} Остановить агента` : `${Icons.play} Включить авто-агента`}
        </button>
        <div class="log-header">
          <span>Журнал действий</span>
          ${state.agentLogs.length ? `<button class="icon-btn" id="btn-clear-logs" title="Очистить лог" style="width:20px;height:20px;">${Icons.trash}</button>` : ''}
        </div>
        <div class="log-box">${renderLogItems(state.agentLogs)}</div>
      `;

        case 'settings':
            return `
        <div class="settings-group">
          <div class="group-title">${Icons.message} Вставка текстом в чат (вкладка «Текст»)</div>
          <label>Текст для частей 1 .. N-1 (просим ИИ ждать):</label>
          <textarea id="set-prefix" rows="2">${escapeHtml(state.settings.partPrefixTemplate)}</textarea>
          <label>Текст для последней части N (разрешаем ответ):</label>
          <textarea id="set-final" rows="2">${escapeHtml(state.settings.finalPartTemplate)}</textarea>
        </div>

        <div class="settings-group" style="margin-bottom:4px;">
          <div class="group-title">${Icons.bot} Авто-агент и защита от антибота</div>
          <div class="grid-2">
            <div><label>Пауза от (мс):</label><input id="set-min-delay" type="number" value="${state.settings.minHumanDelayMs}" /></div>
            <div><label>Пауза до (мс):</label><input id="set-max-delay" type="number" value="${state.settings.maxHumanDelayMs}" /></div>
          </div>
          <div class="grid-2">
            <div><label>Ждать загрузку (мс):</label><input id="set-upload-timeout" type="number" value="${state.settings.uploadFallbackTimeoutMs}" /></div>
            <div><label>Макс.шагов подряд:</label><input id="set-steps" type="number" value="${state.settings.maxAgentSteps}" /></div>
          </div>
          <div class="grid-2">
            <div><label>Интервал клика (мс):</label><input id="set-retry-ms" type="number" value="${state.settings.sendRetryIntervalMs}" /></div>
            <div><label>Попыток клика:</label><input id="set-retry-max" type="number" value="${state.settings.maxSendRetries}" /></div>
          </div>
        </div>

        <button class="btn btn-success" id="btn-save-settings" style="margin-top:6px;">${Icons.check} Сохранить настройки</button>
      `;
    }
}

function renderLogItems(logs: string[]): string {
    if (logs.length === 0) {
        return '<div class="log-empty">Ожидание ответа модели...</div>';
    }
    return logs
        .map((entry) => {
            const escaped = escapeHtml(entry);
            const isDone = entry.includes('✅');
            const isError = entry.includes('❌') || entry.includes('⚠') || entry.includes('⛔');
            const cls = isDone ? 'done' : isError ? 'error' : '';
            const formatted = escaped
                .replace(/^\[([^\]]+)]/, '<span class="log-time">[$1]</span>')
                .replace(/\[([a-z_]+)]/, '<span class="tool-badge">$1</span>');
            return `<div class="log-item ${cls}">${formatted}</div>`;
        })
        .join('');
}

function escapeHtml(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
