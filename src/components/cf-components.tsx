import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Filter,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Download,
  Plus,
  Bookmark,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  GripVertical,
  SlidersHorizontal,
  RotateCcw,
  Users,
  RefreshCw,
  X,
  Trash2,
  Target,
  Linkedin,
  AlertCircle,
  Eye,
  EyeOff,
  Radio,
} from 'lucide-react';
import {
  DIVISIONS,
  INDICES,
  RATING_OPTIONS,
  formatDate,
  formatNumber,
  getRatingBgColor,
  type Filters,
  type Problem,
  type ProblemStatus,
  type SortDirection,
  type SortField,
  type TrackedUser,
} from '../lib/cf';

// Range Select Component
export interface RangeSelectProps<T extends string | number> {
  label: string;
  fromValue: T | '';
  toValue: T | '';
  onFromChange: (value: T | '') => void;
  onToChange: (value: T | '') => void;
  options: readonly T[];
  isNumeric?: boolean;
}

export function RangeSelect<T extends string | number>({
  label,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  options,
  isNumeric = false,
}: RangeSelectProps<T>) {
  const parseValue = (raw: string): T | '' => {
    if (raw === '') return '';
    return (isNumeric ? Number(raw) : raw) as T;
  };

  return (
    <div className="space-y-2">
      <span className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">{label}</span>
      <div className="flex items-center gap-2">
        <select
          aria-label={`${label} from`}
          value={fromValue}
          onChange={(e) => onFromChange(parseValue(e.target.value))}
          className="flex-1 min-w-0 px-2.5 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors cursor-pointer"
        >
          <option value="">from</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 0 ? 'Unrated (0)' : opt}
            </option>
          ))}
        </select>
        <span className="text-gray-500 font-bold flex-shrink-0" aria-hidden="true">
          —
        </span>
        <select
          aria-label={`${label} to`}
          value={toValue}
          onChange={(e) => onToChange(parseValue(e.target.value))}
          className="flex-1 min-w-0 px-2.5 py-2 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors cursor-pointer"
        >
          <option value="">to</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt === 0 ? 'Unrated (0)' : opt}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

// Accordion Section Component
export interface AccordionSectionProps {
  title: string;
  badge?: string | number;
  children: React.ReactNode;
  defaultOpen?: boolean;
}

export function AccordionSection({
  title,
  badge,
  children,
  defaultOpen = true,
}: AccordionSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#0d1117]">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between bg-[#161b22] hover:bg-[#21262d] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="font-medium text-white text-sm">{title}</span>
          {badge !== undefined && (
            <span className="px-2 py-0.5 bg-blue-500 text-white text-xs rounded-full">{badge}</span>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-gray-400" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-4 h-4 text-gray-400" aria-hidden="true" />
        )}
      </button>
      {isOpen && <div className="p-4">{children}</div>}
    </div>
  );
}

// Quota Modal Form (remounted per open session via key to avoid effect-based state resets)
interface QuotaFormProps {
  title: string;
  initialText: string;
  hasExisting: boolean;
  onClose: () => void;
  onSave: (text: string) => void;
  onDelete?: () => void;
}

function QuotaForm({
  title,
  initialText,
  hasExisting,
  onClose,
  onSave,
  onDelete,
}: QuotaFormProps) {
  const [text, setText] = useState(initialText);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  const handleSave = () => {
    if (!text.trim()) return;
    onSave(text.trim());
    onClose();
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-400" aria-hidden="true" />
          <h2 id="quota-modal-title" className="text-lg font-semibold text-white">
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quota dialog"
          className="p-1 hover:bg-[#21262d] rounded-lg transition-colors"
        >
          <X className="w-5 h-5 text-gray-400" />
        </button>
      </div>

      <textarea
        ref={textareaRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault();
            handleSave();
          }
        }}
        placeholder="Enter your quota (e.g., For C, You have to upsolve C and D both!)"
        aria-label="Quota text"
        className="w-full px-4 py-3 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors resize-none min-h-[100px] placeholder:text-gray-500"
      />

      <div className="flex items-center justify-end gap-2 mt-4">
        {hasExisting && onDelete && (
          <button
            type="button"
            onClick={() => {
              onDelete();
              onClose();
            }}
            className="px-4 py-2 text-sm text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors flex items-center gap-1"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            Remove
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-[#21262d] rounded-lg transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!text.trim()}
          className="px-4 py-2 text-sm bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center gap-1"
        >
          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
          Save
        </button>
      </div>
    </div>
  );
}

// Native Modal Dialog for Quota
export interface QuotaModalProps {
  isOpen: boolean;
  sessionKey: number;
  title: string;
  initialText: string;
  hasExisting: boolean;
  onClose: () => void;
  onSave: (text: string) => void;
  onDelete?: () => void;
}

export function QuotaModal({
  isOpen,
  sessionKey,
  title,
  initialText,
  hasExisting,
  onClose,
  onSave,
  onDelete,
}: QuotaModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    dialog.setAttribute('closedby', 'any');
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const isPointerOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quota-modal-title"
      onClose={onClose}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isPointerOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isPointerOutsideDialog(e)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto p-0 bg-[#161b22] border border-[#30363d] rounded-xl shadow-2xl max-w-md w-[calc(100%-2rem)] text-[#c9d1d9] open:animate-fade-in"
    >
      {isOpen && (
        <QuotaForm
          key={sessionKey}
          title={title}
          initialText={initialText}
          hasExisting={hasExisting}
          onClose={onClose}
          onSave={onSave}
          onDelete={onDelete}
        />
      )}
    </dialog>
  );
}

// Reusable User Tracking Input + Pills
export interface UserTrackerControlsProps {
  newHandle: string;
  onHandleChange: (value: string) => void;
  onAddUser: () => void;
  userLoading: boolean;
  trackedUsers: TrackedUser[];
  onRemoveUser: (handle: string) => void;
  onRefreshAllUsers: () => void;
  refreshingUsers: boolean;
  refreshProgress?: { completed: number; total: number } | null;
  autoPollEnabled?: boolean;
  autoPolling?: boolean;
  onToggleAutoPoll?: () => void;
  compact?: boolean;
}

export function UserTrackerControls({
  newHandle,
  onHandleChange,
  onAddUser,
  userLoading,
  trackedUsers,
  onRemoveUser,
  onRefreshAllUsers,
  refreshingUsers,
  refreshProgress,
  autoPollEnabled = true,
  autoPolling = false,
  onToggleAutoPoll,
  compact = false,
}: UserTrackerControlsProps) {
  const refreshTitle =
    refreshingUsers && refreshProgress
      ? `Refreshing users (${refreshProgress.completed}/${refreshProgress.total})...`
      : 'Refresh all users';

  return (
    <div
      className={
        compact
          ? 'space-y-2 p-3 bg-[#0d1117] border border-[#30363d] rounded-lg'
          : 'flex items-center gap-2 px-3 py-1.5 bg-[#0d1117] border border-[#30363d] rounded-lg'
      }
    >
      <div className="flex items-center gap-2">
        <Users className="w-4 h-4 text-blue-400 flex-shrink-0" aria-hidden="true" />
        <input
          type="text"
          placeholder="Track user..."
          aria-label="Codeforces handle to track"
          value={newHandle}
          onChange={(e) => onHandleChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onAddUser()}
          className={`${compact ? 'flex-1 min-w-0' : 'w-20 xl:w-24'} bg-transparent text-sm text-white placeholder:text-gray-500`}
        />
        <button
          type="button"
          onClick={onAddUser}
          disabled={userLoading || !newHandle.trim()}
          aria-label="Add tracked user"
          className="p-1 hover:bg-[#21262d] rounded disabled:opacity-50 transition-colors"
        >
          {userLoading ? (
            <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <Plus className="w-4 h-4 text-gray-400" />
          )}
        </button>
      </div>

      {trackedUsers.length > 0 && (
        <div
          className={
            compact
              ? 'flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#30363d]'
              : 'flex items-center gap-1 pl-2 border-l border-[#30363d]'
          }
        >
          {trackedUsers.map((user) => (
            <button
              key={user.handle}
              type="button"
              onClick={() => onRemoveUser(user.handle)}
              className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-black hover:scale-110 hover:opacity-80 transition-all"
              style={{ backgroundColor: user.color }}
              aria-label={`Remove ${user.handle} (${user.solvedProblems.size} solved)`}
              title={`${user.handle} (${user.solvedProblems.size} solved) - Click to remove`}
            >
              {user.handle[0]?.toUpperCase() || '?'}
            </button>
          ))}
          <button
            type="button"
            onClick={onRefreshAllUsers}
            disabled={refreshingUsers}
            aria-label={refreshTitle}
            className="ml-1 p-1 hover:bg-blue-500/20 text-blue-400 rounded transition-colors disabled:opacity-50"
            title={refreshTitle}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshingUsers ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
          {onToggleAutoPoll && (
            <button
              type="button"
              onClick={onToggleAutoPoll}
              aria-pressed={autoPollEnabled}
              aria-label={
                autoPollEnabled
                  ? 'Pause automatic submission polling'
                  : 'Enable automatic submission polling'
              }
              title={
                autoPollEnabled
                  ? autoPolling
                    ? 'Auto-sync: checking recent submissions...'
                    : 'Auto-sync ON (checks every 15s & when returning to tab — click to pause)'
                  : 'Auto-sync PAUSED (click to enable)'
              }
              className={`relative p-1 rounded transition-colors ${
                autoPollEnabled
                  ? 'text-emerald-400 hover:bg-emerald-500/20'
                  : 'text-gray-400 hover:bg-[#21262d] hover:text-gray-200'
              }`}
            >
              <Radio
                className={`w-3.5 h-3.5 ${autoPolling ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
              {autoPollEnabled && (
                <span
                  className={`absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full ${
                    autoPolling ? 'bg-emerald-300 animate-ping' : 'bg-emerald-400'
                  }`}
                  aria-hidden="true"
                />
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Dismissible Alert Banner for User, Polling & API Notices
export interface ApiAlertBannerProps {
  variant: 'error' | 'warning' | 'success' | 'info';
  message: string;
  onDismiss: () => void;
  onRetry?: () => void;
  retrying?: boolean;
}

const ALERT_VARIANT_STYLES = {
  error: {
    container: 'bg-red-500/10 border-red-500/30 text-red-300',
    iconClass: 'text-red-400',
    dismissHover: 'hover:bg-red-500/20',
  },
  warning: {
    container: 'bg-amber-500/10 border-amber-500/30 text-amber-200',
    iconClass: 'text-amber-400',
    dismissHover: 'hover:bg-amber-500/20',
  },
  success: {
    container: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
    iconClass: 'text-emerald-400',
    dismissHover: 'hover:bg-emerald-500/20',
  },
  info: {
    container: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
    iconClass: 'text-blue-400',
    dismissHover: 'hover:bg-blue-500/20',
  },
} as const;

export function ApiAlertBanner({
  variant,
  message,
  onDismiss,
  onRetry,
  retrying = false,
}: ApiAlertBannerProps) {
  const styles = ALERT_VARIANT_STYLES[variant];
  const BannerIcon =
    variant === 'success' ? CheckCircle2 : variant === 'info' ? Radio : AlertCircle;
  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={`${styles.container} border-b px-4 py-2 flex items-center justify-between gap-3 text-sm flex-shrink-0`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <BannerIcon className={`w-4 h-4 flex-shrink-0 ${styles.iconClass}`} aria-hidden="true" />
        <span className="truncate" title={message}>
          {message}
        </span>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className="px-2.5 py-1 text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 rounded transition-colors disabled:opacity-50"
          >
            {retrying ? 'Retrying...' : 'Retry'}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className={`p-1 rounded transition-colors ${styles.dismissHover}`}
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// Sidebar Component
export interface FilterSidebarProps {
  sidebarRef: React.RefObject<HTMLElement | null>;
  sidebarWidth: number;
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  onCloseMobileMenu: () => void;
  startResizing: (e: React.MouseEvent) => void;
  isResizing: boolean;
  filters: Filters;
  updateFilters: (updater: Filters | ((prev: Filters) => Filters)) => void;
  activeFilterCount: number;
  clearAllFilters: () => void;
  toggleDivision: (divId: string) => void;
  availableTags: string[];
  bookmarksCount: number;
  userTrackerProps: Omit<UserTrackerControlsProps, 'compact'>;
}

export function FilterSidebar({
  sidebarRef,
  sidebarWidth,
  sidebarOpen,
  mobileMenuOpen,
  onCloseMobileMenu,
  startResizing,
  isResizing,
  filters,
  updateFilters,
  activeFilterCount,
  clearAllFilters,
  toggleDivision,
  availableTags,
  bookmarksCount,
  userTrackerProps,
}: FilterSidebarProps) {
  return (
    <aside
      id="filter-sidebar"
      ref={sidebarRef}
      style={{ '--sidebar-width': sidebarOpen ? `${sidebarWidth}px` : '0px' } as React.CSSProperties}
      className={`${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      } md:translate-x-0 ${
        sidebarOpen ? 'md:block' : 'md:hidden'
      } w-80 max-w-[85vw] md:w-[var(--sidebar-width)] md:max-w-none fixed md:relative top-14 md:top-0 left-0 h-[calc(100dvh-56px)] md:h-full bg-[#161b22] border-r border-[#30363d] z-50 md:z-auto transition-transform duration-300 flex-shrink-0`}
    >
      <div className="h-full overflow-y-auto p-4 space-y-3">
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between md:hidden pb-2 border-b border-[#30363d]">
          <span className="text-sm font-semibold text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-400" aria-hidden="true" />
            Filters & Users
          </span>
          <button
            type="button"
            onClick={onCloseMobileMenu}
            aria-label="Close filter drawer"
            className="p-1.5 hover:bg-[#21262d] rounded-lg text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile User Tracker */}
        <div className="md:hidden">
          <UserTrackerControls {...userTrackerProps} compact />
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search name or ID (1930A)..."
            aria-label="Search problems"
            value={filters.search}
            onChange={(e) => updateFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="w-full pl-10 pr-4 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors placeholder:text-gray-400"
          />
        </div>

        {/* Active Filters Bar */}
        {activeFilterCount > 0 && (
          <div className="flex items-center justify-between p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-blue-400" aria-hidden="true" />
              <span className="text-sm text-blue-400 font-medium">{activeFilterCount} active</span>
            </div>
            <button
              type="button"
              onClick={clearAllFilters}
              className="flex items-center gap-1 text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Reset
            </button>
          </div>
        )}

        {/* Bookmarked Only Toggle */}
        <button
          type="button"
          onClick={() => updateFilters((prev) => ({ ...prev, bookmarkedOnly: !prev.bookmarkedOnly }))}
          aria-pressed={filters.bookmarkedOnly}
          className={`w-full px-4 py-2.5 text-sm font-medium rounded-lg border transition-all flex items-center justify-between ${
            filters.bookmarkedOnly
              ? 'bg-yellow-500/15 border-yellow-500/50 text-yellow-300'
              : 'bg-[#0d1117] border-[#30363d] text-gray-300 hover:border-gray-500'
          }`}
        >
          <span className="flex items-center gap-2">
            <Bookmark
              className={`w-4 h-4 ${filters.bookmarkedOnly ? 'fill-current text-yellow-400' : 'text-gray-400'}`}
              aria-hidden="true"
            />
            Bookmarked Only
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-[#161b22] border border-[#30363d] text-gray-400">
            {bookmarksCount}
          </span>
        </button>

        {/* Filter Problems Section */}
        <div className="border border-[#30363d] rounded-lg overflow-hidden bg-[#0d1117]">
          <div className="px-4 py-3 bg-[#161b22] border-b border-[#30363d]">
            <span className="font-medium text-white text-sm flex items-center gap-2">
              <Filter className="w-4 h-4 text-blue-400" aria-hidden="true" />
              Filter Problems
            </span>
          </div>
          <div className="p-4 space-y-4">
            {/* Year Range */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Year</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Year from"
                  value={filters.yearFrom}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    updateFilters((prev) => ({
                      ...prev,
                      yearFrom: raw === '' || Number.isNaN(num) ? '' : num,
                    }));
                  }}
                  placeholder="from"
                  min="2010"
                  max="2099"
                  className="flex-1 min-w-0 px-3 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors placeholder:text-gray-500 text-center"
                />
                <span className="text-gray-500 font-bold text-lg" aria-hidden="true">
                  —
                </span>
                <input
                  type="number"
                  aria-label="Year to"
                  value={filters.yearTo}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    updateFilters((prev) => ({
                      ...prev,
                      yearTo: raw === '' || Number.isNaN(num) ? '' : num,
                    }));
                  }}
                  placeholder="to"
                  min="2010"
                  max="2099"
                  className="flex-1 min-w-0 px-3 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors placeholder:text-gray-500 text-center"
                />
              </div>
            </div>

            {/* Problem Index Range */}
            <RangeSelect<string>
              label="Problem Index"
              fromValue={filters.indexFrom}
              toValue={filters.indexTo}
              onFromChange={(v) => updateFilters((prev) => ({ ...prev, indexFrom: v }))}
              onToChange={(v) => updateFilters((prev) => ({ ...prev, indexTo: v }))}
              options={INDICES}
            />

            {/* Rating Range */}
            <RangeSelect<number>
              label="Rating"
              fromValue={filters.ratingFrom}
              toValue={filters.ratingTo}
              onFromChange={(v) => updateFilters((prev) => ({ ...prev, ratingFrom: v }))}
              onToChange={(v) => updateFilters((prev) => ({ ...prev, ratingTo: v }))}
              options={RATING_OPTIONS}
              isNumeric
            />

            {/* Solved Count Range */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">
                Solved Count
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  aria-label="Minimum solved count"
                  value={filters.solvedFrom}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    updateFilters((prev) => ({
                      ...prev,
                      solvedFrom: raw === '' || Number.isNaN(num) ? '' : num,
                    }));
                  }}
                  placeholder="min"
                  min="0"
                  className="flex-1 min-w-0 px-3 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors placeholder:text-gray-500 text-center"
                />
                <span className="text-gray-500 font-bold text-lg" aria-hidden="true">
                  —
                </span>
                <input
                  type="number"
                  aria-label="Maximum solved count"
                  value={filters.solvedTo}
                  onChange={(e) => {
                    const raw = e.target.value;
                    const num = Number(raw);
                    updateFilters((prev) => ({
                      ...prev,
                      solvedTo: raw === '' || Number.isNaN(num) ? '' : num,
                    }));
                  }}
                  placeholder="max"
                  min="0"
                  className="flex-1 min-w-0 px-3 py-2.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500 transition-colors placeholder:text-gray-500 text-center"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Division Filter */}
        <AccordionSection
          title="Division"
          badge={filters.divisions.length > 0 ? filters.divisions.length : undefined}
        >
          <div className="grid grid-cols-2 gap-1.5">
            {DIVISIONS.map((div) => (
              <button
                key={div.id}
                type="button"
                aria-pressed={filters.divisions.includes(div.id)}
                onClick={() => toggleDivision(div.id)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all ${
                  filters.divisions.includes(div.id)
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-[#161b22] border-[#30363d] text-gray-400 hover:border-gray-500 hover:text-gray-300'
                }`}
              >
                {div.label}
              </button>
            ))}
          </div>
        </AccordionSection>

        {/* Tags Filter */}
        <AccordionSection title="Tags" badge={filters.tags.length > 0 ? filters.tags.length : undefined}>
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={filters.tagMode === 'OR'}
                onClick={() => updateFilters((prev) => ({ ...prev, tagMode: 'OR' }))}
                className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-all ${
                  filters.tagMode === 'OR'
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-[#161b22] border-[#30363d] text-gray-400 hover:border-gray-500'
                }`}
              >
                Any (OR)
              </button>
              <button
                type="button"
                aria-pressed={filters.tagMode === 'AND'}
                onClick={() => updateFilters((prev) => ({ ...prev, tagMode: 'AND' }))}
                className={`flex-1 py-2 text-xs font-medium rounded-lg border transition-all ${
                  filters.tagMode === 'AND'
                    ? 'bg-blue-500 border-blue-500 text-white'
                    : 'bg-[#161b22] border-[#30363d] text-gray-400 hover:border-gray-500'
                }`}
              >
                All (AND)
              </button>
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1">
              {availableTags.map((tag) => (
                <label
                  key={tag}
                  className="flex items-center gap-2 p-2 hover:bg-[#21262d] rounded-lg cursor-pointer transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={filters.tags.includes(tag)}
                    onChange={() => {
                      updateFilters((prev) => ({
                        ...prev,
                        tags: prev.tags.includes(tag)
                          ? prev.tags.filter((t) => t !== tag)
                          : [...prev.tags, tag],
                      }));
                    }}
                    className="w-4 h-4 rounded border-[#30363d] bg-[#161b22] text-blue-500"
                  />
                  <span className="text-sm text-gray-300">{tag}</span>
                </label>
              ))}
            </div>
          </div>
        </AccordionSection>

        {/* Status Filter */}
        <AccordionSection
          title="Status"
          badge={
            filters.status !== 'all' && userTrackerProps.trackedUsers.length > 0 ? 1 : undefined
          }
        >
          <div className="space-y-1.5">
            {userTrackerProps.trackedUsers.length === 0 && (
              <p className="text-xs text-gray-400 pb-1">
                Track at least 1 Codeforces handle to filter by solved status.
              </p>
            )}
            {(
              [
                { id: 'all', label: 'All Problems', icon: null },
                {
                  id: 'solved',
                  label: 'Solved',
                  icon: <CheckCircle2 className="w-4 h-4 text-green-500" aria-hidden="true" />,
                },
                {
                  id: 'attempted',
                  label: 'Attempted',
                  icon: <AlertCircle className="w-4 h-4 text-yellow-400" aria-hidden="true" />,
                },
                {
                  id: 'unsolved',
                  label: 'Unsolved',
                  icon: <XCircle className="w-4 h-4 text-red-500" aria-hidden="true" />,
                },
              ] as const
            ).map(({ id, label, icon }) => {
              const disabled = id !== 'all' && userTrackerProps.trackedUsers.length === 0;
              const isActive = filters.status === id && !disabled;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  aria-pressed={isActive}
                  onClick={() => updateFilters((prev) => ({ ...prev, status: id }))}
                  className={`w-full px-3 py-2 text-sm font-medium rounded-lg border transition-all flex items-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed ${
                    isActive
                      ? 'bg-blue-500 border-blue-500 text-white'
                      : 'bg-[#161b22] border-[#30363d] text-gray-400 hover:border-gray-500 hover:text-gray-300'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </AccordionSection>

        <div className="h-4" />
      </div>

      {/* Resize Handle */}
      <div
        onMouseDown={startResizing}
        aria-hidden="true"
        className={`hidden md:block absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-blue-500/50 active:bg-blue-500 transition-colors z-10 ${
          isResizing ? 'bg-blue-500' : 'bg-transparent'
        }`}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -left-2 w-4 h-8 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
          <GripVertical className="w-3 h-3 text-gray-500" />
        </div>
      </div>
    </aside>
  );
}

const CF_FAQ_ITEMS = [
  {
    question: 'How do I filter Codeforces problems by rating, division, and algorithm tags?',
    answer:
      'Use the filter sidebar to choose contest divisions (Div. 1, Div. 2, Div. 3, Div. 4, Div. 1+2, Educational, or Global), set a rating range from 800 to 3500, and select from 36+ algorithm tags with AND or OR matching. You can also filter by contest year, problem index (A–L), and solved count.',
  },
  {
    question: 'How does the multi-user Codeforces tracker work for upsolving?',
    answer:
      'Enter up to 7 Codeforces handles in the top tracker bar to inspect solved (AC), attempted, and unsolved problems across all tracked accounts side by side. Combine status filters like Unsolved or Attempted with division and rating filters to build an instant upsolve list.',
  },
  {
    question: 'Can I export filtered problems or save personal practice quotas?',
    answer:
      'Yes. Click Export in the toolbar to download your filtered Codeforces problemset as a CSV file, star individual problems to bookmark them, and click Set your quota in the header to keep a persistent practice target saved in your browser.',
  },
  {
    question: 'Where does CF Filter get problem and submission data?',
    answer:
      'CF Filter queries the official public Codeforces API (problemset.problems, contest.list, user.info, and user.status) directly from your browser with built-in request throttling and local caching so filters update quickly without requiring login or a backend account.',
  },
] as const;

// Main Table Area
export interface ProblemsMainAreaProps {
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  filteredCount: number;
  paginatedProblems: Problem[];
  safeCurrentPage: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  hasTrackedUsers: boolean;
  stats: { solved: number; unsolved: number; attempted: number };
  refreshingProblems: boolean;
  onRefreshProblems: () => void;
  onExportCSV: () => void;
  sortField: SortField;
  sortDirection: SortDirection;
  onSort: (field: SortField) => void;
  bookmarks: Set<string>;
  onToggleBookmark: (problemId: string) => void;
  problemStatusMap: Map<string, ProblemStatus>;
  onClearFilters: () => void;
  hideTags?: boolean;
  onToggleHideTags?: () => void;
  revealedTagProblems?: Set<string>;
  onToggleRevealProblemTags?: (problemId: string) => void;
}

export function ProblemsMainArea({
  loading = false,
  error = null,
  onRetry,
  filteredCount,
  paginatedProblems,
  safeCurrentPage,
  pageSize,
  onPageSizeChange,
  hasTrackedUsers,
  stats,
  refreshingProblems,
  onRefreshProblems,
  onExportCSV,
  sortField,
  sortDirection,
  onSort,
  bookmarks,
  onToggleBookmark,
  problemStatusMap,
  onClearFilters,
  hideTags = false,
  onToggleHideTags,
  revealedTagProblems,
  onToggleRevealProblemTags,
}: ProblemsMainAreaProps) {
  const startItem = filteredCount === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(safeCurrentPage * pageSize, filteredCount);

  return (
    <main className="flex-1 flex flex-col min-w-0 bg-[#0d1117]">
      {/* Toolbar - Fixed */}
      <div className="h-14 border-b border-[#30363d] flex items-center justify-between px-3 sm:px-4 bg-[#161b22] flex-shrink-0 gap-2">
        <div className="flex items-center gap-4 min-w-0 overflow-hidden">
          <span className="text-sm text-gray-400 truncate">
            {loading ? (
              'Loading Codeforces problems...'
            ) : error ? (
              'Unable to load Codeforces problems'
            ) : filteredCount === 0 ? (
              <>
                <span className="lg:hidden">
                  <span className="text-white font-medium">0</span> problems
                </span>
                <span className="hidden lg:inline">
                  Showing <span className="text-white font-medium">0</span> problems
                </span>
              </>
            ) : (
              <>
                <span className="lg:hidden">
                  <span className="text-white font-medium">
                    {startItem}-{endItem}
                  </span>{' '}
                  / <span className="text-white font-medium">{filteredCount.toLocaleString()}</span>
                </span>
                <span className="hidden lg:inline">
                  Showing{' '}
                  <span className="text-white font-medium">
                    {startItem}-{endItem}
                  </span>{' '}
                  of <span className="text-white font-medium">{filteredCount.toLocaleString()}</span>{' '}
                  problems
                </span>
              </>
            )}
          </span>

          {!loading && !error && hasTrackedUsers && (
            <div className="hidden xl:flex items-center gap-3 text-xs flex-shrink-0">
              <span className="flex items-center gap-1 text-green-400">
                <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> {stats.solved} solved
              </span>
              <span className="flex items-center gap-1 text-red-400">
                <XCircle className="w-3 h-3" aria-hidden="true" /> {stats.unsolved} unsolved
              </span>
              {stats.attempted > 0 && (
                <span className="flex items-center gap-1 text-yellow-400">
                  attempted {stats.attempted}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {onToggleHideTags && (
            <button
              type="button"
              onClick={onToggleHideTags}
              aria-pressed={hideTags}
              aria-label={hideTags ? 'Show problem tags' : 'Hide problem tags'}
              title={
                hideTags
                  ? 'Problem tags are hidden (click to show all)'
                  : 'Hide problem tags for spoiler-free practice'
              }
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-sm border rounded-lg transition-colors whitespace-nowrap ${
                hideTags
                  ? 'bg-blue-500/15 border-blue-500/50 text-blue-300 hover:bg-blue-500/25'
                  : 'bg-[#0d1117] border-[#30363d] text-gray-300 hover:border-gray-500 hover:text-white'
              }`}
            >
              {hideTags ? (
                <Eye className="w-4 h-4" aria-hidden="true" />
              ) : (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{hideTags ? 'Show Tags' : 'Hide Tags'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRefreshProblems}
            disabled={loading || refreshingProblems}
            aria-label="Refresh problem list from Codeforces"
            title="Refresh problems from Codeforces"
            className="p-2 bg-[#0d1117] border border-[#30363d] hover:border-gray-500 text-gray-300 hover:text-white rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${refreshingProblems || loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onExportCSV}
            disabled={loading || filteredCount === 0}
            aria-label="Export filtered problems to CSV"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-sm bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Export</span>
          </button>
          <select
            aria-label="Problems per page"
            value={pageSize}
            onChange={(e) => onPageSizeChange(parseInt(e.target.value, 10))}
            className="px-2.5 sm:px-3 py-1.5 bg-[#0d1117] border border-[#30363d] rounded-lg text-sm text-white focus:border-blue-500"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>

      {/* Compact User Stats Strip for < xl Screens */}
      {!loading && !error && hasTrackedUsers && (
        <div className="xl:hidden border-b border-[#30363d] bg-[#12171e] px-3 sm:px-4 py-1.5 flex items-center gap-4 text-xs flex-shrink-0">
          <span className="flex items-center gap-1 text-green-400">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> {stats.solved} solved
          </span>
          <span className="flex items-center gap-1 text-red-400">
            <XCircle className="w-3 h-3" aria-hidden="true" /> {stats.unsolved} unsolved
          </span>
          {stats.attempted > 0 && (
            <span className="flex items-center gap-1 text-yellow-400">
              {stats.attempted} attempted
            </span>
          )}
        </div>
      )}

      {/* Problem Table or Loading / Error State */}
      {loading ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <div className="animate-spin w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
            <p className="text-white font-medium mb-1">Loading Codeforces Problemset...</p>
            <p className="text-sm text-gray-400">
              Filter problems by rating (800–3500), division (Div. 1–4, Educational, Global), tags, year, and up to 7 user handles.
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex items-center justify-center p-6">
          <div className="text-center max-w-md">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" aria-hidden="true" />
            <p className="text-red-400 mb-4">{error}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Retry
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto" role="region" aria-label="Codeforces problems table" tabIndex={0}>
        <table className="w-full min-w-[900px]">
          <thead className="sticky top-0 z-10">
            <tr className="text-left bg-[#161b22]">
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider w-10 border-b border-[#30363d]"
              >
                <span className="sr-only">Bookmark</span>
              </th>
              <th
                scope="col"
                aria-sort={
                  sortField === 'id'
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                className="p-0 text-xs font-medium text-gray-400 uppercase tracking-wider w-16 border-b border-[#30363d]"
              >
                <button
                  type="button"
                  aria-description="Sortable"
                  onClick={() => onSort('id')}
                  className="w-full px-2 py-3 flex items-center gap-1 text-left hover:text-white transition-colors uppercase"
                >
                  ID
                  {sortField === 'id' &&
                    (sortDirection === 'asc' ? (
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    ))}
                </button>
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider w-12 border-b border-[#30363d]"
              >
                Idx
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d]"
              >
                Problem
              </th>
              <th
                scope="col"
                aria-sort={
                  sortField === 'rating'
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                className="p-0 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d] w-20"
              >
                <button
                  type="button"
                  aria-description="Sortable"
                  onClick={() => onSort('rating')}
                  className="w-full px-2 py-3 flex items-center gap-1 text-left hover:text-white transition-colors uppercase"
                >
                  Rating
                  {sortField === 'rating' &&
                    (sortDirection === 'asc' ? (
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    ))}
                </button>
              </th>
              <th
                scope="col"
                aria-sort={
                  sortField === 'solved'
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                className="p-0 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d] w-24"
              >
                <button
                  type="button"
                  aria-description="Sortable"
                  onClick={() => onSort('solved')}
                  className="w-full px-2 py-3 flex items-center gap-1 text-left hover:text-white transition-colors uppercase"
                >
                  Solved
                  {sortField === 'solved' &&
                    (sortDirection === 'asc' ? (
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    ))}
                </button>
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d] w-28"
              >
                Category
              </th>
              <th
                scope="col"
                aria-sort={
                  sortField === 'date'
                    ? sortDirection === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : undefined
                }
                className="p-0 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d] w-28"
              >
                <button
                  type="button"
                  aria-description="Sortable"
                  onClick={() => onSort('date')}
                  className="w-full px-2 py-3 flex items-center gap-1 text-left hover:text-white transition-colors uppercase"
                >
                  Date
                  {sortField === 'date' &&
                    (sortDirection === 'asc' ? (
                      <ChevronUp className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3 h-3" aria-hidden="true" />
                    ))}
                </button>
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-[#30363d]"
              >
                Tags
              </th>
              <th
                scope="col"
                className="px-2 py-3 text-xs font-medium text-gray-400 uppercase tracking-wider w-16 border-b border-[#30363d]"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedProblems.map((problem) => {
              const problemId = `${problem.contestId}-${problem.index}`;
              const isBookmarked = bookmarks.has(problemId);
              const status = problemStatusMap.get(problemId);

              return (
                <tr key={problemId} className="group hover:bg-[#161b22]/50 transition-colors">
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(problemId)}
                      aria-label={
                        isBookmarked
                          ? `Remove bookmark for ${problem.name}`
                          : `Bookmark ${problem.name}`
                      }
                      aria-pressed={isBookmarked}
                      className={`transition-colors ${
                        isBookmarked ? 'text-yellow-400' : 'text-gray-400 hover:text-yellow-400'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <span className="font-mono text-sm text-gray-400">{problem.contestId}</span>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <span className="font-mono text-sm text-gray-400">{problem.index}</span>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <div className="flex items-center gap-2">
                      {status?.solved && (
                        <>
                          <CheckCircle2
                            className="w-4 h-4 text-green-500 flex-shrink-0"
                            aria-hidden="true"
                          />
                          <span className="sr-only">Solved</span>
                        </>
                      )}
                      {status?.attempted && !status?.solved && (
                        <>
                          <XCircle
                            className="w-4 h-4 text-red-500 flex-shrink-0"
                            aria-hidden="true"
                          />
                          <span className="sr-only">Attempted</span>
                        </>
                      )}
                      <a
                        href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-medium text-white hover:text-blue-400 transition-colors truncate block max-w-[240px] lg:max-w-[340px]"
                        title={problem.name}
                      >
                        {problem.name}
                      </a>
                      {status?.users && status.users.length > 0 && (
                        <div className="flex gap-0.5 ml-1">
                          {status.users.map((user) => (
                            <div
                              key={user.handle}
                              className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-black"
                              style={{ backgroundColor: user.color }}
                              title={`Solved by ${user.handle}`}
                            >
                              {user.handle[0]?.toUpperCase() || '?'}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    {problem.rating ? (
                      <span
                        className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-xs font-bold min-w-[44px] ${getRatingBgColor(
                          problem.rating
                        )} text-black`}
                      >
                        {problem.rating}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-sm">-</span>
                    )}
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <span className="text-sm text-gray-400 font-mono">
                      {formatNumber(problem.solvedCount)}
                    </span>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <span className="text-xs px-2 py-1 bg-[#0d1117] rounded text-gray-400 border border-[#30363d] whitespace-nowrap">
                      {problem.category}
                    </span>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <span className="text-sm text-gray-400 whitespace-nowrap">
                      {formatDate(problem.contestStartTimeSeconds)}
                    </span>
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    {problem.tags.length === 0 ? (
                      <span className="text-gray-400 text-sm">-</span>
                    ) : hideTags && !revealedTagProblems?.has(problemId) ? (
                      <button
                        type="button"
                        onClick={() => onToggleRevealProblemTags?.(problemId)}
                        aria-label={`Reveal ${problem.tags.length} tags for ${problem.name}`}
                        title="Click to reveal tags for this problem"
                        className="inline-flex items-center gap-1.5 text-xs px-2.5 py-0.5 bg-[#0d1117] hover:bg-[#1c2128] rounded text-gray-400 hover:text-white border border-dashed border-[#30363d] transition-colors whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        <span>Hidden ({problem.tags.length})</span>
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1">
                        {problem.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="text-xs px-2 py-0.5 bg-[#0d1117] rounded text-gray-400 border border-[#30363d] whitespace-nowrap"
                          >
                            {tag}
                          </span>
                        ))}
                        {problem.tags.length > 2 && (
                          <span
                            className="text-xs px-2 py-0.5 bg-[#0d1117] rounded text-gray-400 border border-[#30363d] whitespace-nowrap"
                            title={problem.tags.slice(2).join(', ')}
                          >
                            +{problem.tags.length - 2}
                          </span>
                        )}
                        {hideTags && onToggleRevealProblemTags && (
                          <button
                            type="button"
                            onClick={() => onToggleRevealProblemTags(problemId)}
                            aria-label={`Hide tags for ${problem.name}`}
                            title="Hide tags again"
                            className="p-0.5 rounded text-gray-400 hover:text-white hover:bg-[#21262d] transition-colors"
                          >
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-3 border-b border-[#21262d]">
                    <a
                      href={`https://codeforces.com/problemset/problem/${problem.contestId}/${problem.index}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${problem.name} on Codeforces`}
                      className="p-1.5 hover:bg-[#21262d] rounded-lg text-gray-400 hover:text-white transition-colors inline-flex"
                      title="Open problem"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

          {paginatedProblems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20">
              <Filter className="w-12 h-12 text-gray-500 mb-4" aria-hidden="true" />
              <p className="text-gray-400">No problems match your filters</p>
              <button
                type="button"
                onClick={onClearFilters}
                className="mt-4 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
              >
                Clear Filters
              </button>
            </div>
          )}

          {/* Below-the-fold Guide & FAQ (indexable by crawlers without intruding on workspace) */}
          <section
            aria-labelledby="cf-guide-heading"
            className="border-t border-[#21262d] bg-[#0d1117] px-4 sm:px-6 py-8 mt-4"
          >
            <div className="max-w-5xl mx-auto space-y-5">
              <div>
                <h2 id="cf-guide-heading" className="text-base sm:text-lg font-semibold text-white">
                  Codeforces Problem Filter &amp; Multi-User Upsolve Tracker
                </h2>
                <p className="mt-1.5 text-sm text-gray-400 leading-relaxed">
                  Filter Codeforces competitive programming problems by rating (800–3500), contest
                  division (Div. 1, Div. 2, Div. 3, Div. 4, Educational, Global), 36+ algorithm
                  tags, contest year, index, and solve count, while tracking solved and unsolved
                  problems for up to 7 Codeforces handles.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CF_FAQ_ITEMS.map((item) => (
                  <article
                    key={item.question}
                    className="rounded-lg border border-[#30363d] bg-[#161b22] p-4"
                  >
                    <h3 className="text-sm font-semibold text-white">{item.question}</h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-gray-400 leading-relaxed">
                      {item.answer}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

// Footer with Pagination
export interface PaginationFooterProps {
  totalPages: number;
  safeCurrentPage: number;
  onPageChange: (page: number) => void;
}

export function PaginationFooter({
  totalPages,
  safeCurrentPage,
  onPageChange,
}: PaginationFooterProps) {
  return (
    <footer className="h-12 bg-[#161b22] border-t border-[#30363d] flex items-center justify-between px-3 sm:px-4 flex-shrink-0 gap-2">
      <div className="hidden sm:flex items-center gap-3 text-xs text-gray-400 sm:w-[170px] lg:w-[200px] flex-shrink-0">
        <span className="font-medium text-gray-300 whitespace-nowrap">CF Filter</span>
        <span className="hidden lg:inline">|</span>
        <span className="hidden lg:inline whitespace-nowrap">Powered by Codeforces API</span>
      </div>

      <div className="flex-1 flex items-center justify-start sm:justify-center min-w-0">
        {totalPages > 1 && (
          <nav aria-label="Pagination" className="flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={() => onPageChange(Math.max(1, safeCurrentPage - 1))}
              disabled={safeCurrentPage === 1}
              aria-label="Previous page"
              className="px-1.5 sm:px-2 py-1.5 hover:bg-[#21262d] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-300 flex items-center gap-1 text-sm"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Prev</span>
            </button>

            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) pageNum = i + 1;
              else if (safeCurrentPage <= 3) pageNum = i + 1;
              else if (safeCurrentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
              else pageNum = safeCurrentPage - 2 + i;

              return (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => onPageChange(pageNum)}
                  aria-label={`Page ${pageNum}`}
                  aria-current={safeCurrentPage === pageNum ? 'page' : undefined}
                  className={`min-w-[28px] sm:min-w-[32px] h-8 px-1.5 sm:px-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    safeCurrentPage === pageNum
                      ? 'bg-blue-500 text-white'
                      : 'hover:bg-[#21262d] text-gray-400'
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onPageChange(Math.min(totalPages, safeCurrentPage + 1))}
              disabled={safeCurrentPage === totalPages}
              aria-label="Next page"
              className="px-1.5 sm:px-2 py-1.5 hover:bg-[#21262d] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-gray-300 flex items-center gap-1 text-sm"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </nav>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 sm:gap-3 sm:w-[170px] lg:w-[200px] flex-shrink-0">
        <a
          href="https://www.linkedin.com/in/m0stafa-kamal/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="LinkedIn profile"
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-blue-400 transition-colors"
        >
          <Linkedin className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">LinkedIn</span>
        </a>
        <a
          href="https://codeforces.com/profile/m0stafa"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-gray-400 hover:text-white transition-colors"
        >
          @m0stafa
        </a>
      </div>
    </footer>
  );
}
