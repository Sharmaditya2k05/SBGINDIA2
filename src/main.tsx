import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import './styles.css';
import { CompareProvider } from './store';
import Layout from './components/Layout';
import Home from './pages/Home';
import Stones from './pages/Stones';
import StonePage from './pages/StonePage';
import Compare from './pages/Compare';
import Visualizer from './pages/Visualizer';
import Upload from './pages/Upload';
import { UseDetail, WhereToUse } from './pages/Uses';
import Gallery from './pages/Gallery';
import Factory from './pages/Factory';
import Contact from './pages/Contact';
import Legal from './pages/Legal';

function NotFound() {
  return (
    <section className="wrap sec center">
      <h1>We could not find that page.</h1>
      <p className="lead">It may have moved. Try the stone range instead.</p>
      <Link className="btn btn--red" to="/stones">Browse stones</Link>
    </section>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <CompareProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="stones" element={<Stones />} />
            <Route path="stones/:slug" element={<StonePage />} />
            <Route path="compare" element={<Compare />} />
            <Route path="visualizer" element={<Visualizer />} />
            <Route path="visualizer/upload" element={<Upload />} />
            <Route path="where-to-use" element={<WhereToUse />} />
            <Route path="where-to-use/:slug" element={<UseDetail />} />
            <Route path="gallery" element={<Gallery />} />
            <Route path="factory" element={<Factory />} />
            <Route path="contact" element={<Contact />} />
            <Route path="legal" element={<Legal />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </CompareProvider>
    </BrowserRouter>
  </StrictMode>,
);
