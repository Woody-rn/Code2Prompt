import { AgentStepRequest, AgentStepResponse, ContextPart, ProjectMeta } from '../types';

export class BackendClient {
    constructor(private readonly baseUrl: string = 'https://localhost:9090') {}

    async getProject(): Promise<ProjectMeta> {
        return this.get<ProjectMeta>('/project');
    }

    async getPrompt(): Promise<string> {
        const data = await this.get<{ prompt: string }>('/prompt');
        return data.prompt || '';
    }

    async getPart(id: number): Promise<ContextPart> {
        return this.get<ContextPart>(`/context/parts?id=${id}`);
    }

    async executeAgentStep(payload: AgentStepRequest): Promise<AgentStepResponse> {
        const res = await fetch(`${this.baseUrl}/agent/step`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} при вызове /agent/step`);
        }
        return res.json() as Promise<AgentStepResponse>;
    }

    private async get<T>(path: string): Promise<T> {
        const res = await fetch(`${this.baseUrl}${path}`);
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} (${path})`);
        }
        return res.json() as Promise<T>;
    }
}
