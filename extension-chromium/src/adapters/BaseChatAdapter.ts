import { ChatSettings } from '../types';
import { HumanSimulator } from '../utils/HumanSimulator';
import { ChatAdapter } from './ChatAdapter';

export abstract class BaseChatAdapter implements ChatAdapter {
    abstract readonly platformName: string;

    abstract getInput(): HTMLElement | null;
    abstract clickSend(): Promise<boolean>;

    isInputEmpty(el: HTMLElement): boolean {
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
            return el.value.trim() === '';
        }
        return (el.innerText || el.textContent || '').trim() === '';
    }

    setInputValue(el: HTMLElement, text: string): void {
        el.focus();
        if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
            el.value = text;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            el.innerText = text;
            el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
        }
    }

    protected findComposerRoot(): HTMLElement {
        const input = this.getInput();
        if (!input) return document.body;

        let el: HTMLElement | null = input.parentElement;
        for (let i = 0; i < 8 && el && el !== document.body; i++) {
            if (el.querySelector('input[type="file"]') || el.querySelector('button[aria-label]')) {
                return el;
            }
            el = el.parentElement;
        }
        return input.parentElement || document.body;
    }

    getStagedProjectFileNames(expectedNames: string[]): Set<string> {
        const found = new Set<string>();
        const rootText = this.findComposerRoot().innerText || '';
        for (const name of expectedNames) {
            if (rootText.includes(name)) {
                found.add(name);
            }
        }
        return found;
    }

    countTotalAttachmentsInComposer(expectedNames: string[]): number {
        return this.getStagedProjectFileNames(expectedNames).size;
    }

    async attachFiles(files: File[]): Promise<boolean> {
        if (files.length === 0) return false;

        const root = this.findComposerRoot();
        const fileInput =
            root.querySelector<HTMLInputElement>('input[type="file"]') ||
            document.querySelector<HTMLInputElement>('input[type="file"]');

        if (fileInput) {
            const dt = new DataTransfer();
            files.forEach((f) => dt.items.add(f));
            fileInput.files = dt.files;
            fileInput.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
        }

        const inputEl = this.getInput();
        if (inputEl) {
            const dt = new DataTransfer();
            files.forEach((f) => dt.items.add(f));
            inputEl.focus();
            inputEl.dispatchEvent(
                new ClipboardEvent('paste', {
                    bubbles: true,
                    cancelable: true,
                    clipboardData: dt
                })
            );
            return true;
        }

        return false;
    }

    async attachAndSend(files: File[], settings: ChatSettings): Promise<boolean> {
        const attached = await this.attachFiles(files);
        if (!attached) return false;
        await HumanSimulator.randomPause(settings.minHumanDelayMs, settings.maxHumanDelayMs);
        return this.clickSend();
    }
}
