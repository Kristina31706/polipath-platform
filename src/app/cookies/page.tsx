import type { Metadata } from "next";
import { LegalPageView } from "@/components/legal-page";

export const metadata: Metadata = { title: "Cookies" };

export default function Page() {
  return <LegalPageView page="cookies" />;
}
