import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_CMS_CONTENT,
  fetchSiteContent,
  saveSiteContent,
} from "@/services/cms/cmsService";
import type { SiteContent } from "@/types/cms";

interface CmsContextValue {
  content: SiteContent;
  loading: boolean;
  saving: boolean;
  updateLocalContent: (next: SiteContent) => void;
  persistContent: (next: SiteContent) => Promise<void>;
  resetToEmpty: () => void;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_CMS_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetchSiteContent()
      .then((data: SiteContent) => {
        if (active && data) {
          setContent({
            ...DEFAULT_CMS_CONTENT,
            ...data,
            hero: {
              ...DEFAULT_CMS_CONTENT.hero,
              ...data.hero,
            },
            contact: {
              ...DEFAULT_CMS_CONTENT.contact,
              ...data.contact,
            },
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const updateLocalContent = useCallback((next: SiteContent) => {
    setContent(next);
  }, []);

  const persistContent = useCallback(async (next: SiteContent) => {
    setSaving(true);
    try {
      const saved = await saveSiteContent(next);
      setContent(saved);
    } finally {
      setSaving(false);
    }
  }, []);

  const resetToEmpty = useCallback(() => {
    setContent(DEFAULT_CMS_CONTENT);
  }, []);

  return (
    <CmsContext.Provider
      value={{
        content,
        loading,
        saving,
        updateLocalContent,
        persistContent,
        resetToEmpty,
      }}
    >
      {children}
    </CmsContext.Provider>
  );
}

export function useCms() {
  const ctx = useContext(CmsContext);
  if (!ctx) {
    throw new Error("useCms harus digunakan di dalam CmsProvider");
  }
  return ctx;
}