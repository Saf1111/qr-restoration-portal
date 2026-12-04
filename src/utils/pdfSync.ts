import { QREntry } from '@/lib/supabase';

export interface PdfTickItem {
  id: number;
  page: number;
  type: 'audio' | 'youtube';
  topic: string;
  ticked: boolean;
}

export const PDF_TICK_LIST: PdfTickItem[] = [
  { id: 1, page: 40, type: 'youtube', topic: 'അകൂ പർവതം', ticked: false },
  { id: 2, page: 40, type: 'audio', topic: 'അഖബ ഉടമ്പടികൾ', ticked: true },
  { id: 3, page: 44, type: 'audio', topic: 'അഖീഖ്', ticked: false },
  { id: 4, page: 44, type: 'youtube', topic: 'അഖീഖ്', ticked: true },
  { id: 5, page: 45, type: 'audio', topic: 'അഖീൽ ബിൻ അബീത്വാലിബ് (റ)', ticked: true },
  { id: 6, page: 46, type: 'audio', topic: 'അഖൂസ് ബിൻ ശുറൈഖ് (റ)', ticked: false },
  { id: 7, page: 49, type: 'audio', topic: 'അജ്വ', ticked: true },
  { id: 8, page: 51, type: 'audio', topic: 'അത്താബ് ബിൻ ഉസൈദ് (റ)', ticked: true },
  { id: 9, page: 54, type: 'audio', topic: 'അദിയ്യ് ബിൻ ഹാത്തിം അത്ത്വാഇ (റ)', ticked: true },
  { id: 10, page: 58, type: 'audio', topic: 'അദൃശ്യജ്ഞാനം', ticked: true },
  { id: 11, page: 61, type: 'audio', topic: 'അനസ് ബിൻ നള്ർ (റ)', ticked: false },
  { id: 12, page: 61, type: 'audio', topic: 'അനസ് ബിൻ മാലിക് (റ)', ticked: false },
  { id: 13, page: 65, type: 'audio', topic: 'അൻസ്വാറുകൾ', ticked: false },
  { id: 14, page: 67, type: 'audio', topic: 'അപവാദാരോപണം/ഇഫ്ക്', ticked: false },
  { id: 15, page: 70, type: 'audio', topic: 'അബാൻ ബിൻ സഈദ് (റ)', ticked: false },
  { id: 16, page: 73, type: 'audio', topic: 'അബുൽ ആസ്വ് ബിൻ റബീഅ് (റ)', ticked: true },
  { id: 17, page: 77, type: 'audio', topic: 'അബുൽ ഹൈസം ബിൻ അത്തയ്യിഹാൻ (റ)', ticked: false },
  { id: 18, page: 80, type: 'audio', topic: 'അബൂഅയ്യൂബ് അൽഅൻസ്വാരി (റ)', ticked: false },
  { id: 19, page: 80, type: 'youtube', topic: 'അബൂഅയ്യൂബ് അൽഅൻസ്വാരി (റ)', ticked: false },
  { id: 20, page: 82, type: 'audio', topic: 'അബൂഅയ്യൂബ് ഭവനം', ticked: false },
  { id: 21, page: 85, type: 'audio', topic: 'അബൂഉബൈദ ആമിർ ബിൻ ജർറാഹ് (റ)', ticked: false },
  { id: 22, page: 92, type: 'audio', topic: 'അബൂഖത്താദ അൻസ്വാരി (റ)', ticked: true },
  { id: 23, page: 95, type: 'audio', topic: 'അബൂജഹ്ൽ', ticked: false },
  { id: 24, page: 97, type: 'audio', topic: 'അബൂത്വൽഹ അൽഅൻസ്വാരി (റ)', ticked: false },
  { id: 25, page: 99, type: 'audio', topic: 'അബൂത്വാലിബ്', ticked: false },
  { id: 26, page: 106, type: 'audio', topic: 'അബൂദർറ് അൽഗിഫാരി (റ)', ticked: false },
  { id: 27, page: 112, type: 'audio', topic: 'അബൂബക്ർ സ്വിദ്ദീഖ് (റ)', ticked: false },
  { id: 28, page: 116, type: 'youtube', topic: 'അബൂബക്ർ സ്വിദ്ദീഖ് (റ)', ticked: true },
  { id: 29, page: 123, type: 'youtube', topic: 'അബൂബസ്വീർ (റ)', ticked: true },
  { id: 30, page: 125, type: 'audio', topic: 'അബൂമൂസൽ അശ്അരി (റ)', ticked: false },
  { id: 31, page: 128, type: 'audio', topic: 'അബൂരിഗാൽ', ticked: false },
  { id: 32, page: 129, type: 'audio', topic: 'അബൂലഹബ്', ticked: false },
  { id: 33, page: 132, type: 'audio', topic: 'അബൂസഈദ് അൽഖുദ്‌രി (റ)', ticked: false },
  { id: 34, page: 136, type: 'audio', topic: 'അബൂസുഫ്യാൻ ബിൻ ഹർബ് (റ)', ticked: false },
  { id: 35, page: 141, type: 'audio', topic: 'അബൂഹുറയ്റ (റ)', ticked: true },
  { id: 36, page: 148, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ അബീബക്ർ (റ)', ticked: false },
  { id: 37, page: 150, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ അബ്ദിൽ മുത്ത്വലിബ് (റ)', ticked: false },
  { id: 38, page: 153, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ അബ്ബാസ് (റ)', ticked: true },
  { id: 39, page: 157, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ ഉബയ്യ് ബിൻ സലൂൽ', ticked: true },
  { id: 40, page: 159, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ ഉമർ (റ)', ticked: true },
  { id: 41, page: 166, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ ജഹ്ശ് (റ)', ticked: true },
  { id: 42, page: 171, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ മസ്ഊദ് (റ)', ticked: false },
  { id: 43, page: 176, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ സഅ്ദ് (റ)', ticked: true },
  { id: 44, page: 178, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ സലാം (റ)', ticked: true },
  { id: 45, page: 183, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ സുബൈർ ബിൻ അവ്വാം (റ)', ticked: false },
  { id: 46, page: 186, type: 'audio', topic: 'അബ്ദുല്ല ബിൻ ഹുദാഫ (റ)', ticked: false },
  { id: 47, page: 190, type: 'audio', topic: 'അബ്ദുൽ മുത്ത്വലിബ് ബിൻ ഹാശിം', ticked: true },
  { id: 48, page: 194, type: 'audio', topic: 'അബ്ദുർറഹ്‌മാൻ ബിൻ ഔഫ് (റ)', ticked: false },
  { id: 49, page: 200, type: 'audio', topic: 'അബ്ബാസ് ബിൻ അബ്ദിൽ മുത്ത്വലിബ് (റ)', ticked: true },
  { id: 50, page: 202, type: 'youtube', topic: 'അബ്ബാസ് ബിൻ അബ്ദിൽ മുത്ത്വലിബ് (റ)', ticked: true },
  { id: 51, page: 205, type: 'youtube', topic: 'അബവാഅ്', ticked: false },
  { id: 52, page: 206, type: 'audio', topic: 'അമ്മാർ ബിൻ യാസിർ (റ)', ticked: false },
  { id: 53, page: 210, type: 'audio', topic: 'അംറ് ബിൻ ആസ്വ് (റ)', ticked: false },
  { id: 54, page: 223, type: 'youtube', topic: 'അരീശ്/അരീശുന്നബി', ticked: true },
  { id: 55, page: 224, type: 'youtube', topic: 'അരീസ്/ഖാത്തം കിണർ', ticked: true },
  { id: 56, page: 225, type: 'audio', topic: 'അലി ബിൻ അബീത്വാലിബ് (റ)', ticked: false },
  { id: 57, page: 232, type: 'audio', topic: 'അല്ലാഹു', ticked: false },
  { id: 58, page: 241, type: 'audio', topic: 'അസ്അദ് ബിൻ സുറാറ (റ)', ticked: false },
  { id: 59, page: 243, type: 'audio', topic: 'അസ്മാഉന്നബി', ticked: false },
  { id: 60, page: 247, type: 'audio', topic: 'അസ്മാഉൽ ബദ്‌രിയ്യീൻ', ticked: false },
  { id: 61, page: 248, type: 'audio', topic: 'അസ്മാഅ് ബിൻത് അബീബക്ർ (റ)', ticked: false },
  { id: 62, page: 257, type: 'audio', topic: 'അഹ്‌മദ് ശൗഖി', ticked: false },
  { id: 63, page: 258, type: 'audio', topic: 'അഹ്‌മദ് റസാഖാൻ ബറേൽവി', ticked: true },
  { id: 64, page: 261, type: 'audio', topic: 'അഹ്ലുൽ ബൈത്ത്', ticked: true },
  { id: 65, page: 267, type: 'audio', topic: 'അഹ്ലുൽ ബൈത്ത് കേരളത്തിൽ', ticked: false },
  { id: 66, page: 268, type: 'youtube', topic: 'അഹ്ലുൽ ബൈത്ത് കേരളത്തിൽ', ticked: false },
  { id: 67, page: 278, type: 'audio', topic: 'അഹ്ലുസ്സുന്നത്തി വൽ ജമാഅ', ticked: false },
  { id: 68, page: 286, type: 'audio', topic: 'അഹ്ലുസഏ', ticked: false },
  { id: 69, page: 290, type: 'audio', topic: 'അഹ്സാബ് യുദ്ധം/ഖന്ദഖ് യുദ്ധം', ticked: false },
  { id: 70, page: 298, type: 'youtube', topic: 'അളൽ-ഖാർറ', ticked: true },
  { id: 71, page: 299, type: 'youtube', topic: 'അറജ്', ticked: false },
  { id: 72, page: 299, type: 'audio', topic: 'അറഫ പ്രഭാഷണം', ticked: false },
  { id: 73, page: 304, type: 'audio', topic: 'അറബിമലയാളത്തിലെ പ്രവാചക കൃതികൾ', ticked: false },
  { id: 74, page: 311, type: 'audio', topic: 'ആഇശ ബിൻത് അബീബക്ർ (റ)', ticked: false },
  { id: 75, page: 327, type: 'audio', topic: 'ആനക്കലഹം/ആമുൽ ഫീൽ', ticked: false },
  { id: 76, page: 329, type: 'audio', topic: 'ആമിന ബിൻത് വഹ്ബ് (റ)', ticked: false },
  { id: 77, page: 334, type: 'audio', topic: 'ആമുൽ വുഫൂദ്', ticked: false },
  { id: 78, page: 335, type: 'audio', topic: 'ആമുൽ ഹുസ്‌ൻ', ticked: false },
  { id: 79, page: 337, type: 'youtube', topic: 'ആസ്വിം ബിൻ സാബിത് (റ)', ticked: true },
  { id: 80, page: 346, type: 'audio', topic: 'ഇബ്നു ഇസ്ഹാഖ്', ticked: false },
  { id: 81, page: 350, type: 'audio', topic: 'ഇബ്നുശിഹാബ് അസ്സുഹ്‌രി', ticked: false },
  { id: 82, page: 353, type: 'audio', topic: 'ഇബ്നുഹിശാം', ticked: false },
  { id: 83, page: 354, type: 'audio', topic: 'ഇബ്രാഹീം നബി (അ)', ticked: false },
  { id: 84, page: 361, type: 'audio', topic: 'ഇസ്മാഈൽ നബി (അ)', ticked: true },
  { id: 85, page: 362, type: 'audio', topic: 'ഇസ്ലാം മതം / ദീനുൽ ഇസ്ലാം', ticked: false },
  { id: 86, page: 370, type: 'audio', topic: 'ഇസ്റാഉം മിഅ്റാജും', ticked: false },
  { id: 87, page: 385, type: 'audio', topic: 'ഇസ്വ്മത്തുൽ അംബിയാഅ്', ticked: false },
  { id: 88, page: 398, type: 'audio', topic: 'ഈത്തപ്പന/ഈത്തപ്പഴം', ticked: false },
  { id: 89, page: 399, type: 'audio', topic: 'ഈമാൻ', ticked: true },
  { id: 90, page: 409, type: 'audio', topic: 'ഈസാ നബി (അ)', ticked: false }
];

const norm = (s: string | null) =>
  String(s || '').replace(/[\s\(\)\/\-\u200B-\u200D\uFEFF]/g, '').toLowerCase();

function isSameItem(entry: QREntry, pdf: PdfTickItem): boolean {
  const pageNum = parseInt(String(entry.page_no || '').replace(/\D/g, ''), 10);
  const entryHeadingNorm = norm(entry.heading);
  const entryType = entry.content_type;

  // If entry is youtube, don't match audio; if entry is audio/draft, don't match youtube
  if (entryType === 'youtube' && pdf.type !== 'youtube') return false;
  if ((entryType === 'audio' || entryType === 'draft') && pdf.type !== 'audio') return false;

  if (!isNaN(pageNum) && pageNum > 0 && pdf.page === pageNum) return true;
  if (entryHeadingNorm && norm(pdf.topic) === entryHeadingNorm) return true;
  return false;
}

export function buildPdfSyncPlan(existingEntries: QREntry[]) {
  const idsToVerify: string[] = [];
  const rowsToInsert: Partial<QREntry>[] = [];

  for (const pdf of PDF_TICK_LIST) {
    const existing = existingEntries.find((e) => isSameItem(e, pdf));

    if (existing) {
      if (pdf.ticked && !existing.verified) {
        idsToVerify.push(existing.id);
      }
    } else {
      // Pre-fill missing entry: audio items go to 'draft' until MP3 is attached, video goes to 'youtube'
      rowsToInsert.push({
        heading: pdf.topic,
        page_no: String(pdf.page),
        content_type: pdf.type === 'youtube' ? 'youtube' : 'draft',
        updated: false,
        verified: pdf.ticked,
        has_error: false,
      });
    }
  }

  return { idsToVerify, rowsToInsert };
}