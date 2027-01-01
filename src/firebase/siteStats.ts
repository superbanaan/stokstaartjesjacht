import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './leaderboard';

export interface SiteStatsDoc {
  visits: number;
  downloads: number;
}

const STATS_DOC_PATH = 'siteStats/global';
const VISIT_SESSION_KEY = 'superbanaan_visit_counted_v1';
const DOWNLOAD_LOCAL_KEY = 'superbanaan_download_counted_v1';

function parseStats(data: Record<string, unknown> | undefined): SiteStatsDoc {
  if (!data) return { visits: 0, downloads: 0 };
  const visits =
    typeof data.visits === 'number' && Number.isFinite(data.visits)
      ? Math.max(0, Math.floor(data.visits))
      : 0;
  const downloads =
    typeof data.downloads === 'number' && Number.isFinite(data.downloads)
      ? Math.max(0, Math.floor(data.downloads))
      : 0;
  return { visits, downloads };
}

export async function fetchSiteStats(): Promise<SiteStatsDoc> {
  const ref = doc(db, 'siteStats', 'global');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return { visits: 0, downloads: 0 };
    return parseStats(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, STATS_DOC_PATH);
    return { visits: 0, downloads: 0 };
  }
}

export async function recordSiteVisitOnce(): Promise<SiteStatsDoc> {
  const ref = doc(db, 'siteStats', 'global');
  const alreadyCounted = (() => {
    try {
      return window.sessionStorage.getItem(VISIT_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  })();

  if (alreadyCounted) {
    return fetchSiteStats();
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        visits: 1,
        downloads: 0,
        updatedAt: serverTimestamp(),
      });
      try {
        window.sessionStorage.setItem(VISIT_SESSION_KEY, '1');
      } catch {
        // ignore storage errors
      }
      return { visits: 1, downloads: 0 };
    }

    const current = parseStats(snap.data() as Record<string, unknown>);
    await updateDoc(ref, {
      visits: increment(1),
      updatedAt: serverTimestamp(),
    });
    try {
      window.sessionStorage.setItem(VISIT_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    return { visits: current.visits + 1, downloads: current.downloads };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, STATS_DOC_PATH);
    return fetchSiteStats();
  }
}

export async function recordAppDownloadOnce(): Promise<SiteStatsDoc> {
  const ref = doc(db, 'siteStats', 'global');
  const alreadyCounted = (() => {
    try {
      return window.localStorage.getItem(DOWNLOAD_LOCAL_KEY) === '1';
    } catch {
      return false;
    }
  })();

  if (alreadyCounted) {
    return fetchSiteStats();
  }

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        visits: 0,
        downloads: 1,
        updatedAt: serverTimestamp(),
      });
      try {
        window.localStorage.setItem(DOWNLOAD_LOCAL_KEY, '1');
      } catch {
        // ignore storage errors
      }
      return { visits: 0, downloads: 1 };
    }

    const current = parseStats(snap.data() as Record<string, unknown>);
    await updateDoc(ref, {
      downloads: increment(1),
      updatedAt: serverTimestamp(),
    });
    try {
      window.localStorage.setItem(DOWNLOAD_LOCAL_KEY, '1');
    } catch {
      // ignore storage errors
    }
    return { visits: current.visits, downloads: current.downloads + 1 };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, STATS_DOC_PATH);
    return fetchSiteStats();
  }
}
