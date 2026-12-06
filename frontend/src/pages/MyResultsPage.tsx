import { useSearchParams } from 'react-router-dom';
import { CompetitionResultsTab } from '@/components/results/CompetitionResultsTab';
import { SoloResultsTab } from '@/components/results/SoloResultsTab';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';

const TABS = ['competitions', 'quizzes', 'practice'] as const;
type ResultsTab = (typeof TABS)[number];

const isTab = (value: string | null): value is ResultsTab => TABS.some((t) => t === value);

/**
 * "My results": one home for everything a player has done.
 * It replaces the old /history page and the stand-alone results list; those URLs redirect here.
 */
export function MyResultsPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: ResultsTab = isTab(requested) ? requested : 'competitions';

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      <header>
        <p className="eyebrow">Progress</p>
        <h1 className="page-title">My results</h1>
        <p className="page-subtitle">Your scorecards from competitions, quizzes and practice rounds.</p>
      </header>

      <Tabs value={tab} onValueChange={(next) => setParams({ tab: next }, { replace: true })}>
        <TabsList className="grid grid-cols-3">
          <TabsTrigger value="competitions">Competitions</TabsTrigger>
          <TabsTrigger value="quizzes">Quizzes</TabsTrigger>
          <TabsTrigger value="practice">Practice</TabsTrigger>
        </TabsList>
        <TabsContent value="competitions" className="mt-5 focus:outline-none">
          <CompetitionResultsTab />
        </TabsContent>
        <TabsContent value="quizzes" className="mt-5 focus:outline-none">
          <SoloResultsTab mode="quiz" />
        </TabsContent>
        <TabsContent value="practice" className="mt-5 focus:outline-none">
          <SoloResultsTab mode="practice" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
