import { ChatSettings } from '../types';

export interface ChatAdapter {
    readonly platformName: string;
    getInput(): HTMLElement | null;
    isInputEmpty(el: HTMLElement): boolean;
    setInputValue(el: HTMLElement, text: string): void;
    attachFiles(files: File[]): Promise<boolean>;
    attachAndSend(files: File[], settings: ChatSettings): Promise<boolean>;
    getStagedProjectFileNames(expectedNames: string[]): Set<string>;
    countTotalAttachmentsInComposer(expectedNames: string[]): number;
    clickSend(): Promise<boolean>;
}
