'use client';

import { useEffect } from 'react';

export default function LocalStorageCleaner() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasCleanedThisSession = sessionStorage.getItem('localStorage_cleaned');
      if (!hasCleanedThisSession) {
        localStorage.clear();
        sessionStorage.setItem('localStorage_cleaned', 'true');
      }
    }
  }, []);

  return null;
}
