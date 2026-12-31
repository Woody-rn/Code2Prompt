import {ChatAdapter} from '../adapters/ChatAdapter';
import {AgentRunner} from '../services/AgentRunner';
import {BackendClient} from '../services/BackendClient';
import {SettingsStore} from '../services/SettingsStore';
import {AttachableFile, ChatSettings, ContextPart, DEFAULT_CHAT_SETTINGS} from '../types';
import {renderPanelHtml, TabId} from './panelStyles';
import {HumanSimulator} from "../utils/HumanSimulator";

const POS_STORAGE_KEY = 'c2p_panel_pos';

export class FloatingPanel {
    private host!: HTMLElement;
    private root!: ShadowRoot;
    private activeTab: TabId = 'files';
    private minimized = false;
    private projectName = 'Code2Prompt';
    private systemPrompt = '';
    private parts: ContextPart[] = [];
    private currentPartIdx = 0;
    private settings: ChatSettings = {...DEFAULT_CHAT_SETTINGS};
    private readonly agent: AgentRunner;

    constructor(
        private readonly adapter: ChatAdapter,
        private readonly api: BackendClient,
        private readonly store: SettingsStore
    ) {
        this.agent = new AgentRunner(
            adapter,
            api,
            () => this.settings,
            (switchToAgentTab) => {
                if (switchToAgentTab) this.activeTab = 'agent';
                this.render();
            }
        );
    }

    async mount(): Promise<void> {
        if (document.getElementById('c2p-shadow-host')) return;

        this.settings = await this.store.load();

        this.host = document.createElement('div');
        this.host.id = 'c2p-shadow-host';
        this.host.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;';
        this.restorePosition();
        document.body.appendChild(this.host);

        this.root = this.host.attachShadow({mode: 'open'});
        this.render();
        this.agent.startListening();
        void this.sync();
    }

    private restorePosition(): void {
        try {
            const saved = localStorage.getItem(POS_STORAGE_KEY);
            if (!saved) return;
            const {left, top} = JSON.parse(saved) as { left?: number; top?: number };
            if (Number.isFinite(left) && Number.isFinite(top)) {
                this.host.style.left = `${Math.max(0, Math.min(left!, window.innerWidth - 120))}px`;
                this.host.style.top = `${Math.max(0, Math.min(top!, window.innerHeight - 40))}px`;
                this.host.style.right = 'auto';
                this.host.style.bottom = 'auto';
            }
        } catch {
            // ignore corrupted storage
        }
    }

    private setupDragging(): void {
        const handle = this.root.getElementById('c2p-drag-handle');
        if (!handle) return;

        let dragging = false;
        let offsetX = 0;
        let offsetY = 0;

        handle.addEventListener('mousedown', (e: MouseEvent) => {
            if ((e.target as HTMLElement).tagName === 'BUTTON') return;
            dragging = true;
            const rect = this.host.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e: MouseEvent) => {
            if (!dragging) return;
            const left = Math.max(0, Math.min(e.clientX - offsetX, window.innerWidth - this.host.offsetWidth));
            const top = Math.max(0, Math.min(e.clientY - offsetY, window.innerHeight - this.host.offsetHeight));
            this.host.style.left = `${left}px`;
            this.host.style.top = `${top}px`;
            this.host.style.right = 'auto';
            this.host.style.bottom = 'auto';
        });

        window.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false;
            const rect = this.host.getBoundingClientRect();
            localStorage.setItem(POS_STORAGE_KEY, JSON.stringify({left: rect.left, top: rect.top}));
        });
    }

    async sync(): Promise<void> {
        try {
            const [proj, prompt, first] = await Promise.all([
                this.api.getProject().catch(() => ({name: 'Code2Prompt'})),
                this.api.getPrompt().catch(() => ''),
                this.api.getPart(0)
            ]);

            this.projectName = proj.name || 'Code2Prompt';
            this.systemPrompt = prompt;

            const loaded: ContextPart[] = [first];
            for (let i = 1; i < first.total; i++) {
                loaded.push(await this.api.getPart(i));
            }
            this.parts = loaded;
            this.currentPartIdx = 0;
            this.render();
        } catch (e) {
            this.setStatus(`⚠ Сервер недоступен: ${(e as Error).message}`);
        }
    }

    private getAttachableFiles(): AttachableFile[] {
        const files: AttachableFile[] = this.parts.map((p, idx) => ({
            filename: p.filename || `code2prompt_part${idx + 1}.txt`,
            content: p.content
        }));
        if (this.systemPrompt.trim()) {
            files.push({filename: 'prompt.txt', content: this.systemPrompt});
        }
        return files;
    }

    private formatPartText(index: number): string {
        const part = this.parts[index];
        if (!part) return '';
        const num = index + 1;
        const total = this.parts.length;

        if (total === 1) {
            return this.systemPrompt ? `${this.systemPrompt}\n\n${part.content}` : part.content;
        }

        const template = num < total ? this.settings.partPrefixTemplate : this.settings.finalPartTemplate;
        const header = template
            .replaceAll('{part}', String(num))
            .replaceAll('{total}', String(total));

        if (num === total && this.systemPrompt) {
            return `${header}\n\n${this.systemPrompt}\n\n${part.content}`;
        }
        return `${header}\n\n${part.content}`;
    }

    private async attachAllFiles(): Promise<void> {
        const items = this.getAttachableFiles();
        if (items.length === 0) {
            this.setStatus('Нет файлов для прикрепления');
            return;
        }
        const files = items.map((i) => new File([i.content], i.filename, {type: 'text/plain;charset=utf-8'}));
        const ok = await this.adapter.attachFiles(files);
        this.setStatus(ok ? `✓ Прикреплено файлов: ${files.length}` : '⚠ Поле загрузки файлов не найдено');
    }

    private async sendCurrentTextPart(): Promise<void> {
        const input = this.adapter.getInput();
        if (!input) {
            this.setStatus('⚠ Поле ввода не найдено');
            return;
        }
        const text = this.formatPartText(this.currentPartIdx);
        this.adapter.setInputValue(input, text);

        await HumanSimulator.randomPause(this.settings.minHumanDelayMs, this.settings.maxHumanDelayMs);
        await this.adapter.clickSend();
        if (this.currentPartIdx < this.parts.length - 1) {
            this.currentPartIdx++;
            this.render();
        }
    }

    private setStatus(text: string): void {
        const el = this.root?.getElementById('c2p-status');
        if (el) el.textContent = text;
    }

    private render(): void {
        if (!this.root) return;

        this.root.innerHTML = renderPanelHtml({
            projectName: this.projectName,
            platformName: this.adapter.platformName,
            activeTab: this.activeTab,
            minimized: this.minimized,
            attachableCount: this.getAttachableFiles().length,
            currentPartNum: this.parts.length === 0 ? 0 : this.currentPartIdx + 1,
            totalParts: this.parts.length,
            agentEnabled: this.agent.isEnabled(),
            agentStepsCount: this.agent.getStepsCount(),
            agentLogs: this.agent.getLogs(),
            settings: this.settings
        });

        this.setupDragging();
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

        this.root.getElementById('btn-attach')?.addEventListener('click', () => void this.attachAllFiles());
        this.root.getElementById('btn-send-text')?.addEventListener('click', () => void this.sendCurrentTextPart());
        this.root.getElementById('btn-toggle-agent')?.addEventListener('click', () => void this.agent.toggle());

        this.root.getElementById('btn-save-settings')?.addEventListener('click', async () => {
            const prefix = (this.root.getElementById('set-prefix') as HTMLTextAreaElement).value;
            const finalTpl = (this.root.getElementById('set-final') as HTMLTextAreaElement).value;
            const minDelay = Number((this.root.getElementById('set-min-delay') as HTMLInputElement).value) || 650;
            const maxDelay = Number((this.root.getElementById('set-max-delay') as HTMLInputElement).value) || 1450;
            const uploadTimeout = Number((this.root.getElementById('set-upload-timeout') as HTMLInputElement).value) || 4500;
            const retryMs = Number((this.root.getElementById('set-retry-ms') as HTMLInputElement).value) || 500;
            const retryMax = Number((this.root.getElementById('set-retry-max') as HTMLInputElement).value) || 6;
            const steps = Number((this.root.getElementById('set-steps') as HTMLInputElement).value) || 8;

            this.settings = {
                partPrefixTemplate: prefix,
                finalPartTemplate: finalTpl,
                minHumanDelayMs: minDelay,
                maxHumanDelayMs: maxDelay,
                uploadFallbackTimeoutMs: uploadTimeout,
                sendRetryIntervalMs: retryMs,
                maxSendRetries: retryMax,
                maxAgentSteps: steps
            };
            await this.store.save(this.settings);
            this.setStatus('✓ Настройки сохранены');
        });
    }
}
