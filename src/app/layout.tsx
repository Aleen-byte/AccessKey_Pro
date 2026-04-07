import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/auth.context";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "AccessKey Pro — Sistema de Chaves de Acesso",
  description: "Gerenciamento seguro de chaves de acesso municipais",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AuthProvider>
          {children}
          <Toaster
            theme="dark"
            position="top-right"
            toastOptions={{
              style: {
                background: "var(--surface)",
                border: "1px solid var(--border)",
                color: "var(--text)",
                fontFamily: "var(--font)",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
