import { LevelRecommendation } from '@/components/ai/LevelRecommendation';
import { PortalPageHeader } from '@/components/portal/PortalPageHeader';

export default function LevelRecommendationPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <PortalPageHeader
        tag="Sistem"
        title="Rekomendasi Level (Uji Coba)"
        description="Simulasi prediksi level Shuo dan HSK berdasarkan 6 skor rubrik penilaian."
      />

      <LevelRecommendation />
    </div>
  );
}
