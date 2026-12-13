"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ResetPasswordScreen } from "@/components/auth/auth-screen";

function ResetFromLocation() {
  const [token] = useState(() => {
    const { search, hash } = window.location;
    const fragmentToken = new URLSearchParams(hash.slice(1)).get("token");
    const value = fragmentToken ?? new URLSearchParams(search).get("token");
    const trimmed = value?.trim();
    return trimmed && trimmed.length <= 4096 ? trimmed : null;
  });

  useEffect(() => {
    if (window.location.search || window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  return <ResetPasswordScreen token={token} />;
}

export default dynamic(() => Promise.resolve(ResetFromLocation), { ssr: false });
