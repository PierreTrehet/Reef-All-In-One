'use client';

export const dynamic = 'force-dynamic';

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { SwapCard } from "../../../components/swap/swap-card";

export default function SwapPage() {
  const t = useTranslations("navigation");

  useEffect(() => {
    document.title = `${t("swap")}`;
  }, [t]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SwapCard />
    </div>
  );
}
