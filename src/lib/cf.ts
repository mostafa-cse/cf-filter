import axios from 'axios';

// Core Domain Types
export interface Problem {
  contestId: number;
  index: string;
  name: string;
  type: string;
  points?: number;
  rating?: number;
  tags: string[];
  solvedCount: number;
  contestName: string;
  contestStartTimeSeconds?: number;
  category: string;
}

export interface TrackedUser {
  handle: string;
  color: string;
  submissions: Map<string, string>;
  solvedProblems: Set<string>;
  lastUpdated: number;
  latestSubmissionId?: number;
}

export interface SerializedTrackedUser {
  handle: string;
  color: string;
  submissions?: Record<string, string>;
  solvedProblems?: string[];
  lastUpdated?: number;
  latestSubmissionId?: number;
}

export interface DetectedSubmissionEvent {
  handle: string;
  problemId: string;
  problemName?: string;
  verdict: string;
  solvedNow: boolean;
}

export type ProblemStatusFilter = 'all' | 'solved' | 'unsolved' | 'attempted';
export type SortField = 'date' | 'rating' | 'solved' | 'id';
export type SortDirection = 'asc' | 'desc';

export interface Filters {
  divisions: string[];
  indexFrom: string;
  indexTo: string;
  ratingFrom: number | '';
  ratingTo: number | '';
  solvedFrom: number | '';
  solvedTo: number | '';
  yearFrom: number | '';
  yearTo: number | '';
  tags: string[];
  tagMode: 'AND' | 'OR';
  status: ProblemStatusFilter;
  bookmarkedOnly: boolean;
  search: string;
}

export interface ProblemStatus {
  solved: boolean;
  attempted: boolean;
  users: TrackedUser[];
}

// Codeforces API Types
export interface CFProblemApi {
  contestId?: number;
  index: string;
  name: string;
  type: string;
  points?: number;
  rating?: number;
  tags: string[];
}

export interface CFProblemStatisticApi {
  contestId?: number;
  index: string;
  solvedCount: number;
}

export interface CFContestApi {
  id: number;
  name: string;
  startTimeSeconds?: number;
}

export interface CFSubmissionApi {
  id?: number;
  contestId?: number;
  creationTimeSeconds?: number;
  verdict?: string;
  problem?: {
    contestId?: number;
    index?: string;
    name?: string;
  };
}

export interface CFApiResponse<T> {
  status: 'OK' | 'FAILED';
  comment?: string;
  result: T;
}

export interface CFProblemsetResult {
  problems: CFProblemApi[];
  problemStatistics: CFProblemStatisticApi[];
}

// Constants
export const DIVISIONS = [
  { id: 'Div. 1', label: 'Div 1' },
  { id: 'Div. 2', label: 'Div 2' },
  { id: 'Div. 3', label: 'Div 3' },
  { id: 'Div. 4', label: 'Div 4' },
  { id: 'Div. 1 + Div. 2', label: 'Div 1+2' },
  { id: 'Educational', label: 'Educational' },
  { id: 'Global', label: 'Global' },
  { id: 'Other', label: 'Other' },
] as const;

export const INDICES = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'] as const;

export const RATING_OPTIONS = [
  0, 800, 900, 1000, 1100, 1200, 1300, 1400, 1500, 1600, 1700, 1800, 1900,
  2000, 2100, 2200, 2300, 2400, 2500, 2600, 2700, 2800, 2900, 3000, 3100,
  3200, 3300, 3400, 3500,
] as const;

export const USER_COLORS = [
  '#58a6ff', '#238636', '#d29922', '#f778ba', '#8957e5', '#3fb950', '#79c0ff',
] as const;

export const ALL_TAGS = [
  '2-sat', 'binary search', 'bitmasks', 'brute force', 'chinese remainder theorem',
  'combinatorics', 'constructive algorithms', 'data structures', 'dfs and similar',
  'divide and conquer', 'dp', 'dsu', 'expression parsing', 'fft', 'flows',
  'games', 'geometry', 'graph matchings', 'graphs', 'greedy', 'hashing',
  'implementation', 'interactive', 'math', 'matrices', 'meet-in-the-middle',
  'number theory', 'probabilities', 'schedules', 'shortest paths', 'sortings',
  'string suffix structures', 'strings', 'ternary search', 'trees', 'two pointers',
] as const;

export const DEFAULT_FILTERS: Filters = {
  divisions: [],
  indexFrom: '',
  indexTo: '',
  ratingFrom: '',
  ratingTo: '',
  solvedFrom: '',
  solvedTo: '',
  yearFrom: '',
  yearTo: '',
  tags: [],
  tagMode: 'OR',
  status: 'all',
  bookmarkedOnly: false,
  search: '',
};

export const CACHE_TTL_MS = 30 * 60 * 1000;
export const CF_MIN_REQUEST_INTERVAL_MS = 2100;
export const CF_DEFAULT_TIMEOUT_MS = 15000;
export const CF_PROBLEMSET_TIMEOUT_MS = 25000;
export const CF_AUTO_POLL_INTERVAL_MS = 15000;
export const CF_AUTO_POLL_FAST_INTERVAL_MS = 5000;
export const CF_RECENT_SUBMISSIONS_COUNT = 25;
const MAX_CF_RETRIES = 2;
const OTHER_CATEGORY_CONTESTS: number[] = [2010];
const DIV12_CATEGORY_CONTESTS: number[] = [1930, 2029];

// Storage Helpers
export const readStorageJson = <T,>(key: string): T | null => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage access failures
    }
    return null;
  }
};

export const readStorageRaw = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

export const writeStorageJson = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const writeStorageRaw = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const removeStorageKey = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access failures
  }
};

export const loadInitialBookmarks = (): Set<string> => {
  const saved = readStorageJson<unknown>('cf-bookmarks');
  if (!Array.isArray(saved)) return new Set();
  return new Set(saved.filter((item): item is string => typeof item === 'string'));
};

export const loadInitialFilters = (): Filters => {
  const saved = readStorageJson<Partial<Filters>>('cf-filters');
  if (!saved || typeof saved !== 'object') return DEFAULT_FILTERS;
  const validStatuses: ProblemStatusFilter[] = ['all', 'solved', 'unsolved', 'attempted'];
  return {
    ...DEFAULT_FILTERS,
    ...saved,
    divisions: Array.isArray(saved.divisions)
      ? saved.divisions.filter((d): d is string => typeof d === 'string')
      : [],
    tags: Array.isArray(saved.tags)
      ? saved.tags.filter((t): t is string => typeof t === 'string')
      : [],
    tagMode: saved.tagMode === 'AND' ? 'AND' : 'OR',
    status: validStatuses.includes(saved.status as ProblemStatusFilter)
      ? (saved.status as ProblemStatusFilter)
      : 'all',
    bookmarkedOnly: Boolean(saved.bookmarkedOnly),
    search: typeof saved.search === 'string' ? saved.search : '',
  };
};

export const loadInitialTrackedUsers = (): TrackedUser[] => {
  const saved = readStorageJson<SerializedTrackedUser[]>('cf-users');
  if (!Array.isArray(saved)) return [];
  return saved
    .filter((u): u is SerializedTrackedUser => Boolean(u && typeof u.handle === 'string' && u.handle.trim()))
    .map((u, idx) => ({
      handle: u.handle,
      color: typeof u.color === 'string' ? u.color : USER_COLORS[idx % USER_COLORS.length],
      submissions:
        u.submissions && typeof u.submissions === 'object'
          ? new Map(Object.entries(u.submissions))
          : new Map<string, string>(),
      solvedProblems: new Set(
        Array.isArray(u.solvedProblems)
          ? u.solvedProblems.filter((p): p is string => typeof p === 'string')
          : []
      ),
      lastUpdated: typeof u.lastUpdated === 'number' ? u.lastUpdated : Date.now(),
      latestSubmissionId:
        typeof u.latestSubmissionId === 'number' ? u.latestSubmissionId : undefined,
    }));
};

// Formatting & Categorization
export const getCategoryFromContestName = (name: string, contestId: number): string => {
  if (OTHER_CATEGORY_CONTESTS.includes(contestId)) return 'Other';
  if (DIV12_CATEGORY_CONTESTS.includes(contestId)) return 'Div. 1 + Div. 2';

  const lowerName = name.toLowerCase();

  if (lowerName.includes('global round') || lowerName.includes('global')) return 'Global';
  if (lowerName.includes('educational')) return 'Educational';
  if (lowerName.includes('good bye') || lowerName.includes('hello ')) return 'Div. 1 + Div. 2';

  const normalizedName = name.replace(/Div\.?\s*([1-4])/gi, 'Div. $1');

  const div1Index = normalizedName.indexOf('Div. 1');
  const div2Index = normalizedName.indexOf('Div. 2');
  const div3Index = normalizedName.indexOf('Div. 3');
  const div4Index = normalizedName.indexOf('Div. 4');

  if (div1Index !== -1 && div2Index !== -1) return 'Div. 1 + Div. 2';
  if (div4Index !== -1) return 'Div. 4';
  if (div3Index !== -1) return 'Div. 3';
  if (div2Index !== -1) return 'Div. 2';
  if (div1Index !== -1) return 'Div. 1';

  return 'Other';
};

export const getRatingBgColor = (rating?: number): string => {
  if (!rating) return 'bg-gray-500';
  if (rating < 1200) return 'bg-gray-400';
  if (rating < 1400) return 'bg-green-400';
  if (rating < 1600) return 'bg-cyan-400';
  if (rating < 1900) return 'bg-blue-400';
  if (rating < 2100) return 'bg-purple-400';
  if (rating < 2300) return 'bg-orange-400';
  if (rating < 2400) return 'bg-amber-400';
  if (rating < 2600) return 'bg-red-400';
  if (rating < 3000) return 'bg-red-600';
  return 'bg-red-800';
};

export const formatDate = (timestamp?: number): string => {
  if (!timestamp) return '-';
  const date = new Date(timestamp * 1000);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const formatNumber = (num: number): string => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

// User & Submission Helpers
export const buildSubmissionState = (submissions: CFSubmissionApi[]) => {
  const submissionMap = new Map<string, string>();
  const solvedProblems = new Set<string>();
  let latestSubmissionId = 0;
  let hasPendingVerdict = false;

  submissions.forEach((sub) => {
    const contestId = sub.contestId ?? sub.problem?.contestId;
    const index = sub.problem?.index;
    const verdict = sub.verdict || 'TESTING';

    if (verdict !== 'TESTING' && typeof sub.id === 'number' && sub.id > latestSubmissionId) {
      latestSubmissionId = sub.id;
    }

    if (contestId == null || !index) return;

    if (verdict === 'TESTING') {
      hasPendingVerdict = true;
    }

    const key = `${contestId}-${index}`;
    const existing = submissionMap.get(key);
    if (!existing || verdict === 'OK' || (existing === 'TESTING' && verdict !== 'TESTING')) {
      submissionMap.set(key, verdict);
    }
    if (verdict === 'OK') {
      solvedProblems.add(key);
    }
  });

  return { submissionMap, solvedProblems, latestSubmissionId, hasPendingVerdict };
};

export interface MergedSubmissionState {
  changed: boolean;
  submissions: Map<string, string>;
  solvedProblems: Set<string>;
  latestSubmissionId: number;
  hasPendingVerdict: boolean;
  events: DetectedSubmissionEvent[];
}

export const mergeRecentSubmissions = (
  user: TrackedUser,
  recentSubmissions: CFSubmissionApi[]
): MergedSubmissionState => {
  const prevLatestId = user.latestSubmissionId;
  const isInitialized = typeof prevLatestId === 'number';
  let latestSubmissionId = prevLatestId ?? 0;
  let changed = false;
  let hasPendingVerdict = false;
  let nextSubmissions: Map<string, string> | null = null;
  let nextSolvedProblems: Set<string> | null = null;
  const events: DetectedSubmissionEvent[] = [];

  const ensureEditable = () => {
    if (!nextSubmissions) nextSubmissions = new Map(user.submissions);
    if (!nextSolvedProblems) nextSolvedProblems = new Set(user.solvedProblems);
  };

  for (const sub of recentSubmissions) {
    const verdict = sub.verdict || 'TESTING';
    if (verdict === 'TESTING') {
      hasPendingVerdict = true;
    } else if (typeof sub.id === 'number' && sub.id > latestSubmissionId) {
      latestSubmissionId = sub.id;
    }

    const contestId = sub.contestId ?? sub.problem?.contestId;
    const index = sub.problem?.index;
    if (contestId == null || !index) continue;

    const key = `${contestId}-${index}`;
    const currentMap = nextSubmissions ?? user.submissions;
    const currentSolved = nextSolvedProblems ?? user.solvedProblems;
    const existing = currentMap.get(key);
    const isNewSubmission = isInitialized && typeof sub.id === 'number' && sub.id > prevLatestId;

    const pushEvent = (solvedNow: boolean) => {
      if (!isInitialized || verdict === 'TESTING') return;
      events.push({
        handle: user.handle,
        problemId: key,
        problemName: sub.problem?.name,
        verdict,
        solvedNow,
      });
    };

    if (verdict === 'OK') {
      if (existing !== 'OK' || !currentSolved.has(key)) {
        ensureEditable();
        nextSubmissions!.set(key, 'OK');
        nextSolvedProblems!.add(key);
        changed = true;
        pushEvent(true);
      } else if (isNewSubmission) {
        pushEvent(false);
      }
      continue;
    }

    if (!existing || (existing === 'TESTING' && verdict !== 'TESTING')) {
      ensureEditable();
      nextSubmissions!.set(key, verdict);
      changed = true;
      pushEvent(false);
    } else if (isNewSubmission && verdict !== 'TESTING') {
      pushEvent(false);
    }
  }

  if (latestSubmissionId !== prevLatestId) {
    changed = true;
  }

  return {
    changed,
    submissions: nextSubmissions ?? user.submissions,
    solvedProblems: nextSolvedProblems ?? user.solvedProblems,
    latestSubmissionId,
    hasPendingVerdict,
    events,
  };
};

export const pickAvailableUserColor = (users: TrackedUser[]): string => {
  const used = new Set(users.map((u) => u.color));
  return USER_COLORS.find((color) => !used.has(color)) ?? USER_COLORS[users.length % USER_COLORS.length];
};

export const normalizeHandleInput = (raw: string): string => {
  const trimmed = raw.trim();
  const profileMatch = trimmed.match(/codeforces\.com\/profile\/([^/?#\s]+)/i);
  if (profileMatch?.[1]) {
    try {
      return decodeURIComponent(profileMatch[1]);
    } catch {
      return profileMatch[1];
    }
  }
  return trimmed.replace(/^@+/, '');
};

export const getAxiosErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (data && typeof data === 'object' && 'comment' in data && typeof data.comment === 'string') {
      return data.comment;
    }
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT') {
      return 'Request timed out. Codeforces API may be slow or unreachable.';
    }
    if (err.code === 'ERR_NETWORK' || !err.response) {
      return 'Network error while reaching Codeforces API. Check your connection or try again.';
    }
    const status = err.response.status;
    if (status === 429 || status === 503) {
      return 'Codeforces API is rate-limiting or temporarily busy. Please try again in a moment.';
    }
    if (status >= 500) {
      return `Codeforces API returned server error (${status}). Please try again shortly.`;
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

// Rate-limited, retry-aware Codeforces API client
class CFApiError extends Error {
  readonly retryable: boolean;
  readonly retryAfterMs?: number;

  constructor(message: string, retryable: boolean, retryAfterMs?: number) {
    super(message);
    this.name = 'CFApiError';
    this.retryable = retryable;
    this.retryAfterMs = retryAfterMs;
  }
}

let cfQueueTail: Promise<void> = Promise.resolve();
let lastCfRequestStartMs = 0;

export const resetCfApiRateLimiter = (): void => {
  cfQueueTail = Promise.resolve();
  lastCfRequestStartMs = 0;
};

const sleepWithAbort = (ms: number, signal?: AbortSignal): Promise<void> => {
  if (ms <= 0) {
    if (signal?.aborted) {
      return Promise.reject(new axios.CanceledError('Request canceled'));
    }
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new axios.CanceledError('Request canceled'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new axios.CanceledError('Request canceled'));
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
};

const parseRetryAfterMs = (headerValue: unknown): number | undefined => {
  if (typeof headerValue !== 'string' && typeof headerValue !== 'number') return undefined;
  const seconds = Number(headerValue);
  if (!Number.isFinite(seconds) || seconds <= 0) return undefined;
  return Math.min(15000, Math.max(1000, Math.round(seconds * 1000)));
};

const classifyCfError = (err: unknown): { retryable: boolean; retryAfterMs?: number } => {
  if (err instanceof CFApiError) {
    return { retryable: err.retryable, retryAfterMs: err.retryAfterMs };
  }
  if (axios.isCancel(err)) {
    return { retryable: false };
  }
  if (axios.isAxiosError(err)) {
    const data = err.response?.data;
    if (
      data &&
      typeof data === 'object' &&
      'comment' in data &&
      typeof data.comment === 'string' &&
      /(call limit|too many|try again)/i.test(data.comment)
    ) {
      return { retryable: true };
    }
    const status = err.response?.status;
    if (status === 429 || status === 502 || status === 503 || status === 504) {
      return {
        retryable: true,
        retryAfterMs: parseRetryAfterMs(err.response?.headers?.['retry-after']),
      };
    }
    if (err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT' || err.code === 'ERR_NETWORK' || !err.response) {
      return { retryable: true };
    }
  }
  return { retryable: false };
};

export interface CfRequestOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  minIntervalMs?: number;
  retryDelayMs?: number;
  maxRetries?: number;
}

export const cfApiGet = <T,>(
  url: string,
  {
    signal,
    timeoutMs = CF_DEFAULT_TIMEOUT_MS,
    minIntervalMs = CF_MIN_REQUEST_INTERVAL_MS,
    retryDelayMs = 2200,
    maxRetries = MAX_CF_RETRIES,
  }: CfRequestOptions = {}
): Promise<T> => {
  if (signal?.aborted) {
    return Promise.reject(new axios.CanceledError('Request canceled'));
  }

  const runTask = async (): Promise<T> => {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (signal?.aborted) {
        throw new axios.CanceledError('Request canceled');
      }

      const elapsed = Date.now() - lastCfRequestStartMs;
      const spacingWait = Math.max(0, minIntervalMs - elapsed);
      if (spacingWait > 0) {
        await sleepWithAbort(spacingWait, signal);
      }

      lastCfRequestStartMs = Date.now();

      try {
        const res = await axios.get<CFApiResponse<T>>(url, {
          signal,
          timeout: timeoutMs,
        });

        const payload = res.data;
        if (!payload || typeof payload !== 'object' || typeof payload.status !== 'string') {
          throw new CFApiError(
            'Received an invalid response from Codeforces API (it may be temporarily unavailable).',
            true
          );
        }

        if (payload.status !== 'OK' || !('result' in payload)) {
          const comment = payload.comment || 'Codeforces API returned an error';
          const isRateLimit = /(call limit|too many|try again)/i.test(comment);
          throw new CFApiError(comment, isRateLimit);
        }

        return payload.result;
      } catch (err) {
        if (axios.isCancel(err) || signal?.aborted) {
          throw err;
        }
        const { retryable, retryAfterMs } = classifyCfError(err);
        if (retryable && attempt < maxRetries) {
          const backoff =
            retryAfterMs ?? retryDelayMs * (attempt + 1) + Math.floor(Math.random() * 250);
          await sleepWithAbort(backoff, signal);
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to complete Codeforces API request');
  };

  const taskPromise = cfQueueTail.then(runTask, runTask);
  cfQueueTail = taskPromise.then(
    () => undefined,
    () => undefined
  );
  return taskPromise;
};

export const fetchUserSubmissions = async (handle: string, signal?: AbortSignal) => {
  const result = await cfApiGet<CFSubmissionApi[]>(
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}`,
    { signal, timeoutMs: CF_PROBLEMSET_TIMEOUT_MS }
  );
  if (!Array.isArray(result)) {
    throw new Error('Unexpected user submission payload from Codeforces API');
  }
  return buildSubmissionState(result);
};

export const fetchRecentUserSubmissions = async (
  handle: string,
  count: number = CF_RECENT_SUBMISSIONS_COUNT,
  signal?: AbortSignal
): Promise<CFSubmissionApi[]> => {
  const result = await cfApiGet<CFSubmissionApi[]>(
    `https://codeforces.com/api/user.status?handle=${encodeURIComponent(handle)}&from=1&count=${count}`,
    { signal, timeoutMs: CF_DEFAULT_TIMEOUT_MS, maxRetries: 1 }
  );
  if (!Array.isArray(result)) {
    throw new Error('Unexpected user submission payload from Codeforces API');
  }
  return result;
};

export interface LoadProblemsResult {
  problems: Problem[];
  warning?: string;
}

export const loadOrFetchProblems = async (
  forceRefresh: boolean,
  signal: AbortSignal
): Promise<LoadProblemsResult> => {
  const cachedData = readStorageJson<Problem[]>('cf-problems-cache');
  const cacheTimeRaw = readStorageRaw('cf-problems-cache-time');
  const cacheTime = cacheTimeRaw ? parseInt(cacheTimeRaw, 10) : NaN;
  const hasValidCachedArray = Array.isArray(cachedData) && cachedData.length > 0;

  if (
    !forceRefresh &&
    hasValidCachedArray &&
    !Number.isNaN(cacheTime) &&
    Date.now() - cacheTime < CACHE_TTL_MS
  ) {
    return { problems: cachedData };
  }

  try {
    // Sequential rate-limited requests avoid Codeforces' 1 req/2s call limit errors
    const problemsetResult = await cfApiGet<CFProblemsetResult>(
      'https://codeforces.com/api/problemset.problems',
      { signal, timeoutMs: CF_PROBLEMSET_TIMEOUT_MS }
    );
    const contests = await cfApiGet<CFContestApi[]>(
      'https://codeforces.com/api/contest.list',
      { signal, timeoutMs: CF_DEFAULT_TIMEOUT_MS }
    );

    if (
      !problemsetResult ||
      !Array.isArray(problemsetResult.problems) ||
      !Array.isArray(problemsetResult.problemStatistics) ||
      !Array.isArray(contests)
    ) {
      throw new Error('Unexpected problemset payload from Codeforces API');
    }

    const problemData = problemsetResult.problems;
    const problemStats = problemsetResult.problemStatistics;

    const statsMap = new Map<string, number>();
    problemStats.forEach((stat) => {
      if (stat.contestId != null) {
        statsMap.set(`${stat.contestId}-${stat.index}`, stat.solvedCount);
      }
    });

    const contestMap = new Map<number, { name: string; startTimeSeconds?: number }>();
    contests.forEach((contest) => {
      contestMap.set(contest.id, {
        name: contest.name,
        startTimeSeconds: contest.startTimeSeconds,
      });
    });

    const enrichedProblems: Problem[] = problemData
      .filter((p): p is CFProblemApi & { contestId: number } => typeof p.contestId === 'number')
      .map((p) => {
        const contest = contestMap.get(p.contestId);
        const contestName = contest?.name || 'Unknown Contest';
        return {
          contestId: p.contestId,
          index: p.index,
          name: p.name,
          type: p.type,
          points: p.points,
          rating: p.rating,
          tags: Array.isArray(p.tags) ? p.tags : [],
          solvedCount: statsMap.get(`${p.contestId}-${p.index}`) || 0,
          contestName,
          contestStartTimeSeconds: contest?.startTimeSeconds,
          category: getCategoryFromContestName(contestName, p.contestId),
        };
      });

    enrichedProblems.sort(
      (a, b) => (b.contestStartTimeSeconds || 0) - (a.contestStartTimeSeconds || 0)
    );

    // Only update cache timestamp if storing the problemset payload actually succeeded
    if (writeStorageJson('cf-problems-cache', enrichedProblems)) {
      writeStorageRaw('cf-problems-cache-time', Date.now().toString());
    }

    return { problems: enrichedProblems };
  } catch (err) {
    if (axios.isCancel(err) || signal.aborted) {
      throw err;
    }

    if (hasValidCachedArray) {
      const reason = getAxiosErrorMessage(err, 'Failed to reach Codeforces API.');
      const cachedAt = !Number.isNaN(cacheTime)
        ? ` (cached ${new Date(cacheTime).toLocaleString()})`
        : '';
      return {
        problems: cachedData,
        warning: `Using cached problemset${cachedAt}: ${reason}`,
      };
    }

    throw err;
  }
};

// Filtering, Status, Stats & CSV Export
export const buildProblemStatusMap = (
  problems: Problem[],
  trackedUsers: TrackedUser[]
): Map<string, ProblemStatus> => {
  const map = new Map<string, ProblemStatus>();
  if (trackedUsers.length === 0) return map;

  problems.forEach((p) => {
    const key = `${p.contestId}-${p.index}`;
    const solvedUsers: TrackedUser[] = [];
    let attempted = false;

    trackedUsers.forEach((user) => {
      const verdict = user.submissions.get(key);
      if (verdict === 'OK') {
        solvedUsers.push(user);
      } else if (verdict && verdict !== 'OK') {
        attempted = true;
      }
    });

    map.set(key, {
      solved: solvedUsers.length > 0,
      attempted: attempted && solvedUsers.length === 0,
      users: solvedUsers,
    });
  });

  return map;
};

export const filterAndSortProblems = ({
  problems,
  filters,
  sortField,
  sortDirection,
  problemStatusMap,
  hasTrackedUsers,
  bookmarks,
}: {
  problems: Problem[];
  filters: Filters;
  sortField: SortField;
  sortDirection: SortDirection;
  problemStatusMap: Map<string, ProblemStatus>;
  hasTrackedUsers: boolean;
  bookmarks: Set<string>;
}): Problem[] => {
  let result = [...problems];

  if (filters.divisions.length > 0) {
    result = result.filter((p) => filters.divisions.includes(p.category));
  }

  if (filters.indexFrom || filters.indexTo) {
    result = result.filter((p) => {
      const idx = p.index?.[0]?.toUpperCase() || '';
      return (!filters.indexFrom || idx >= filters.indexFrom) && (!filters.indexTo || idx <= filters.indexTo);
    });
  }

  // Rating filter - include unrated (0) as valid when filter is set
  if (filters.ratingFrom !== '' || filters.ratingTo !== '') {
    const from = filters.ratingFrom === '' ? 0 : filters.ratingFrom;
    const to = filters.ratingTo === '' ? Infinity : filters.ratingTo;
    result = result.filter((p) => {
      const rating = p.rating || 0;
      return rating >= from && rating <= to;
    });
  }

  if (filters.solvedFrom !== '' || filters.solvedTo !== '') {
    result = result.filter(
      (p) =>
        (filters.solvedFrom === '' || p.solvedCount >= filters.solvedFrom) &&
        (filters.solvedTo === '' || p.solvedCount <= filters.solvedTo)
    );
  }

  if (filters.yearFrom !== '' || filters.yearTo !== '') {
    result = result.filter((p) => {
      if (!p.contestStartTimeSeconds) return false;
      const year = new Date(p.contestStartTimeSeconds * 1000).getFullYear();
      return (
        (filters.yearFrom === '' || year >= filters.yearFrom) &&
        (filters.yearTo === '' || year <= filters.yearTo)
      );
    });
  }

  if (filters.tags.length > 0) {
    result = result.filter((p) =>
      filters.tagMode === 'AND'
        ? filters.tags.every((tag) => p.tags.includes(tag))
        : filters.tags.some((tag) => p.tags.includes(tag))
    );
  }

  if (filters.bookmarkedOnly) {
    result = result.filter((p) => bookmarks.has(`${p.contestId}-${p.index}`));
  }

  if (filters.status !== 'all' && hasTrackedUsers) {
    result = result.filter((p) => {
      const status = problemStatusMap.get(`${p.contestId}-${p.index}`);
      if (filters.status === 'solved') return Boolean(status?.solved);
      if (filters.status === 'attempted') return Boolean(status?.attempted && !status?.solved);
      if (filters.status === 'unsolved') return !status?.solved;
      return true;
    });
  }

  const searchTrimmed = filters.search.trim().toLowerCase();
  if (searchTrimmed) {
    result = result.filter((p) => {
      const codeCompact = `${p.contestId}${p.index}`.toLowerCase();
      const codeHyphen = `${p.contestId}-${p.index}`.toLowerCase();
      const codeSpaced = `${p.contestId} ${p.index}`.toLowerCase();
      return (
        p.name.toLowerCase().includes(searchTrimmed) ||
        codeCompact.includes(searchTrimmed) ||
        codeHyphen.includes(searchTrimmed) ||
        codeSpaced.includes(searchTrimmed) ||
        p.contestId.toString().includes(searchTrimmed)
      );
    });
  }

  result.sort((a, b) => {
    if (sortField === 'rating') {
      const ra = a.rating;
      const rb = b.rating;
      if (ra == null && rb == null) return 0;
      if (ra == null) return 1;
      if (rb == null) return -1;
      return sortDirection === 'asc' ? ra - rb : rb - ra;
    }

    let comparison = 0;
    switch (sortField) {
      case 'date':
        comparison = (a.contestStartTimeSeconds || 0) - (b.contestStartTimeSeconds || 0);
        break;
      case 'solved':
        comparison = a.solvedCount - b.solvedCount;
        break;
      case 'id':
        comparison = a.contestId - b.contestId || a.index.localeCompare(b.index);
        break;
    }
    return sortDirection === 'asc' ? comparison : -comparison;
  });

  return result;
};

export const computeUserStats = (
  filteredProblems: Problem[],
  problemStatusMap: Map<string, ProblemStatus>,
  hasTrackedUsers: boolean
) => {
  if (!hasTrackedUsers) return { solved: 0, unsolved: 0, attempted: 0 };

  let solved = 0;
  let attempted = 0;

  filteredProblems.forEach((p) => {
    const status = problemStatusMap.get(`${p.contestId}-${p.index}`);
    if (status?.solved) solved++;
    else if (status?.attempted) attempted++;
  });

  return {
    solved,
    unsolved: filteredProblems.length - solved - attempted,
    attempted,
  };
};

export const exportProblemsToCSV = (filteredProblems: Problem[]): void => {
  if (filteredProblems.length === 0) return;

  const headers = ['ID', 'Index', 'Name', 'Rating', 'Solved', 'Category', 'Date', 'Tags'];
  const rows = filteredProblems.map((p) => [
    p.contestId,
    p.index,
    p.name,
    p.rating || 'Unrated',
    p.solvedCount,
    p.category,
    formatDate(p.contestStartTimeSeconds),
    p.tags.join('; '),
  ]);

  const escapeCell = (cell: string | number) => `"${String(cell).replace(/"/g, '""')}"`;
  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'codeforces-problems.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
