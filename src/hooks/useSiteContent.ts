import { useEffect, useState } from "react";

import { DEFAULT_CONTENT } from "@/lib/cms/defaultContent";
import { getContent } from "@/services/cms/cmsService";
import type { SiteContent } from "@/types/cms.types";

/** Isi website untuk landing page. Langsung menampilkan isi awal, lalu diganti saat data terbaru tiba. */
export function useSiteContent() {
  const [content, setContent] = useState<SiteContent>(DEFAULT_CONTENT);

  useEffect(() => {
    let cancelled = false;
    void getContent().then((c) => {
      if (!cancelled) setContent(c);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return content;
}
