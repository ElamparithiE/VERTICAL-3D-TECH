import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ConfiguratorPage } from './pages/ConfiguratorPage';
import { EmbedPage } from './pages/EmbedPage';
import { EmbedDemoPage } from './pages/EmbedDemoPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ConfiguratorPage />} />
        <Route path="/embed/:productId" element={<EmbedPage />} />
        <Route path="/embed-demo" element={<EmbedDemoPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
