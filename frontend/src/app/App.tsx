import { Route, Routes } from 'react-router-dom';
import { ModelPage } from '../features/model/ModelPage';
import { ReviewPage } from '../features/review/ReviewPage';
import { UploadPage } from '../features/upload/UploadPage';
import { Layout } from './Layout';
import { NotFoundPage } from './NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<UploadPage />} />
        <Route path="/batches/:batchId" element={<ReviewPage />} />
        <Route path="/model" element={<ModelPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
