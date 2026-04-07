import type { Metadata } from "next";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Login — AccessKey Pro" };

export default function LoginPage() {
  return <LoginForm />;
}
