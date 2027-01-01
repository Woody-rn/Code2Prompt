import { ChatAdapter } from '../adapters/ChatAdapter';
import { ChatSettings } from '../types';
import { BackendClient } from './BackendClient';

export class AgentRunner {
    private enabled = false;
    private busy = false;
    private stepsCount = 0;
    private logs: string[] = [];
    private listenerAttached = false;

    constructor(
        private readonly adapter: ChatAdapter,
        private readonly api: BackendClient,
        private readonly getSettings: () => ChatSettings,
        private readonly onStateChange: (switchToAgentTab?: boolean) => void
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
            if (event.source !== window || event.origin !== window.location.origin) return;
            if (event.data?.source !== 'C2P_INTERCEPTOR' || event.data?.event !== 'folif') return;
            if (!this.enabled || this.busy) return;
            void this.handleInterceptedHtml(String(event.data.rawHtml || ''));
        });
    }

    async toggle(): Promise<void> {
        if (this.enabled) {
            this.enabled = false;
            this.pushLog('⏹ Агент остановлен пользователем.');
            this.onStateChange(false);
            return;
        }

        try {
            await this.api.getProject();
        } catch {
            this.pushLog('⚠ Сервер недоступен! Запустите его в JavaFX.');
            this.onStateChange(true);
            return;
        }

        this.enabled = true;
        this.stepsCount = 0;
        this.pushLog('▶ Агент активирован. Отправьте задачу в чат.');
        this.onStateChange(false);
    }

    private async handleInterceptedHtml(rawHtml: string): Promise<void> {
        const settings = this.getSettings();

        if (this.stepsCount >= settings.maxAgentSteps) {
            this.enabled = false;
            this.pushLog(`⛔ Достигнут лимит шагов (${settings.maxAgentSteps}). Остановлено.`);
            this.onStateChange(true);
            return;
        }

        this.busy = true;
        this.stepsCount++;
        this.pushLog(`📥 Шаг #${this.stepsCount}: ответ перехвачен, отправка в Java...`);
        this.onStateChange(true);

        try {
            const res = await this.api.executeAgentStep({
                rawHtml,
                platform: this.adapter.platformName
            });

            if (res.status === 'done') {
                this.enabled = false;
                this.pushLog(`✅ Готово: ${res.replyContent || 'Задача выполнена'}`);
                this.onStateChange(true);
                return;
            }

            if (res.replyFilename && res.replyContent) {
                this.pushLog(`🛠 [${res.toolName}] -> загрузка и отправка ${res.replyFilename}...`);
                this.onStateChange(true);

                const file = new File([res.replyContent], res.replyFilename, { type: 'text/plain;charset=utf-8' });
                const sent = await this.adapter.attachAndSend([file], settings);

                if (!sent) {
                    this.enabled = false;
                    this.pushLog('⚠ Не удалось прикрепить или отправить файл ответа.');
                    this.onStateChange(true);
                }
            }
        } catch (err) {
            this.enabled = false;
            this.pushLog(`❌ Ошибка: ${(err as Error).message}`);
            this.onStateChange(true);
        } finally {
            this.busy = false;
        }
    }

    private pushLog(msg: string): void {
        const time = new Date().toLocaleTimeString();
        this.logs.unshift(`[${time}] ${msg}`);
        if (this.logs.length > 25) {
            this.logs.pop();
        }
    }

    clearLogs(): void {
        this.logs = [];
        this.onStateChange(false);
    }
}
