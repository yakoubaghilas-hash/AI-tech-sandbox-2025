const express = require('express');
const axios = require('axios');
const { BotFrameworkAdapter, ActivityHandler } = require('botbuilder');

const app = express();
app.use(express.json());

// =====================
// Config Azure AI Search
// =====================

// const SEARCH_ENDPOINT = "https://your-search-service.search.windows.net";
// const INDEX_NAME = "pdf-index";
// const API_VERSION = "2023-07-01";
// const QUERY_KEY = "your-query-key";

const SEARCH_ENDPOINT = "https://sdfsdfs.search.windows.net";
const INDEX_NAME = "azureblob-index";
const API_VERSION = "2025-08-01-preview";
const QUERY_KEY = "LrpFHI5jp0NtLWi2npbbZO2iISfgS0hoeOZB5AQ0s2AzSeCYwqe3"; // c l pi key de azure ai search

// =====================
// Fonction commune : appel Azure Search
// =====================
async function searchInAzure(query) {
  const userQuery = query || "";

  const searchResp = await axios.post(
    `${SEARCH_ENDPOINT}/indexes/${INDEX_NAME}/docs/search?api-version=${API_VERSION}`,
    {
      search: userQuery,
      top: 5,
    //   select: "metadata_storage_name,metadata_storage_path,content"
      select: "content"
    },
    {
      headers: {
        'api-key': QUERY_KEY,
        'Content-Type': 'application/json'
      }
    }
  );

  const results = searchResp.data.value.map(doc => ({
    title: doc.metadata_storage_name,
    path: doc.metadata_storage_path,
    snippet: (doc.content || "").slice(0, 600)
  }));

  return results;
}

// =====================
// 1) TON ENDPOINT /chat (REST API classique)
// =====================
app.post('/chat', async (req, res) => {
  try {
    const userQuery = req.body.q || "";

    const results = await searchInAzure(userQuery);

    // Simple reply: top 1 result + snippets
    res.json({
      answer: results.length ? results[0].snippet : "Aucun résultat.",
      results
    });
  } catch (err) {
    console.error(err?.response?.data || err.message);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// =====================
// 2) BOT FRAMEWORK + BOT EMULATOR (/api/messages)
// =====================

// Adapter Bot Framework (sans AppId/Password en local)
const adapter = new BotFrameworkAdapter({
  appId: process.env.MicrosoftAppId || "",
  appPassword: process.env.MicrosoftAppPassword || ""
});

adapter.onTurnError = async (context, error) => {
  console.error(`\n [onTurnError]: ${error}`);
  await context.sendActivity('Une erreur est survenue dans le bot.');
};

// Bot qui interroge Azure Search à chaque message
class SearchBot extends ActivityHandler {
  constructor() {
    super();

    this.onMessage(async (context, next) => {
      const userText = context.activity.text || "";
      console.log("Message utilisateur (Emulator) :", userText);

      try {
        const results = await searchInAzure(userText);

        if (!results.length) {
          await context.sendActivity("Je n'ai rien trouvé dans les documents.");
        } else {
          const top = results[0];
          await context.sendActivity(
            `📄 **${top.title}**\n\n${top.snippet}`
          );
        }
      } catch (e) {
        console.error(e?.response?.data || e.message);
        await context.sendActivity("Erreur lors de la recherche dans Azure Search.");
      }

      await next();
    });

    this.onMembersAdded(async (context, next) => {
      await context.sendActivity("Bonjour ! Pose-moi une question, je vais chercher dans les PDF indexés.");
      await next();
    });
  }
}

const bot = new SearchBot();

// Endpoint attendu par Bot Framework Emulator
app.post('/api/messages', (req, res) => {
  adapter.processActivity(req, res, async (turnContext) => {
    await bot.run(turnContext);
  });
});

// =====================
// LANCEMENT SERVEUR
// =====================
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Bot server running on http://localhost:${PORT}`);
  console.log(`- REST API : POST http://localhost:${PORT}/chat`);
  console.log(`- Emulator : POST http://localhost:${PORT}/api/messages`);
});
