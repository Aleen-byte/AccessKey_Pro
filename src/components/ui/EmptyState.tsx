interface EmptyStateProps {
  icon?: string;
  message: string;
}

export default function EmptyState({ icon = "📋", message }: EmptyStateProps) {
  return (
    <tr>
      <td colSpan={99}>
        <div style={{ textAlign: "center", padding: "44px 24px", color: "var(--text-muted)" }}>
          <div style={{ fontSize: 34, marginBottom: 10, opacity: 0.4 }}>{icon}</div>
          <div style={{ fontSize: 13 }}>{message}</div>
        </div>
      </td>
    </tr>
  );
}
