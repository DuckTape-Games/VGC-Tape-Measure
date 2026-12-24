/*
 * ABSOLUTE BEGINNER GUIDE
 * File: worker/index.ts
 *
 * This is the production server entry point. Cloudflare calls the fetch method
 * for every request. Image requests use the image optimizer. Every other request
 * continues into the built page and API router.
 *
 * The Env interface describes services supplied by Cloudflare. It is a type only,
 * so it helps TypeScript but does not become part of the running JavaScript.
 */
/**
 * Cloudflare Worker entry point for the deployed site.
 *
 * A Worker is the small server program that receives every web request. Image
 * requests go through Cloudflare's image service. Every other request is passed
 * to Vinext, which runs the Next-style pages and API routes in this repository.
 */
// Import the testing, server, or utility values used below.
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
// Import the testing, server, or utility values used below.
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// This object matches Cloudflare's expected Worker shape: one fetch function.
const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Run the next block only when this condition is true.
    if (url.pathname === "/_vinext/image") {
      // Only framework image requests need the Cloudflare image pipeline.
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      // Return this value and end the current function.
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          // Return this value and end the current function.
          return result.response();
        },
      }, allowedWidths);
    }

    // Pages and API routes continue into the Vinext application.
    return handler.fetch(request, env, ctx);
  },
};

export default worker;
