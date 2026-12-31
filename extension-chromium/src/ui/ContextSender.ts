import { ChatAdapter } from '../adapters/ChatAdapter';
import { AttachableFile, ChatSettings, ContextPart } from '../types';
import { HumanSimulator } from '../utils/HumanSimulator';

export class ContextSender {
    constructor(private readonly adapter: ChatAdapter) {}

    buildAttachableFiles(parts: ContextPart[], systemPrompt: string): AttachableFile[] {
        const files: AttachableFile[] = parts.map((p, idx) => ({
            filename: p.filename || `code2prompt_part${idx + 1}.txt`,
            content: p.content
        }));
        if (systemPrompt.trim()) {
            files.push({ filename: 'prompt.txt', content: systemPrompt });
        }
        return files;
    }

    formatPartText(parts: ContextPart[], index: number, systemPrompt: string, settings: ChatSettings): string {
        const part = parts[index];
        if (!part) return '';
        const num = index + 1;
        const total = parts.length;

        if (total === 1) {
            return systemPrompt ? `${systemPrompt}\n\n${part.content}` : part.content;
        }

        const template = num < total ? settings.partPrefixTemplate : settings.finalPartTemplate;
        const header = template.replaceAll('{part}', String(num)).replaceAll('{total}', String(total));

        if (num === total && systemPrompt) {
            return `${header}\n\n${systemPrompt}\n\n${part.content}`;
        }
        return `${header}\n\n${part.content}`;
    }

    async attachAll(items: AttachableFile[]): Promise<string> {
        if (items.length === 0) return 'Нет файлов для прикрепления';
        const files = items.map((i) => new File([i.content], i.filename, { type: 'text/plain;charset=utf-8' }));
        const ok = await this.adapter.attachFiles(files);
        return ok ? `✓ Прикреплено файлов: ${files.length}` : '⚠ Поле загрузки файлов не найдено';
    }

    async sendText(text: string, settings: ChatSettings): Promise<boolean> {
        const input = this.adapter.getInput();
        if (!input) return false;
        this.adapter.setInputValue(input, text);
        await HumanSimulator.randomPause(settings.minHumanDelayMs, settings.maxHumanDelayMs);
        return this.adapter.clickSend();
    }
}
