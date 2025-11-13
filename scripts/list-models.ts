#!/usr/bin/env node

import * as dotenv from "dotenv";

// Load environment variables
dotenv.config();

async function listModels() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    console.error(
      "❌ Error: GOOGLE_GENERATIVE_AI_API_KEY not found in environment variables"
    );
    console.log("Please add it to your .env file:");
    console.log("GOOGLE_GENERATIVE_AI_API_KEY=your_api_key_here");
    process.exit(1);
  }

  console.log("🔍 Fetching available Google Generative AI models...\n");

  try {
    // Use the REST API directly to list models
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    const models = data.models || [];

    console.log(`✅ Found ${models.length} models:\n`);
    console.log("=".repeat(80));

    for (const model of models) {
      console.log(`\n📦 Model: ${model.name.replace("models/", "")}`);
      console.log(`   Display Name: ${model.displayName || "N/A"}`);
      console.log(`   Description: ${model.description || "N/A"}`);

      if (
        model.supportedGenerationMethods &&
        model.supportedGenerationMethods.length > 0
      ) {
        console.log(
          `   Supported Methods: ${model.supportedGenerationMethods.join(", ")}`
        );
      }

      if (model.inputTokenLimit) {
        console.log(
          `   Input Token Limit: ${model.inputTokenLimit.toLocaleString()}`
        );
      }

      if (model.outputTokenLimit) {
        console.log(
          `   Output Token Limit: ${model.outputTokenLimit.toLocaleString()}`
        );
      }

      if (model.temperature) {
        console.log(`   Temperature: ${model.temperature}`);
      }

      if (model.topP) {
        console.log(`   Top P: ${model.topP}`);
      }

      if (model.topK) {
        console.log(`   Top K: ${model.topK}`);
      }

      console.log("   " + "-".repeat(76));
    }

    console.log("\n" + "=".repeat(80));
    console.log("\n💡 Available Gemini models for chat:");

    const chatModels = models.filter(
      (m: any) =>
        m.supportedGenerationMethods?.includes("generateContent") &&
        m.name.includes("gemini")
    );

    if (chatModels.length > 0) {
      console.log("\n🔹 Stable Models:");
      chatModels
        .filter(
          (m: any) => !m.name.includes("exp") && !m.name.includes("thinking")
        )
        .forEach((m: any) => {
          console.log(
            `   • ${m.name.replace("models/", "")} - ${m.displayName}`
          );
        });

      const expModels = chatModels.filter((m: any) => m.name.includes("exp"));
      if (expModels.length > 0) {
        console.log("\n🧪 Experimental Models:");
        expModels.forEach((m: any) => {
          console.log(
            `   • ${m.name.replace("models/", "")} - ${m.displayName}`
          );
        });
      }

      const thinkingModels = chatModels.filter((m: any) =>
        m.name.includes("thinking")
      );
      if (thinkingModels.length > 0) {
        console.log("\n🧠 Thinking Models (Extended Reasoning):");
        thinkingModels.forEach((m: any) => {
          console.log(
            `   • ${m.name.replace("models/", "")} - ${m.displayName}`
          );
        });
      }
    }

    console.log("\n🔧 To use a specific model, set in your .env file:");
    console.log("GOOGLE_MODEL_NAME=gemini-2.0-flash-exp");

    console.log("\n📝 Popular choices:");
    console.log("   • gemini-2.0-flash-exp - Fast, experimental, good balance");
    console.log("   • gemini-1.5-pro - Stable, high quality, larger context");
    console.log("   • gemini-1.5-flash - Stable, fast responses");
    console.log("\n");
  } catch (error) {
    console.error("❌ Error fetching models:", error);
    if (error instanceof Error) {
      console.error("Error message:", error.message);
    }
    process.exit(1);
  }
}

// Run the script
listModels();
