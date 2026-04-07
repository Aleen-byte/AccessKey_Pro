import type { Metadata } from "next";
import OverviewPanel from "@/components/admin/OverviewPanel";

export const metadata: Metadata = { title: "Dashboard — AccessKey Pro" };

export default function DashboardPage() {
  return <OverviewPanel />;
}
