import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { ChatSession } from "../src/core/chat-session.js";
import { EmbeddedAcmeChatTransport } from "../src/providers/acme/embedded-acme-chat-transport.js";
import { DEFAULT_RUNTIME_BUDGETS } from "../src/core/runtime-preferences.js";
import type { RunContinuationRecovery } from "../src/core/chat-continuation.js";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { prepareVisionImage } from "../src/runtime/vision-image.js";
import { modelFacingMcpResult, prepareMcpVisionResult, ModelToolSession } from "../src/tools/model-tools.js";

test("oversized screenshot becomes a bounded WebP with visible pixels and unchanged original", async () => {
  const canvas = createCanvas(1700, 1100);
  const context = canvas.getContext("2d");
  const pixels = context.createImageData(1700, 1100);
  let seed = 1003;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels.data[i] = seed & 255;
    pixels.data[i + 1] = (seed >>> 8) & 255;
    pixels.data[i + 2] = (seed >>> 16) & 255;
    pixels.data[i + 3] = 255;
  }
  context.putImageData(pixels, 0, 0);
  const source = canvas.toBuffer("image/png");
  assert.ok(source.length > 1_000_000);
  const before = Buffer.from(source);
  const converted = await prepareVisionImage(source, "image/png");
  assert.equal(converted.mediaType, "image/webp");
  assert.ok(
    converted.bytes.length <= 1_000_000,
    String(converted.bytes.length),
  );
  const decoded = await loadImage(converted.bytes);
  const rendered = createCanvas(decoded.width, decoded.height);
  const ctx = rendered.getContext("2d");
  ctx.drawImage(decoded, 0, 0);
  const actual = ctx.getImageData(0, 0, decoded.width, decoded.height).data;
  let visible = 0, nonblack = 0;
  for (let i = 0; i < actual.length; i += 4) {
    if (actual[i + 3] === 255) visible++;
    if (actual[i] || actual[i + 1] || actual[i + 2]) nonblack++;
  }
  assert.equal(visible, decoded.width * decoded.height, "opaque source must not become transparent");
  assert.ok(nonblack > visible * 0.95, "colored source must not become black");
  assert.deepEqual(source, before);
});

test("small images and animated GIF attachments retain their original bytes", async () => {
  const small = Buffer.from([1, 2, 3, 4]);
  const png = await prepareVisionImage(small, "image/png");
  assert.equal(png.mediaType, "image/png");
  assert.deepEqual(png.bytes, small);
  const gif = Buffer.alloc(1_200_000, 12);
  const animated = await prepareVisionImage(gif, "image/gif");
  assert.equal(animated.mediaType, "image/gif");
  assert.deepEqual(animated.bytes, gif);
});

test("large undecodable images fail closed with no replacement source", async () => {
  await assert.rejects(
    () => prepareVisionImage(Buffer.alloc(1_200_000, 10), "image/png"),
    /Could not optimize the large image/,
  );
});

test("MCP screenshot result preserves artifact metadata without inline image Base64", () => {
  const metadata = JSON.stringify({
    path: "C:/captures/screen.png",
    width: 1920,
  });
  const result = {
    isError: false,
    content: [
      { type: "text", text: metadata },
      { type: "image", mimeType: "image/png", data: "A".repeat(1_500_000) },
    ],
  };
  const text = modelFacingMcpResult(result);
  assert.ok(text.length < 1000);
  const parsed = JSON.parse(text);
  assert.equal(parsed.isError, false);
  assert.equal(parsed.content[0].text, metadata);
  assert.equal(parsed.content[1].binaryOmitted, true);
  assert.equal(parsed.content[1].approximateBytes, 1_125_000);
  assert.equal(parsed.content[1].data, undefined);
});

async function pixel(dataRef: string): Promise<number[]> {
  const im = await loadImage(Buffer.from(dataRef.split(",")[1]!, "base64"));
  const c = createCanvas(im.width, im.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(im, 0, 0);
  return [...ctx.getImageData(0, 0, 1, 1).data];
}

test("MCP image preparation names invalid and budget-excluded images, keeps native part positions", async () => {
  const canvas = createCanvas(100, 100);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ff0000"; ctx.fillRect(0, 0, 100, 100);
  const original = canvas.toBuffer("image/png").toString("base64");
  const result = { content: [
    { type: "image", mimeType: "image/png", data: "bad" },
    { type: "text", text: "page 2" },
    { type: "image", mimeType: "image/png", data: original }
  ] };
  const prepared = await prepareMcpVisionResult(result, 10000);
  assert.deepEqual(prepared.images.map(i => i.partIndex), [2]);
  assert.deepEqual(await pixel(prepared.images[0]!.dataRef), [255, 0, 0, 255]);
  const parts = JSON.parse(prepared.text).content;
  assert.equal(parts[0].binaryOmitted, true);
  assert.equal(parts[2].nativeImage, true);
  assert.equal(parts[2].contentIndex, 2);
  assert.equal(parts[2].data, undefined);
  assert.equal(prepared.text.includes(original), false);
  const tiny = await prepareMcpVisionResult(result, 100);
  assert.equal(tiny.images.length, 0);
  assert.equal(JSON.parse(tiny.text).content[2].binaryOmitted, true);
});

test("MCP images reach actual native Responses request, remain available on later rounds, never enter durable text", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "a008-vision-mcp-"));
  const modelTools = new ModelToolSession({ cwd, env: process.env, mcpServers: [{
    name: "vision-fixture", command: process.execPath, args: [resolve("dist/test/fixtures/vision-mcp.js")], env: []
  }] });
  try {
    const activity: unknown[] = [];
    const port = await modelTools.prepare(
      { ...DEFAULT_RUNTIME_BUDGETS, chatInputBytes: 250000 },
      { approve: async () => true, update: async a => { activity.push(a); } },
      new AbortController().signal,
    );
    const name = port.definitions.find(d => d.description.includes("fixture_images"))!.name;
    let requests = 0;
    let recovery: RunContinuationRecovery | undefined;
    let imageData: string[] = [];
    const original = createCanvas(10, 10);
    const originalCtx = original.getContext("2d"); originalCtx.fillStyle = "#0000ff"; originalCtx.fillRect(0,0,10,10);
    const originalRef = "data:image/png;base64," + original.toBuffer("image/png").toString("base64");
    const transport = new EmbeddedAcmeChatTransport({
      env: { OPENAI_API_KEY: "fixture" }, catalogPath: join(cwd, "catalog.json"),
      fetch: async (_url, init) => {
        requests++;
        const body = JSON.parse(String(init?.body));
        const images = body.input.flatMap((m: any) => Array.isArray(m.content) ? m.content.filter((p: any) => p.type === "input_image") : []);
        assert.equal(images[0].image_url, originalRef, "original user attachment stays first");
        if (requests >= 3) {
          assert.equal(images.length, 3);
          assert.deepEqual(await pixel(images[1].image_url), [255,0,0,255]);
          assert.deepEqual(await pixel(images[2].image_url), [0,255,0,255]);
          imageData = images.slice(1).map((i: any) => i.image_url);
          const toolIndex = body.input.findIndex((i: any) => i.type === "function_call_output" && i.call_id === "visual-call");
          const firstImageIndex = body.input.findIndex((i: any) => Array.isArray(i.content) && i.content.some((p: any) => p.type === "input_image" && p.image_url === imageData[0]));
          assert.ok(toolIndex >= 0 && firstImageIndex > toolIndex);
          assert.match(JSON.stringify(body.input[firstImageIndex].content[0]), /visual-call/);
          assert.match(JSON.stringify(body.input[firstImageIndex].content[0]), /contentIndex/);
          assert.equal(body.input[toolIndex].output.includes(imageData[0]), false);
        } else assert.equal(images.length, 1);
        const output = requests === 1 ? [{ type:"function_call", id:"fc-select", call_id:"select", name:"a008_select_tools", arguments:JSON.stringify({names:[name,"list_files"]}) }]
          : requests === 2 ? [{ type:"function_call", id:"fc-visual", call_id:"visual-call", name, arguments:"{}" }]
          : requests === 3 ? [{ type:"function_call", id:"fc-list", call_id:"list", name:"list_files", arguments:JSON.stringify({path:"."}) }]
          : [{type:"message",content:[{type:"output_text",text:"red and green"}]}];
        return new Response(JSON.stringify({id:"response-"+requests,model:"gpt-6-luna",status:"completed",output,usage:{input_tokens:1,output_tokens:1,total_tokens:2}}),{status:200,headers:{"content-type":"application/json"}});
      }
    });
    const session = new ChatSession({ model:"openai_gpt-6-luna", transport });
    const result = await session.send("Inspect two images", {
      generation:{stream:false},
      imageAttachments:[{mediaType:"image/png",dataRef:originalRef}],
      tools:{...port,maximumCalls:4,workingContext:{maximumRequestBytes:250000,maximumStateBytes:32000,reducerInputBytes:250000,reducerOutputTokens:4096,stateDrivenEnabled:true},
        durableWorkingContext:{recovery:{beforeEffect:async()=>{}},persist:async write=>{recovery=write.recovery;}}}
    });
    assert.equal(result.message.content,"red and green");
    assert.equal(requests,4);
    assert.equal(recovery?.hasTransientToolImages,true);
    for(const ref of imageData) {
      assert.equal(JSON.stringify(recovery).includes(ref),false);
      assert.equal(JSON.stringify(activity).includes(ref),false);
      assert.equal(JSON.stringify(session.messages).includes(ref),false);
    }
    assert.ok(JSON.stringify(recovery).includes("nativeImage"));
    const resumed = new ChatSession({ model:"openai_gpt-6-luna", transport });
    await assert.rejects(resumed.send("Inspect two images", {
      generation:{stream:false},
      tools:{...port,maximumCalls:4,workingContext:{maximumRequestBytes:250000,maximumStateBytes:32000,reducerInputBytes:250000,reducerOutputTokens:4096,stateDrivenEnabled:true},
        durableWorkingContext:{recovery:{resume:recovery!,beforeEffect:async()=>{}},persist:async()=>{}}}
    }), /transient visual tool evidence/);
    assert.equal(requests,4,"lost evidence must stop before provider dispatch");
  } finally { await modelTools.close(); rmSync(cwd,{recursive:true,force:true}); }
});
