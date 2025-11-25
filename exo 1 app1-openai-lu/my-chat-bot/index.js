const path = require('path');
const dotenv = require('dotenv');
const restify = require('restify');
const {
    CloudAdapter,
    ConfigurationServiceClientCredentialFactory,
    createBotFrameworkAuthenticationFromConfiguration
} = require('botbuilder');
const { MyBot } = require('./bot');

// Load .env file
const ENV_FILE = path.join(__dirname, '.env');
dotenv.config({ path: ENV_FILE });

// Create HTTP server
const server = restify.createServer();
server.use(restify.plugins.bodyParser());

server.listen(process.env.port || process.env.PORT || 3978, () => {
    console.log(`\n${server.name} listening to ${server.url}`);
    console.log('Get Bot Framework Emulator: https://aka.ms/botframework-emulator');
    console.log('To talk to your bot, open the emulator and select "Open Bot"');
});

// Create credentials
const credentialsFactory = new ConfigurationServiceClientCredentialFactory({
    MicrosoftAppId: process.env.MicrosoftAppId,
    MicrosoftAppPassword: process.env.MicrosoftAppPassword,
    MicrosoftAppType: process.env.MicrosoftAppType,
    MicrosoftAppTenantId: process.env.MicrosoftAppTenantId
});

const botFrameworkAuthentication = createBotFrameworkAuthenticationFromConfiguration(
    null,
    credentialsFactory
);

// Create adapter
const adapter = new CloudAdapter(botFrameworkAuthentication);


// Catch-all for errors
adapter.onTurnError = async (context, error) => {
    console.error(`\n [onTurnError] unhandled error: ${error}`);
    await context.sendTraceActivity(
        'OnTurnError Trace',
        `${error}`,
        'https://www.botframework.com/schemas/error',
        'TurnError'
    );
    await context.sendActivity('The bot encountered an error or bug.');
    await context.sendActivity('To continue to run this bot, please fix the bot source code.');
};

// Create bot instance
const myBot = new MyBot();

// Listen for incoming requests
server.post('/api/messages', async (req, res) => {
    // adapter.process attend un callback async
    await adapter.process(req, res, async (context) => {
        await myBot.run(context); // <-- run() existe car MyBot hérite de ActivityHandler
    });
});

// Listen for Upgrade requests (Streaming)
server.on('upgrade', async (req, socket, head) => {
    const streamingAdapter = new CloudAdapter(botFrameworkAuthentication);
    streamingAdapter.onTurnError = adapter.onTurnError;

    await streamingAdapter.process(req, socket, head, async (context) => {
        await myBot.run(context);
    });
});
