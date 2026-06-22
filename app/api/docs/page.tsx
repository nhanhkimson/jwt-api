"use client";

import { useEffect, useState } from "react";
import SwaggerUI from "swagger-ui-react";
import YAML from "yaml";
import "swagger-ui-react/swagger-ui.css";

export default function ApiDocsPage() {
  const [spec, setSpec] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const specUrl = `${window.location.origin}/api/openapi.yaml`;

    fetch(specUrl)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to load OpenAPI spec (${response.status})`);
        }

        return response.text();
      })
      .then((yaml) => setSpec(YAML.parse(yaml) as Record<string, unknown>))
      .catch((fetchError: Error) => {
        setError(fetchError.message);
      });
  }, []);

  if (error) {
    return (
      <main style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
        <h1>API Docs</h1>
        <p>Failed to load API documentation: {error}</p>
      </main>
    );
  }

  if (!spec) {
    return (
      <main style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
        <p>Loading API docs...</p>
      </main>
    );
  }

  return (
    <main style={{ minHeight: "100vh" }}>
      <SwaggerUI spec={spec} docExpansion="list" />
    </main>
  );
}
