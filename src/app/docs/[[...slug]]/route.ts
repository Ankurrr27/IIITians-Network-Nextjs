import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const docsRoot = resolve(process.cwd(), "docs-site-build");
const contentTypes: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
};

function isWithinDocsRoot(filePath: string) {
  return filePath === docsRoot || filePath.startsWith(`${docsRoot}${sep}`);
}

async function findPage(slug: string[] = []) {
  const requestedPath = slug.join("/");
  const candidatePaths = requestedPath
    ? extname(requestedPath)
      ? [requestedPath]
      : [`${requestedPath}/index.html`, `${requestedPath}.html`]
    : ["index.html"];

  for (const candidate of candidatePaths) {
    const filePath = resolve(docsRoot, candidate);
    if (!isWithinDocsRoot(filePath)) continue;

    try {
      return {
        body: await readFile(filePath),
        contentType: contentTypes[extname(filePath).toLowerCase()] ?? "application/octet-stream",
        status: 200,
      };
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        continue;
      }
      throw error;
    }
  }

  const notFoundPath = resolve(docsRoot, "404.html");
  if (!isWithinDocsRoot(notFoundPath)) {
    throw new Error("Docusaurus 404 page resolved outside the docs build directory");
  }

  try {
    return {
      body: await readFile(notFoundPath),
      contentType: contentTypes[".html"],
      status: 404,
    };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug?: string[] }> },
) {
  const { slug } = await params;
  const page = await findPage(slug);

  if (!page) {
    return new Response("Documentation has not been built.", { status: 503 });
  }

  return new Response(page.body, {
    status: page.status,
    headers: {
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Content-Type": page.contentType,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ slug?: string[] }> },
) {
  const response = await GET(request, context);
  return new Response(null, {
    status: response.status,
    headers: response.headers,
  });
}
