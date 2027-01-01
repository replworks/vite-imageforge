# Rewriting `src` expressions in a Vite plugin

Probe: `probes/2027-01-01-jsx-runtime-src/`

Question: can one Vite plugin resize `src={expression}` from class tokens, with the same result in development and builds?

Observed with Vite 8, `@vitejs/plugin-react`, and the React Compiler:

- A plugin with `enforce: "pre"` receives JSX and can wrap `src` in a function call that builds the URL during rendering.
- Literal, data, and custom component `src` values became Forge URLs in a server build; full URLs stayed unchanged.
- The development server rendered the same HTML as the server build.
- `enforce: "pre"` alone is not enough for class helper calls: `@rolldown/plugin-babel` also uses it, and when it is listed first, the React Compiler moves `cn()` out of the element. The transform hook also needs `order: "pre"`.
- Image Forge answers 404 for a service that is not registered.

Result: the design in ARCHITECTURE.md. The probe is retired; `tests/vite-app.test.ts` covers these cases.
