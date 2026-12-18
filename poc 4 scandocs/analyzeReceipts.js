const { DocumentAnalysisClient, AzureKeyCredential } = require("@azure/ai-form-recognizer");
const fs = require("fs");
const path = require("path");
const createCsvWriter = require("csv-writer").createObjectCsvWriter;

// Remplacez par votre endpoint et clé API
const endpoint = "https://eastus.api.cognitive.microsoft.com/";
const apiKey = "Bk0nJD6EyJKBcbc4I0fZ6YM2gFIi0ErkJ5egilqSPQKgevo4cgigJQQJ99BKACYeBjFXJ3w3AAALACOGMuZA";

const client = new DocumentAnalysisClient(endpoint, new AzureKeyCredential(apiKey));

// Dossier contenant les reçus
const receiptsFolder = path.join(__dirname, "receipts");

// CSV de sortie
const csvWriter = createCsvWriter({
    path: "results.csv",
    header: [
        { id: "fileName", title: "Fichier" },
        { id: "merchant", title: "Fournisseur" },
        { id: "date", title: "Date" },
        { id: "total", title: "Total" }
    ]
});

async function analyzeReceipt(filePath, fileName) {
    const file = fs.readFileSync(filePath);
    const poller = await client.beginAnalyzeDocument("prebuilt-receipt", file);
    const result = await poller.pollUntilDone();

    if (!result.documents || result.documents.length === 0) {
        return { fileName, merchant: "N/A", date: "N/A", total: "N/A" };
    }

    const receipt = result.documents[0];
    return {
        fileName,
        merchant: receipt.fields.MerchantName?.content || "N/A",
        date: receipt.fields.TransactionDate?.content || "N/A",
        total: receipt.fields.Total?.content || "N/A"
    };
}

async function main() {
    const files = fs.readdirSync(receiptsFolder);
    const results = [];

    for (const file of files) {
        const filePath = path.join(receiptsFolder, file);
        console.log(`Analyse de : ${file}`);
        const data = await analyzeReceipt(filePath, file);
        results.push(data);
    }

    await csvWriter.writeRecords(results);
    console.log("Analyse terminée ! Résultats sauvegardés dans results.csv");
}

main();
