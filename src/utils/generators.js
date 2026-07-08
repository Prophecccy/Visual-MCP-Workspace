// Helper to slugify server names
export function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9-_]/g, '-');
}

// Helper to escape double quotes and backslashes for JS strings
export function escapeJsStr(str) {
  return (str || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

// Helper to escape Python docstring boundaries
export function escapePyDoc(str) {
  return (str || "").replace(/\\/g, "\\\\").replace(/"""/g, '\\"\\"\\"');
}

// Helper to escape standard Python strings
export function escapePyStr(str) {
  return (str || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

// Helper to sanitize identifiers for Python
export function pyIdent(name) {
  return name.toLowerCase().replace(/[^a-z0-9_]/g, '_');
}

const jsKeywords = new Set([
  'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default',
  'delete', 'do', 'else', 'export', 'extends', 'finally', 'for', 'function', 'if',
  'import', 'in', 'instanceof', 'new', 'return', 'super', 'switch', 'this', 'throw',
  'try', 'typeof', 'var', 'void', 'while', 'with', 'yield', 'let', 'package', 'private',
  'protected', 'public', 'static', 'any', 'string', 'number', 'boolean'
]);

export function safeJsVarName(name) {
  const clean = (name || "").replace(/[^a-zA-Z0-9_]/g, "_");
  return jsKeywords.has(clean) ? `param_${clean}` : clean;
}

const pyKeywords = new Set([
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class',
  'continue', 'def', 'del', 'elif', 'else', 'except', 'finally', 'for', 'from', 'global',
  'if', 'import', 'in', 'is', 'lambda', 'nonlocal', 'not', 'or', 'pass', 'raise', 'return',
  'try', 'while', 'with', 'yield'
]);

export function safePyVarName(name) {
  const clean = pyIdent(name);
  return pyKeywords.has(clean) ? `var_${clean}` : clean;
}

// Generate Python Boilerplate (FastMCP)
export function generatePythonCode(state) {
  const { serverMeta, tools, resources, prompts } = state;
  const serverName = serverMeta.name || "my-mcp-server";

  let code = `# /// script
# dependencies = [
#   "mcp",
#   "fastmcp",
# ]
# ///
from mcp.server.fastmcp import FastMCP
from typing import Any, List, Dict

# Initialize FastMCP server
mcp = FastMCP("${escapePyStr(serverName)}")
`;

  // 1. Generate Tools
  if (tools.length > 0) {
    code += `\n# --- Tools ---\n`;
    tools.forEach(tool => {
      const toolName = tool.name || "unnamed_tool";
      
      // Sort parameters: required parameters first, optional parameters second
      const sortedParams = [...(tool.parameters || [])].sort((a, b) => {
        if (a.required && !b.required) return -1;
        if (!a.required && b.required) return 1;
        return 0;
      });

      const paramsList = sortedParams.map((p, idx) => {
        let pyType = "Any";
        if (p.type === "string") pyType = "str";
        else if (p.type === "number") pyType = "float";
        else if (p.type === "boolean") pyType = "bool";
        else if (p.type === "object") pyType = "Dict[str, Any]";
        
        const cleanName = safePyVarName(p.name || `param_${idx + 1}`);
        return p.required ? `${cleanName}: ${pyType}` : `${cleanName}: ${pyType} = None`;
      }).join(", ");

      code += `
@mcp.tool(name="${escapePyStr(toolName)}")
def ${pyIdent(toolName)}(${paramsList}) -> str:
    """${escapePyDoc(tool.description || `Executes the ${toolName} tool.`)}"""
    try:
        # TODO: Implement tool logic
        return f"Tool ${escapePyStr(toolName)} executed successfully with arguments: {locals()}"
    except Exception as e:
        import sys
        import traceback
        traceback.print_exc(file=sys.stderr)
        return f"Error executing ${escapePyStr(toolName)}: {str(e)}"
`;
    });
  }

  // 2. Generate Resources
  if (resources.length > 0) {
    code += `\n# --- Resources ---\n`;
    resources.forEach(res => {
      const resName = res.name || "unnamed_resource";
      const uriSchema = res.uriSchema || "resource://schema";
      
      // Extract arguments from URI schema like: logs://{category}/runtime -> arg: category
      const uriArgs = [];
      const regex = /\{([a-zA-Z0-9_-]+)\}/g;
      let match;
      while ((match = regex.exec(uriSchema)) !== null) {
        uriArgs.push(match[1]);
      }
      const pyArgs = uriArgs.map(arg => `${safePyVarName(arg || "param")}: str`).join(", ");

      const valueExpr = uriArgs.length > 0 ? `{${uriArgs.map(safePyVarName).join(', ')}}` : resName;
      code += `
@mcp.resource("${escapePyStr(uriSchema)}")
def get_${pyIdent(resName)}(${pyArgs}) -> str:
    """${escapePyDoc(res.description || `Exposes the ${resName} resource.`)}"""
    # TODO: Fetch and return the resource contents
    return f"Contents of resource: ${valueExpr}"
`;
    });
  }

  // 3. Generate Prompts
  if (prompts.length > 0) {
    code += `\n# --- Prompts ---\n`;
    prompts.forEach(prompt => {
      const promptName = prompt.name || "unnamed_prompt";
      
      // Extract variables from template string like: {code} -> arg: code
      const templateVars = [];
      const regex = /\{([a-zA-Z0-9_-]+)\}/g;
      let match;
      while ((match = regex.exec(prompt.templateString || "")) !== null) {
        templateVars.push(match[1]);
      }
      // Unique variables only
      const uniqueVars = [...new Set(templateVars)];
      const sanitizedVars = uniqueVars.map((v, idx) => ({
        original: v,
        sanitized: safePyVarName(v || `param_${idx + 1}`)
      }));
      const pyArgs = sanitizedVars.map(v => `${v.sanitized}: str`).join(", ");

      let pyTemplate = prompt.templateString || "";
      const placeholders = [];
      sanitizedVars.forEach((v, idx) => {
        const placeholder = `__VAR_PLACEHOLDER_${idx}__`;
        placeholders.push({ placeholder, sanitized: v.sanitized });
        pyTemplate = pyTemplate.split(`{${v.original}}`).join(placeholder);
      });

      // Escape non-variable braces in python f-string
      pyTemplate = pyTemplate.replace(/\{/g, '{{').replace(/\}/g, '}}');

      // Swap variable names back
      placeholders.forEach(p => {
        pyTemplate = pyTemplate.split(p.placeholder).join(`{${p.sanitized}}`);
      });

      code += `
@mcp.prompt(name="${escapePyStr(promptName)}")
def ${pyIdent(promptName)}(${pyArgs}) -> str:
    """${escapePyDoc(prompt.description || `Provides the ${promptName} prompt.`)}"""
    # Template string:
    # ${prompt.templateString ? prompt.templateString.replace(/\n/g, '\n    # ') : ''}
    return f"""${pyTemplate}"""
`;
    });
  }

  // 4. Main runner
  code += `
if __name__ == "__main__":
    # Start the server using Stdio transport
    mcp.run()
`;

  return code;
}

// Generate TypeScript Boilerplate (Official SDK)
export function generateTypeScriptCode(state) {
  const { serverMeta, tools, resources, prompts } = state;
  const serverName = serverMeta.name || "my-mcp-server";

  const staticResources = resources.filter(res => !(res.uriSchema || "").includes("{"));
  const dynamicResources = resources.filter(res => (res.uriSchema || "").includes("{"));

  const schemas = [];
  if (tools.length > 0) {
    schemas.push("  CallToolRequestSchema", "  ListToolsRequestSchema");
  }
  if (staticResources.length > 0) {
    schemas.push("  ListResourcesRequestSchema", "  ReadResourceRequestSchema");
  }
  if (dynamicResources.length > 0) {
    schemas.push("  ListResourceTemplatesRequestSchema");
    if (!schemas.includes("  ReadResourceRequestSchema")) {
      schemas.push("  ReadResourceRequestSchema");
    }
  }
  if (prompts.length > 0) {
    schemas.push("  ListPromptsRequestSchema", "  GetPromptRequestSchema");
  }

  const schemaImportBlock = schemas.length > 0 
    ? `import {
${schemas.join(",\n")}
} from "@modelcontextprotocol/sdk/types.js";` 
    : `// No MCP schema imports required`;

  const capLines = [];
  if (tools.length > 0) capLines.push("      tools: {}");
  if (staticResources.length > 0 || dynamicResources.length > 0) {
    if (dynamicResources.length > 0) {
      capLines.push("      resources: { templates: true }");
    } else {
      capLines.push("      resources: {}");
    }
  }
  if (prompts.length > 0) capLines.push("      prompts: {}");

  let code = `import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
${schemaImportBlock}

/**
 * CRITICAL PIPELINE PROTECTION:
 * Overwrite console.log, console.info, and console.dir to redirect all stdout logs to stderr.
 * Standard stdout MUST be reserved strictly for JSON-RPC 2.0 frames.
 * Failing to wrap stdout will corrupt JSON-RPC pipes and crash clients.
 */
const originalLog = console.log;
console.log = console.info = console.dir = (...args) => {
  console.error("[INFO Log Redirect]:", ...args);
};

// Initialize MCP Server
const server = new Server(
  {
    name: "${serverName}",
    version: "1.0.0",
  },
  {
    capabilities: {
${capLines.join(",\n")}
    },
  }
);
`;

  // 1. Setup Tools List Handler
  code += `
// Register tool definitions
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [`;

  tools.forEach((tool, index) => {
    const requiredList = (tool.parameters || []).filter(p => p.required).map(p => `"${escapeJsStr(p.name)}"`);
    const properties = (tool.parameters || []).map(p => {
      return `          "${escapeJsStr(p.name)}": {
            type: "${escapeJsStr(p.type)}",
            description: "${escapeJsStr(p.description || `Parameter ${p.name || 'argument'}`)}"
          }`;
    }).join(",\n");

    code += `
      {
        name: "${escapeJsStr(tool.name || 'unnamed_tool')}",
        description: "${escapeJsStr(tool.description || `Executes the ${tool.name || 'unnamed_tool'} tool.`)}",
        inputSchema: {
          type: "object",
          properties: {
${properties}
          },
          required: [${requiredList.join(", ")}]
        }
      }${index < tools.length - 1 ? ',' : ''}`;
  });

  code += `
    ]
  };
});
`;

  // 2. Setup Tool Execution Handler
  code += `
// Handle tool execution requests
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  
  try {
    switch (name) {`;

  tools.forEach(tool => {
    const toolName = tool.name || "unnamed_tool";
    const typeChecks = (tool.parameters || []).map((p, idx) => {
      const typeOfStr = p.type === "object" ? "object" : p.type;
      const paramName = p.name || `param_${idx + 1}`;
      if (p.required) {
        return `      if (!args || args["${escapeJsStr(paramName)}"] === undefined || typeof args["${escapeJsStr(paramName)}"] !== "${escapeJsStr(typeOfStr)}") {
        throw new Error("Missing or invalid required parameter: ${escapeJsStr(paramName)}");
      }`;
      } else {
        return `      if (args && args["${escapeJsStr(paramName)}"] !== undefined && typeof args["${escapeJsStr(paramName)}"] !== "${escapeJsStr(typeOfStr)}") {
        throw new Error("Invalid parameter type for: ${escapeJsStr(paramName)}");
      }`;
      }
    }).join("\n");

    code += `
      case "${escapeJsStr(toolName)}": {
${typeChecks}
        // TODO: Implement actual tool functionality here
        return {
          content: [
            {
              type: "text",
              text: \`Tool ${escapeJsStr(toolName)} executed successfully with parameters: \${JSON.stringify(args || {})}\`
            }
          ]
        };
      }`;
  });

  code += `
      default:
        throw new Error(\`Unknown tool: \${name}\`);
    }
  } catch (error: any) {
    console.error("Error executing tool:", error);
    return {
      isError: true,
      content: [
        {
          type: "text",
          text: \`Error: \${error.message || error}\`
        }
      ]
    };
  }
});
`;

  // 3. Setup Resources Handler
  if (staticResources.length > 0) {
    code += `
// List available resources
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [`;
    staticResources.forEach((res, index) => {
      code += `
      {
        uri: "${escapeJsStr(res.uriSchema || 'resource://schema')}",
        name: "${escapeJsStr(res.name || 'unnamed_resource')}",
        description: "${escapeJsStr(res.description || `Exposes the ${res.name || 'unnamed_resource'} resource.`)}",
        mimeType: "text/plain"
      }${index < staticResources.length - 1 ? ',' : ''}`;
    });
    code += `
    ]
  };
});
`;
  }

  if (dynamicResources.length > 0) {
    code += `
// List available resource templates
server.setRequestHandler(ListResourceTemplatesRequestSchema, async () => {
  return {
    resourceTemplates: [`;
    dynamicResources.forEach((res, index) => {
      code += `
      {
        uriTemplate: "${escapeJsStr(res.uriSchema || 'resource://schema')}",
        name: "${escapeJsStr(res.name || 'unnamed_template')}",
        description: "${escapeJsStr(res.description || `Exposes the ${res.name || 'unnamed_template'} resource template.`)}",
        mimeType: "text/plain"
      }${index < dynamicResources.length - 1 ? ',' : ''}`;
    });
    code += `
    ]
  };
});
`;
  }
  if (staticResources.length > 0 || dynamicResources.length > 0) {
    code += `
// Read specific resource contents
server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {`;

    resources.forEach(res => {
      const uriSchema = res.uriSchema || "";
      const isDynamic = uriSchema.includes("{");
      if (isDynamic) {
        let regexStr = uriSchema
          .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          .replace(/\\\{([a-zA-Z0-9_-]+)\\\}/g, '([^/]+)');
        
        const paramNames = [];
        const regex = /\{([a-zA-Z0-9_-]+)\}/g;
        let match;
        while ((match = regex.exec(uriSchema)) !== null) {
          paramNames.push(match[1]);
        }

        code += `
    const match_${res.id.replace(/-/g, '_')} = uri.match(/^${regexStr}$/);
    if (match_${res.id.replace(/-/g, '_')}) {
      ${paramNames.map((name, idx) => `const ${safeJsVarName(name)} = match_${res.id.replace(/-/g, '_')}[${idx + 1}];`).join('\n      ')}
      return {
        contents: [
          {
            uri: uri,
            mimeType: "text/plain",
            text: \`Sample resource contents for: ${res.name} (parameters: ${paramNames.map(name => `${name}=\${${safeJsVarName(name)}}`).join(', ')})\`
          }
        ]
      };
    }`;
      } else {
        code += `
    if (uri === "${uriSchema}") {
      return {
        contents: [
          {
            uri: uri,
            mimeType: "text/plain",
            text: "Sample resource contents for: ${res.name}"
          }
        ]
      };
    }`;
      }
    });

    code += `
    throw new Error(\`Resource not found: \${uri}\`);
  } catch (error: any) {
    throw new Error(\`Failed to read resource: \${error.message}\`);
  }
});
`;
  }

  // 4. Setup Prompts Handler
  if (prompts.length > 0) {
    code += `
// List available prompts
server.setRequestHandler(ListPromptsRequestSchema, async () => {
  return {
    prompts: [`;

    prompts.forEach((prompt, index) => {
      // Find template variables
      const templateVars = [];
      const regex = /\{([a-zA-Z0-9_-]+)\}/g;
      let match;
      while ((match = regex.exec(prompt.templateString || "")) !== null) {
        templateVars.push(match[1]);
      }
      const uniqueVars = [...new Set(templateVars)];

      code += `
      {
        name: "${escapeJsStr(prompt.name || 'unnamed_prompt')}",
        description: "${escapeJsStr(prompt.description || `Provides the ${prompt.name || 'unnamed_prompt'} prompt.`)}",
        arguments: [
${uniqueVars.map(v => `          {
            name: "${escapeJsStr(v)}",
            description: "Variable ${escapeJsStr(v)}",
            required: true
          }`).join(",\n")}
        ]
      }${index < prompts.length - 1 ? ',' : ''}`;
    });

    code += `
    ]
  };
});

// Get specific prompt configuration
server.setRequestHandler(GetPromptRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {`;

    prompts.forEach(prompt => {
      // Parse template string
      let jsTemplate = prompt.templateString || "";
      // Escape backticks and dollar signs to protect template literals
      jsTemplate = jsTemplate.replace(/`/g, '\\`').replace(/\$/g, '\\$');
      
      const templateVars = [];
      const regex = /\{([a-zA-Z0-9_-]+)\}/g;
      let match;
      while ((match = regex.exec(prompt.templateString || "")) !== null) {
        templateVars.push(match[1]);
      }
      const uniqueVars = [...new Set(templateVars)];
      uniqueVars.forEach(v => {
        jsTemplate = jsTemplate.split(`{${v}}`).join(`\${args?.["${v}"] || ''}`);
      });

      const validationChecks = uniqueVars.map(v => {
        return `        if (!args || args["${escapeJsStr(v)}"] === undefined) {
          throw new Error("Missing required argument: ${escapeJsStr(v)}");
        }`;
      }).join("\n");

      code += `
      case "${escapeJsStr(prompt.name)}": {
${validationChecks}
        return {
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: \`${jsTemplate}\`
              }
            }
          ]
        };
      }`;
    });

    code += `
      default:
        throw new Error(\`Prompt not found: \${name}\`);
    }
  } catch (error: any) {
    throw new Error(\`Failed to generate prompt: \${error.message}\`);
  }
});
`;
  }

  // 5. Connection initiation
  code += `
// Connect and run transport
async function run() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Visual MCP Server running on Stdio transport");

  // Prevent zombie processes on host termination
  process.stdin.on("close", () => {
    console.error("Stdin closed, shutting down server...");
    process.exit(0);
  });
}

run().catch((error) => {
  console.error("Error running MCP server:", error);
  process.exit(1);
});
`;

  return code;
}

// Helper to join paths using target platform separator
export function joinPath(base, relative) {
  const isWin = typeof navigator !== 'undefined' && navigator.platform?.toLowerCase().includes('win');
  const sep = isWin ? '\\' : '/';
  const cleanBase = base.replace(/[/\\]/g, sep);
  if (!relative) return cleanBase;
  const cleanRel = relative.replace(/[/\\]/g, sep);
  return cleanBase.endsWith(sep) ? (cleanBase + cleanRel) : (cleanBase + sep + cleanRel);
}

// Generate Claude Desktop Config Block
export function generateClaudeConfig(state, customPath = "") {
  const { serverMeta, clientConfig } = state;
  const serverName = slugify(serverMeta.name || "my-mcp-server");
  const isPython = serverMeta.runtime === "python";
  const path = customPath || clientConfig?.path || "/absolute/path/to/server";
  const normalizedPath = joinPath(path, "");

  const config = {
    mcpServers: {}
  };

  if (isPython) {
    config.mcpServers[serverName] = {
      command: "uv",
      args: ["run", "--directory", normalizedPath, "server.py"],
      env: {}
    };
  } else {
    config.mcpServers[serverName] = {
      command: "node",
      args: [joinPath(path, "dist/index.js")],
      env: {}
    };
  }

  // Append clientConfig env vars
  if (clientConfig?.env && clientConfig.env.length > 0) {
    clientConfig.env.forEach(item => {
      if (item.key) {
        config.mcpServers[serverName].env[item.key] = item.value || "";
      }
    });
  }

  return JSON.stringify(config, null, 2);
}

// Generate Cursor Config Block
export function generateCursorConfig(state, customPath = "") {
  const { serverMeta, clientConfig } = state;
  const isPython = serverMeta.runtime === "python";
  const path = customPath || clientConfig?.path || "/absolute/path/to/server";
  const normalizedPath = joinPath(path, "");

  if (isPython) {
    return `Name: ${serverMeta.name || 'my-mcp-server'}
Type: command
Command: uv run --directory "${normalizedPath}" server.py`;
  } else {
    return `Name: ${serverMeta.name || 'my-mcp-server'}
Type: command
Command: node "${joinPath(path, "dist/index.js")}"`;
  }
}
