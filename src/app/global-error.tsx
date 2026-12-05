"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f3efe6", color: "#1c1915", fontFamily: "Georgia, serif" }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "4rem 1.25rem" }}>
          <p style={{ letterSpacing: "0.14em", textTransform: "uppercase", color: "#b85a28" }}>500</p>
          <h1>The workspace failed to load.</h1>
          <p>Reload the page. If you just installed the app, confirm the database was seeded and the dev server was restarted.</p>
          <button
            type="button"
            onClick={() => reset()}
            style={{ marginTop: 16, padding: "0.6rem 1rem", borderRadius: 999, background: "#0f6a52", color: "#f4fff9", border: 0 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
