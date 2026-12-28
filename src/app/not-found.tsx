import { base } from "@/content/site";
import type { Metadata } from "next";
export const metadata: Metadata = { title: "Page introuvable, ARUWIMI-CLEAN" };
export default function NotFound() {
  return <main className="lost"><h1>Cette page a coulé</h1><p>L’adresse n’existe pas ou n’existe plus.</p><a className="btn" href={`${base}/`}>Revenir à l’accueil</a></main>;
}
