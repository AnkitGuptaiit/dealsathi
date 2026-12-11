import Anthropic from "@anthropic-ai/sdk";
import { systemPrompt } from "@/lib/prompt";
import { quickReply } from "@/lib/offline";

export const runtime = "nodejs";
export const maxDuration = 120;

type ChatTurn = { role: "user" | "assistant"; content: string };

// One NDJSON line per event: {"t":"text","v":"..."} | {"t":"status","v":"..."} | {"t":"error","v":"..."} | {"t":"done"}
type Event = { t: "text" | "status" | "error"; v: string } | { t: "done" };

const MAX_TURNS = 20;
const MAX_CHARS = 4000;

function cleanHistory(body: unknown): ChatTurn[] | null {
  if (typeof body !== "object" || body === null) return null;
  const msgs = (body as { messages?: unknown }).messages;
  if (!Array.isArray(msgs) || msgs.length === 0) return null;
  const out: ChatTurn[] = [];
  for (const m of msgs.slice(-MAX_TURNS)) {
    if (typeof m !== "object" || m === null) return null;
    const { role, content } = m as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") return null;
    if (!content.trim()) continue;
    out.push({ role, content: content.slice(0, MAX_CHARS) });
  }
  // The API needs the conversation to start and end with a user turn.
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  return out;
}

function todayInIndia(): string {
  return new Date().toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function POST(req: Request) {
  const history = cleanHistory(await req.json().catch(() => null));
  if (!history) {
    return Response.json({ error: "Send {messages:[...]} ending with a user message." }, { status: 400 });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (e: Event) => controller.enqueue(encoder.encode(JSON.stringify(e) + "\n"));
      try {
        if (!process.env.ANTHROPIC_API_KEY) {
          await streamQuick(history[history.length - 1].content, send);
        } else {
          await streamClaude(history, send);
        }
      } catch (err) {
        console.error("chat error", err);
        send({ t: "error", v: errorMessage(err) });
      } finally {
        send({ t: "done" });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function streamClaude(history: ChatTurn[], send: (e: Event) => void) {
  const client = new Anthropic();
  const messages: Anthropic.Beta.Messages.BetaMessageParam[] = history.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  // A long web-search turn can stop with "pause_turn"; send it back so the server continues.
  for (let round = 0; round < 3; round++) {
    const stream = client.beta.messages.stream({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium" },
      system: systemPrompt(todayInIndia()),
      tools: [
        {
          type: "web_search_20260318",
          name: "web_search",
          max_uses: 6,
          user_location: { type: "approximate", country: "IN", timezone: "Asia/Kolkata" },
        },
      ],
      messages,
    });

    for await (const event of stream) {
      if (event.type === "content_block_start" && event.content_block.type === "server_tool_use") {
        send({ t: "status", v: "Checking stores and prices…" });
      } else if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        send({ t: "text", v: event.delta.text });
      }
    }

    const final = await stream.finalMessage();
    if (final.stop_reason === "refusal") {
      send({ t: "error", v: "I can't help with that request. Try asking about a product you want to buy." });
      return;
    }
    if (final.stop_reason !== "pause_turn") return;
    messages.push({ role: "assistant", content: final.content });
  }
}

function errorMessage(err: unknown): string {
  if (err instanceof Anthropic.RateLimitError) return "Too many requests right now. Please try again in a minute.";
  if (err instanceof Anthropic.AuthenticationError) return "The server's API key is not valid.";
  if (err instanceof Anthropic.APIError) return "The AI service had a problem. Please try again.";
  return "Something went wrong. Please try again.";
}

// Keyless quick mode: tips + budget-filtered store searches, no AI call.
async function streamQuick(question: string, send: (e: Event) => void) {
  const reply = quickReply(question);
  for (const chunk of reply.match(/[\s\S]{1,40}/g) ?? []) {
    send({ t: "text", v: chunk });
    await new Promise((r) => setTimeout(r, 8));
  }
}
