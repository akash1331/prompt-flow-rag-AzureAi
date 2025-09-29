import { app } from "@azure/functions";
import * as dotenv from "dotenv";

dotenv.config();

interface RAGResponse {
  chat_output: string;
}

const ragEndpoint = process.env.AZURE_RAG_ENDPOINT!;
const ragApiKey = process.env.AZURE_RAG_API_KEY!;

export async function chatHandler(request: any, context: any): Promise<any> {
  let parsedBody: any;

  try {
    parsedBody = await request.json();
  } catch (error) {
    context.log("❌ Failed to parse request body:", error);
    return {
      status: 400,
      jsonBody: { error: "Invalid JSON in request body." },
    };
  }

  const userMessage = parsedBody?.message;
  if (!userMessage) {
    return {
      status: 400,
      jsonBody: { error: "Missing 'message' in request body." },
    };
  }

  try {
    const response = await fetch(ragEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${ragApiKey}`,
      },
      body: JSON.stringify({
        chat_input: userMessage,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      context.log("❌ RAG endpoint error:", {
        url: ragEndpoint,
        status: response.status,
        response: errorText,
      });

      return {
        status: response.status,
        jsonBody: { error: "RAG endpoint call failed." },
      };
    }

    const data = (await response.json()) as RAGResponse;

    const answer =
      data.chat_output || "No response returned from RAG endpoint.";

    return {
      status: 200,
      jsonBody: { answer },
    };
  } catch (error) {
    context.log("❌ Fetch Exception:", error);
    return {
      status: 500,
      jsonBody: { error: "An error occurred while querying the RAG endpoint." },
    };
  }
}

app.http("chatHandler", {
  methods: ["POST"],
  authLevel: "anonymous",
  handler: chatHandler,
});
