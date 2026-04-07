import { redirect } from "next/navigation";

// Middleware handles the actual redirect logic.
// This page is a safety fallback.
export default function RootPage() {
  redirect("/login");
}
