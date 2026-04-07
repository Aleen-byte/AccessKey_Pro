export default function AuthLayout({ children }: { children: React.ReactNode }) {
  // No extra wrapper — auth pages are full-viewport
  return <>{children}</>;
}
