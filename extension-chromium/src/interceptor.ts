(() => {
    const win = window as Window & { __c2pInterceptorInstalled?: boolean };
    if (win.__c2pInterceptorInstalled) return;
    win.__c2pInterceptorInstalled = true;

    const origFetch = window.fetch;

    window.fetch = async function (...args: Parameters<typeof fetch>): Promise<Response> {
        const response = await origFetch.apply(this, args);
        const url =
            typeof args[0] === 'string'
                ? args[0]
                : args[0] instanceof Request
                    ? args[0].url
                    : String(args[0] ?? '');

        if (url.includes('/v1/crupload')) {
            window.postMessage(
                {
                    source: 'C2P_INTERCEPTOR',
                    event: 'uploaded',
                    ok: response.ok
                },
                window.location.origin
            );
        }

        if (url.includes('/async/folif') && response.body) {
            const clone = response.clone();
            void readStreamAndNotify(clone.body!);
        }

        return response;
    };

    async function readStreamAndNotify(body: ReadableStream<Uint8Array>): Promise<void> {
        try {
            const reader = body.getReader();
            const decoder = new TextDecoder('utf-8');
            let rawHtml = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                rawHtml += decoder.decode(value, { stream: true });
            }
            rawHtml += decoder.decode();

            window.postMessage(
                {
                    source: 'C2P_INTERCEPTOR',
                    event: 'folif',
                    rawHtml
                },
                window.location.origin
            );
        } catch (err) {
            console.error('[Code2Prompt] Stream read error:', err);
        }
    }
})();