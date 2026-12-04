import React, { useState } from 'react';
import { supabase, QREntry } from '@/lib/supabase';
import { extractQrUrlFromFile } from '@/utils/qrDecoder';
import {
  ExternalLink,
  Download,
  Music,
  Video,
  CheckCircle2,
  Clock,
  BookOpen,
  Search,
  X,
  Pencil,
  Trash2,
  Check,
  Lock,
  Unlock,
  Upload,
  Loader2,
  AlertTriangle,
  FileEdit,
} from 'lucide-react';

interface SavedQREntriesProps {
  entries: QREntry[];
  isLoading: boolean;
  onStatusUpdated: (updatedEntry: QREntry) => void;
  onEntryDeleted?: (deletedId: string) => void;
}

export default function SavedQREntries({
  entries,
  isLoading,
  onStatusUpdated,
  onEntryDeleted,
}: SavedQREntriesProps) {
  const [updatingIds, setUpdatingIds] = useState<Record<string, boolean>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<Record<string, boolean>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [mediaFilter, setMediaFilter] = useState<'audio' | 'youtube' | 'draft'>('audio');
  const [onlyErrors, setOnlyErrors] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Error note draft states
  const [errorNoteDrafts, setErrorNoteDrafts] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);

  // Hidden Edit Mode toggle (Locked by default)
  const [editModeUnlocked, setEditModeUnlocked] = useState(false);

  // Full Card Edit States
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editHeading, setEditHeading] = useState('');
  const [editPageNo, setEditPageNo] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editContentType, setEditContentType] = useState<'audio' | 'youtube'>('audio');
  const [editYoutubeUrl, setEditYoutubeUrl] = useState('');
  const [editNewQrFile, setEditNewQrFile] = useState<File | null>(null);
  const [editNewMp3File, setEditNewMp3File] = useState<File | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const visibleEntries = entries.filter((e) => !deletedIds[e.id]);

  const getQrImageUrl = (path: string) => {
    const { data } = supabase.storage.from('qr-images').getPublicUrl(path);
    return data.publicUrl;
  };

  const getAudioUrl = (path: string) => {
    const { data } = supabase.storage.from('qr-audio').getPublicUrl(path);
    return data.publicUrl;
  };

  const handleDeleteEntry = async (entry: QREntry) => {
    const label = entry.heading ? `"${entry.heading}" (Page ${entry.page_no || '-'})` : 'this entry';
    if (!confirm(`Are you sure you want to permanently delete ${label}?`)) return;

    setDeletingId(entry.id);
    try {
      const { error } = await supabase.from('qr_entries').delete().eq('id', entry.id);
      if (error) throw error;

      setDeletedIds((prev) => ({ ...prev, [entry.id]: true }));
      if (editingEntryId === entry.id) setEditingEntryId(null);
      if (onEntryDeleted) onEntryDeleted(entry.id);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete entry.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleToggleStatus = async (
    entry: QREntry,
    field: 'updated' | 'verified' | 'has_error',
    newValue: boolean
  ) => {
    const lockKey = `${entry.id}-${field}`;
    setUpdatingIds((prev) => ({ ...prev, [lockKey]: true }));

    const updates: Partial<QREntry> = { [field]: newValue };
    if (field === 'has_error' && newValue) {
      updates.verified = false;
    } else if (field === 'verified' && newValue) {
      updates.has_error = false;
    }

    const optimisticEntry: QREntry = { ...entry, ...updates };
    onStatusUpdated(optimisticEntry);

    if (field === 'has_error' && newValue && errorNoteDrafts[entry.id] === undefined) {
      setErrorNoteDrafts((prev) => ({ ...prev, [entry.id]: entry.error_note || '' }));
    }

    const { error } = await supabase
      .from('qr_entries')
      .update(updates)
      .eq('id', entry.id);

    if (error) {
      onStatusUpdated(entry);
      alert(`Failed to update status: ${error.message}`);
    }

    setUpdatingIds((prev) => ({ ...prev, [lockKey]: false }));
  };

  const handleSaveErrorNote = async (entry: QREntry) => {
    const draft = (errorNoteDrafts[entry.id] ?? entry.error_note ?? '').trim();
    const newNote = draft === '' ? null : draft;

    if (newNote === (entry.error_note || null)) return;

    setSavingNoteId(entry.id);
    const optimisticEntry: QREntry = { ...entry, error_note: newNote };
    onStatusUpdated(optimisticEntry);

    const { error } = await supabase
      .from('qr_entries')
      .update({ error_note: newNote })
      .eq('id', entry.id);

    if (error) {
      onStatusUpdated(entry);
      alert(`Failed to save error note: ${error.message}`);
    }
    setSavingNoteId(null);
  };

  const handleStartEditCard = (entry: QREntry) => {
    setEditingEntryId(entry.id);
    setEditHeading(entry.heading || '');
    setEditPageNo(entry.page_no || '');
    setEditUrl(entry.existing_qr_url || '');
    setEditContentType(entry.content_type === 'youtube' ? 'youtube' : 'audio');
    setEditYoutubeUrl(entry.youtube_url || '');
    setEditNewQrFile(null);
    setEditNewMp3File(null);
  };

  const handleEditQrFileChange = async (file: File) => {
    setEditNewQrFile(file);
    const decodedUrl = await extractQrUrlFromFile(file);
    if (decodedUrl && !editUrl.trim()) {
      setEditUrl(decodedUrl);
    }
  };

  const handleSaveCardEdit = async (entry: QREntry) => {
    setIsSavingEdit(true);
    try {
      const uniquePrefix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      let updatedQrPath = entry.qr_image_path;
      if (editNewQrFile) {
        const qrExt = editNewQrFile.name.split('.').pop() || 'png';
        const newQrPath = `${uniquePrefix}-qr.${qrExt}`;
        const { error: qrErr } = await supabase.storage
          .from('qr-images')
          .upload(newQrPath, editNewQrFile, { contentType: editNewQrFile.type });
        if (qrErr) throw new Error(`QR upload failed: ${qrErr.message}`);
        updatedQrPath = newQrPath;
      }

      let updatedMp3Path = entry.mp3_file_path;
      let updatedMp3Name = entry.original_mp3_filename;

      if (editNewMp3File) {
        const normalizedName = editNewMp3File.name
          .replace(/\.mp3\.mpeg$/i, '.mp3')
          .replace(/\.mpeg$/i, '.mp3');
        const newMp3Path = `${uniquePrefix}/${normalizedName}`;
        const { error: mp3Err } = await supabase.storage
          .from('qr-audio')
          .upload(newMp3Path, editNewMp3File, { contentType: 'audio/mpeg' });
        if (mp3Err) throw new Error(`MP3 upload failed: ${mp3Err.message}`);
        updatedMp3Path = newMp3Path;
        updatedMp3Name = normalizedName;
      }

      const finalContentType: 'audio' | 'youtube' | 'draft' =
        editContentType === 'youtube'
          ? 'youtube'
          : updatedMp3Path
          ? 'audio'
          : 'draft';

      const payload = {
        qr_image_path: updatedQrPath,
        existing_qr_url: editUrl.trim() || null,
        heading: editHeading.trim() || null,
        page_no: editPageNo.trim() || null,
        content_type: finalContentType,
        mp3_file_path: finalContentType === 'audio' ? updatedMp3Path : null,
        original_mp3_filename: finalContentType === 'audio' ? updatedMp3Name : null,
        youtube_url: finalContentType === 'youtube' ? editYoutubeUrl.trim() || null : null,
        updated_at: new Date().toISOString(),
      };

      const { error: dbErr } = await supabase
        .from('qr_entries')
        .update(payload)
        .eq('id', entry.id);

      if (dbErr) throw new Error(`Update failed: ${dbErr.message}`);

      onStatusUpdated({ ...entry, ...payload });
      setEditingEntryId(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setIsSavingEdit(false);
    }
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

  const audioAll = visibleEntries.filter((e) => e.content_type === 'audio');
  const videoAll = visibleEntries.filter((e) => e.content_type === 'youtube');
  const draftAll = visibleEntries.filter((e) => e.content_type === 'draft' || !e.content_type);

  const audioWithSerial = audioAll.map((entry, idx) => ({
    entry,
    serialNum: audioAll.length - idx,
  }));

  const videoWithSerial = videoAll.map((entry, idx) => ({
    entry,
    serialNum: videoAll.length - idx,
  }));

  const draftWithSerial = draftAll.map((entry, idx) => ({
    entry,
    serialNum: draftAll.length - idx,
  }));

  const activeCategoryList =
    mediaFilter === 'audio'
      ? audioWithSerial
      : mediaFilter === 'youtube'
      ? videoWithSerial
      : draftWithSerial;

  const categoryErrorCount = activeCategoryList.filter(({ entry }) => entry.has_error).length;

  const normalizedQuery = searchQuery.trim().toLowerCase().replace(/^#/, '');
  const filteredEntries = activeCategoryList.filter(({ entry, serialNum }) => {
    if (onlyErrors && !entry.has_error) return false;
    if (!normalizedQuery) return true;
    const serialStr = String(serialNum);
    const paddedSerial = serialStr.padStart(2, '0');
    return (
      serialStr === normalizedQuery ||
      paddedSerial.includes(normalizedQuery) ||
      (entry.heading && entry.heading.toLowerCase().includes(normalizedQuery)) ||
      (entry.page_no && entry.page_no.toLowerCase().includes(normalizedQuery)) ||
      (entry.existing_qr_url && entry.existing_qr_url.toLowerCase().includes(normalizedQuery)) ||
      (entry.error_note && entry.error_note.toLowerCase().includes(normalizedQuery))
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
          placeholder="Search by Serial No (e.g. 05 or #5), Page No, Title, URL, or Error note..."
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
            {mediaFilter === 'audio'
              ? 'Voice (Audio)'
              : mediaFilter === 'youtube'
              ? 'Video'
              : 'Drafts (Pending MP3)'}{' '}
            Entries ({filteredEntries.length})
          </h2>
          <p className="text-sm text-slate-500">
            {mediaFilter === 'draft'
              ? 'Audio entries saved without MP3 file yet. Unlock Edit to attach MP3 and move to Audio.'
              : 'Switch between Audio, Video, and Drafts using the toggle.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {/* Errors Filter Button */}
          <button
            type="button"
            onClick={() => setOnlyErrors((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              onlyErrors
                ? 'bg-red-600 text-white border-red-600'
                : categoryErrorCount > 0
                ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Errors ({categoryErrorCount})
          </button>

          {/* Hidden Edit Mode Lock/Unlock Toggle */}
          <button
            type="button"
            onClick={() => {
              const nextState = !editModeUnlocked;
              setEditModeUnlocked(nextState);
              if (!nextState) setEditingEntryId(null);
            }}
            title={editModeUnlocked ? 'Lock editing to prevent accidental changes' : 'Unlock Edit & Delete buttons on cards'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
              editModeUnlocked
                ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                : 'bg-white text-slate-500 border-slate-200 hover:text-slate-700 hover:bg-slate-50'
            }`}
          >
            {editModeUnlocked ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-amber-600" />
                Edit Unlocked
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                Edit Locked
              </>
            )}
          </button>

          {/* Audio / Video / Drafts Switch Toggle */}
          <div className="inline-flex p-1 bg-slate-200/80 rounded-xl">
            <button
              type="button"
              onClick={() => setMediaFilter('audio')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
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
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mediaFilter === 'youtube'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Video className="w-3.5 h-3.5" />
              Video ({videoAll.length})
            </button>
            <button
              type="button"
              onClick={() => setMediaFilter('draft')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                mediaFilter === 'draft'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileEdit className="w-3.5 h-3.5" />
              Drafts ({draftAll.length})
            </button>
          </div>
        </div>
      </div>

      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          {onlyErrors
            ? 'No errors reported in this section.'
            : searchQuery
            ? `No matching entries found for "${searchQuery}".`
            : mediaFilter === 'draft'
            ? 'No drafts pending MP3 upload.'
            : `No ${mediaFilter === 'audio' ? 'Audio' : 'Video'} entries added yet.`}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map(({ entry, serialNum }) => {
            const isFullyCompleted = entry.updated && entry.verified && !entry.has_error;
            const qrImageUrl = entry.qr_image_path ? getQrImageUrl(entry.qr_image_path) : null;
            const isEditingThis = editModeUnlocked && editingEntryId === entry.id;
            const currentNoteDraft = errorNoteDrafts[entry.id] ?? entry.error_note ?? '';

            if (isEditingThis) {
              return (
                <div
                  key={entry.id}
                  className="bg-amber-50/40 border-2 border-amber-300 rounded-xl p-5 shadow-xs space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-amber-200/80 pb-3">
                    <span className="text-sm font-bold text-slate-900">
                      Editing Entry #{String(serialNum).padStart(2, '0')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setEditingEntryId(null)}
                      className="text-xs font-medium text-slate-500 hover:text-slate-800"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Heading / Title
                      </label>
                      <input
                        type="text"
                        value={editHeading}
                        onChange={(e) => setEditHeading(e.target.value)}
                        placeholder="Heading / Title"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Page No
                      </label>
                      <input
                        type="text"
                        value={editPageNo}
                        onChange={(e) => setEditPageNo(e.target.value)}
                        placeholder="e.g. 42"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Original QR URL
                      </label>
                      <input
                        type="text"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        QR Code Image (Upload/Replace)
                      </label>
                      <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-50">
                        <Upload className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {editNewQrFile
                            ? editNewQrFile.name
                            : entry.qr_image_path
                            ? 'Replace existing QR image'
                            : 'Upload QR image'}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleEditQrFileChange(f);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="p-3.5 bg-white border border-slate-200 rounded-lg space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditContentType('audio')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                          editContentType === 'audio'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        <Music className="w-3.5 h-3.5" />
                        MP3 Audio
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditContentType('youtube')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border ${
                          editContentType === 'youtube'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        YouTube Video
                      </button>
                    </div>

                    {editContentType === 'audio' ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg cursor-pointer hover:bg-slate-100">
                          <Upload className="w-3.5 h-3.5" />
                          {entry.mp3_file_path || editNewMp3File ? 'Replace / Add MP3' : 'Upload MP3 File'}
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) setEditNewMp3File(f);
                            }}
                          />
                        </label>
                        <span className="text-xs text-slate-600 break-all">
                          {editNewMp3File
                            ? `New file: ${editNewMp3File.name}`
                            : entry.original_mp3_filename
                            ? `Current: ${entry.original_mp3_filename}`
                            : 'No MP3 uploaded yet (will stay in Drafts until uploaded)'}
                        </span>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="url"
                          value={editYoutubeUrl}
                          onChange={(e) => setEditYoutubeUrl(e.target.value)}
                          placeholder="https://www.youtube.com/watch?v=..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isSavingEdit}
                        onClick={() => handleSaveCardEdit(entry)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                      >
                        {isSavingEdit ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Save Changes
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isSavingEdit}
                        onClick={() => setEditingEntryId(null)}
                        className="px-4 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isSavingEdit || deletingId === entry.id}
                      onClick={() => handleDeleteEntry(entry)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {deletingId === entry.id ? 'Deleting...' : 'Delete Entry'}
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={entry.id}
                className={`bg-white border rounded-xl p-5 shadow-xs transition-colors ${
                  entry.has_error
                    ? 'border-red-300 bg-red-50/30'
                    : isFullyCompleted
                    ? 'border-emerald-300 bg-emerald-50/20'
                    : 'border-slate-200'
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

                      {entry.page_no && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-full">
                          <BookOpen className="w-3 h-3 text-slate-500" />
                          Page {entry.page_no}
                        </span>
                      )}

                      {entry.content_type === 'draft' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-purple-700 bg-purple-100 rounded-full">
                          <FileEdit className="w-3 h-3" />
                          Draft (MP3 Pending)
                        </span>
                      )}

                      {entry.has_error ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold text-red-700 bg-red-100 rounded-full">
                          <AlertTriangle className="w-3 h-3" />
                          Error Reported
                        </span>
                      ) : isFullyCompleted ? (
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

                      {editModeUnlocked && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStartEditCard(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-amber-800 bg-amber-100 border border-amber-300 rounded-full hover:bg-amber-200 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === entry.id}
                            onClick={() => handleDeleteEntry(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-full hover:bg-red-100 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" />
                            {deletingId === entry.id ? 'Deleting...' : 'Delete'}
                          </button>
                        </>
                      )}
                    </div>

                    {entry.has_error && (
                      <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg space-y-1.5">
                        <label className="block text-[11px] font-semibold uppercase tracking-wide text-red-700">
                          Error Details (For Developer)
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={currentNoteDraft}
                            onChange={(e) =>
                              setErrorNoteDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveErrorNote(entry);
                              }
                            }}
                            onBlur={() => handleSaveErrorNote(entry)}
                            placeholder="Write what went wrong (e.g., Wrong audio, 404 link)..."
                            className="flex-1 px-2.5 py-1.5 text-xs bg-white text-slate-900 border border-red-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveErrorNote(entry)}
                            disabled={savingNoteId === entry.id}
                            className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50 shrink-0"
                          >
                            {savingNoteId === entry.id ? 'Saving...' : 'Save Note'}
                          </button>
                        </div>
                      </div>
                    )}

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

                  <div className="shrink-0 flex flex-wrap sm:flex-row lg:flex-col justify-between gap-2.5 pt-3 lg:pt-0 lg:pl-5 border-t lg:border-t-0 lg:border-l border-slate-200 min-w-[165px]">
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

                    <label
                      className={`flex items-center justify-between gap-3 cursor-pointer select-none p-2 rounded-lg border transition-colors ${
                        entry.has_error
                          ? 'border-red-300 bg-red-50 text-red-800'
                          : 'border-slate-200 hover:bg-red-50/50 text-slate-700'
                      }`}
                    >
                      <span className="text-sm font-medium">Has Error</span>
                      <input
                        type="checkbox"
                        checked={!!entry.has_error}
                        disabled={!!updatingIds[`${entry.id}-has_error`]}
                        onChange={(e) => handleToggleStatus(entry, 'has_error', e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-red-600 focus:ring-red-600"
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