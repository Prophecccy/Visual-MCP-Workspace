# 🎨 Visual MCP Workspace

An interactive, premium visual playground and boilerplate compiler for building and testing **Model Context Protocol (MCP)** servers. Design tools, resources, and prompt templates visually, and instantly compile them into specification-compliant, production-ready Python (FastMCP) or TypeScript (Official SDK) server codebases.

---

## 🚀 Key Features

*   **Visual Board Builder**: Drag, drop, and construct Tools, Resources, and Prompt templates in a sleek, responsive interface.
*   **Dynamic Dual-Compiling**: Live compiles code on-the-fly to both:
    *   **Python Boilerplate**: Uses `FastMCP` decorators, sorts required parameter orders automatically, and resolves dependencies via PEP 723 metadata inline comments.
    *   **TypeScript Boilerplate**: Integrates the official `@modelcontextprotocol/sdk`, sets up dynamic URI template RegExp captures, and structures strict validation schemas.
*   **AI Developer Integrations**: Instantly generates config block integrations for **Claude Desktop** and **Cursor Editor**.
*   **Zero-Backend Export**: Pack and download the compiled files on-the-fly directly inside the browser using client-side JSZip packaging.
*   **High Performance Highlighter**: Integrates client-side **Shiki** code blocks initialized with JS regex engines to avoid WebAssembly load delays.
*   **Production Safe**: Intercepts `console.log` stdio pollution, auto-exits zombie processes on stdio disconnect, and formats native OS paths cleanly.

---

## 🛠️ Technology Stack

*   **Framework**: [Astro](https://astro.build/) (Static Site Generation / SSG)
*   **Components & State**: React (Hydrated Islands)
*   **Styling**: Tailwind CSS v4
*   **Syntax Highlighting**: Shiki Highlighter
*   **Exports**: JSZip client-side bundling

---

## 📁 Directory Structure

```
├── public/                  # Static assets (Favicons, Robots.txt)
├── src/
│   ├── components/
│   │   ├── SEO.astro        # Structured JSON-LD SEO configuration
│   │   └── Workspace.jsx    # React Island containing the visual board and state
│   ├── layouts/
│   │   └── Layout.astro     # Core HTML layout shell (Plus Jakarta Sans/Fira Code fonts)
│   ├── pages/
│   │   └── index.astro      # Root page mounting the workspace
│   ├── styles/
│   │   └── global.css       # Tailwind configuration & global design styles
│   └── utils/
│       └── generators.js    # Core compilation mappings for Python & TypeScript
├── astro.config.mjs         # Astro configurations (SSG & Sitemap)
└── package.json             # NPM dependencies & build scripts
```

---

## 💻 Installation & Local Development

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/Prophecccy/Visual-MCP-Workspace.git
    cd Visual-MCP-Workspace
    ```

2.  **Install Dependencies**:
    ```bash
    npm install
    ```

3.  **Start Dev Server**:
    ```bash
    npm run dev
    ```
    Access the workspace locally at `http://localhost:4321`.

4.  **Production Build**:
    ```bash
    npm run build
    ```

---

## ⚙️ Compilation & Export Guidelines

### Python FastMCP Output
*   Generates a standalone `server.py` containing PEP 723 inline script headers (`# dependencies = [...]`).
*   Can be executed directly with zero prior installs via the `uv` tool:
    ```bash
    uv run server.py
    ```

### TypeScript Official SDK Output
*   Generates a fully scaffolded Node.js environment featuring a `package.json`, `tsconfig.json`, and `src/index.ts`.
*   Includes build hooks:
    ```bash
    npm install
    npm run build
    npm run start
    ```

---

## 🛡️ License

This project is open-source and licensed under the MIT License.
