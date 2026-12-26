import type { Metadata } from "next";
import Login from "@/components/dashboard/Login";
export const metadata: Metadata = { title: "PDA login", description: "Open the control-room dashboard for the Hayatabad E-block water network.", robots: { index: false } };
export default function Page() { return <Login />; }
