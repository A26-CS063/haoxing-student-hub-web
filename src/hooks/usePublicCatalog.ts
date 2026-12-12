import { useCallback, useEffect, useState } from 'react';
import { publicService } from '@/services/public/publicService';
import type {
  PublicClassesQueryParams,
  PublicClassItem,
  PublicProgramItem,
  PublicProgramsQueryParams,
} from '@/types/public.types';

export function usePublicCatalog(
  programParams?: PublicProgramsQueryParams,
  classParams?: PublicClassesQueryParams
) {
  const [programs, setPrograms] = useState<PublicProgramItem[]>([]);
  const [classes, setClasses] = useState<PublicClassItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [progRes, clsRes] = await Promise.all([
        publicService.getPrograms(programParams),
        publicService.getClasses(classParams),
      ]);
      setPrograms(progRes);
      setClasses(clsRes.classes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat katalog program & jadwal kelas'
      );
    } finally {
      setLoading(false);
    }
  }, [programParams, classParams]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  return {
    programs,
    classes,
    loading,
    error,
    reload: loadCatalog,
  };
}