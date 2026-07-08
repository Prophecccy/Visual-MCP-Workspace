import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import {
  generatePythonCode,
  generateTypeScriptCode,
  generateClaudeConfig,
  generateCursorConfig,
  slugify
} from '../utils/generators';

// SVG Icons
const PlusIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
  </svg>
);

const TrashIcon = () => (
  <svg className="w-4.5 h-4.5 text-slate-400 hover:text-red-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const CopyIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
  </svg>
);

const CheckIcon = () => (
  <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
  </svg>
);

const DownloadIcon = () => (
  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
  </svg>
);

export function Workspace() {
  // --- State Architecture ---
  const [serverMeta, setServerMeta] = useState({
    name: 'custom-mcp-server',
    namespace: 'mcp',
    runtime: 'typescript' // 'typescript' | 'python'
  });

  const [tools, setTools] = useState([
    {
      id: 't-1',
      name: 'get_weather',
      description: 'Fetch current weather reports for a given city.',
      parameters: [
        { id: 'param-1-1', name: 'city', type: 'string', description: 'The city to look up', required: true }
      ]
    }
  ]);

  const [resources, setResources] = useState([
    {
      id: 'r-1',
      name: 'system_logs',
      uriSchema: 'logs://system/runtime',
      description: 'Retrieve current internal system execution logs.'
    }
  ]);

  const [prompts, setPrompts] = useState([
    {
      id: 'p-1',
      name: 'code_review',
      description: 'Generate a code review prompt with customized guidelines.',
      templateString: 'You are a code reviewer. Please review the following code:\n\n{code}\n\nPay attention to: {guidelines}'
    }
  ]);

  const [clientConfig, setClientConfig] = useState({
    path: '/path/to/server',
    env: [{ id: 'env-1', key: 'API_KEY', value: 'secret-key-1234' }]
  });

  // UI state
  const [activeTab, setActiveTab] = useState('code'); // 'code' | 'claude' | 'cursor'
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [customPathInput, setCustomPathInput] = useState('/path/to/server');

  // Shiki Highlighter State
  const [highlighter, setHighlighter] = useState(null);
  const [shikiLoaded, setShikiLoaded] = useState(false);

  // Initialize Shiki client-side via ES regex engine
  useEffect(() => {
    let isMounted = true;
    import('shiki')
      .then(async ({ createHighlighter }) => {
        const { createJavaScriptRegexEngine } = await import('shiki/engine/javascript');
        const h = await createHighlighter({
          themes: ['github-dark'],
          langs: ['typescript', 'python', 'json'],
          engine: createJavaScriptRegexEngine()
        });
        if (isMounted) {
          setHighlighter(h);
          setShikiLoaded(true);
        }
      })
      .catch(err => {
        console.error('Failed to load Shiki highlighter:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Update clientConfig path when input changes
  useEffect(() => {
    setClientConfig(prev => ({ ...prev, path: customPathInput || `./${slugify(serverMeta.name)}` }));
  }, [customPathInput, serverMeta.name]);

  // Generate Current Boilerplate Code
  const getRawCode = () => {
    if (activeTab === 'code') {
      return serverMeta.runtime === 'python'
        ? generatePythonCode({ serverMeta, tools, resources, prompts })
        : generateTypeScriptCode({ serverMeta, tools, resources, prompts });
    } else if (activeTab === 'claude') {
      return generateClaudeConfig({ serverMeta, clientConfig }, customPathInput);
    } else if (activeTab === 'cursor') {
      return generateCursorConfig({ serverMeta, clientConfig }, customPathInput);
    }
    return '';
  };

  const getLanguage = () => {
    if (activeTab === 'code') {
      return serverMeta.runtime === 'python' ? 'python' : 'typescript';
    }
    return 'json';
  };

  // Perform highlighting with Shiki
  const renderHighlightedCode = () => {
    const raw = getRawCode();
    const lang = getLanguage();
    
    if (shikiLoaded && highlighter) {
      try {
        return highlighter.codeToHtml(raw, {
          lang,
          theme: 'github-dark'
        });
      } catch (err) {
        console.error('Shiki highlight failed, falling back:', err);
      }
    }
    
    // Fallback if Shiki is loading
    return `<pre class="shiki github-dark overflow-x-auto text-sm p-5 select-text text-slate-300 bg-slate-900 rounded-lg"><code>${escapeHtml(raw)}</code></pre>`;
  };

  const escapeHtml = (text) => {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  };

  // Copy code to clipboard
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(getRawCode());
      setCopied(true);
      setCopyError(false);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
      setCopyError(true);
      setTimeout(() => setCopyError(false), 3000);
    }
  };

  // Zero-Backend Export Utility using JSZip
  const handleExport = async () => {
    const zip = new JSZip();
    const serverName = slugify(serverMeta.name);
    const isPython = serverMeta.runtime === 'python';
    
    // Generate config blocks
    const claudeJson = generateClaudeConfig({ serverMeta, clientConfig }, `./${serverName}`);

    // Create README instructions
    const readmeContent = `# ${serverMeta.name} - MCP Server

This server template was visually constructed using **Visual MCP Workspace**.

## File Structure
${isPython ? `
- \`server.py\` - Main FastMCP server code
- \`requirements.txt\` - Required dependencies
- \`README.md\` - Execution manual
- \`claude_desktop_config.json\` - Copy-paste Claude Desktop setup
` : `
- \`src/index.ts\` - Main MCP SDK server code
- \`package.json\` - Node dependencies and build script
- \`tsconfig.json\` - TypeScript configs
- \`README.md\` - Execution manual
- \`claude_desktop_config.json\` - Copy-paste Claude Desktop setup
`}

## Installation & Running

### Option A: Python (FastMCP)
1. Install \`uv\` package manager if not already installed.
2. Run the server using stdio:
   \`\`\`bash
   uv run server.py
   \`\`\`

### Option B: Node.js (TypeScript)
1. Run \`npm install\` to pull packages.
2. Compile and run:
   \`\`\`bash
   npm run build
   npm run start
   \`\`\`

## Configuring Claude Desktop
Copy the contents of \`claude_desktop_config.json\` into your system's \`claude_desktop_config.json\`:
- **macOS**: \`~/Library/Application Support/Claude/claude_desktop_config.json\`
- **Windows**: \`%%APPDATA%%\\Claude\\claude_desktop_config.json\`
`;

    if (isPython) {
      const pythonCode = generatePythonCode({ serverMeta, tools, resources, prompts });
      zip.file('server.py', pythonCode);
      zip.file('requirements.txt', 'mcp>=1.0.0\n');
      zip.file('README.md', readmeContent);
      zip.file('claude_desktop_config.json', claudeJson);
    } else {
      const tsCode = generateTypeScriptCode({ serverMeta, tools, resources, prompts });
      const packageJson = {
        name: serverName,
        version: '1.0.0',
        description: 'Visual MCP generated server template',
        type: 'module',
        main: 'dist/index.js',
        scripts: {
          build: 'tsc',
          prestart: 'npm run build',
          start: 'node dist/index.js',
          dev: 'tsx src/index.ts'
        },
        dependencies: {
          '@modelcontextprotocol/sdk': '^1.0.1'
        },
        devDependencies: {
          'typescript': '^5.3.3',
          '@types/node': '^20.11.24',
          'tsx': '^4.7.1'
        }
      };

      const tsConfig = {
        compilerOptions: {
          target: 'ES2022',
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          outDir: './dist',
          rootDir: './src',
          strict: true,
          esModuleInterop: true,
          skipLibCheck: true,
          forceConsistentCasingInFileNames: true
        },
        include: ['src/**/*']
      };

      zip.folder('src').file('index.ts', tsCode);
      zip.file('package.json', JSON.stringify(packageJson, null, 2));
      zip.file('tsconfig.json', JSON.stringify(tsConfig, null, 2));
      zip.file('README.md', readmeContent);
      zip.file('claude_desktop_config.json', claudeJson);
    }

    try {
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${serverName}-boilerplate.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to generate export ZIP:', err);
    }
  };

  // --- Handlers for Tools ---
  const addTool = () => {
    const newId = `t-${Date.now()}`;
    let newIndex = tools.length + 1;
    let newName = `new_tool_${newIndex}`;
    while (tools.some(t => t.name === newName)) {
      newIndex++;
      newName = `new_tool_${newIndex}`;
    }
    setTools([
      ...tools,
      {
        id: newId,
        name: newName,
        description: 'Describe this tool\'s specific purpose.',
        parameters: []
      }
    ]);
  };

  const removeTool = (id) => {
    setTools(tools.filter(t => t.id !== id));
  };

  const updateToolField = (id, field, value) => {
    setTools(tools.map(t => (t.id === id ? { ...t, [field]: value } : t)));
  };

  const addParameter = (toolId) => {
    setTools(tools.map(t => {
      if (t.id === toolId) {
        let newIndex = t.parameters.length + 1;
        let newName = `param_${newIndex}`;
        while (t.parameters.some(p => p.name === newName)) {
          newIndex++;
          newName = `param_${newIndex}`;
        }
        return {
          ...t,
          parameters: [
            ...t.parameters,
            {
              id: `param-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              name: newName,
              type: 'string',
              description: 'Describe this parameter.',
              required: false
            }
          ]
        };
      }
      return t;
    }));
  };

  const removeParameter = (toolId, paramId) => {
    setTools(tools.map(t => {
      if (t.id === toolId) {
        return {
          ...t,
          parameters: t.parameters.filter(p => p.id !== paramId)
        };
      }
      return t;
    }));
  };

  const updateParameterField = (toolId, paramId, field, value) => {
    setTools(tools.map(t => {
      if (t.id === toolId) {
        return {
          ...t,
          parameters: t.parameters.map(p => p.id === paramId ? { ...p, [field]: value } : p)
        };
      }
      return t;
    }));
  };

  // --- Handlers for Resources ---
  const addResource = () => {
    const newId = `r-${Date.now()}`;
    let newIndex = resources.length + 1;
    let newName = `new_resource_${newIndex}`;
    while (resources.some(r => r.name === newName)) {
      newIndex++;
      newName = `new_resource_${newIndex}`;
    }
    setResources([
      ...resources,
      {
        id: newId,
        name: newName,
        uriSchema: 'resource://namespace/path',
        description: 'Provide details about this custom resource content.'
      }
    ]);
  };

  const removeResource = (id) => {
    setResources(resources.filter(r => r.id !== id));
  };

  const updateResourceField = (id, field, value) => {
    setResources(resources.map(r => (r.id === id ? { ...r, [field]: value } : r)));
  };

  // --- Handlers for Prompts ---
  const addPrompt = () => {
    const newId = `p-${Date.now()}`;
    let newIndex = prompts.length + 1;
    let newName = `new_prompt_${newIndex}`;
    while (prompts.some(p => p.name === newName)) {
      newIndex++;
      newName = `new_prompt_${newIndex}`;
    }
    setPrompts([
      ...prompts,
      {
        id: newId,
        name: newName,
        description: 'Describe what this custom prompt context handles.',
        templateString: 'Draft your template using variables like {my_variable}'
      }
    ]);
  };

  const removePrompt = (id) => {
    setPrompts(prompts.filter(p => p.id !== id));
  };

  const updatePromptField = (id, field, value) => {
    setPrompts(prompts.map(p => (p.id === id ? { ...p, [field]: value } : p)));
  };

  // --- Environmental Variables Handlers ---
  const addEnvVar = () => {
    setClientConfig(prev => ({
      ...prev,
      env: [...prev.env, { id: `env-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, key: '', value: '' }]
    }));
  };

  const removeEnvVar = (id) => {
    setClientConfig(prev => ({
      ...prev,
      env: prev.env.filter(item => item.id !== id)
    }));
  };

  const updateEnvVar = (id, field, value) => {
    setClientConfig(prev => ({
      ...prev,
      env: prev.env.map(item => item.id === id ? { ...item, [field]: value } : item)
    }));
  };

  return (
    <div className="flex-1 flex overflow-hidden w-full h-[calc(100vh-3.5rem)]">
      {/* =========================================================================
          LEFT PANE: VISUAL CONSTRUCTOR (55%)
          ========================================================================= */}
      <aside className="w-[55%] border-r border-slate-900 bg-slate-950 flex flex-col h-full overflow-hidden select-none">
        
        {/* Workspace Configuration Tab Options */}
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900/30 border-b border-slate-900 shrink-0">
          <h2 className="text-sm font-bold tracking-wider text-slate-400 uppercase">Server Structure Builder</h2>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-400 mr-1">Runtime Architecture:</span>
            <button
              onClick={() => setServerMeta({ ...serverMeta, runtime: 'typescript' })}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                serverMeta.runtime === 'typescript'
                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                  : 'text-slate-500 hover:text-slate-300 border border-transparent'
              }`}
            >
              TypeScript
            </button>
            <button
              onClick={() => setServerMeta({ ...serverMeta, runtime: 'python' })}
              className={`px-3 py-1 rounded-md text-xs font-bold transition-all ${
                serverMeta.runtime === 'python'
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'text-slate-500 hover:text-slate-300 border border-transparent'
              }`}
            >
              Python
            </button>
          </div>
        </div>

        {/* Builder Main Scroll Space */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-8 scrollbar-thin select-text">
          
          {/* 1. Project Manifest Card */}
          <section className="bg-slate-900/20 border border-slate-900 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold tracking-wide uppercase text-slate-400 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
              Server Manifest
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Project Handle</label>
                <input
                  type="text"
                  value={serverMeta.name}
                  onChange={(e) => setServerMeta({ ...serverMeta, name: e.target.value })}
                  placeholder="my-mcp-server"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">Namespace</label>
                <input
                  type="text"
                  value={serverMeta.namespace}
                  onChange={(e) => setServerMeta({ ...serverMeta, namespace: e.target.value })}
                  placeholder="mcp"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none transition-colors"
                />
              </div>
            </div>
          </section>

          {/* 2. Tools primitive builder */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide uppercase text-slate-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500"></span>
                Tools Board ({tools.length})
              </h3>
              <button
                onClick={addTool}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 border border-sky-500/20 text-sky-400 hover:bg-sky-500/20 text-xs font-semibold transition-all cursor-pointer"
              >
                <PlusIcon /> Add Tool
              </button>
            </div>

            {tools.length === 0 ? (
              <div className="border border-dashed border-slate-900 rounded-xl p-8 text-center">
                <p className="text-sm text-slate-500">No tools configured. Add a tool to start exposing actions.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {tools.map((tool) => (
                  <div key={tool.id} className="bg-slate-900/20 border border-slate-900 hover:border-slate-800/80 rounded-xl p-5 space-y-4 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Tool Name</label>
                          <input
                            type="text"
                            value={tool.name}
                            onChange={(e) => updateToolField(tool.id, 'name', e.target.value)}
                            placeholder="get_data"
                            className="w-full bg-slate-950/40 border border-slate-800 focus:border-sky-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                          <input
                            type="text"
                            value={tool.description}
                            onChange={(e) => updateToolField(tool.id, 'description', e.target.value)}
                            placeholder="Purpose of this tool for the AI assistant"
                            className="w-full bg-slate-950/40 border border-slate-800 focus:border-sky-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => removeTool(tool.id)}
                        className="p-1.5 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                        title="Remove Tool"
                      >
                        <TrashIcon />
                      </button>
                    </div>

                    {/* Parameter inputs section */}
                    <div className="border-t border-slate-900 pt-4 space-y-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-semibold text-slate-400">Parameters ({tool.parameters.length})</span>
                        <button
                          onClick={() => addParameter(tool.id)}
                          className="flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 font-bold uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          <PlusIcon /> Add Parameter
                        </button>
                      </div>

                      {tool.parameters.length === 0 ? (
                        <p className="text-[11px] text-slate-500 italic">This tool takes no arguments.</p>
                      ) : (
                        <div className="space-y-3">
                          {tool.parameters.map((param, index) => (
                            <div key={param.id} className="grid grid-cols-12 gap-3 bg-slate-950/30 border border-slate-900 rounded-lg p-3 items-center">
                              
                              <div className="col-span-3">
                                <input
                                  type="text"
                                  value={param.name}
                                  onChange={(e) => updateParameterField(tool.id, param.id, 'name', e.target.value)}
                                  placeholder="param_name"
                                  className="w-full bg-slate-950 border border-slate-900 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500 font-mono"
                                />
                              </div>

                              <div className="col-span-2">
                                <select
                                  value={param.type}
                                  onChange={(e) => updateParameterField(tool.id, param.id, 'type', e.target.value)}
                                  className="w-full bg-slate-950 border border-slate-900 rounded px-1.5 py-1 text-xs text-slate-400 focus:outline-none focus:border-sky-500"
                                >
                                  <option value="string">string</option>
                                  <option value="number">number</option>
                                  <option value="boolean">boolean</option>
                                  <option value="object">object</option>
                                </select>
                              </div>

                              <div className="col-span-4">
                                <input
                                  type="text"
                                  value={param.description}
                                  onChange={(e) => updateParameterField(tool.id, param.id, 'description', e.target.value)}
                                  placeholder="Parameter description..."
                                  className="w-full bg-slate-950 border border-slate-900 rounded px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-sky-500"
                                />
                              </div>

                              <div className="col-span-2 flex items-center justify-center gap-1.5">
                                <label className="text-[10px] text-slate-400 cursor-pointer select-none" htmlFor={`req-${tool.id}-${index}`}>Required</label>
                                <input
                                  type="checkbox"
                                  id={`req-${tool.id}-${index}`}
                                  checked={param.required}
                                  onChange={(e) => updateParameterField(tool.id, param.id, 'required', e.target.checked)}
                                  className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-indigo-500 h-3.5 w-3.5"
                                />
                              </div>

                              <div className="col-span-1 flex justify-end">
                                <button
                                  onClick={() => removeParameter(tool.id, param.id)}
                                  className="p-1 hover:bg-slate-900 rounded transition-colors cursor-pointer"
                                  title="Remove Parameter"
                                >
                                  <svg className="w-3.5 h-3.5 text-slate-500 hover:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>

                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. Resources primitive builder */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide uppercase text-slate-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Resources Board ({resources.length})
              </h3>
              <button
                onClick={addResource}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 text-xs font-semibold transition-all cursor-pointer"
              >
                <PlusIcon /> Add Resource
              </button>
            </div>

            {resources.length === 0 ? (
              <div className="border border-dashed border-slate-900 rounded-xl p-8 text-center">
                <p className="text-sm text-slate-500">No resources configured. Add static or dynamic context resources.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {resources.map((res) => (
                  <div key={res.id} className="bg-slate-900/20 border border-slate-900 hover:border-slate-800/80 rounded-xl p-5 space-y-4 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Resource Name</label>
                            <input
                              type="text"
                              value={res.name}
                              onChange={(e) => updateResourceField(res.id, 'name', e.target.value)}
                              placeholder="system_logs"
                              className="w-full bg-slate-950/40 border border-slate-800 focus:border-emerald-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">URI Schema</label>
                            <input
                              type="text"
                              value={res.uriSchema}
                              onChange={(e) => updateResourceField(res.id, 'uriSchema', e.target.value)}
                              placeholder="logs://system/runtime"
                              className="w-full bg-slate-950/40 border border-slate-800 focus:border-emerald-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors font-mono text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                          <input
                            type="text"
                            value={res.description}
                            onChange={(e) => updateResourceField(res.id, 'description', e.target.value)}
                            placeholder="Details about this resource schema context..."
                            className="w-full bg-slate-950/40 border border-slate-800 focus:border-emerald-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => removeResource(res.id)}
                        className="p-1.5 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                        title="Remove Resource"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Prompts primitive builder */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wide uppercase text-slate-400 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                Prompts Board ({prompts.length})
              </h3>
              <button
                onClick={addPrompt}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20 text-xs font-semibold transition-all cursor-pointer"
              >
                <PlusIcon /> Add Prompt
              </button>
            </div>

            {prompts.length === 0 ? (
              <div className="border border-dashed border-slate-900 rounded-xl p-8 text-center">
                <p className="text-sm text-slate-500">No prompts defined. Add templates to bake conversational roles.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {prompts.map((prompt) => (
                  <div key={prompt.id} className="bg-slate-900/20 border border-slate-900 hover:border-slate-800/80 rounded-xl p-5 space-y-4 transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Prompt Name</label>
                            <input
                              type="text"
                              value={prompt.name}
                              onChange={(e) => updatePromptField(prompt.id, 'name', e.target.value)}
                              placeholder="code_review"
                              className="w-full bg-slate-950/40 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Description</label>
                            <input
                              type="text"
                              value={prompt.description}
                              onChange={(e) => updatePromptField(prompt.id, 'description', e.target.value)}
                              placeholder="Short context description for the AI client"
                              className="w-full bg-slate-950/40 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-1.5 text-sm text-slate-200 focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center justify-between">
                            <span>Template String</span>
                            <span className="text-[9px] text-slate-400 normal-case">Variables enclosed in brackets, e.g., &#123;code&#125;</span>
                          </label>
                          <textarea
                            rows={3}
                            value={prompt.templateString}
                            onChange={(e) => updatePromptField(prompt.id, 'templateString', e.target.value)}
                            placeholder="Prompt instructions with variables..."
                            className="w-full bg-slate-950/40 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-2 text-xs text-slate-300 font-mono focus:outline-none transition-colors"
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => removePrompt(prompt.id)}
                        className="p-1.5 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer"
                        title="Remove Prompt"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Client integration configurations */}
          <section className="bg-slate-900/20 border border-slate-900 rounded-xl p-5 space-y-4">
            <h3 className="text-xs font-bold tracking-wide uppercase text-slate-400 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400"></span>
              Client Setup Variables
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                  Local Server Directory Path (For Claude/Cursor Config blocks)
                </label>
                <input
                  type="text"
                  value={customPathInput}
                  onChange={(e) => setCustomPathInput(e.target.value)}
                  placeholder="e.g. /Users/dev/projects/my-mcp-server"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-indigo-500 rounded-lg px-3.5 py-2 text-sm text-slate-200 focus:outline-none font-mono"
                />
              </div>

              {/* Environment Variable Board */}
              <div className="border-t border-slate-900 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-400">Server Environment Variables</span>
                  <button
                    onClick={addEnvVar}
                    className="text-[10px] text-indigo-400 hover:text-indigo-300 font-bold uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                  >
                    <PlusIcon /> Add Var
                  </button>
                </div>

                {clientConfig.env.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">No environment variables passed.</p>
                ) : (
                  <div className="space-y-2">
                    {clientConfig.env.map((item, index) => (
                      <div key={item.id} className="flex gap-2 items-center">
                        <input
                          type="text"
                          value={item.key}
                          onChange={(e) => updateEnvVar(item.id, 'key', e.target.value)}
                          placeholder="API_KEY"
                          className="flex-1 bg-slate-950 border border-slate-900 rounded px-2.5 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                        />
                        <span className="text-slate-600">=</span>
                        <input
                          type="text"
                          value={item.value}
                          onChange={(e) => updateEnvVar(item.id, 'value', e.target.value)}
                          placeholder="value"
                          className="flex-1 bg-slate-950 border border-slate-900 rounded px-2.5 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-indigo-500"
                        />
                        <button
                          onClick={() => removeEnvVar(item.id)}
                          className="p-1 hover:bg-slate-900 rounded cursor-pointer"
                          title="Remove Env Var"
                        >
                          <svg className="w-3.5 h-3.5 text-slate-500 hover:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

        </div>
      </aside>

      {/* =========================================================================
          RIGHT PANE: LIVE CODE ENGINE (45%)
          ========================================================================= */}
      <section className="w-[45%] flex flex-col h-full bg-slate-950 overflow-hidden">
        
        {/* Navigation Tabs Header */}
        <div className="flex items-center justify-between px-5 h-14 bg-slate-900/30 border-b border-slate-900 shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setActiveTab('code')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border transition-all ${
                activeTab === 'code' ? 'bg-slate-900 text-white font-bold border-slate-800 shadow-sm' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {serverMeta.runtime === 'python' ? 'server.py' : 'index.ts'}
            </button>
            <button
              onClick={() => setActiveTab('claude')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border transition-all ${
                activeTab === 'claude' ? 'bg-slate-900 text-white font-bold border-slate-800 shadow-sm' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              claude_desktop_config.json
            </button>
            <button
              onClick={() => setActiveTab('cursor')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border transition-all ${
                activeTab === 'cursor' ? 'bg-slate-900 text-white font-bold border-slate-800 shadow-sm' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Cursor Setup
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold border transition-colors cursor-pointer ${
                copyError ? 'border-red-500/50 text-red-400' : 'border-slate-800/80 text-slate-300'
              }`}
            >
              {copyError ? (
                <>✕ Failed</>
              ) : copied ? (
                <><CheckIcon /> Copied</>
              ) : (
                <><CopyIcon /> Copy</>
              )}
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 hover:opacity-90 text-xs font-bold text-white transition-opacity shadow-md shadow-indigo-500/10 cursor-pointer"
            >
              <DownloadIcon /> Export Boilerplate
            </button>
          </div>
        </div>

        {/* Dynamic Highlight Viewport */}
        <div className="flex-1 overflow-auto bg-slate-950 p-5 select-text font-mono text-xs leading-relaxed relative">
          {!shikiLoaded && (
            <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-full px-2.5 py-1">
              <div className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></div>
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Loading Highlighter</span>
            </div>
          )}
          <div 
            className="w-full h-full text-slate-300 select-text outline-none"
            dangerouslySetInnerHTML={{ __html: renderHighlightedCode() }} 
          />
        </div>

      </section>
    </div>
  );
}
