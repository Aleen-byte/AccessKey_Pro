import type { Metadata } from "next";
import EmployeePortal from "@/components/employee/EmployeePortal";

export const metadata: Metadata = { title: "Meu Portal — AccessKey Pro" };

export default function PortalPage() {
  return <EmployeePortal />;
}
