import { readFileSync } from "node:fs";
import { join } from "node:path";

function loadOpenApiSpec(): string {
  const candidates = [
    join(process.cwd(), "openapi.yaml"),
    join(process.cwd(), "public", "openapi.yaml"),
  ];

  for (const path of candidates) {
    try {
      return readFileSync(path, "utf-8");
    } catch {
      continue;
    }
  }

  throw new Error("openapi.yaml not found");
}

export const openApiSpecYaml = loadOpenApiSpec();

export function getOpenApiSpecYaml(): string {
  return openApiSpecYaml;
}
