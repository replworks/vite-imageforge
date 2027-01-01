# PRODUCT_SPEC: @replworks/vite-imageforge

## Purpose

- The product is a Vite plugin package named `@replworks/vite-imageforge` for applications that render JSX with React.
- The product is a client for the Image Forge service and generates Forge URLs from image paths.
- The product reads DSL Tokens from `className` and rewrites `src` of the same JSX element.

Definitions:

- Developer: the person who installs the product in an application built with Vite.
- Application Source: `.jsx` and `.tsx` files that Vite processes, excluding files under `node_modules`.
- Option: one of `w`, `h`, `fit`, `q`, `f`.
- Forge URL: a URL pointing to Image Forge.
- Root Path: a string that starts with exactly one `/`.
- DSL Token: a whitespace-separated word in a Class Literal that starts with the configured prefix.
- Class Literal: a string literal given as the `className` value, or given directly as an argument of a Class Helper call that is the `className` value.
- Class Helper: a function called by the name `cn`, `clsx`, or `twMerge`.

## Problem

- An image whose address comes from data is delivered at its original size.
- Writing Forge URLs by hand repeats the service address and the query rules in every component.

## Product Goals

- The Developer configures Image Forge once in the Vite config or by environment variables.
- The Developer writes `<img src={actor.image_url} className="rounded if-w-480" />` and receives a resized image.
- The Developer calls `imageForge()` where no JSX element is involved.
- The Developer works on a machine whose images Image Forge cannot reach, without changing components.

## Users

- Developer.

## Inputs

- Plugin options: `baseUrl`, `service`, `prefix`.
- Environment variables: `IMAGEFORGE_BASE_URL`, `IMAGEFORGE_SERVICE`, from the process environment and the `.env` files of the Vite project.
- Application Source.
- Arguments of `imageForge(path, options?)`.

## Outputs

- JSX elements with a rewritten `src` and without the recognized DSL Tokens.
- The return value of `imageForge()`.
- A build warning (ERR-001).

## Constraints

- Supported build tool: Vite 8.
- Supported JSX runtime: React.

## External Systems

- Image Forge: serves `{baseUrl}/{service}/{path}` resized by the query `w`, `h`, `fit`, `q`, `f`. The product generates its URLs and never contacts it.

## User Interface

Plugin:

- The package's default export is a function that takes the plugin options and returns a Vite plugin.
- `baseUrl` defaults to `https://img.repl.net`.
- `service` has no default.
- `prefix` defaults to `if-` and has no environment variable.

Function:

- `imageForge` is exported from `@replworks/vite-imageforge/runtime`.

DSL Tokens, shown with the default prefix:

| Token | Option |
| --- | --- |
| `if-w-{n}` | `w=n`, clamped to 0..2000 |
| `if-h-{n}` | `h=n`, clamped to 0..2000 |
| `if-q-{n}` | `q=n`, clamped to 1..100 |
| `if-fit` | `fit=fit` |
| `if-fill`, `if-crop` | `fit=fill` |
| `if-fit-auto` | `fit=auto` |
| `if-webp`, `if-avif`, `if-jpeg`, `if-png` | matching `f` |
| `if-auto` | omit `f` |

## Functional Requirements

Settings:

- FR-001: A plugin option MUST take precedence over its environment variable.
- FR-002: An empty `service` MUST be treated as unset.
- FR-003: Settings MUST be read when Vite starts; a change applies after a restart or a rebuild.

Forge URL:

- FR-004: A Forge URL MUST be `baseUrl`, `/`, `service`, the Root Path, and the query.
- FR-005: The query MUST list the given Options in the order `w`, `h`, `fit`, `q`, `f` and MUST omit null and undefined Options.
- FR-006: When the Root Path already has a query, the Options MUST be added after it. A fragment MUST be removed.
- FR-007: The product MUST NOT add the Vite `base` to a path.

Function:

- FR-008: `imageForge()` MUST return null for a null, undefined, or empty path.
- FR-009: `imageForge()` MUST return an `http:`, `https:`, protocol-relative, `data:`, or `blob:` URL unchanged.
- FR-010: `imageForge()` MUST treat any other path as a Root Path, adding a missing leading `/`.
- FR-011: `imageForge()` MUST return the Root Path when `w` is absent or `service` is unset, and a Forge URL otherwise.
- FR-012: `imageForge()` MUST NOT clamp or change Option values.

DSL:

- FR-013: The DSL MUST apply to every JSX element in Application Source, whatever its name.
- FR-014: The last recognized DSL Token of each Option MUST win, in source order across all Class Literals of the element.
- FR-015: When DSL Tokens are recognized and none sets the width, `w=0` MUST be used.
- FR-016: Recognized DSL Tokens MUST be removed. Every other word MUST remain, joined by single spaces.
- FR-017: A `className` string literal left empty MUST be removed with its attribute.
- FR-018: `src` MUST be rewritten when it is a string literal or an expression. An expression is evaluated once per render, as without the product.
- FR-019: A `src` value that is a Root Path MUST become the Forge URL for the recognized Options. Any other value, including null and undefined, MUST stay unchanged.
- FR-020: When `service` is unset, a `src` value MUST stay unchanged and the recognized DSL Tokens MUST still be removed.
- FR-021: An element without a recognized DSL Token MUST stay unchanged.
- FR-022: A string inside a nested expression, a condition, an object, an array, a template literal, or a variable MUST NOT be read as a Class Literal.
- FR-023: No attribute other than `src` and `className` MUST be changed.
- FR-024: The same source MUST give the same result in the Vite development server, a browser build, and a server build.
- FR-025: The line numbers of Application Source MUST stay the same in errors and source maps.

## User Flows

- Set up: install the package -> add the plugin to the Vite config with `service` -> restart Vite.
- Resize: add DSL Tokens to `className` -> the rendered `src` is the Forge URL.
- Work locally: leave `service` unset -> the original images are shown.

## Error Conditions

- ERR-001: `service` is unset during a build -> one warning naming `IMAGEFORGE_SERVICE` is printed and the build continues.
- ERR-002: An Application Source file that contains the prefix cannot be parsed -> the build or the development request of that file fails with the parse error.

## Non-Goals

- Vue and Svelte templates.
- Generating `srcset`.
- Reading DSL Tokens from variables and conditional strings.
- An image component.
- Contacting Image Forge or checking that an image exists.

## Acceptance Criteria

- AC-001: `<img src="/cat.jpg" className="rounded if-w-480 if-h-320 if-crop" />` renders `src` with `/cat.jpg?w=480&h=320&fit=fill` under `baseUrl` and `service`, and `class="rounded"` (FR-004, FR-005, FR-016).
- AC-002: `<img src={actor.image_url} className="if-w-480" />` renders the Forge URL for a Root Path and no `class` attribute (FR-017, FR-018, FR-019).
- AC-003: The element of AC-002 renders no Forge URL for null, undefined, an `https:` URL, a `data:` URL, and a relative path (FR-019).
- AC-004: `className={cn("size-6 if-w-96", active && "ring")}` resizes to 96 and keeps `size-6` and `ring` (FR-014, FR-016).
- AC-005: A DSL Token inside `active && "if-w-96"` has no effect (FR-022).
- AC-006: A component that forwards `src` and `className` to an `<img>` renders the Forge URL (FR-013).
- AC-007: Every DSL Token gives its Option, values clamp, the last one wins, and a missing width gives `w=0` (FR-014, FR-015).
- AC-008: With `service` unset, every `src` is the original one, no recognized DSL Token is rendered, and a build prints one warning (FR-002, FR-020, ERR-001).
- AC-009: Options override environment variables, and values in `.env` are used (FR-001).
- AC-010: `imageForge()` returns the values of FR-008 to FR-012.
- AC-011: The development server, a browser build, and a server build give the same URLs, also together with the React Compiler (FR-024).
- AC-012: With a Vite `base` of `/build/`, a Root Path gets no `/build` prefix (FR-007).
- AC-013: A path with a query keeps it and gains the Options; a fragment is dropped (FR-006).
- AC-014: A custom `prefix` replaces `if-` for every DSL Token.
- AC-015: Files under `node_modules` and elements without a recognized DSL Token are unchanged (FR-021).
- AC-016: The transformed source has every following statement on its original line (FR-025).
- AC-017: An unparsable file containing the prefix fails (ERR-002).
