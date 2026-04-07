import type { Metadata } from "next";
import LogsPanel from "@/components/admin/LogsPanel";

export const metadata: Metadata = { title: "Logs — AccessKey Pro" };

export default function LogsPage() {
  return <LogsPanel />;
}
