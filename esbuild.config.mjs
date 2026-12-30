import esbuild from 'esbuild';
import { readFile } from 'node:fs/promises';

const REPLACE = [
	// The `evaluate-expression` option passes text from the formula to eval(), so opening a note could
	// run code. Show an error in the formula instead.
	['eval(expression)', '(() => { throw new MathJax._.input.tex.TexError.default("NoEval", "evaluate-expression is not supported"); })()'],
	// MathJax's font has U+00B5 only in italics; the Greek letter is upright.
	["'µ'", "'\\u03bc'"],
	["'\\\\micro ", "'\\u03bc "],
	["['bit', 'b']", "['bit', 'bit']"],
	// Raised primes, as in LaTeX.
	[`"angle-symbol-minute": "'"`, `"angle-symbol-minute": "{}^{\\\\prime}"`],
	[`"angle-symbol-second": "''"`, `"angle-symbol-second": "{}^{\\\\prime\\\\prime}"`],
];

const patchSiunitx = {
	name: 'patch-siunitx',
	setup(build) {
		build.onLoad({ filter: /vendor[\\/]siunitx\.js$/ }, async ({ path }) => {
			let contents = await readFile(path, 'utf8');
			for (const [from, to] of REPLACE) {
				if (!contents.includes(from)) throw new Error(`siunitx.js: ${from} not found`);
				contents = contents.replaceAll(from, () => to);
			}
			if (/\beval\s*\(|new Function/.test(contents)) throw new Error('siunitx.js still contains eval');
			return { contents, loader: 'js' };
		});
	},
};

// Releases contain only main.js and manifest.json, so the notices and the license go into main.js.
const banner = `/*!\n${await readFile('NOTICE', 'utf8')}\n${await readFile('LICENSE', 'utf8')}*/`;

const prod = process.argv[2] === 'production';
const context = await esbuild.context({
	entryPoints: ['src/main.ts'],
	bundle: true,
	banner: { js: banner },
	external: ['obsidian'],
	plugins: [patchSiunitx],
	format: 'cjs',
	target: 'es2021',
	logLevel: 'info',
	sourcemap: prod ? false : 'inline',
	outfile: 'main.js',
	minify: prod,
});

if (prod) {
	await context.rebuild();
	await context.dispose();
} else {
	await context.watch();
}
