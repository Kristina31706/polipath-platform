import type { Metadata } from "next";
import { LegalPageView } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return <LegalPageView page="privacy" />;
}
