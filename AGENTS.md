## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)

## State & Code Generation Architecture

- **Interactive State**: Managed entirely inside the hydrated browser island in [Workspace.jsx](file:///c:/Users/unniu/Downloads/Projects/Visual%20MCP%20Workspace/src/components/Workspace.jsx).
- **WASM-less Highlight**: Shiki highlighter is initialized with `createJavaScriptRegexEngine` to avoid WASM network delays.
- **Boilerplate Generation**: Handled synchronously by compilation mapping functions inside [generators.js](file:///c:/Users/unniu/Downloads/Projects/Visual%20MCP%20Workspace/src/utils/generators.js).
- **Boilerplate Exporting**: Handled on-the-fly inside the browser thread using `JSZip` to generate packages.

