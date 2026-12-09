import { ChatSettings, DEFAULT_CHAT_SETTINGS } from '../types';

const STORAGE_KEY = 'c2p_chat_settings';

export class SettingsStore {
    async load(): Promise<ChatSettings> {
        if (!chrome?.storage?.local) {
            return { ...DEFAULT_CHAT_SETTINGS };
        }
        const result = await chrome.storage.local.get(STORAGE_KEY);
        return {
            ...DEFAULT_CHAT_SETTINGS,
            ...(result[STORAGE_KEY] as Partial<ChatSettings> | undefined)
        };
    }

    async save(settings: ChatSettings): Promise<void> {
        if (!chrome?.storage?.local) return;
        await chrome.storage.local.set({ [STORAGE_KEY]: settings });
    }

    async reset(): Promise<ChatSettings> {
        const defaults = { ...DEFAULT_CHAT_SETTINGS };
        await this.save(defaults);
        return defaults;
    }
}
