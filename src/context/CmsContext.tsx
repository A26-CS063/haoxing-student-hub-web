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
import type { SiteContent } from "@/types/cms.types";

interface CmsContextValue {
  content: SiteContent;
  loading: boolean;
  saving: boolean;
  error: string | null;
  refreshContent: () => Promise<void>;
  updateLocalContent: (next: SiteContent) => void;
  persistContent: (next: SiteContent) => Promise<void>;
  resetToEmpty: () => void;
}

const CmsContext = createContext<CmsContextValue | null>(null);

export function CmsProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(DEFAULT_CMS_CONTENT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSiteContent();
      if (data) {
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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data konten CMS."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchSiteContent()
      .then((data: SiteContent) => {
        if (!active) return;
        if (data) {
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
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Gagal memuat data konten CMS."
        );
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
    setError(null);
    try {
      const saved = await saveSiteContent(next);
      setContent(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan konten CMS.";
      setError(message);
      throw new Error(message);
    } finally {
      setSaving(false);
    }
  }, []);

  const resetToEmpty = useCallback(() => {
    setError(null);
    setContent(DEFAULT_CMS_CONTENT);
  }, []);

  return (
    <CmsContext.Provider
      value={{
        content,
        loading,
        saving,
        error,
        refreshContent: loadContent,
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