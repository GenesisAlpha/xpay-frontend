import type { Metadata } from "next";
import ResetEntry from "./reset-entry";

export const metadata: Metadata = {
  title: "Reset password | XPay.Expert",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function ResetPasswordPage() {
  return <ResetEntry />;
}
