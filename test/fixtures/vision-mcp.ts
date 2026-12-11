import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { createCanvas } from "@napi-rs/canvas";

const server = new Server({ name: "vision-fixture", version: "1" }, { capabilities: { tools: {} } });
server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: [{
  name: "fixture_images", description: "Return two distinct images and text", inputSchema: { type: "object", properties: {}, additionalProperties: false }
}] }));
function image(color: string) {
  const canvas = createCanvas(120, 80);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color; ctx.fillRect(0, 0, canvas.width, canvas.height);
  return { type: "image" as const, mimeType: "image/png", data: canvas.toBuffer("image/png").toString("base64") };
}
server.setRequestHandler(CallToolRequestSchema, async () => ({
  content: [{ type: "text" as const, text: "two visual pages" }, image("#ff0000"), image("#00ff00")]
}));
await server.connect(new StdioServerTransport());
