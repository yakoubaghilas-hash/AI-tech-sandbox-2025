#!/usr/bin/env node

// Imports corrects pour le SDK MCP
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

// Création du serveur MCP
const server = new McpServer({
  name: "demo-mcp-server",
  version: "1.0.0",
});

// Déclaration d’un tool MCP simple
server.registerTool(
  "hello_tool",
  {}, // options / capabilities si nécessaire
  async ({ arguments: args }) => {
    const who = args?.who || "world";
    return {
      content: [
        {
          type: "text",
          text: `Hello ${who} depuis le serveur MCP 👋`,
        },
      ],
    };
  }
);

// Création et connexion du transport stdio
const transport = new StdioServerTransport();
await server.connect(transport);

// Optionnel : log pour confirmer que le serveur est prêt
console.log("Serveur MCP 'demo-mcp-server' en attente des appels...");
