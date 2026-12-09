import { BaseChatAdapter } from './BaseChatAdapter';

export class GoogleAiAdapter extends BaseChatAdapter {
    readonly platformName = 'google_ai';

    getInput(): HTMLElement | null {
        return (
            document.querySelector<HTMLTextAreaElement>('textarea[aria-label*="Ask"], textarea[placeholder*="Ask"], textarea[jsname]') ||
            document.querySelector<HTMLTextAreaElement>('textarea') ||
            document.querySelector<HTMLElement>('[contenteditable="true"]')
        );
    }

    clickSend(): boolean {
        const root = this.findComposerRoot();
        const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
        const sendBtn = buttons.find((btn) => {
            const label = (btn.getAttribute('aria-label') || btn.title || '').toLowerCase();
            return label.includes('send') || label.includes('submit') || label.includes('отправить');
        });

        if (sendBtn) {
            sendBtn.click();
            return true;
        }

        const input = this.getInput();
        if (input) {
            input.dispatchEvent(
                new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true })
            );
            return true;
        }
        return false;
    }
}
