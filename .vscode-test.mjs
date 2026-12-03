import { defineConfig } from '@vscode/test-cli';
import fs from 'fs';

fs.mkdirSync('./test-workspace', { recursive: true });

export default defineConfig({
	files: 'out/test/**/*.test.js',
	workspaceFolder: './test-workspace'
});
