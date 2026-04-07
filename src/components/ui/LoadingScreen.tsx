export default function LoadingScreen({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="loading-screen">
      <div style={{ textAlign: "center" }}>
        <div className="spinner" style={{ margin: "0 auto 14px" }} />
        <p style={{ fontSize: 13, color: "var(--text-muted)" }}>{label}</p>
      </div>
    </div>
  );
}
