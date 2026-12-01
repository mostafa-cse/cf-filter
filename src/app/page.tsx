'use client';

import { useState, useEffect } from 'react';
import {
  Edit3,
  ExternalLink,
  Filter,
  Menu,
  Plus,
  Target,
} from 'lucide-react';
import './globals.css';
import {
  exportProblemsToCSV,
  readStorageJson,
  writeStorageJson,
} from '../lib/cf';
import { useResizableSidebar } from '../hooks/use-resizable-sidebar';
import { useCodeforcesWorkspace } from '../hooks/use-codeforces-workspace';
import {
  ApiAlertBanner,
  FilterSidebar,
  PaginationFooter,
  ProblemsMainArea,
  QuotaModal,
  UserTrackerControls,
} from '../components/cf-components';

interface MultiQuota {
  id: string;
  text: string;
  createdAt: number;
}

const loadInitialQuotas = (): MultiQuota[] => {
  const saved = readStorageJson<unknown>('cf-quotas');
  if (!Array.isArray(saved)) return [];
  return saved.filter(
    (q): q is MultiQuota =>
      Boolean(q && typeof q === 'object' && typeof (q as MultiQuota).id === 'string' && typeof (q as MultiQuota).text === 'string')
  );
};

export default function CodeforcesFilter() {
  const ws = useCodeforcesWorkspace();
  const { sidebarWidth, sidebarRef, startResizing, isResizing } = useResizableSidebar(280, 420, 340);

  // Multi-quota state
  const [quotas, setQuotas] = useState<MultiQuota[]>(loadInitialQuotas);
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [editingQuota, setEditingQuota] = useState<MultiQuota | null>(null);
  const [quotaSessionKey, setQuotaSessionKey] = useState(0);

  useEffect(() => {
    writeStorageJson('cf-quotas', quotas);
  }, [quotas]);

  const addQuota = (text: string) => {
    setQuotas((prev) => [
      ...prev,
      { id: Date.now().toString(), text, createdAt: Date.now() },
    ]);
  };

  const updateQuota = (id: string, text: string) => {
    setQuotas((prev) => prev.map((q) => (q.id === id ? { ...q, text } : q)));
  };

  const deleteQuota = (id: string) => {
    setQuotas((prev) => prev.filter((q) => q.id !== id));
  };

  const openAddQuota = () => {
    setEditingQuota(null);
    setQuotaSessionKey((k) => k + 1);
    setQuotaModalOpen(true);
  };

  const openEditQuota = (quota: MultiQuota) => {
    setEditingQuota(quota);
    setQuotaSessionKey((k) => k + 1);
    setQuotaModalOpen(true);
  };

  const userTrackerProps = {
    newHandle: ws.newHandle,
    onHandleChange: (val: string) => {
      ws.setNewHandle(val);
      if (ws.userError) ws.setUserError(null);
    },
    onAddUser: () => void ws.addUser(),
    userLoading: ws.userLoading,
    trackedUsers: ws.trackedUsers,
    onRemoveUser: ws.removeUser,
    onRefreshAllUsers: () => void ws.refreshAllUsers(),
    refreshingUsers: ws.refreshingUsers,
    refreshProgress: ws.refreshProgress,
    autoPollEnabled: ws.autoPollEnabled,
    autoPolling: ws.autoPolling,
    onToggleAutoPoll: ws.toggleAutoPoll,
  };

  return (
    <div className="h-screen supports-[height:100dvh]:h-dvh bg-[#0d1117] flex flex-col overflow-hidden">
      {/* Quota Modal */}
      <QuotaModal
        isOpen={quotaModalOpen}
        sessionKey={quotaSessionKey}
        title={editingQuota ? 'Edit Quota' : 'Add Quota'}
        initialText={editingQuota?.text || ''}
        hasExisting={Boolean(editingQuota)}
        onClose={() => setQuotaModalOpen(false)}
        onSave={(text) => {
          if (editingQuota) {
            updateQuota(editingQuota.id, text);
          } else {
            addQuota(text);
          }
        }}
        onDelete={editingQuota ? () => deleteQuota(editingQuota.id) : undefined}
      />

      {/* Navbar */}
      <nav className="h-14 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-2 px-3 sm:px-4 flex-shrink-0 z-50">
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={() => ws.setMobileMenuOpen((prev) => !prev)}
            aria-label={ws.mobileMenuOpen ? 'Close filter drawer' : 'Open filter drawer'}
            aria-expanded={ws.mobileMenuOpen}
            aria-controls="filter-sidebar"
            className="md:hidden p-2 hover:bg-[#21262d] rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5 text-gray-300" />
          </button>
          <button
            type="button"
            onClick={() => ws.setSidebarOpen((prev) => !prev)}
            aria-label={ws.sidebarOpen ? 'Hide filter sidebar' : 'Show filter sidebar'}
            aria-expanded={ws.sidebarOpen}
            aria-controls="filter-sidebar"
            className="hidden md:flex p-2 hover:bg-[#21262d] rounded-lg transition-colors"
          >
            <Menu className="w-5 h-5 text-gray-300" />
          </button>

          <a
            href="/"
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              window.location.reload();
            }}
          >
            <Filter className="w-5 h-5 text-blue-400 flex-shrink-0" aria-hidden="true" />
            <h1 className="font-semibold text-base sm:text-lg text-white md:sr-only lg:not-sr-only whitespace-nowrap">
              CF Problems Filter
            </h1>
          </a>
        </div>

        {/* Middle Section - Quotas */}
        <div className="hidden xl:flex items-center gap-2 flex-1 justify-center min-w-0 max-w-2xl mx-2 overflow-x-auto">
          {quotas.map((quota) => (
            <button
              key={quota.id}
              type="button"
              onClick={() => openEditQuota(quota)}
              className="group flex items-center gap-2 px-3 py-1.5 bg-[#0d1117] border border-[#30363d] hover:border-blue-500/50 rounded-lg transition-all max-w-xs"
              title="Click to edit quota"
            >
              <Target className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" aria-hidden="true" />
              <span className="text-sm text-gray-300 truncate">{quota.text}</span>
              <Edit3
                className="w-3 h-3 text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                aria-hidden="true"
              />
            </button>
          ))}
          <button
            type="button"
            onClick={openAddQuota}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 hover:bg-blue-500/20 hover:border-blue-500/50 rounded-lg transition-all flex-shrink-0"
            title="Add new quota"
          >
            <Plus className="w-4 h-4 text-blue-400" aria-hidden="true" />
            <span className="text-sm text-blue-400">Quota</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="hidden md:block">
            <UserTrackerControls {...userTrackerProps} />
          </div>

          <a
            href="https://codeforces.com/problemset"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-[#21262d] rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            Problemset
          </a>
          <a
            href="https://codeforces.com/contests"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-[#21262d] rounded-lg transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            Contests
          </a>
        </div>
      </nav>

      {/* Mobile Quota Bar */}
      <div className="xl:hidden bg-[#0d1117] border-b border-[#30363d] px-4 py-2 flex items-center gap-2 overflow-x-auto flex-shrink-0">
        {quotas.map((quota) => (
          <button
            key={quota.id}
            type="button"
            onClick={() => openEditQuota(quota)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#161b22] border border-[#30363d] rounded-lg whitespace-nowrap"
          >
            <Target className="w-3 h-3 text-blue-400" aria-hidden="true" />
            <span className="text-xs text-gray-300">{quota.text}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={openAddQuota}
          className="flex items-center gap-1 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg whitespace-nowrap"
        >
          <Plus className="w-3 h-3 text-blue-400" aria-hidden="true" />
          <span className="text-xs text-blue-400">Quota</span>
        </button>
      </div>

      {/* Non-blocking API & User Tracking Alerts */}
      {ws.apiWarning && (
        <ApiAlertBanner
          variant="warning"
          message={ws.apiWarning}
          onRetry={() => void ws.fetchProblems(true)}
          retrying={ws.refreshingProblems}
          onDismiss={() => ws.setApiWarning(null)}
        />
      )}
      {ws.userError && (
        <ApiAlertBanner
          variant="error"
          message={ws.userError}
          onDismiss={() => ws.setUserError(null)}
        />
      )}
      {ws.submissionNotice && (
        <ApiAlertBanner
          variant={ws.submissionNotice.tone}
          message={ws.submissionNotice.message}
          onDismiss={() => ws.setSubmissionNotice(null)}
        />
      )}

      {/* Mobile Menu Overlay */}
      {ws.mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => ws.setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <FilterSidebar
          sidebarRef={sidebarRef}
          sidebarWidth={sidebarWidth}
          sidebarOpen={ws.sidebarOpen}
          mobileMenuOpen={ws.mobileMenuOpen}
          onCloseMobileMenu={() => ws.setMobileMenuOpen(false)}
          startResizing={startResizing}
          isResizing={isResizing}
          filters={ws.filters}
          updateFilters={ws.updateFilters}
          activeFilterCount={ws.activeFilterCount}
          clearAllFilters={ws.clearAllFilters}
          toggleDivision={ws.toggleDivision}
          availableTags={ws.availableTags}
          bookmarksCount={ws.bookmarks.size}
          userTrackerProps={userTrackerProps}
        />

        <ProblemsMainArea
          loading={ws.loading}
          error={ws.error}
          onRetry={() => void ws.fetchProblems(true)}
          filteredCount={ws.filteredProblems.length}
          paginatedProblems={ws.paginatedProblems}
          safeCurrentPage={ws.safeCurrentPage}
          pageSize={ws.pageSize}
          onPageSizeChange={ws.handlePageSizeChange}
          hasTrackedUsers={ws.trackedUsers.length > 0}
          stats={ws.stats}
          refreshingProblems={ws.refreshingProblems}
          onRefreshProblems={() => void ws.fetchProblems(true)}
          onExportCSV={() => exportProblemsToCSV(ws.filteredProblems)}
          sortField={ws.sortField}
          sortDirection={ws.sortDirection}
          onSort={ws.handleSort}
          bookmarks={ws.bookmarks}
          onToggleBookmark={ws.toggleBookmark}
          problemStatusMap={ws.problemStatusMap}
          onClearFilters={ws.clearAllFilters}
          hideTags={ws.hideTags}
          onToggleHideTags={ws.toggleHideTags}
          revealedTagProblems={ws.revealedTagProblems}
          onToggleRevealProblemTags={ws.toggleRevealProblemTags}
        />
      </div>

      <PaginationFooter
        totalPages={ws.totalPages}
        safeCurrentPage={ws.safeCurrentPage}
        onPageChange={ws.setCurrentPage}
      />
    </div>
  );
}
