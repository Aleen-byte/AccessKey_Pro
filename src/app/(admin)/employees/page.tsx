import type { Metadata } from "next";
import EmployeesPanel from "@/components/admin/EmployeesPanel";

export const metadata: Metadata = { title: "Funcionários — AccessKey Pro" };

export default function EmployeesPage() {
  return <EmployeesPanel />;
}
