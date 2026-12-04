'use client';

import React, { useState } from 'react';
import { supabase, QREntry } from '@/lib/supabase';
import { ExternalLink, Download, Music, Video, CheckCircle2, Clock, BookOpen, Search, X, Pencil, Check } from 'lucide-react';

interface SavedQREntriesProps {
  entries: QREntry[];
  isLoading: boolean;
  onStatusUpdated: (updatedEntry: QREntry) => void;
}

export default function SavedQREntries({ entries, isLoading, onStatusUpdated }: SavedQREntriesProps) {
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [mediaFilter, setMediaFilter] = useState<'audio' | 'youtube'>('audio');
  const [searchQuery, setSearchQuery] = useState('');

  // Inline Page No editing states
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageNoInput, setPageNoInput] = useState('');
  const [savingPageId, setSavingPageId] = useState<string | null>(null);

  const getQrImageUrl = (path: string) => {
    const { data } = supabase.storage.from('qr-images').getPublicUrl(path);
    return data.publicUrl;
  };

  const getAudioUrl = (path: string) => {
    const { data } = supabase.storage.from('qr-audio').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleToggleStatus = async (
    entry: QREntry,
    field: 'updated' | 'verified',
    newValue: boolean
  ) => {
    const lockKey = `${entry.id}-${field}`;
    setUpdatingIds((prev) => ({ ...prev, [lockKey]: true }));

    const optimisticEntry: QREntry = { ...entry, [field]: newValue };
    onStatusUpdated(optimisticEntry);

    const { error } = await supabase
      .from('qr_entries')
      .update({ [field]: newValue })
      .eq('id', entry.id);

    if (error) {
      onStatusUpdated(entry);
      alert(`Failed to update status: ${error.message}`);
    }

    setUpdatingIds((prev) => ({ ...prev, [lockKey]: false }));
  };

  const handleStartEditPageNo = (entry: QREntry) => {
    setEditingPageId(entry.id);
    setPageNoInput(entry.page_no || '');
  };

  const handleSavePageNo = async (entry: QREntry) => {
    const trimmed = pageNoInput.trim();
    const newValue = trimmed === '' ? null : trimmed;

    setEditingPageId(null);
    if (newValue === (entry.page_no || null)) return;

    setSavingPageId(entry.id);
    const optimisticEntry: QREntry = { ...entry, page_no: newValue };
    onStatusUpdated(optimisticEntry);

    const { error } = await supabase
      .from('qr_entries')
      .update({ page_no: newValue })
      .eq('id', entry.id);

    if (error) {
      onStatusUpdated(entry);
      alert(`Failed to update Page No: ${error.message}`);
    }
    setSavingPageId(null);
  };

  const handleDownloadMp3 = async (entry: QREntry) => {
    if (!entry.mp3_file_path || !entry.original_mp3_filename) return;
    setDownloadingId(entry.id);

    try {
      const { data, error } = await supabase.storage
        .from('qr-audio')
        .download(entry.mp3_file_path);

      if (error || !data) throw error || new Error('Download failed');

      const blobUrl = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = entry.original_mp3_filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
    } catch {
      alert('Could not download MP3 file. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  // Assign stable serial numbers within each category (oldest = #01, newest = #N)
  const audioAll = entries.filter((e) => e.content_type === 'audio');
  const videoAll = entries.filter((e) => e.content_type !== 'audio');

  const audioWithSerial = audioAll.map((entry, idx) => ({
    entry,
    serialNum: audioAll.length - idx,
  }));

  const videoWithSerial = videoAll.map((entry, idx) => ({
    entry,
    serialNum: videoAll.length - idx,
  }));

  const activeCategoryList = mediaFilter === 'audio' ? audioWithSerial : videoWithSerial;

  const normalizedQuery = searchQuery.trim().toLowerCase().replace(/^#/, '');
  const filteredEntries = activeCategoryList.filter(({ entry, serialNum }) => {
    if (!normalizedQuery) return true;
    const serialStr = String(serialNum);
    const paddedSerial = serialStr.padStart(2, '0');
    return (
      serialStr === normalizedQuery ||
      paddedSerial.includes(normalizedQuery) ||
      (entry.heading && entry.heading.toLowerCase().includes(normalizedQuery)) ||
      (entry.page_no && entry.page_no.toLowerCase().includes(normalizedQuery)) ||
      (entry.existing_qr_url && entry.existing_qr_url.toLowerCase().includes(normalizedQuery))
    );
  });

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
        Loading saved QR entries...
      </div>
    );
  }

  return (
    <section className="space-y-4">
      {/* Search Box */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by Serial No (e.g. 05 or #5), Page No, Title, or URL..."
          className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-slate-200 rounded-xl shadow-xs focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            title="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {mediaFilter === 'audio' ? 'Voice (Audio)' : 'Video'} Entries ({filteredEntries.length})
          </h2>
          <p className="text-sm text-slate-500">
            Click on <span className="font-medium text-slate-700">Page No</span> badge on any card to add or edit page number.
          </p>
        </div>

        {/* Audio / Video Switch Toggle */}
        <div className="inline-flex p-1 bg-slate-200/80 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setMediaFilter('audio')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mediaFilter === 'audio'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            Audio ({audioAll.length})
          </button>
          <button
            type="button"
            onClick={() => setMediaFilter('youtube')}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mediaFilter === 'youtube'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Video ({videoAll.length})
          </button>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          {searchQuery
            ? `No matching entries found for "${searchQuery}" in ${mediaFilter === 'audio' ? 'Audio' : 'Video'}.`
            : `No ${mediaFilter === 'audio' ? 'Audio' : 'Video'} entries added yet.`}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map(({ entry, serialNum }) => {
            const isFullyCompleted = entry.updated && entry.verified;
            const qrImageUrl = entry.qr_image_path ? getQrImageUrl(entry.qr_image_path) : null;
            const isEditingPage = editingPageId === entry.id;

            return (
              <div
                key={entry.id}
                className={`bg-white border rounded-xl p-5 shadow-xs transition-colors ${
                  isFullyCompleted ? 'border-emerald-300 bg-emerald-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-5">
                  <div className="shrink-0 flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                      #{String(serialNum).padStart(2, '0')}
                    </span>
                    {qrImageUrl ? (
                      <a
                        href={qrImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Click to view full-size QR image"
                        className="block w-24 h-24 rounded-lg border border-slate-200 bg-white p-1 overflow-hidden hover:border-slate-400"
                      >
                        <img
                          src={qrImageUrl}
                          alt={`QR for ${entry.heading || 'entry'}`}
                          className="w-full h-full object-contain"
                        />
                      </a>
                    ) : (
                      <div className="w-24 h-24 rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400 text-center p-2">
                        No QR Image
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 break-words">
                        {entry.heading || <span className="text-slate-400 italic">No Heading</span>}
                      </h3>

                      {/* Inline Editable Page No Badge */}
                      {isEditingPage ? (
                        <div className="inline-flex items-center gap-1">
                          <input
                            type="text"
                            autoFocus
                            value={pageNoInput}
                            onChange={(e) => setPageNoInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSavePageNo(entry);
                              } else if (e.key === 'Escape') {
                                setEditingPageId(null);
                              }
                            }}
                            onBlur={() => handleSavePageNo(entry)}
                            placeholder="Page #"
                            className="w-20 px-2 py-0.5 text-xs font-semibold text-slate-900 bg-white border border-slate-400 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSavePageNo(entry);
                            }}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            title="Save Page No"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleStartEditPageNo(entry)}
                          disabled={savingPageId === entry.id}
                          title="Click to edit Page No"
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer ${
                            entry.page_no
                              ? 'text-slate-700 bg-slate-100 border-slate-200 hover:bg-slate-200'
                              : 'text-slate-500 bg-white border-dashed border-slate-300 hover:border-slate-500 hover:text-slate-700'
                          }`}
                        >
                          <BookOpen className="w-3 h-3 text-slate-500" />
                          {savingPageId === entry.id
                            ? 'Saving...'
                            : entry.page_no
                            ? `Page ${entry.page_no}`
                            : '+ Add Page No'}
                          <Pencil className="w-2.5 h-2.5 text-slate-400 ml-0.5" />
                        </button>
                      )}

                      {isFullyCompleted ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-emerald-700 bg-emerald-100 rounded-full">
                          <CheckCircle2 className="w-3 h-3" />
                          Completed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-amber-700 bg-amber-100 rounded-full">
                          <Clock className="w-3 h-3" />
                          Pending
                        </span>
                      )}
                    </div>

                    {entry.existing_qr_url && (
                      <div className="text-sm">
                        <span className="text-xs font-medium uppercase tracking-wider text-slate-400 block">
                          Original QR URL
                        </span>
                        <a
                          href={entry.existing_qr_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 hover:underline break-all font-mono text-xs sm:text-sm"
                        >
                          {entry.existing_qr_url}
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        </a>
                      </div>
                    )}

                    <div className="pt-1">
                      {entry.content_type === 'audio' && entry.mp3_file_path ? (
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 break-all">
                              <Music className="w-4 h-4 text-slate-500 shrink-0" />
                              <span>MP3: {entry.original_mp3_filename}</span>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleDownloadMp3(entry)}
                              disabled={downloadingId === entry.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-50"
                            >
                              <Download className="w-3.5 h-3.5" />
                              {downloadingId === entry.id ? 'Downloading...' : 'Download MP3'}
                            </button>
                          </div>

                          <audio
                            controls
                            preload="none"
                            src={getAudioUrl(entry.mp3_file_path)}
                            className="w-full h-9"
                          />
                        </div>
                      ) : entry.youtube_url ? (
                        <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 break-all">
                            <Video className="w-4 h-4 text-red-600 shrink-0" />
                            <span>YouTube: {entry.youtube_url}</span>
                          </div>

                          <a
                            href={entry.youtube_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                          >
                            Open Video
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="shrink-0 flex sm:flex-row lg:flex-col justify-between gap-3 pt-3 lg:pt-0 lg:pl-5 border-t lg:border-t-0 lg:border-l border-slate-200 min-w-[160px]">
                    <label className="flex items-center justify-between gap-3 cursor-pointer select-none p-2 rounded-lg border border-slate-200 hover:bg-slate-50">
                      <span className="text-sm font-medium text-slate-700">Updated</span>
                      <input
                        type="checkbox"
                        checked={entry.updated}
                        disabled={!!updatingIds[`${entry.id}-updated`]}
                        onChange={(e) => handleToggleStatus(entry, 'updated', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                      />
                    </label>

                    <label className="flex items-center justify-between gap-3 cursor-pointer select-none p-2 rounded-lg border border-slate-200 hover:bg-slate-50">
                      <span className="text-sm font-medium text-slate-700">Verified</span>
                      <input
                        type="checkbox"
                        checked={entry.verified}
                        disabled={!!updatingIds[`${entry.id}-verified`]}
                        onChange={(e) => handleToggleStatus(entry, 'verified', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                      />
                    </label>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
