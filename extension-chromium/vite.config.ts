import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        target: 'es2022',
        rollupOptions: {
            input: {
                content: fileURLToPath(new URL('./src/content.ts', import.meta.url)),
                interceptor: fileURLToPath(new URL('./src/interceptor.ts', import.meta.url))
            },
            output: {
                entryFileNames: '[name].js',
                chunkFileNames: '[name].js',
                format: 'es'
            }
        }
    }
});
