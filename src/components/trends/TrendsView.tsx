import { DailyTriggerForm } from './DailyTriggerForm';
import { TrendsCharts } from './TrendsCharts';
import { DisciplineHeatmapCard } from './DisciplineHeatmapCard';
import { GeminiReviewCard } from './GeminiReviewCard';

export function TrendsView() {
  return (
    <div className="space-y-5">
      <DisciplineHeatmapCard />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        <DailyTriggerForm />
        <TrendsCharts />
      </div>
      <GeminiReviewCard />
    </div>
  );
}
