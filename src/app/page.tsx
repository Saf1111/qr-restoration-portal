'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { supabase, QREntry } from '@/lib/supabase';
import { buildPdfSyncPlan } from '@/utils/pdfSync';
import AddQRForm from '@/components/AddQRForm';
import SavedQREntries from '@/components/SavedQREntries';

export default function HomePage() {
  const [entries, setEntries] = useState<QREntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  const fetchEntries = useCallback(async () => {
    const { data, error } = await supabase
      .from('qr_entries')
      .select('*')
      .order('updated_at', { ascending: false });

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

  const handlePreFillAndSync = async () => {
    const { idsToVerify, rowsToInsert } = buildPdfSyncPlan(entries);

    if (idsToVerify.length === 0 && rowsToInsert.length === 0) {
      alert('Ellam already synced & pre-filled aanu! Puthiya items onnum illa.');
      return;
    }

    const ok = confirm(
      `${rowsToInsert.length} puthiya items pre-fill cheyyanum, ${idsToVerify.length} items Verified aakkanum pokunnu. Continue?`
    );
    if (!ok) return;

    setIsSyncing(true);
    try {
      if (idsToVerify.length > 0) {
        const { error: upErr } = await supabase
          .from('qr_entries')
          .update({ verified: true })
          .in('id', idsToVerify);
        if (upErr) throw upErr;
      }

      if (rowsToInsert.length > 0) {
        const { error: inErr } = await supabase
          .from('qr_entries')
          .insert(rowsToInsert);
        if (inErr) throw inErr;
      }

      await fetchEntries();
      alert(
        `Done! ${rowsToInsert.length} items pre-filled (Drafts/Video tab-il nokkuka) & ${idsToVerify.length} items Verified aayi.`
      );
    } catch (err: any) {
      alert('Sync error: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsSyncing(false);
    }
  };

  const TARGET_TOTAL = 90;
  const TARGET_VOICE = 77;
  const TARGET_VIDEO = 13;

  const uploadedTotal = entries.filter((e) => e.content_type === 'audio' || e.content_type === 'youtube').length;
  const uploadedVoice = entries.filter((e) => e.content_type === 'audio').length;
  const uploadedVideo = entries.filter((e) => e.content_type === 'youtube').length;

  const updatedCount = entries.filter((e) => e.updated).length;
  const verifiedCount = entries.filter((e) => e.verified && !e.has_error).length;
  const errorCount = entries.filter((e) => e.has_error).length;

  const remainingToUpload = Math.max(0, TARGET_TOTAL - uploadedTotal);
  const remainingToVerify = Math.max(0, TARGET_TOTAL - verifiedCount);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Temporary QR Content Restoration Portal
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Target: {TARGET_TOTAL} QR Codes ({TARGET_VOICE} Voice + {TARGET_VIDEO} Video)
            </p>
          </div>
          <button
            onClick={handlePreFillAndSync}
            disabled={isLoading || isSyncing}
            className="inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
          >
            {isSyncing ? 'Syncing...' : 'Pre-fill & Sync PDF (90)'}
          </button>
        </header>

        {/* Top Progress Counter */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <span className="text-xs font-medium text-slate-500 block">Uploaded</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-slate-900">{uploadedTotal}</span>
              <span className="text-xs font-medium text-slate-400">/ {TARGET_TOTAL}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Left: {remainingToUpload}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <span className="text-xs font-medium text-slate-500 block">Voice (Audio)</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-indigo-600">{uploadedVoice}</span>
              <span className="text-xs font-medium text-slate-400">/ {TARGET_VOICE}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Left: {Math.max(0, TARGET_VOICE - uploadedVoice)}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <span className="text-xs font-medium text-slate-500 block">Video (YouTube)</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-rose-600">{uploadedVideo}</span>
              <span className="text-xs font-medium text-slate-400">/ {TARGET_VIDEO}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Left: {Math.max(0, TARGET_VIDEO - uploadedVideo)}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <span className="text-xs font-medium text-slate-500 block">Updated</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-amber-600">{updatedCount}</span>
              <span className="text-xs font-medium text-slate-400">/ {TARGET_TOTAL}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Pending: {Math.max(0, TARGET_TOTAL - updatedCount)}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
            <span className="text-xs font-medium text-slate-500 block">Verified</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-emerald-600">{verifiedCount}</span>
              <span className="text-xs font-medium text-slate-400">/ {TARGET_TOTAL}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Remaining: {remainingToVerify}
            </span>
          </div>

          <div className={`border rounded-xl p-4 shadow-xs ${errorCount > 0 ? 'bg-red-50/60 border-red-200' : 'bg-white border-slate-200'}`}>
            <span className={`text-xs font-medium block ${errorCount > 0 ? 'text-red-700' : 'text-slate-500'}`}>Errors</span>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className={`text-2xl font-bold ${errorCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>{errorCount}</span>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              Needs fix
            </span>
          </div>
        </section>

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