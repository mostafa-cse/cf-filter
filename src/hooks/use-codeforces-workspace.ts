import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import axios from 'axios';
import {
  ALL_TAGS,
  CF_AUTO_POLL_FAST_INTERVAL_MS,
  CF_AUTO_POLL_INTERVAL_MS,
  CF_RECENT_SUBMISSIONS_COUNT,
  DEFAULT_FILTERS,
  buildProblemStatusMap,
  computeUserStats,
  fetchRecentUserSubmissions,
  fetchUserSubmissions,
  filterAndSortProblems,
  getAxiosErrorMessage,
  loadInitialBookmarks,
  loadInitialFilters,
  loadInitialTrackedUsers,
  loadOrFetchProblems,
  mergeRecentSubmissions,
  normalizeHandleInput,
  pickAvailableUserColor,
  readStorageJson,
  writeStorageJson,
  type DetectedSubmissionEvent,
  type Filters,
  type Problem,
  type SerializedTrackedUser,
  type SortDirection,
  type SortField,
  type TrackedUser,
} from '../lib/cf';

const loadInitialHideTags = (): boolean => Boolean(readStorageJson<boolean>('cf-hide-tags'));

const loadInitialAutoPoll = (): boolean => {
  const saved = readStorageJson<boolean>('cf-auto-poll');
  return typeof saved === 'boolean' ? saved : true;
};

const formatDetectionMessage = (events: DetectedSubmissionEvent[]): {
  message: string;
  tone: 'success' | 'info';
} => {
  const solvedCount = events.filter((e) => e.verdict === 'OK').length;
  const first = events[0];
  const problemLabel = first.problemName ? `${first.problemId} (${first.problemName})` : first.problemId;

  if (events.length === 1) {
    return first.verdict === 'OK'
      ? {
          message: `New Accepted submission detected for ${first.handle}: ${problemLabel}`,
          tone: 'success',
        }
      : {
          message: `New submission detected for ${first.handle}: ${problemLabel} — ${first.verdict}`,
          tone: 'info',
        };
  }

  return {
    message: `Detected ${events.length} new submissions across tracked users (${solvedCount} Accepted).`,
    tone: solvedCount > 0 ? 'success' : 'info',
  };
};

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
  const [hideTags, setHideTags] = useState<boolean>(loadInitialHideTags);
  const [revealedTagProblems, setRevealedTagProblems] = useState<Set<string>>(() => new Set());
  const [autoPollEnabled, setAutoPollEnabled] = useState<boolean>(loadInitialAutoPoll);

  // User Tracking UI State
  const [newHandle, setNewHandle] = useState('');
  const [userLoading, setUserLoading] = useState(false);
  const [refreshingUsers, setRefreshingUsers] = useState(false);
  const [autoPolling, setAutoPolling] = useState(false);
  const [refreshProgress, setRefreshProgress] = useState<{ completed: number; total: number } | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState<{
    message: string;
    tone: 'success' | 'info';
  } | null>(null);

  // Pagination & Sorting
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const problemsRef = useRef<Problem[]>([]);
  const trackedUsersRef = useRef<TrackedUser[]>(trackedUsers);
  const userLoadingRef = useRef(userLoading);
  const refreshingUsersRef = useRef(refreshingUsers);
  const fetchControllerRef = useRef<AbortController | null>(null);
  const addUserControllerRef = useRef<AbortController | null>(null);
  const refreshUsersControllerRef = useRef<AbortController | null>(null);
  const autoPollControllerRef = useRef<AbortController | null>(null);
  const lastPollFinishedAtRef = useRef(0);

  useEffect(() => {
    problemsRef.current = problems;
  }, [problems]);

  useEffect(() => {
    trackedUsersRef.current = trackedUsers;
  }, [trackedUsers]);

  useEffect(() => {
    userLoadingRef.current = userLoading;
  }, [userLoading]);

  useEffect(() => {
    refreshingUsersRef.current = refreshingUsers;
  }, [refreshingUsers]);

  // Persist user preferences safely
  useEffect(() => {
    writeStorageJson('cf-bookmarks', [...bookmarks]);
  }, [bookmarks]);

  useEffect(() => {
    writeStorageJson('cf-filters', filters);
  }, [filters]);

  useEffect(() => {
    writeStorageJson('cf-hide-tags', hideTags);
  }, [hideTags]);

  useEffect(() => {
    writeStorageJson('cf-auto-poll', autoPollEnabled);
  }, [autoPollEnabled]);

  useEffect(() => {
    if (!submissionNotice) return;
    const timer = window.setTimeout(() => setSubmissionNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [submissionNotice]);

  useEffect(() => {
    const usersToSave: SerializedTrackedUser[] = trackedUsers.map((u) => ({
      handle: u.handle,
      color: u.color,
      submissions: Object.fromEntries(u.submissions),
      solvedProblems: [...u.solvedProblems],
      lastUpdated: u.lastUpdated,
      latestSubmissionId: u.latestSubmissionId,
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
      autoPollControllerRef.current?.abort();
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

    autoPollControllerRef.current?.abort();
    refreshUsersControllerRef.current?.abort();
    const controller = new AbortController();
    refreshUsersControllerRef.current = controller;

    setRefreshingUsers(true);
    setUserError(null);

    const handlesToRefresh = trackedUsers.map((u) => u.handle);
    setRefreshProgress({ completed: 0, total: handlesToRefresh.length });

    const updatedMap = new Map<
      string,
      {
        submissions: Map<string, string>;
        solvedProblems: Set<string>;
        lastUpdated: number;
        latestSubmissionId: number;
      }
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
          latestSubmissionId: state.latestSubmissionId,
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
      lastPollFinishedAtRef.current = Date.now();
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

    autoPollControllerRef.current?.abort();
    addUserControllerRef.current?.abort();
    const controller = new AbortController();
    addUserControllerRef.current = controller;

    setUserLoading(true);
    try {
      const { submissionMap, solvedProblems, latestSubmissionId } = await fetchUserSubmissions(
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
            latestSubmissionId,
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

  // Auto-poll recent submissions for tracked users (visibility-aware & rate-limit safe)
  const trackedUserCount = trackedUsers.length;
  useEffect(() => {
    if (!autoPollEnabled || trackedUserCount === 0) {
      autoPollControllerRef.current?.abort();
      setAutoPolling(false);
      return;
    }

    let cancelled = false;
    let cycleInFlight = false;
    let timerId: number | null = null;

    const clearScheduled = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
    };

    const scheduleNext = (delayMs: number) => {
      if (cancelled || document.hidden) return;
      clearScheduled();
      timerId = window.setTimeout(() => {
        void runPollCycle();
      }, delayMs);
    };

    const runPollCycle = async () => {
      if (cancelled || cycleInFlight || document.hidden) return;

      if (refreshingUsersRef.current || userLoadingRef.current) {
        scheduleNext(CF_AUTO_POLL_FAST_INTERVAL_MS);
        return;
      }

      const snapshot = trackedUsersRef.current;
      if (snapshot.length === 0) return;

      cycleInFlight = true;
      autoPollControllerRef.current?.abort();
      const controller = new AbortController();
      autoPollControllerRef.current = controller;
      setAutoPolling(true);

      let anyPendingVerdict = false;
      const detectedEvents: DetectedSubmissionEvent[] = [];

      try {
        for (const targetUser of snapshot) {
          if (cancelled || controller.signal.aborted || document.hidden) break;
          const stillTracked = trackedUsersRef.current.some(
            (u) => u.handle.toLowerCase() === targetUser.handle.toLowerCase()
          );
          if (!stillTracked) continue;

          try {
            const recent = await fetchRecentUserSubmissions(
              targetUser.handle,
              CF_RECENT_SUBMISSIONS_COUNT,
              controller.signal
            );
            if (cancelled || controller.signal.aborted) break;

            const latestSnapshotUser = trackedUsersRef.current.find(
              (u) => u.handle.toLowerCase() === targetUser.handle.toLowerCase()
            );
            if (!latestSnapshotUser) continue;

            const merged = mergeRecentSubmissions(latestSnapshotUser, recent);
            if (merged.hasPendingVerdict) {
              anyPendingVerdict = true;
            }

            if (merged.changed) {
              setTrackedUsers((prev) =>
                prev.map((u) => {
                  if (u.handle.toLowerCase() !== targetUser.handle.toLowerCase()) return u;
                  const freshMerged = mergeRecentSubmissions(u, recent);
                  return freshMerged.changed
                    ? {
                        ...u,
                        submissions: freshMerged.submissions,
                        solvedProblems: freshMerged.solvedProblems,
                        latestSubmissionId: freshMerged.latestSubmissionId,
                        lastUpdated: Date.now(),
                      }
                    : u;
                })
              );
            }

            if (merged.events.length > 0) {
              detectedEvents.push(...merged.events);
            }
          } catch (err) {
            if (axios.isCancel(err) || controller.signal.aborted) break;
            // Transient polling errors are retried silently on the next scheduled cycle
            console.warn(`Auto-poll skipped for ${targetUser.handle}:`, err);
          }
        }
      } finally {
        cycleInFlight = false;
        if (!cancelled) {
          setAutoPolling(false);
          if (!controller.signal.aborted) {
            lastPollFinishedAtRef.current = Date.now();
            if (detectedEvents.length > 0) {
              setSubmissionNotice(formatDetectionMessage(detectedEvents));
            }
            scheduleNext(
              anyPendingVerdict ? CF_AUTO_POLL_FAST_INTERVAL_MS : CF_AUTO_POLL_INTERVAL_MS
            );
          }
        }
      }
    };

    const handleResume = () => {
      if (cancelled || document.hidden) {
        autoPollControllerRef.current?.abort();
        clearScheduled();
        return;
      }
      if (cycleInFlight) return;
      const elapsed = Date.now() - lastPollFinishedAtRef.current;
      if (elapsed >= 4000) {
        clearScheduled();
        void runPollCycle();
      } else {
        scheduleNext(CF_AUTO_POLL_INTERVAL_MS);
      }
    };

    document.addEventListener('visibilitychange', handleResume);
    window.addEventListener('focus', handleResume);

    // Trigger an initial background sync shortly after mount/enable when users exist
    scheduleNext(3500);

    return () => {
      cancelled = true;
      clearScheduled();
      autoPollControllerRef.current?.abort();
      document.removeEventListener('visibilitychange', handleResume);
      window.removeEventListener('focus', handleResume);
      setAutoPolling(false);
    };
  }, [autoPollEnabled, trackedUserCount]);

  const toggleHideTags = useCallback(() => {
    setHideTags((prev) => !prev);
    setRevealedTagProblems(new Set());
  }, []);

  const toggleRevealProblemTags = useCallback((problemId: string) => {
    setRevealedTagProblems((prev) => {
      const next = new Set(prev);
      if (next.has(problemId)) next.delete(problemId);
      else next.add(problemId);
      return next;
    });
  }, []);

  const toggleAutoPoll = useCallback(() => {
    setAutoPollEnabled((prev) => !prev);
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
    autoPollEnabled,
    autoPolling,
    toggleAutoPoll,
    refreshProgress,
    userError,
    setUserError,
    submissionNotice,
    setSubmissionNotice,
    addUser,
    removeUser,
    refreshAllUsers,
    hideTags,
    toggleHideTags,
    revealedTagProblems,
    toggleRevealProblemTags,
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
