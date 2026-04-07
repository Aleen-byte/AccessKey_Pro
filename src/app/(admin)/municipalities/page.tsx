import type { Metadata } from "next";
import MunicipalitiesPanel from "@/components/admin/MunicipalitiesPanel";

export const metadata: Metadata = { title: "Municípios — AccessKey Pro" };

export default function MunicipalitiesPage() {
  return <MunicipalitiesPanel />;
}
