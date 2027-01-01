# Vite Imageforge

[![CI](https://github.com/replworks/vite-imageforge/actions/workflows/ci.yml/badge.svg)](https://github.com/replworks/vite-imageforge/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

A Vite plugin for [Image Forge](https://if.repl.net). Add a class to a React image, and it is delivered at that size.

```jsx
<img src={actor.image_url} className="rounded if-w-480" />
// src="https://img.repl.net/my-service/storage/actors/1.png?w=480" class="rounded"
```

It works in any Vite 8 application that uses React, including Laravel with Inertia.

## Before you start

Register your site at [if.repl.net](https://if.repl.net) and note its service name.

## Install

```bash
npm install @replworks/vite-imageforge
```

```js
// vite.config.js
import imageforge from "@replworks/vite-imageforge";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), imageforge({ service: "my-service" })],
});
```

| Option    | Environment variable  | Default                |
| --------- | --------------------- | ---------------------- |
| `service` | `IMAGEFORGE_SERVICE`  | none                   |
| `baseUrl` | `IMAGEFORGE_BASE_URL` | `https://img.repl.net` |
| `prefix`  | none                  | `if-`                  |

Options win over environment variables, which are also read from `.env` files. They are fixed when Vite starts or builds.

Image Forge reads images from your deployed site, so it cannot resize images that exist only on your machine. Leave `service` unset there, and the original images are shown. A build without a service prints a warning.

## Classes

| Class                                     | Result                   |
| ----------------------------------------- | ------------------------ |
| `if-w-{n}`, `if-h-{n}`                    | Width, height, 0 to 2000 |
| `if-q-{n}`                                | Quality, 1 to 100        |
| `if-fit`                                  | Fit inside the size      |
| `if-fill`, `if-crop`                      | Fill the size            |
| `if-fit-auto`                             | Let Image Forge choose   |
| `if-webp`, `if-avif`, `if-jpeg`, `if-png` | Output format            |
| `if-auto`                                 | Default format           |

- Without a format class, Image Forge returns WebP. SVG images stay SVG.
- Write the classes in `className="..."`, or as plain strings in `cn()`, `clsx()`, or `twMerge()`: `className={cn("size-6 if-w-96", active && "ring")}`. Classes in variables or conditions are not read.
- They work on any component that passes `src` to an image.
- Only a `src` that starts with a single `/` changes. Full URLs, `data:` URLs, and empty values stay as they are.

## Function

```js
import { imageForge } from "@replworks/vite-imageforge/runtime";

imageForge("/storage/actors/1.png", { w: 480, f: "webp" });
// https://img.repl.net/my-service/storage/actors/1.png?w=480&f=webp
```

## License

[MIT](./LICENSE)
