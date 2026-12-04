'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { extractQrUrlFromFile } from '@/utils/qrDecoder';
import { Upload, ClipboardPaste, Music, Video, CheckCircle2, AlertCircle, Loader2, X, Plus, ChevronUp } from 'lucide-react';

interface AddQRFormProps {
  onEntryAdded: () => void;
}

export default function AddQRForm({ onEntryAdded }: AddQRFormProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [qrFile, setQrFile] = useState<File | null>(null);
  const [qrPreviewUrl, setQrPreviewUrl] = useState<string | null>(null);
  const [existingQrUrl, setExistingQrUrl] = useState('');
  const [autoDetectedHint, setAutoDetectedHint] = useState(false);
  const [heading, setHeading] = useState('');
  const [pageNo, setPageNo] = useState('');
  const [contentType, setContentType] = useState<'audio' | 'youtube'>('audio');
  const [mp3File, setMp3File] = useState<File | null>(null);
  const [youtubeUrl, setYoutubeUrl] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const qrInputRef = useRef<HTMLInputElement>(null);
  const mp3InputRef = useRef<HTMLInputElement>(null);

  const processQrImageFile = async (file: File) => {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      setErrorMsg('QR Code image must be PNG, JPG, or JPEG.');
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setQrFile(file);

    if (qrPreviewUrl) URL.revokeObjectURL(qrPreviewUrl);
    setQrPreviewUrl(URL.createObjectURL(file));

    const decodedUrl = await extractQrUrlFromFile(file);
    if (decodedUrl && !existingQrUrl.trim()) {
      setExistingQrUrl(decodedUrl);
      setAutoDetectedHint(true);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            processQrImageFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  });

  const handleContentTypeSwitch = (type: 'audio' | 'youtube') => {
    setContentType(type);
    setErrorMsg(null);
    if (type === 'audio') {
      setYoutubeUrl('');
    } else {
      setMp3File(null);
      if (mp3InputRef.current) mp3InputRef.current.value = '';
    }
  };

  const resetForm = () => {
    if (qrPreviewUrl) URL.revokeObjectURL(qrPreviewUrl);
    setQrFile(null);
    setQrPreviewUrl(null);
    setExistingQrUrl('');
    setAutoDetectedHint(false);
    setHeading('');
    setPageNo('');
    setContentType('audio');
    setMp3File(null);
    setYoutubeUrl('');
    if (qrInputRef.current) qrInputRef.current.value = '';
    if (mp3InputRef.current) mp3InputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setIsSubmitting(true);

    try {
      const uniquePrefix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      let qrStoragePath: string | null = null;
      if (qrFile) {
        const qrExt = qrFile.name.split('.').pop() || 'png';
        qrStoragePath = `${uniquePrefix}-qr.${qrExt}`;
        const { error: qrUploadError } = await supabase.storage
          .from('qr-images')
          .upload(qrStoragePath, qrFile, { contentType: qrFile.type });

        if (qrUploadError) throw new Error(`QR image upload failed: ${qrUploadError.message}`);
      }

      let mp3StoragePath: string | null = null;
      let originalMp3Filename: string | null = null;

      if (contentType === 'audio' && mp3File) {
        const normalizedName = mp3File.name
          .replace(/\.mp3\.mpeg$/i, '.mp3')
          .replace(/\.mpeg$/i, '.mp3');
        originalMp3Filename = normalizedName;
        mp3StoragePath = `${uniquePrefix}/${normalizedName}`;
        const { error: mp3UploadError } = await supabase.storage
          .from('qr-audio')
          .upload(mp3StoragePath, mp3File, { contentType: 'audio/mpeg' });

        if (mp3UploadError) throw new Error(`MP3 upload failed: ${mp3UploadError.message}`);
      }

      const hasAudio = contentType === 'audio' && mp3StoragePath !== null;
      const hasYoutube = contentType === 'youtube' && youtubeUrl.trim() !== '';

      const { error: dbError } = await supabase.from('qr_entries').insert({
        qr_image_path: qrStoragePath,
        existing_qr_url: existingQrUrl.trim() || null,
        heading: heading.trim() || null,
        page_no: pageNo.trim() || null,
        content_type: contentType === 'youtube' ? 'youtube' : hasAudio ? 'audio' : 'draft',
        mp3_file_path: hasAudio ? mp3StoragePath : null,
        original_mp3_filename: hasAudio ? originalMp3Filename : null,
        youtube_url: hasYoutube ? youtubeUrl.trim() : null,
        updated: false,
        verified: false,
      });

      if (dbError) throw new Error(`Database save failed: ${dbError.message}`);

      resetForm();
      setSuccessMsg('QR entry saved successfully! Ready for the next item.');
      onEntryAdded();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="flex justify-start">
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setSuccessMsg(null);
            setErrorMsg(null);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-xl shadow-xs hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add New QR Entry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl shadow-sm p-6 space-y-6">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Add QR Content Entry</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Press <kbd className="px-1.5 py-0.5 text-xs font-semibold bg-slate-100 border border-slate-300 rounded">Ctrl + V</kbd> to paste a QR image directly. All fields are optional.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors shrink-0"
        >
          <ChevronUp className="w-4 h-4" />
          Hide Form
        </button>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 p-3.5 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 p-3.5 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            1. QR Code Image
          </label>
          <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center hover:border-slate-400 transition-colors bg-slate-50/50">
            {qrPreviewUrl ? (
              <div className="relative inline-block">
                <img
                  src={qrPreviewUrl}
                  alt="QR Preview"
                  className="max-h-44 mx-auto rounded border border-slate-200 bg-white p-1"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (qrPreviewUrl) URL.revokeObjectURL(qrPreviewUrl);
                    setQrFile(null);
                    setQrPreviewUrl(null);
                    if (qrInputRef.current) qrInputRef.current.value = '';
                  }}
                  className="absolute -top-2 -right-2 bg-slate-800 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                  title="Remove QR image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="py-4 space-y-2">
                <div className="flex justify-center gap-2 text-slate-400">
                  <ClipboardPaste className="w-6 h-6" />
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm text-slate-600 font-medium">
                  Paste image (Ctrl + V) or select file
                </p>
                <p className="text-xs text-slate-400">PNG, JPG, or JPEG (Optional)</p>
              </div>
            )}

            <div className="mt-3">
              <input
                ref={qrInputRef}
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processQrImageFile(file);
                }}
                className="hidden"
                id="qr-file-upload"
              />
              <label
                htmlFor="qr-file-upload"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md shadow-xs hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {qrFile ? 'Change Image' : 'Browse Computer'}
              </label>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="existing-qr-url" className="block text-sm font-medium text-slate-700">
                2. Existing QR Link (Exact Original URL)
              </label>
              {autoDetectedHint && (
                <span className="text-xs text-emerald-600 font-medium">Auto-detected from QR</span>
              )}
            </div>
            <input
              id="existing-qr-url"
              type="text"
              value={existingQrUrl}
              onChange={(e) => {
                setExistingQrUrl(e.target.value);
                setAutoDetectedHint(false);
              }}
              placeholder="https://example.com/book/chapter-1"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="heading" className="block text-sm font-medium text-slate-700 mb-1.5">
                3. Heading / Title
              </label>
              <input
                id="heading"
                type="text"
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="e.g., Chapter 4"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>

            <div>
              <label htmlFor="page-no" className="block text-sm font-medium text-slate-700 mb-1.5">
                4. Page No
              </label>
              <input
                id="page-no"
                type="text"
                value={pageNo}
                onChange={(e) => setPageNo(e.target.value)}
                placeholder="e.g., 42"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <label className="block text-sm font-medium text-slate-700 mb-2">
          5. Media Content (Optional)
        </label>

        <div className="grid grid-cols-2 gap-3 max-w-md mb-4">
          <button
            type="button"
            onClick={() => handleContentTypeSwitch('audio')}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
              contentType === 'audio'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Music className="w-4 h-4" />
            MP3 Audio
          </button>

          <button
            type="button"
            onClick={() => handleContentTypeSwitch('youtube')}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
              contentType === 'youtube'
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Video className="w-4 h-4" />
            YouTube Video
          </button>
        </div>

        {contentType === 'audio' ? (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={mp3InputRef}
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setMp3File(file);
                    setErrorMsg(null);
                  }
                }}
                className="hidden"
                id="mp3-file-upload"
              />
              <label
                htmlFor="mp3-file-upload"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg shadow-xs hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                {mp3File ? 'Replace MP3 File' : 'Choose MP3 File'}
              </label>

              {mp3File ? (
                <span className="text-sm font-medium text-slate-800 break-all">
                  Selected: <span className="text-emerald-700">{mp3File.name}</span>
                </span>
              ) : (
                <span className="text-sm text-slate-400">No MP3 file chosen (Optional)</span>
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <label htmlFor="youtube-url" className="block text-xs font-medium text-slate-600 mb-1.5">
              YouTube Video URL (Optional)
            </label>
            <input
              id="youtube-url"
              type="url"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </div>
        )}
      </div>

      <div className="pt-2 flex items-center gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving Entry...
            </>
          ) : (
            'Save QR Entry'
          )}
        </button>

        <button
          type="button"
          onClick={() => setIsOpen(false)}
          className="px-4 py-2.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}



