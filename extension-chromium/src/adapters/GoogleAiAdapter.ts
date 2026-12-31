import { ChatSettings } from '../types';
import { HumanSimulator } from '../utils/HumanSimulator';
import { BaseChatAdapter } from './BaseChatAdapter';

const EXCLUDED_BUTTON_KEYWORDS = [
    'голос', 'микрофон', 'voice', 'mic',
    'добав', 'загруз', 'файл', 'add', 'upload'
];

const SEND_BUTTON_KEYWORDS = [
    'отправ', 'send', 'submit', 'задать', 'спросить'
];

export class GoogleAiAdapter extends BaseChatAdapter {
    readonly platformName = 'google_ai';

    getInput(): HTMLElement | null {
        const areas = Array.from(document.querySelectorAll<HTMLTextAreaElement>('textarea')).filter(
            (el) => !el.disabled && !el.hidden && el.getAttribute('aria-hidden') !== 'true'
        );

        const labeled = areas.filter((el) => Boolean(el.placeholder?.trim() || el.getAttribute('aria-label')?.trim()));
        if (labeled.length > 0) return labeled[labeled.length - 1];
        if (areas.length > 0) return areas[areas.length - 1];

        const editables = Array.from(document.querySelectorAll<HTMLElement>('[contenteditable="true"]')).filter(
            (el) => el.getAttribute('aria-hidden') !== 'true'
        );
        return editables.length > 0 ? editables[editables.length - 1] : null;
    }

    private findComposerInputByFile(filename?: string): HTMLElement | null {
        if (filename) {
            const chipNode = Array.from(document.querySelectorAll<HTMLElement>('span, div')).find(
                (el) => el.childElementCount === 0 && el.textContent?.includes(filename)
            );
            let parent = chipNode?.parentElement || null;
            for (let i = 0; i < 8 && parent && parent !== document.body; i++) {
                const ta = parent.querySelector<HTMLTextAreaElement>('textarea:not([disabled])');
                if (ta && !ta.hidden && ta.getAttribute('aria-hidden') !== 'true') {
                    return ta;
                }
                parent = parent.parentElement;
            }
        }
        return this.getInput();
    }

    private findActiveSendButton(inputEl: HTMLElement): HTMLButtonElement | null {
        let root: HTMLElement | null = inputEl.parentElement;
        for (let i = 0; i < 10 && root && root !== document.body; i++) {
            if (root.querySelectorAll('button').length >= 3) break;
            root = root.parentElement;
        }

        const buttons = Array.from(
            (root || document.body).querySelectorAll<HTMLButtonElement>('button:not([disabled])')
        ).filter((btn) => {
            if (btn.hidden || btn.getAttribute('aria-hidden') === 'true') return false;
            const label = (btn.getAttribute('aria-label') || btn.title || '').toLowerCase();
            return !EXCLUDED_BUTTON_KEYWORDS.some((kw) => label.includes(kw));
        });

        const explicitSend = buttons.filter((btn) => {
            const label = (btn.getAttribute('aria-label') || btn.title || '').toLowerCase();
            return SEND_BUTTON_KEYWORDS.some((kw) => label.includes(kw));
        });

        return explicitSend[explicitSend.length - 1] || buttons[buttons.length - 1] || null;
    }

    async clickSend(): Promise<boolean> {
        const input = this.getInput();
        if (!input) return false;

        const btn = this.findActiveSendButton(input);
        if (btn) {
            await HumanSimulator.humanClick(btn);
            return true;
        }
        return false;
    }

    override async attachAndSend(files: File[], settings: ChatSettings): Promise<boolean> {
        if (files.length === 0) return false;
        const primaryFilename = files[0].name;

        const uploadCompleted = this.waitForUploadEvent(settings.uploadFallbackTimeoutMs);
        const attached = await this.attachFiles(files);
        if (!attached) return false;

        await uploadCompleted;
        await HumanSimulator.randomPause(settings.minHumanDelayMs, settings.maxHumanDelayMs);

        for (let attempt = 1; attempt <= settings.maxSendRetries; attempt++) {
            const currentInput = this.findComposerInputByFile(primaryFilename);
            if (!currentInput) return false;

            if (attempt > 1 && this.getStagedProjectFileNames([primaryFilename]).size === 0) {
                return true;
            }

            const sendBtn = this.findActiveSendButton(currentInput);
            if (sendBtn) {
                await HumanSimulator.humanClick(sendBtn);
            }

            await HumanSimulator.sleep(settings.sendRetryIntervalMs);
        }

        return true;
    }

    private waitForUploadEvent(timeoutMs: number): Promise<void> {
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                window.removeEventListener('message', listener);
                resolve();
            }, timeoutMs);

            const listener = (event: MessageEvent) => {
                if (event.source !== window || event.origin !== window.location.origin) return;
                if (event.data?.source === 'C2P_INTERCEPTOR' && event.data?.event === 'uploaded') {
                    clearTimeout(timer);
                    window.removeEventListener('message', listener);
                    resolve();
                }
            };

            window.addEventListener('message', listener);
        });
    }
}
