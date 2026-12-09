import { ChatAdapter } from '../adapters/ChatAdapter';
import { ChatSettings } from '../types';
import { BackendClient } from './BackendClient';

export class AgentRunner {
    private enabled = false;
    private stepsCount = 0;
    private logs: string[] = [];
    private listenerAttached = false;

    constructor(
        private readonly adapter: ChatAdapter,
        private readonly api: BackendClient,
        private readonly getSettings: () => ChatSettings,
        private readonly onStateChange: () => void
    ) {}

    isEnabled(): boolean {
        return this.enabled;
    }

    getStepsCount(): number {
        return this.stepsCount;
    }

    getLogs(): string[] {
        return this.logs;
    }

    startListening(): void {
        if (this.listenerAttached) return;
        this.listenerAttached = true;

        window.addEventListener('message', (event: MessageEvent) => {
            if (event.source !== window || event.data?.source !== 'C2P_INTERCEPTOR') return;
            if (!this.enabled) return;
            void this.handleInterceptedHtml(String(event.data.rawHtml || ''));
        });
    }

    toggle(): void {
        this.enabled = !this.enabled;
        if (this.enabled) {
            this.stepsCount = 0;
            this.pushLog('▶ Агент активирован. Отправьте задачу в чат.');
        } else {
            this.pushLog('⏹ Агент остановлен пользователем.');
        }
        this.onStateChange();
    }

    private async handleInterceptedHtml(rawHtml: string): Promise<void> {
        const settings = this.getSettings();

        if (this.stepsCount >= settings.maxAgentSteps) {
            this.enabled = false;
            this.pushLog(`⛔ Достигнут лимит шагов (${settings.maxAgentSteps}). Остановлено.`);
            this.onStateChange();
            return;
        }

        this.stepsCount++;
        this.pushLog(`📥 Шаг #${this.stepsCount}: ответ перехвачен, отправка в Java...`);
        this.onStateChange();

        try {
            const res = await this.api.executeAgentStep({
                rawHtml,
                platform: this.adapter.platformName
            });

            if (res.status === 'done') {
                this.enabled = false;
                this.pushLog(`✅ Агент завершил задачу: ${res.replyContent || 'Готово'}`);
                this.onStateChange();
                return;
            }

            if (res.replyFilename && res.replyContent) {
                this.pushLog(`🛠 [${res.toolName}] -> отправка ${res.replyFilename}...`);
                this.onStateChange();

                const file = new File([res.replyContent], res.replyFilename, { type: 'text/plain;charset=utf-8' });
                await this.adapter.attachFiles([file]);

                setTimeout(() => {
                    this.adapter.clickSend();
                }, settings.autoSendDelayMs);
            }
        } catch (err) {
            this.enabled = false;
            this.pushLog(`❌ Ошибка: ${(err as Error).message}`);
            this.onStateChange();
        }
    }

    private pushLog(msg: string): void {
        const time = new Date().toLocaleTimeString();
        this.logs.unshift(`[${time}] ${msg}`);
        if (this.logs.length > 20) {
            this.logs.pop();
        }
    }
}
