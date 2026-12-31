import { ChatAdapter } from '../adapters/ChatAdapter';
import { AgentRunner } from '../services/AgentRunner';
import { BackendClient } from '../services/BackendClient';
import { SettingsStore } from '../services/SettingsStore';
import { ChatSettings, ContextPart, DEFAULT_CHAT_SETTINGS } from '../types';
import { ContextSender } from './ContextSender';
import { PanelDragger } from './PanelDragger';
import { renderPanelHtml, TabId } from './panelTemplates';

export class FloatingPanel {
    private host!: HTMLElement;
    private root!: ShadowRoot;
    private activeTab: TabId = 'files';
    private minimized = false;
    private projectName = 'Code2Prompt';
    private systemPrompt = '';
    private parts: ContextPart[] = [];
    private currentPartIdx = 0;
    private settings: ChatSettings = { ...DEFAULT_CHAT_SETTINGS };
    private readonly agent: AgentRunner;
    private readonly sender: ContextSender;

    constructor(
        private readonly adapter: ChatAdapter,
        private readonly api: BackendClient,
        private readonly store: SettingsStore
    ) {
        this.sender = new ContextSender(adapter);
        this.agent = new AgentRunner(adapter, api, () => this.settings, (switchToAgent) => {
            if (switchToAgent) this.activeTab = 'agent';
            this.render();
        });
    }

    async mount(): Promise<void> {
        if (document.getElementById('c2p-shadow-host')) return;
        this.settings = await this.store.load();

        this.host = document.createElement('div');
        this.host.id = 'c2p-shadow-host';
        this.host.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;';
        PanelDragger.restorePosition(this.host);
        document.body.appendChild(this.host);

        this.root = this.host.attachShadow({ mode: 'open' });
        this.render();
        this.agent.startListening();
        void this.sync();
    }

    async sync(): Promise<void> {
        try {
            const [proj, prompt, first] = await Promise.all([
                this.api.getProject().catch(() => ({ name: 'Code2Prompt' })),
                this.api.getPrompt().catch(() => ''),
                this.api.getPart(0)
            ]);
            this.projectName = proj.name || 'Code2Prompt';
            this.systemPrompt = prompt;

            const loaded: ContextPart[] = [first];
            for (let i = 1; i < first.total; i++) loaded.push(await this.api.getPart(i));
            this.parts = loaded;
            this.currentPartIdx = 0;
            this.render();
        } catch (e) {
            this.setStatus(`⚠ Сервер недоступен: ${(e as Error).message}`);
        }
    }

    private setStatus(text: string): void {
        const el = this.root?.getElementById('c2p-status');
        if (el) el.textContent = text;
    }

    private render(): void {
        if (!this.root) return;
        const attachable = this.sender.buildAttachableFiles(this.parts, this.systemPrompt);

        this.root.innerHTML = renderPanelHtml({
            projectName: this.projectName,
            platformName: this.adapter.platformName,
            activeTab: this.activeTab,
            minimized: this.minimized,
            attachableCount: attachable.length,
            currentPartNum: this.parts.length === 0 ? 0 : this.currentPartIdx + 1,
            totalParts: this.parts.length,
            agentEnabled: this.agent.isEnabled(),
            agentStepsCount: this.agent.getStepsCount(),
            agentLogs: this.agent.getLogs(),
            settings: this.settings
        });

        PanelDragger.attach(this.host, this.root.getElementById('c2p-drag-handle'));
        this.bindEvents();
    }

    private bindEvents(): void {
        this.root.getElementById('btn-sync')?.addEventListener('click', () => void this.sync());
        this.root.getElementById('btn-minimize')?.addEventListener('click', () => {
            this.minimized = !this.minimized;
            this.render();
        });

        this.root.querySelectorAll<HTMLButtonElement>('.tab').forEach((btn) => {
            btn.addEventListener('click', () => {
                this.activeTab = btn.dataset.tab as TabId;
                this.render();
            });
        });

        this.root.getElementById('btn-attach')?.addEventListener('click', async () => {
            const files = this.sender.buildAttachableFiles(this.parts, this.systemPrompt);
            this.setStatus(await this.sender.attachAll(files));
        });

        this.root.getElementById('btn-send-text')?.addEventListener('click', async () => {
            const text = this.sender.formatPartText(this.parts, this.currentPartIdx, this.systemPrompt, this.settings);
            const ok = await this.sender.sendText(text, this.settings);
            if (!ok) {
                this.setStatus('⚠ Поле ввода не найдено');
            } else if (this.currentPartIdx < this.parts.length - 1) {
                this.currentPartIdx++;
                this.render();
            }
        });

        this.root.getElementById('btn-toggle-agent')?.addEventListener('click', () => void this.agent.toggle());
        this.root.getElementById('btn-clear-logs')?.addEventListener('click', () => this.agent.clearLogs());
        this.root.getElementById('btn-save-settings')?.addEventListener('click', () => void this.saveSettings());
    }

    private async saveSettings(): Promise<void> {
        const val = (id: string) => (this.root.getElementById(id) as HTMLInputElement | HTMLTextAreaElement).value;
        this.settings = {
            partPrefixTemplate: val('set-prefix'),
            finalPartTemplate: val('set-final'),
            minHumanDelayMs: Number(val('set-min-delay')) || 650,
            maxHumanDelayMs: Number(val('set-max-delay')) || 1450,
            uploadFallbackTimeoutMs: Number(val('set-upload-timeout')) || 4500,
            sendRetryIntervalMs: Number(val('set-retry-ms')) || 500,
            maxSendRetries: Number(val('set-retry-max')) || 6,
            maxAgentSteps: Number(val('set-steps')) || 8
        };
        await this.store.save(this.settings);
        this.setStatus('✓ Настройки сохранены');
    }
}