# TECH_STACK

## 1. Languages / runtimes / frameworks / libraries

- Language: TypeScript with `strict` enabled.
- Runtime: Node.js `^22.12.0 || >=24.0.0`.
- Framework: Vite, peer dependency `^8.0.0`.
- Package manager: npm.
- Module system: ESM only (`"type": "module"`).
- Runtime dependency: `@babel/parser` `^7.29.0`.
- Development dependencies: `typescript`, `vitest`, `prettier`, `vite` `^8.0.0`, `@vitejs/plugin-react`, `react`, `react-dom`, `@types/node`.
- Development dependencies for types and fixtures: `@types/react`, `@types/react-dom`, `clsx`.
- Development dependencies for the React Compiler fixture: `@rolldown/plugin-babel`, `babel-plugin-react-compiler`.
- MUST NOT add another runtime dependency.

## 2. Framework- or tool-mandated paths and file names

- `package-lock.json` MUST NOT be committed.
- `src/` MUST hold package source.
- `tests/` MUST hold tests; fixture projects MUST live under `tests/fixtures/`.
- `dist/` MUST hold build output and MUST NOT be committed.
- `.github/workflows/` MUST hold GitHub Actions workflow files.
- The package entry `.` MUST export the plugin function as its default export.
- The package entry `./runtime` MUST export `imageForge`.

## 3. Coding conventions specific to the chosen stack

- Code MUST be formatted with Prettier using its default options.
- The plugin MUST set `enforce: "pre"`, and its transform hook MUST set `order: "pre"`, so it receives JSX before the React Compiler wherever the Developer lists it.
- The plugin MUST resolve `@replworks/vite-imageforge/runtime` to a virtual module that embeds the resolved settings.
- The plugin MUST add the package to `optimizeDeps.exclude` and `ssr.noExternal`, so the virtual module replaces the installed file.
- The transform MUST parse with `@babel/parser` using the `jsx` plugin, plus `typescript` for `.tsx`.
- The transform MUST rewrite source by splicing ranges, MUST keep the number of line breaks of each replaced range, and MUST add its import after the last line.
- The transform MUST return a source map that holds the original source and maps each line to the same line.
- The transform MUST return without parsing when the source does not contain the configured prefix.
- The transform MUST skip module IDs with a `raw` or `url` query.
- The module that builds URLs MUST NOT import anything.

## 4. Testing rules

- Tests MUST use Vitest and MUST be named `*.test.ts`.
- Fixture tests MUST use the built package with Vite's own build and development server APIs.
- Code coverage MUST NOT be measured or required.

## 5. Configuration rules

- Option names MUST be `baseUrl`, `service`, `prefix`.
- Environment variable names MUST be `IMAGEFORGE_BASE_URL`, `IMAGEFORGE_SERVICE`, read with Vite's `loadEnv`.
- The package MUST NOT define, read, or store secrets.

## 6. Build, packaging, and release rules

- `tsc` MUST emit `dist/`.
- Package name MUST be `@replworks/vite-imageforge`, published to npm with public access.
- Releases MUST be GitHub releases with tags in the format `vMAJOR.MINOR.PATCH`.
- Publishing MUST run in GitHub Actions when a GitHub release is published, with npm provenance.
- CI MUST be GitHub Actions with Node `22` and `24`, installing with `npm install`.
- CI MUST run `npm run format:check`, `npm run typecheck`, `npm run build`, and `npm test`.
- License MUST be MIT.

## 7. Security rules tied to the chosen stack

- None.

## 8. Non-goals

- ESLint and other linters MUST NOT be used.
- Bundlers for the package build MUST NOT be used.
