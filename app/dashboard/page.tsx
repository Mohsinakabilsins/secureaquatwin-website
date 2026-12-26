import type { Metadata } from "next";
import Dashboard from "@/components/dashboard/Dashboard";
export const metadata: Metadata = { title: "Dashboard", description: "Alerts, likely sources and reports for the Hayatabad E-block water network.", robots: { index: false } };
export default function Page() { return <Dashboard />; }
