import type { Metadata } from "next";
import HomePage from "@/components/HomePage";
import { getContent } from "@/data/content";

const { profile } = getContent("fr");
const title = `${profile.name} | ${profile.role}`;

export const metadata: Metadata = {
  title: { absolute: title },
  description: profile.summary,
  alternates: { canonical: "/fr", languages: { en: "/", fr: "/fr" } },
  openGraph: { title, description: profile.headline, url: "/fr", locale: "fr_FR", type: "profile" },
  twitter: { card: "summary_large_image", title, description: profile.headline },
};

export default function Accueil() {
  return <HomePage lang="fr" />;
}
