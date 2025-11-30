#!/usr/bin/env node

// Un petit serveur HTTP qui expose ton "hello_tool" via HTTP
import express from "express";
import bodyParser from "body-parser";

const app = express();

// pour parser le JSON
app.use(bodyParser.json());

// Simule ton tool MCP "hello_tool"
app.post("/mcp/tools/hello_tool", async (req, res) => {
  try {
    const args = req.body?.arguments || {};
    const who = args.who || "world";

    const result = {
      content: [
        {
          type: "text",
          text: `Hello ${who} depuis le serveur MCP HTTP 👋`,
        },
      ],
    };

    res.json(result);
  } catch (err) {
    console.error("Erreur dans hello_tool:", err);
    res.status(500).json({
      error: "Internal server error",
    });
  }
});

// Endpoint de santé (optionnel)
app.get("/health", (req, res) => {
  res.json({ status: "ok", server: "demo-mcp-http" });
});

// Lancement du serveur
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Serveur MCP HTTP démarré sur http://localhost:${PORT}`);
  console.log(`Tool disponible sur POST http://localhost:${PORT}/mcp/tools/hello_tool`);
});
