import { Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { SurveyProvider } from '@/context/SurveyContext';
import { AiAdvisorPage } from '@/pages/AiAdvisorPage';
import { ComparePage } from '@/pages/ComparePage';
import { DashboardPage } from '@/pages/DashboardPage';
import { ExecutiveOverviewPage } from '@/pages/ExecutiveOverviewPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { SubjectDetailsPage } from '@/pages/SubjectDetailsPage';

export function App() {
  return (
    <SurveyProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/overview" element={<ExecutiveOverviewPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/ai" element={<AiAdvisorPage />} />
          <Route path="/subject/:id" element={<SubjectDetailsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </SurveyProvider>
  );
}
