import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  ALL_TAGS,
  DEFAULT_FILTERS,
  buildProblemStatusMap,
  computeUserStats,
  fetchUserSubmissions,
  filterAndSortProblems,
  getAxiosErrorMessage,
  loadInitialBookmarks,
  loadInitialFilters,
  loadInitialTrackedUsers,
  loadOrFetchProblems,
  normalizeHandleInput,
  pickAvailableUserColor,
  writeStorageJson,
  type Filters,
  type Problem,
  type SerializedTrackedUser,
  type SortDirection,
  type SortField,
  type TrackedUser,
} from '../lib/cf';

export function useCodeforcesWorkspace() {
  // Core Data State
  const [problems, setProblems] = useState<Problem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshingProblems, setRefreshingProblems] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiWarning, setApiWarning] = useState<string | null>(null);

  // Layout State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Persisted User State (lazy-initialized to avoid StrictMode wipe bug)
  const [filters, setFilters] = useState<Filters>(loadInitialFilters);
  const [trackedUsers, setTrackedUsers] = useState<TrackedUser[]>(loadInitialTrackedUsers);
  const [bookmarks, setBookmarks] = useState<Set<string>>(loadInitialBookmarks);

  // User Tracking UI State
  const [newHandle, setNewHandle] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [refreshingUsers, setRefreshingUsers] = useState(false);
  const [refreshProgress, setRefreshProgress] = useState<{ completed: number; total: number } | null>(null);
  const [userError, setUserError] = useState<string | null>(null);

  // Pagination & Sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const problemsRef = useRef<Problem[]>([]);
  const fetchControllerRef = useRef<AbortController | null>(null);
  const addUserControllerRef = useRef<AbortController | null>(null);
  const refreshUsersControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    problemsRef.current = problems;
  }, [problems]);

  // Persist user preferences safely
  useEffect(() => {
    writeStorageJson('cf-bookmarks', [...bookmarks]);
  }, [bookmarks]);

  useEffect(() => {
    writeStorageJson('cf-filters', filters);
  }, [filters]);

  useEffect(() => {
    const usersToSave: SerializedTrackedUser[] = trackedUsers.map((u) => ({
      handle: u.handle,
      color: u.color,
      submissions: Object.fromEntries(u.submissions),
      solvedProblems: [...u.solvedProblems],
      lastUpdated: u.lastUpdated,
    }));
    writeStorageJson('cf-users', usersToSave);
  }, [trackedUsers]);

  // Fetch Codeforces problemset + contest list with safe caching, stale fallback & AbortController
  const fetchProblems = useCallback(async (forceRefresh: boolean = false) => {
    fetchControllerRef.current?.abort();
    const controller = new AbortController();
    fetchControllerRef.current = controller;

    if (forceRefresh && problemsRef.current.length > 0) {
      setRefreshingProblems(true);
    } else {
      setLoading(true);
    }
    setError(null);
    if (forceRefresh) {
      setApiWarning(null);
    }

    try {
      const { problems: loaded, warning } = await loadOrFetchProblems(
        forceRefresh,
        controller.signal
      );
      if (!controller.signal.aborted) {
        setProblems(loaded);
        setApiWarning(warning ?? null);
      }
    } catch (err) {
      if (axios.isCancel(err) || controller.signal.aborted) return;
      const message = getAxiosErrorMessage(err, 'Failed to fetch data from Codeforces API');
      if (problemsRef.current.length > 0) {
        setApiWarning(`Failed to refresh problems: ${message}`);
      } else {
        setError(message);
      }
      console.error(err);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setRefreshingProblems(false);
      }
    }
  }, []);

  useEffect(() => {
    void fetchProblems(false);
    return () => {
      fetchControllerRef.current?.abort();
      addUserControllerRef.current?.abort();
      refreshUsersControllerRef.current?.abort();
    };
  }, [fetchProblems]);

  // Close mobile menu on resize or Escape
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) setMobileMenuOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const updateFilters = useCallback((updater: Filters | ((prev: Filters) => Filters)) => {
    setFilters(updater);
    setCurrentPage(1);
  }, []);

  const handleSort = useCallback(
    (field: SortField) => {
      if (sortField === field) {
        setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
      } else {
        setSortField(field);
        setSortDirection('desc');
      }
      setCurrentPage(1);
    },
    [sortField]
  );

  const handlePageSizeChange = useCallback((size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  }, []);

  // Refresh all tracked users sequentially via global rate limiter without resurrecting removed handles
  const refreshAllUsers = useCallback(async () => {
    if (trackedUsers.length === 0 || refreshingUsers) return;

    refreshUsersControllerRef.current?.abort();
    const controller = new AbortController();
    refreshUsersControllerRef.current = controller;

    setRefreshingUsers(true);
    setUserError(null);

    const handlesToRefresh = trackedUsers.map((u) => u.handle);
    setRefreshProgress({ completed: 0, total: handlesToRefresh.length });

    const updatedMap = new Map<
      string,
      { submissions: Map<string, string>; solvedProblems: Set<string>; lastUpdated: number }
    >();
    const failedHandles: string[] = [];
    let lastFailureReason: string | null = null;

    for (let i = 0; i < handlesToRefresh.length; i++) {
      const handle = handlesToRefresh[i];
      if (controller.signal.aborted) break;

      try {
        const state = await fetchUserSubmissions(handle, controller.signal);
        updatedMap.set(handle.toLowerCase(), {
          submissions: state.submissionMap,
          solvedProblems: state.solvedProblems,
          lastUpdated: Date.now(),
        });
      } catch (err) {
        if (axios.isCancel(err) || controller.signal.aborted) break;
        console.error(`Failed to refresh ${handle}:`, err);
        failedHandles.push(handle);
        lastFailureReason = getAxiosErrorMessage(err, 'Unknown error');
      } finally {
        if (!controller.signal.aborted) {
          setRefreshProgress({ completed: i + 1, total: handlesToRefresh.length });
        }
      }
    }

    if (!controller.signal.aborted) {
      setTrackedUsers((prev) =>
        prev.map((user) => {
          const refreshed = updatedMap.get(user.handle.toLowerCase());
          return refreshed ? { ...user, ...refreshed } : user;
        })
      );

      if (failedHandles.length > 0) {
        setUserError(
          `Failed to refresh ${failedHandles.join(', ')}${
            lastFailureReason ? ` (${lastFailureReason})` : ''
          }`
        );
      }
      setRefreshingUsers(false);
      setRefreshProgress(null);
    }
  }, [trackedUsers, refreshingUsers]);

  // Add user
  const addUser = useCallback(async () => {
    const normalizedHandle = normalizeHandleInput(newHandle);
    if (!normalizedHandle || userLoading) return;

    setUserError(null);

    if (trackedUsers.length >= 7) {
      setUserError('Maximum 7 users can be tracked simultaneously.');
      return;
    }
    if (trackedUsers.some((u) => u.handle.toLowerCase() === normalizedHandle.toLowerCase())) {
      setUserError(`"${normalizedHandle}" is already being tracked.`);
      return;
    }

    addUserControllerRef.current?.abort();
    const controller = new AbortController();
    addUserControllerRef.current = controller;

    setUserLoading(true);
    try {
      const { submissionMap, solvedProblems } = await fetchUserSubmissions(
        normalizedHandle,
        controller.signal
      );

      if (controller.signal.aborted) return;

      let added = false;
      setTrackedUsers((prev) => {
        if (
          prev.length >= 7 ||
          prev.some((u) => u.handle.toLowerCase() === normalizedHandle.toLowerCase())
        ) {
          return prev;
        }
        added = true;
        return [
          ...prev,
          {
            handle: normalizedHandle,
            color: pickAvailableUserColor(prev),
            submissions: submissionMap,
            solvedProblems,
            lastUpdated: Date.now(),
          },
        ];
      });

      if (added) {
        setNewHandle('');
      }
    } catch (err) {
      if (axios.isCancel(err) || controller.signal.aborted) return;
      setUserError(getAxiosErrorMessage(err, 'Failed to fetch user data. Please check the handle.'));
    } finally {
      if (!controller.signal.aborted) {
        setUserLoading(false);
      }
    }
  }, [newHandle, userLoading, trackedUsers]);

  const removeUser = useCallback((handle: string) => {
    setTrackedUsers((prev) => prev.filter((u) => u.handle !== handle));
    setUserError(null);
  }, []);

  const toggleBookmark = useCallback((problemId: string) => {
    setBookmarks((prev) => {
      const next = new Set(prev);
      if (next.has(problemId)) next.delete(problemId);
      else next.add(problemId);
      return next;
    });
  }, []);

  const toggleDivision = useCallback(
    (divId: string) => {
      updateFilters((prev) => ({
        ...prev,
        divisions: prev.divisions.includes(divId)
          ? prev.divisions.filter((d) => d !== divId)
          : [...prev.divisions, divId],
      }));
    },
    [updateFilters]
  );

  const clearAllFilters = useCallback(() => {
    updateFilters(DEFAULT_FILTERS);
  }, [updateFilters]);

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>(ALL_TAGS);
    problems.forEach((p) => {
      p.tags.forEach((tag) => tagSet.add(tag));
    });
    return [...tagSet].sort((a, b) => a.localeCompare(b));
  }, [problems]);

  const problemStatusMap = useMemo(
    () => buildProblemStatusMap(problems, trackedUsers),
    [problems, trackedUsers]
  );

  const filteredProblems = useMemo(
    () =>
      filterAndSortProblems({
        problems,
        filters,
        sortField,
        sortDirection,
        problemStatusMap,
        hasTrackedUsers: trackedUsers.length > 0,
        bookmarks,
      }),
    [problems, filters, sortField, sortDirection, problemStatusMap, trackedUsers.length, bookmarks]
  );

  const stats = useMemo(
    () => computeUserStats(filteredProblems, problemStatusMap, trackedUsers.length > 0),
    [filteredProblems, problemStatusMap, trackedUsers.length]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.divisions.length > 0) count++;
    if (filters.indexFrom || filters.indexTo) count++;
    if (filters.ratingFrom !== '' || filters.ratingTo !== '') count++;
    if (filters.solvedFrom !== '' || filters.solvedTo !== '') count++;
    if (filters.yearFrom !== '' || filters.yearTo !== '') count++;
    if (filters.tags.length > 0) count++;
    if (filters.status !== 'all' && trackedUsers.length > 0) count++;
    if (filters.bookmarkedOnly) count++;
    if (filters.search.trim()) count++;
    return count;
  }, [filters, trackedUsers.length]);

  const totalPages = Math.ceil(filteredProblems.length / pageSize);
  const safeCurrentPage = totalPages === 0 ? 1 : Math.min(currentPage, totalPages);
  const paginatedProblems = filteredProblems.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize
  );

  return {
    loading,
    refreshingProblems,
    error,
    apiWarning,
    setApiWarning,
    fetchProblems,
    sidebarOpen,
    setSidebarOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    filters,
    updateFilters,
    trackedUsers,
    bookmarks,
    newHandle,
    setNewHandle,
    userLoading,
    refreshingUsers,
    refreshProgress,
    userError,
    setUserError,
    addUser,
    removeUser,
    refreshAllUsers,
    toggleBookmark,
    toggleDivision,
    clearAllFilters,
    availableTags,
    problemStatusMap,
    filteredProblems,
    stats,
    activeFilterCount,
    pageSize,
    handlePageSizeChange,
    sortField,
    sortDirection,
    handleSort,
    totalPages,
    safeCurrentPage,
    setCurrentPage,
    paginatedProblems,
  };
}
