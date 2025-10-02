'use client';

import * as React from "react";

export const LocaleAttributes = ({ locale }: { locale: string }) => {
  React.useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
};
