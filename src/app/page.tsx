'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { supabase, QREntry } from '@/lib/supabase';
import AddQRForm from '@/components/AddQRForm';
import SavedQREntries from '@/components/SavedQREntries';

export default function HomePage() {
  const [entries, setEntries] = useState<QREntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    const { data, error } = await supabase
      .from('qr_entries')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setEntries(data as QREntry[]);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);

  const handleStatusUpdated = (updatedEntry: QREntry) => {
    setEntries((prev) =>
      prev.map((item) => (item.id === updatedEntry.id ? updatedEntry : item))
    );
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Temporary QR Content Restoration Portal
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Collect printed book QR codes and media files for restoration on the original website.
          </p>
        </header>

        <AddQRForm onEntryAdded={fetchEntries} />

        <SavedQREntries
          entries={entries}
          isLoading={isLoading}
          onStatusUpdated={handleStatusUpdated}
        />
      </div>
    </main>
  );
}