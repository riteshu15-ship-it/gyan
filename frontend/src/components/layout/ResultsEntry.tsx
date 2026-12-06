import { Navigate, useSearchParams } from 'react-router-dom';
import { ResultScorecardPage } from '@/pages/ResultScorecardPage';

/**
 * The legacy /results URL. A link to one scorecard (/results?session=...) still opens that scorecard;
 * a bare /results goes to the new My results area.
 */
export function ResultsEntry() {
  const [params] = useSearchParams();
  if (params.get('session')) return <ResultScorecardPage />;
  return <Navigate to="/my-results?tab=competitions" replace />;
}
