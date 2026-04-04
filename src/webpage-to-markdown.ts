#!/usr/bin/env node
/**
 * webpage-to-markdown CLI
 *
 * Connects to a running Chrome browser via Chrome DevTools Protocol,
 * fetches the HTML of a given URL (already authenticated), and converts
 * it to Markdown using Turndown.
 *
 * Usage:
 *   # 1. Launch Chrome with remote debugging enabled:
 *   #    google-chrome --remote-debugging-port=9222 --no-first-run --no-default-browser-check
 *   #    (or in macOS: open -a "Google Chrome" --args --remote-debugging-port=9222)
 *   #
 *   # 2. Log in to whatever internal pages you need in that browser window.
 *   #
 *   # 3. Run this tool:
 *   #    npx tsx src/webpage-to-markdown.ts <url> [output.md] [options]
 *
 * Options:
 *   --port, -p       Chrome remote debugging port (default: 9222)
 *   --host           Chrome remote debugging host (default: localhost)
 *   --output, -o     Output file path (default: derived from URL)
 *   --html           Also save raw HTML alongside the .md file
 *   --wait           Extra ms to wait after page load (default: 1000)
 *   --help, -h       Show this help message
 */

import CDP from "chrome-remote-interface";
import TurndownService from "turndown";
import { promises as fs } from "node:fs";
import path from "node:path";
import { URL } from "node:url";

interface Options {
  port: number;
  host: string;
  output: string | null;
  saveHtml: boolean;
  waitMs: number;
}

function printHelp(): void {
  console.log(`
webpage-to-markdown — fetch an internal page via CDP and convert to Markdown

USAGE
  npx tsx src/webpage-to-markdown.ts <url> [options]

SETUP
  1. Launch Chrome with remote debugging:
       google-chrome --remote-debugging-port=9222
     macOS:
       open -a "Google Chrome" --args --remote-debugging-port=9222
  2. Log in to your internal site in that browser.
  3. Run this command.

OPTIONS
  --port, -p <n>     Remote debugging port (default: 9222)
  --host <h>         Remote debugging host (default: localhost)
  --output, -o <f>   Output .md file path (default: derived from URL)
  --html             Also save the raw .html file
  --wait <ms>        Extra wait after page load in ms (default: 1000)
  --help, -h         Show this help

EXAMPLES
  npx tsx src/webpage-to-markdown.ts https://internal.corp/wiki/page
  npx tsx src/webpage-to-markdown.ts https://internal.corp/wiki/page -o page.md --html
  npx tsx src/webpage-to-markdown.ts https://internal.corp/wiki/page --port 9223 --wait 3000
`);
}

function parseArgs(argv: string[]): { url: string; options: Options } {
  const args = argv.slice(2);

  if (args.includes("--help") || args.includes("-h") || args.length === 0) {
    printHelp();
    process.exit(0);
  }

  let url = "";
  let port = 9222;
  let host = "localhost";
  let output: string | null = null;
  let saveHtml = false;
  let waitMs = 1000;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === "--port" || arg === "-p") {
      port = parseInt(args[++i], 10);
    } else if (arg === "--host") {
      host = args[++i];
    } else if (arg === "--output" || arg === "-o") {
      output = args[++i];
    } else if (arg === "--html") {
      saveHtml = true;
    } else if (arg === "--wait") {
      waitMs = parseInt(args[++i], 10);
    } else if (!arg.startsWith("-")) {
      url = arg;
    } else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }

  if (!url) {
    console.error("Error: URL is required.");
    printHelp();
    process.exit(1);
  }

  return { url, options: { port, host, output, saveHtml, waitMs } };
}

function deriveOutputPath(url: string): string {
  try {
    const parsed = new URL(url);
    const segments = parsed.pathname
      .split("/")
      .filter(Boolean)
      .map((s) => s.replace(/[^a-zA-Z0-9_-]/g, "_"));
    const name = segments.length > 0 ? segments.join("_") : parsed.hostname;
    return `${name}.md`;
  } catch {
    return "output.md";
  }
}

async function fetchHtmlViaCDP(
  url: string,
  options: Options
): Promise<string> {
  let client: CDP.Client | null = null;

  try {
    console.log(`Connecting to Chrome at ${options.host}:${options.port}...`);

    // Get list of open tabs
    const targets = await CDP.List({ host: options.host, port: options.port });

    if (targets.length === 0) {
      throw new Error(
        "No open tabs found. Make sure Chrome is running with --remote-debugging-port."
      );
    }

    // Try to reuse an existing page tab, or use the first available
    const pageTarget =
      targets.find((t) => t.type === "page") ?? targets[0];

    console.log(`Attaching to tab: ${pageTarget.title ?? pageTarget.id}`);
    client = await CDP({ target: pageTarget, host: options.host, port: options.port });

    const { Page, Network, Runtime } = client;

    await Network.enable();
    await Page.enable();

    console.log(`Navigating to: ${url}`);

    // Navigate and wait for load
    await Promise.all([
      Page.navigate({ url }),
      new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("Page load timed out after 30s"));
        }, 30_000);

        Page.loadEventFired(() => {
          clearTimeout(timeout);
          resolve();
        });
      }),
    ]);

    // Extra wait for JS-heavy pages
    if (options.waitMs > 0) {
      console.log(`Waiting ${options.waitMs}ms for dynamic content...`);
      await new Promise((r) => setTimeout(r, options.waitMs));
    }

    // Extract the full outer HTML
    const result = await Runtime.evaluate({
      expression: "document.documentElement.outerHTML",
      returnByValue: true,
    });

    const html = result.result.value as string;

    if (!html || typeof html !== "string") {
      throw new Error("Failed to retrieve HTML from page.");
    }

    return html;
  } finally {
    if (client) {
      await client.close();
    }
  }
}

function convertToMarkdown(html: string, sourceUrl: string): string {
  const td = new TurndownService({
    headingStyle: "atx",
    hr: "---",
    bulletListMarker: "-",
    codeBlockStyle: "fenced",
    fence: "```",
    emDelimiter: "_",
    strongDelimiter: "**",
    linkStyle: "inlined",
  });

  // Keep tables
  // Turndown doesn't handle tables natively — add the GFM plugin if available,
  // otherwise they'll be linearised. Users can npm install turndown-plugin-gfm.
  try {
    // Dynamic import attempt for optional GFM plugin
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { gfm } = require("turndown-plugin-gfm");
    td.use(gfm);
  } catch {
    // Plugin not installed — tables will still convert, just not as GFM tables
  }

  // Strip <script> and <style> blocks before conversion
  const cleaned = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "");

  const markdown = td.turndown(cleaned);

  // Prepend source metadata
  return `<!-- source: ${sourceUrl} -->\n<!-- fetched: ${new Date().toISOString()} -->\n\n${markdown}\n`;
}

async function main(): Promise<void> {
  const { url, options } = parseArgs(process.argv);

  const outputPath = options.output ?? deriveOutputPath(url);

  let html: string;
  try {
    html = await fetchHtmlViaCDP(url, options);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\nFailed to fetch page: ${msg}`);
    console.error(
      "\nMake sure Chrome is running with remote debugging enabled:"
    );
    console.error(
      "  google-chrome --remote-debugging-port=9222"
    );
    console.error(
      "  open -a 'Google Chrome' --args --remote-debugging-port=9222  (macOS)"
    );
    process.exit(1);
  }

  console.log(`Converting HTML to Markdown...`);
  const markdown = convertToMarkdown(html, url);

  // Ensure output directory exists
  const dir = path.dirname(path.resolve(outputPath));
  await fs.mkdir(dir, { recursive: true });

  await fs.writeFile(outputPath, markdown, "utf8");
  console.log(`Markdown saved to: ${outputPath}`);

  if (options.saveHtml) {
    const htmlPath = outputPath.replace(/\.md$/, "") + ".html";
    await fs.writeFile(htmlPath, html, "utf8");
    console.log(`HTML saved to:     ${htmlPath}`);
  }
}

main();
