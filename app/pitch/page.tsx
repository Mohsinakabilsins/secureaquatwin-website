import type { Metadata } from "next";
import { PitchDeck } from "@/components/PitchDeck";
import { hero } from "@/lib/content";

export const metadata: Metadata = { title: "Pitch", description: hero.text, alternates: { canonical: "/pitch" } };
export default function PitchPage() { return <PitchDeck />; }
