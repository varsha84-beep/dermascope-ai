import React, { useCallback, useEffect, useState } from 'react';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import BiologyExplorerPage from './pages/BiologyExplorerPage';
import GuidancePage from './pages/GuidancePage';
import HistoryPage from './pages/HistoryPage';
import HomePage from './pages/HomePage';
import ResultsPage from './pages/ResultsPage';
import ScannerPage from './pages/ScannerPage';
import {
  clearAllHistory,
  deleteReportById,
  fetchHistory,
  fetchModelStatus,
} from './services/api';

export default function App() {
  const [currentPage, setCurrentPage] = useState('home');
  const [activeReport, setActiveReport] = useState(null);
  const [selectedBiologyTopic, setSelectedBiologyTopic] = useState('epidermis');
  const [historyItems, setHistoryItems] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [modelStatus, setModelStatus] = useState(null);

  const loadModelStatus = useCallback(async () => {
    try {
      const status = await fetchModelStatus();
      setModelStatus(status);
    } catch {
      setModelStatus(null);
    }
  }, []);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const data = await fetchHistory(50);
      setHistoryItems(data.items || []);
      if (data.storageError) {
        setHistoryError(data.storageError);
      }
    } catch (err) {
      setHistoryItems([]);
      setHistoryError(
        err?.message || 'Unable to access local browser storage for analysis history.'
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadModelStatus();
    loadHistory();
  }, [loadModelStatus, loadHistory]);

  const navigateTo = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalysisComplete = (report) => {
    setActiveReport(report);
    if (report.saved_to_history) {
      loadHistory();
    }
    navigateTo('results');
  };

  const handleOpenReport = (report) => {
    setActiveReport(report);
    navigateTo('results');
  };

  const handleOpenBiologyTopic = (topicId) => {
    setSelectedBiologyTopic(topicId);
    navigateTo('biology');
  };

  const handleDeleteReport = async (id) => {
    setHistoryError('');
    try {
      await deleteReportById(id);
      setHistoryItems((prev) => prev.filter((item) => item.id !== id));
      if (activeReport?.id === id) {
        setActiveReport(null);
      }
    } catch (err) {
      setHistoryError(err?.message || 'Could not remove that record from local browser storage.');
    }
  };

  const handleClearAllHistory = async () => {
    setHistoryError('');
    try {
      await clearAllHistory();
      setHistoryItems([]);
      setActiveReport(null);
    } catch (err) {
      setHistoryError(err?.message || 'Could not clear local browser history.');
    }
  };

  return (
    <div className="app-shell">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigateTo}
        modelStatus={modelStatus}
      />

      <main className="main-container">
        {currentPage === 'home' && (
          <HomePage
            onNavigate={navigateTo}
            onOpenReport={handleOpenReport}
            recentHistory={historyItems}
            modelStatus={modelStatus}
          />
        )}

        {currentPage === 'scanner' && (
          <ScannerPage
            onAnalysisComplete={handleAnalysisComplete}
            modelStatus={modelStatus}
          />
        )}

        {currentPage === 'results' && (
          <ResultsPage
            report={activeReport}
            onBackToScanner={() => navigateTo('scanner')}
            onOpenBiologyTopic={handleOpenBiologyTopic}
          />
        )}

        {currentPage === 'biology' && (
          <BiologyExplorerPage
            selectedTopicId={selectedBiologyTopic}
            onSelectTopic={setSelectedBiologyTopic}
          />
        )}

        {currentPage === 'history' && (
          <HistoryPage
            historyItems={historyItems}
            loading={historyLoading}
            storageError={historyError}
            onRefresh={loadHistory}
            onViewReport={handleOpenReport}
            onDeleteReport={handleDeleteReport}
            onClearAll={handleClearAllHistory}
            onGoToScanner={() => navigateTo('scanner')}
          />
        )}

        {currentPage === 'guidance' && (
          <GuidancePage
            modelStatus={modelStatus}
            onOpenBiologyTopic={handleOpenBiologyTopic}
          />
        )}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}
