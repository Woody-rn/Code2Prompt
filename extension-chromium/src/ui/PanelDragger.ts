const POS_STORAGE_KEY = 'c2p_panel_pos';

export class PanelDragger {
    static restorePosition(host: HTMLElement): void {
        try {
            const saved = localStorage.getItem(POS_STORAGE_KEY);
            if (!saved) return;
            const { left, top } = JSON.parse(saved) as { left?: number; top?: number };
            if (Number.isFinite(left) && Number.isFinite(top)) {
                host.style.left = `${Math.max(0, Math.min(left!, window.innerWidth - 120))}px`;
                host.style.top = `${Math.max(0, Math.min(top!, window.innerHeight - 40))}px`;
                host.style.right = 'auto';
                host.style.bottom = 'auto';
            }
        } catch {
            // ignore corrupted storage
        }
    }

    static attach(host: HTMLElement, handle: HTMLElement | null): void {
        if (!handle) return;

        let dragging = false;
        let offsetX = 0;
        let offsetY = 0;

        handle.addEventListener('mousedown', (e: MouseEvent) => {
            if ((e.target as HTMLElement).closest('button')) return;
            dragging = true;
            const rect = host.getBoundingClientRect();
            offsetX = e.clientX - rect.left;
            offsetY = e.clientY - rect.top;
            e.preventDefault();
        });

        window.addEventListener('mousemove', (e: MouseEvent) => {
            if (!dragging) return;
            const left = Math.max(0, Math.min(e.clientX - offsetX, window.innerWidth - host.offsetWidth));
            const top = Math.max(0, Math.min(e.clientY - offsetY, window.innerHeight - host.offsetHeight));
            host.style.left = `${left}px`;
            host.style.top = `${top}px`;
            host.style.right = 'auto';
            host.style.bottom = 'auto';
        });

        window.addEventListener('mouseup', () => {
            if (!dragging) return;
            dragging = false;
            const rect = host.getBoundingClientRect();
            localStorage.setItem(POS_STORAGE_KEY, JSON.stringify({ left: rect.left, top: rect.top }));
        });
    }
}
