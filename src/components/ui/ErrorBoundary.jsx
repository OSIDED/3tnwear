import { Component } from "react";

// Shows a readable message instead of a blank white screen if something crashes while rendering.
// While developing (npm run dev) it also shows the technical detail, which is handy on a phone.
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error("App crashed:", error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div
        style={{
          padding: 24,
          fontFamily: "system-ui, sans-serif",
          color: "#11183B",
        }}
      >
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>Something went wrong</h1>
        <p style={{ marginTop: 8 }}>
          Please refresh the page. If it keeps happening, contact us.
        </p>
        {import.meta.env.DEV && (
          <pre
            style={{
              marginTop: 16,
              whiteSpace: "pre-wrap",
              fontSize: 12,
              background: "#F8F8F8",
              padding: 12,
              borderRadius: 12,
            }}
          >
            {String(error?.stack || error)}
          </pre>
        )}
        <button
          onClick={() => window.location.reload()}
          style={{
            marginTop: 16,
            padding: "10px 20px",
            borderRadius: 999,
            background: "#2A5FE4",
            color: "#fff",
            border: 0,
            fontWeight: 600,
          }}
        >
          Reload
        </button>
      </div>
    );
  }
}
