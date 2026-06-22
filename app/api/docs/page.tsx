"use client";

import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

export default function ApiDocsPage() {
  return (
    <main style={{ minHeight: "100vh" }}>
      <SwaggerUI url="/api/openapi.yaml" docExpansion="list" />
    </main>
  );
}
