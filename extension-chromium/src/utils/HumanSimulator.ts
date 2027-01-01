export class HumanSimulator {
    /**
     * Waits for a randomized human-like duration between minMs and maxMs.
     */
    static async randomPause(minMs: number, maxMs: number): Promise<void> {
        const safeMin = Math.max(100, minMs);
        const safeMax = Math.max(safeMin, maxMs);
        const delay = Math.floor(safeMin + Math.random() * (safeMax - safeMin));
        await new Promise((resolve) => setTimeout(resolve, delay));
    }

    static sleep(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }

    /**
     * Simulates a natural human pointer + mouse click sequence on a button.
     */
    static async humanClick(button: HTMLElement): Promise<void> {
        button.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        button.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
        await this.sleep(35 + Math.floor(Math.random() * 45));
        button.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true }));
        button.click();
    }
}