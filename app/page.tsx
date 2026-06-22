import Link from "next/link";

export default function Home() {
  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>Bank Mobile Auth API</h1>
      <p>JWT authentication backend for the iOS banking client.</p>
      <ul>
        <li>
          <Link href="/api/docs">Interactive API docs (Swagger UI)</Link>
        </li>
        <li>
          <Link href="/api/openapi.yaml">OpenAPI spec (YAML)</Link>
        </li>
      </ul>
    </main>
  );
}
