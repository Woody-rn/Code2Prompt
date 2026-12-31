import { HumanSimulator } from '../utils/HumanSimulator';
import { BaseChatAdapter } from './BaseChatAdapter';

export class StandardChatAdapter extends BaseChatAdapter {
    constructor(readonly platformName: string) {
        super();
    }

    getInput(): HTMLElement | null {
        return (
            document.querySelector<HTMLTextAreaElement>('textarea') ||
            document.querySelector<HTMLElement>('[contenteditable="true"]')
        );
    }

    async clickSend(): Promise<boolean> {
        const root = this.findComposerRoot();
        const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
        const sendBtn = buttons.find((btn) => {
            const label = (btn.getAttribute('aria-label') || btn.innerText || '').toLowerCase();
            return label.includes('send') || label.includes('отправить') || btn.type === 'submit';
        });

        if (sendBtn) {
            await HumanSimulator.humanClick(sendBtn);
            return true;
        }
        return false;
    }
}
