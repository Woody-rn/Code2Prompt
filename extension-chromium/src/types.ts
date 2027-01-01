export interface ProjectMeta {
    name: string;
}

export interface ContextPart {
    index: number;
    total: number;
    filename: string;
    content: string;
}

export interface AttachableFile {
    filename: string;
    content: string;
}

export interface ChatSettings {
    partPrefixTemplate: string;
    finalPartTemplate: string;
    minHumanDelayMs: number;
    maxHumanDelayMs: number;
    uploadFallbackTimeoutMs: number;
    sendRetryIntervalMs: number;
    maxSendRetries: number;
    maxAgentSteps: number;
}

export const DEFAULT_CHAT_SETTINGS: ChatSettings = {
    partPrefixTemplate: '[ЧАСТЬ {part}/{total}] НЕ ОТВЕЧАЙ. Только подтверди: "Принята часть {part}/{total}".',
    finalPartTemplate: '[ЧАСТЬ {part}/{total}] Это последняя часть. Можешь отвечать.',
    minHumanDelayMs: 650,
    maxHumanDelayMs: 1450,
    uploadFallbackTimeoutMs: 4500,
    sendRetryIntervalMs: 500,
    maxSendRetries: 6,
    maxAgentSteps: 8
};

export interface AgentStepRequest {
    rawHtml: string;
    platform: string;
}

export interface AgentStepResponse {
    status: 'continue' | 'done' | 'error';
    toolName: string;
    replyFilename: string | null;
    replyContent: string | null;
}