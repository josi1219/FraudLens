import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { LoadingBlock } from '../components/LoadingBlock';
import { ReviewPage } from '../features/review/ReviewPage';
import { UploadPage } from '../features/upload/UploadPage';
import { Layout } from './Layout';
import { NotFoundPage } from './NotFoundPage';

const ModelPage = lazy(() =>
  import('../features/model/ModelPage').then((module) => ({
    default: module.ModelPage,
  })),
);

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<UploadPage />} />
        <Route path="/batches/:batchId" element={<ReviewPage />} />
        <Route
          path="/model"
          element={
            <Suspense
              fallback={<LoadingBlock label="Loading model card..." rows={5} />}
            >
              <ModelPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
