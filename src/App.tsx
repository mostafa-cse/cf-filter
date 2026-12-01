import { useState, useEffect } from 'react';
import {
  Edit3,
  ExternalLink,
  Filter,
  Menu,
  Target,
} from 'lucide-react';
import './index.css';
import {
  exportProblemsToCSV,
  readStorageJson,
  removeStorageKey,
  writeStorageJson,
} from './lib/cf';
import { useResizableSidebar } from './hooks/use-resizable-sidebar';
import { useCodeforcesWorkspace } from './hooks/use-codeforces-workspace';
import {
  ApiAlertBanner,
  FilterSidebar,
  PaginationFooter,
  ProblemsMainArea,
  QuotaModal,
  UserTrackerControls,
} from './components/cf-components';

interface Quota {
  text: string;
}

const loadInitialQuota = (): Quota | null => {
  const saved = readStorageJson<Partial<Quota>>('cf-quota');
  if (!saved || typeof saved.text !== 'string' || !saved.text.trim()) return null;
  return { text: saved.text };
};

export default function CodeforcesFilter() {
  const ws = useCodeforcesWorkspace();
  const { sidebarWidth, sidebarRef, startResizing, isResizing } = useResizableSidebar(280, 680, 340);

  // Single quota state
  const [quota, setQuota] = useState<Quota | null>(loadInitialQuota);
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaSessionKey, setQuotaSessionKey] = useState(0);

  useEffect(() => {
    if (quota) {
      writeStorageJson('cf-quota', quota);
    } else {
      removeStorageKey('cf-quota');
    }
  }, [quota]);

  const openQuotaModal = () => {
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
        title={quota?.text ? 'Edit Quota' : 'Set Quota'}
        initialText={quota?.text || ''}
        hasExisting={Boolean(quota?.text)}
        onClose={() => setQuotaModalOpen(false)}
        onSave={(text) => setQuota({ text })}
        onDelete={quota ? () => setQuota(null) : undefined}
      />

      {/* Navbar */}
      <header className="h-14 bg-[#161b22] border-b border-[#30363d] flex items-center justify-between gap-2 px-3 sm:px-4 flex-shrink-0 z-50">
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
              <span className="sr-only"> — Codeforces Problem Filter &amp; Multi-User Tracker</span>
            </h1>
          </a>
        </div>

        {/* Middle Section - Single Quota (desktop xl+) */}
        <div className="hidden xl:flex items-center justify-center flex-1 min-w-0 px-2">
          <button
            type="button"
            onClick={openQuotaModal}
            className={`
              group flex items-center gap-2 px-4 py-1.5 rounded-full border transition-all duration-200 max-w-full min-w-0
              ${
                quota?.text
                  ? 'bg-[#3d2817] border-[#d4a72c] text-[#d4a72c] hover:bg-[#4a321c]'
                  : 'bg-[#1c2128] border-[#30363d] text-gray-400 hover:border-gray-500 hover:text-gray-300'
              }
            `}
            title={quota?.text || 'Click to set your quota'}
          >
            <Target
              className={`w-4 h-4 flex-shrink-0 ${quota?.text ? 'text-[#d4a72c]' : 'text-gray-400'}`}
              aria-hidden="true"
            />
            <span className="text-sm font-medium truncate max-w-[300px]">
              {quota?.text || 'Set your quota...'}
            </span>
            {!quota?.text && (
              <Edit3
                className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                aria-hidden="true"
              />
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="hidden md:block">
            <UserTrackerControls {...userTrackerProps} />
          </div>

          <nav aria-label="Codeforces links" className="hidden sm:flex items-center gap-1">
            <a
              href="https://codeforces.com/problemset"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-[#21262d] rounded-lg transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              Problemset
            </a>
            <a
              href="https://codeforces.com/contests"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 lg:px-3 py-1.5 text-sm text-gray-400 hover:text-white hover:bg-[#21262d] rounded-lg transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
              Contests
            </a>
          </nav>
        </div>
      </header>

      {/* Mobile & Tablet Quota Bar */}
      <div className="xl:hidden bg-[#0d1117] border-b border-[#30363d] px-4 py-2 flex items-center justify-center flex-shrink-0">
        <button
          type="button"
          onClick={openQuotaModal}
          className={`
            flex items-center gap-2 px-4 py-1.5 rounded-full border transition-all max-w-full
            ${
              quota?.text
                ? 'bg-[#3d2817] border-[#d4a72c] text-[#d4a72c]'
                : 'bg-[#1c2128] border-[#30363d] text-gray-400'
            }
          `}
        >
          <Target
            className={`w-4 h-4 flex-shrink-0 ${quota?.text ? 'text-[#d4a72c]' : 'text-gray-400'}`}
            aria-hidden="true"
          />
          <span className="text-sm font-medium truncate max-w-[280px] sm:max-w-[420px]">
            {quota?.text || 'Set your quota...'}
          </span>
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
