import { ChatAdapter } from './ChatAdapter';
import { GoogleAiAdapter } from './GoogleAiAdapter';
import { StandardChatAdapter } from './StandardChatAdapter';

export class AdapterFactory {
    static detect(): ChatAdapter {
        const host = window.location.hostname;
        if (host.includes('google.com') && window.location.pathname.startsWith('/search')) {
            return new GoogleAiAdapter();
        }
        if (host.includes('deepseek.com')) {
            return new StandardChatAdapter('deepseek');
        }
        return new StandardChatAdapter('gemini');
    }
}
