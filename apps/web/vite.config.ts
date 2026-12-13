import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function copyPublicDirPlugin(): Plugin {
  return {
    name: 'custom-copy-public',
    apply: 'build',
    closeBundle() {
      const srcDir = path.resolve(__dirname, 'public');
      const destDir = path.resolve(__dirname, 'dist');
      if (fs.existsSync(srcDir)) {
        fs.cpSync(srcDir, destDir, { recursive: true });
      }
    },
  };
}

export default defineConfig(({ command }) => ({
  publicDir: command === 'build' ? false : path.resolve(__dirname, 'public'),
  plugins: [react(), tailwindcss(), copyPublicDirPlugin()],
  build: {
    reportCompressedSize: false,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    globals: true,
  },
}));
