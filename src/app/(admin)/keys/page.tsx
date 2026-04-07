import type { Metadata } from "next";
import KeysPanel from "@/components/admin/KeysPanel";

export const metadata: Metadata = { title: "Chaves — AccessKey Pro" };

export default function KeysPage() {
  return <KeysPanel />;
}
