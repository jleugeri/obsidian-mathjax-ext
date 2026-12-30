import obsidianmd from 'eslint-plugin-obsidianmd';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig(
	globalIgnores(['vendor', 'node_modules', 'main.js', '*.mjs', '*.json', 'test']),
	{ languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } } },
	...obsidianmd.configs.recommended,
);
