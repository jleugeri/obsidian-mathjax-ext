import { App, Notice, Plugin, PluginSettingTab, Setting, debounce, loadMathJax, normalizePath } from 'obsidian';

interface MathJaxGlobal {
	loader: { preLoaded(...names: string[]): void };
	tex2chtmlPromise(tex: string): Promise<HTMLElement>;
}

interface Package {
	description: string;
	/** Registers the package with MathJax, which must be loaded by then. */
	load(): Promise<unknown>;
}

const PACKAGES: Record<string, Package> = {
	siunitx: {
		description: 'Numbers and units: \\qty{5}{\\micro\\volt}, \\num{3.2e-15}, \\unit{\\joule\\per\\bit}.',
		load: () => import('../vendor/siunitx.js'),
	},
	begingroup: {
		description: 'Macros defined between \\begingroup and \\endgroup stay there.',
		load: () => import('../vendor/begingroup.js'),
	},
};

interface Settings {
	packages: Record<string, boolean>;
	preamble: string;
}

const DEFAULTS: Settings = {
	packages: { siunitx: true, begingroup: true },
	preamble: 'preamble.sty',
};

export default class MathJaxExtPlugin extends Plugin {
	settings!: Settings;
	private active = new Set<string>();

	async onload() {
		const saved = (await this.loadData()) as Partial<Settings> | null;
		this.settings = { ...DEFAULTS, ...saved, packages: { ...DEFAULTS.packages, ...saved?.packages } };
		this.addSettingTab(new SettingTab(this.app, this));

		const changed = debounce(() => void this.apply(), 500, true);
		this.app.workspace.onLayoutReady(() => {
			const check = (file: { path: string }) => {
				if (file.path === this.settings.preamble) changed();
			};
			this.registerEvent(this.app.vault.on('create', check));
			this.registerEvent(this.app.vault.on('modify', check));
		});
		void this.apply();
	}

	/** Activates the packages that are switched on, runs the preamble and renders open notes again. */
	async apply() {
		await loadMathJax();
		for (const [name, pkg] of Object.entries(PACKAGES)) {
			if (!this.settings.packages[name] || this.active.has(name)) continue;
			try {
				await pkg.load();
				this.mathjax.loader.preLoaded(`[tex]/${name}`);
				await this.run(`\\require{${name}}`);
				this.active.add(name);
			} catch (error) {
				this.report(name, error);
			}
		}
		const { adapter } = this.app.vault;
		if (this.settings.preamble && (await adapter.exists(this.settings.preamble))) {
			try {
				await this.run(await adapter.read(this.settings.preamble));
			} catch (error) {
				this.report(this.settings.preamble, error);
			}
		}
		this.rerender();
	}

	async save() {
		await this.saveData(this.settings);
	}

	private get mathjax() {
		return (window as unknown as { MathJax: MathJaxGlobal }).MathJax;
	}

	private async run(tex: string) {
		const error = (await this.mathjax.tex2chtmlPromise(tex)).querySelector('mjx-merror');
		if (error) throw new Error(error.getAttribute('data-mjx-error') ?? error.textContent ?? '');
	}

	private report(what: string, error: unknown) {
		console.error(`MathJax Extensions: ${what}`, error);
		new Notice(`MathJax Extensions: ${what}: ${error instanceof Error ? error.message : String(error)}`, 10000);
	}

	private rerender() {
		for (const leaf of this.app.workspace.getLeavesOfType('markdown')) {
			// Not in the public API; without it, formulas already on screen change when the note is reopened.
			if (leaf.view.containerEl.querySelector('mjx-container')) void (leaf as { rebuildView?(): Promise<void> }).rebuildView?.();
		}
	}
}

class SettingTab extends PluginSettingTab {
	constructor(app: App, private plugin: MathJaxExtPlugin) {
		super(app, plugin);
	}

	display() {
		const { containerEl, plugin } = this;
		containerEl.empty();
		for (const [name, { description }] of Object.entries(PACKAGES)) {
			new Setting(containerEl)
				.setName(name)
				.setDesc(`${description} Switching it off takes effect when Obsidian is reloaded.`)
				.addToggle((toggle) =>
					toggle.setValue(plugin.settings.packages[name] ?? false).onChange(async (on) => {
						plugin.settings.packages[name] = on;
						await plugin.save();
						if (on) await plugin.apply();
					}),
				);
		}
		new Setting(containerEl)
			.setName('Preamble')
			.setDesc('A text file in the vault with macros for all formulas. It is read again when it changes.')
			.addText((text) => {
				text.setValue(plugin.settings.preamble);
				text.inputEl.addEventListener('change', () => {
					const path = text.getValue().trim();
					plugin.settings.preamble = path && normalizePath(path);
					void plugin.save().then(() => plugin.apply());
				});
			});
	}
}
