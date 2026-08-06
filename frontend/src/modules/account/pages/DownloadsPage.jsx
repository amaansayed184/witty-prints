import React from 'react';
import { mockDownloads } from '../mock/accountData';
import EmptyState from '../components/EmptyState';

/**
 * DownloadsPage
 * Shows empty state when no downloads are available.
 */
export default function DownloadsPage() {
  if (mockDownloads.length === 0) {
    return (
      <EmptyState
        message="No downloads available yet."
      />
    );
  }

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-4">Downloads</h2>
      {/* Downloads list will go here */}
    </div>
  );
}
