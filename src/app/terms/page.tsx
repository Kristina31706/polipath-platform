import type { Metadata } from "next";
import { LegalPageView } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of use" };

export default function Page() {
  return <LegalPageView page="terms" />;
}
