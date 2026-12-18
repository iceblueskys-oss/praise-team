'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
Plus,
Trash2,
Edit3,
Calendar,
FolderPlus,
X,
Music,
ChevronLeft,
ChevronRight,
PenTool,
Layers,
FileText,
Sun,
Moon,
MessageSquare,
SkipBack,
SkipForward,
GripVertical,
Check,
Users,
Mic,
Globe,
Search,
Lock,
Unlock,
KeyRound,
Library,
ArrowDownToLine,
RefreshCw,
Tag,
Copy,
BookOpen,
SlidersHorizontal,
Home as HomeIcon,
Bell,
CheckCircle2,
XCircle,
HelpCircle,
RotateCcw,
ArrowRight,
ClipboardPaste,
Image as ImageIcon,
History,
ChevronDown,
ChevronUp,
AlertCircle,
AlertTriangle,
Settings,
Palette,
ExternalLink,
Wand2,
Youtube,
Minimize2,
Maximize2,
FileSpreadsheet,
} from 'lucide-react';
import { db } from '@/lib/firebase';
import {
collection,
doc,
setDoc,
deleteDoc,
onSnapshot,
query,
  where,
orderBy,
writeBatch,
getDoc,
  getDocs,
} from 'firebase/firestore';

interface CustomTag {
name: string;
color: string;
}

interface SongItem {
id: string;
contiId: string;
headerTag?: string;
title: string;
key?: string | null;
bpm?: number | null;
comment?: string;
lyrics?: string;
youtubeUrl?: string;
sheetUrls: string[];
order: number;
}

interface LibrarySong {
id: string;
title: string;
key?: string | null;
bpm?: number | null;
comment?: string;
lyrics?: string;
youtubeUrl?: string;
sheetUrls: string[];
updatedAt: number;
}

interface Conti {
id: string;
title: string;
date: string;
assignedSingers?: string[];
customNote?: string;
notice?: string;
attendance?: Record<string, 'yes' | 'no' | 'maybe'>;
}

const TAG_COLOR_THEMES: Record<string, { light: { bg: string; text: string; border: string }; dark: { bg: string; text: string; border: string }; label: string }> = {
amber: {
light: { bg: 'bg-[#F4ECE1]', text: 'text-[#8C6D3E]', border: 'border-[#DEC8A2]' },
dark: { bg: 'bg-[#42331E]/50', text: 'text-[#E5C492]', border: 'border-[#7A5E33]/50' },
label: '샴페인 골드',
},
blue: {
light: { bg: 'bg-[#EBF1F5]', text: 'text-[#416279]', border: 'border-[#CBDCE6]' },
dark: { bg: 'bg-[#1D2F3B]/50', text: 'text-[#96B8CE]', border: 'border-[#325268]/50' },
label: '웨이브 블루',
},
purple: {
light: { bg: 'bg-[#F2EDF6]', text: 'text-[#6F5B8B]', border: 'border-[#DDD2E8]' },
dark: { bg: 'bg-[#322345]/50', text: 'text-[#C5B3DC]', border: 'border-[#584175]/50' },
label: '소프트 라벤더',
},
emerald: {
light: { bg: 'bg-[#ECF3ED]', text: 'text-[#446F54]', border: 'border-[#C8DFCD]' },
dark: { bg: 'bg-[#1C3626]/50', text: 'text-[#9ACDB0]', border: 'border-[#2F573C]/50' },
label: '세이지 그린',
},
rose: {
light: { bg: 'bg-[#F8EAE8]', text: 'text-[#9E4E4E]', border: 'border-[#ECCBC9]' },
dark: { bg: 'bg-[#471E1E]/50', text: 'text-[#E5A1A1]', border: 'border-[#783636]/50' },
label: '더스티 로즈',
},
indigo: {
light: { bg: 'bg-[#EAEBED]', text: 'text-[#545C6D]', border: 'border-[#CAD0DC]' },
dark: { bg: 'bg-[#212633]/50', text: 'text-[#A6B2C8]', border: 'border-[#3B455C]/50' },
label: '어쿠스틱 슬레이트',
},
};

// 🌟 태그 알약을 그라데이션 배지로 보여줄 때 쓰는 색상 쌍 (from → to). TAG_COLOR_THEMES의 색상 키와 1:1로 대응.
const TAG_CHIP_GRADIENTS: Record<string, [string, string]> = {
amber: ['#D9BE8C', '#B89C70'],
blue: ['#6FA0C0', '#3E6C86'],
purple: ['#9A86BE', '#6F5B8B'],
emerald: ['#6FA98A', '#446F54'],
rose: ['#D98F8F', '#9E4E4E'],
indigo: ['#7C86A0', '#545C6D'],
};

const DEFAULT_CUSTOM_TAGS: CustomTag[] = [
{ name: '입례', color: 'blue' },
{ name: '송영', color: 'indigo' },
{ name: '경배와찬양', color: 'amber' },
{ name: '기도송', color: 'purple' },
{ name: '헌금', color: 'emerald' },
{ name: '파송', color: 'rose' },
{ name: '특송', color: 'amber' },
{ name: '회중찬양', color: 'blue' },
{ name: '결단곡', color: 'rose' },
];

function getUpcomingSunday(): Date {
const today = new Date();
const dayOfWeek = today.getDay();
const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
const sunday = new Date(today);
sunday.setDate(today.getDate() + daysUntilSunday);
return sunday;
}

function formatDateToStr(d: Date): string {
const year = d.getFullYear();
const month = String(d.getMonth() + 1).padStart(2, '0');
const date = String(d.getDate()).padStart(2, '0');
return `${year}-${month}-${date}`;
}

function formatDateToTitle(d: Date, typeSuffix = '950'): string {
const year = d.getFullYear();
const month = String(d.getMonth() + 1).padStart(2, '0');
const date = String(d.getDate()).padStart(2, '0');
return `${year}.${month}.${date} ${typeSuffix}`;
}

// 🌟 콘티 목록 카드에는 날짜 배지(c.date, 예: "2026-09-20")와 제목(c.title)이 나란히 표시되는데,
// 새 콘티를 만들 때 제목 기본값이 formatDateToTitle()로 "2026.09.20 950"처럼 날짜를 포함해서 채워지다 보니
// 같은 날짜가 배지와 제목에 두 번 보이는 문제가 있었음. 제목이 배지와 같은 날짜로 시작하는 경우에만
// 그 날짜 부분을 잘라내고 나머지(예배 구분 등 의미 있는 부분)만 보여준다. 사용자가 제목을 완전히
// 다르게 바꾼 경우(날짜로 시작하지 않음)는 원본 그대로 보여줘서 정보 손실이 없도록 함.
function getContiDisplayTitle(conti: { date?: string; title: string }): string {
const title = (conti.title || '').trim();
const date = conti.date || '';
const parts = date.split('-');
if (parts.length !== 3) return title;
const [y, m, d] = parts;
const mNum = Number(m);
const dNum = Number(d);
if (!y || Number.isNaN(mNum) || Number.isNaN(dNum)) return title;

const candidatePrefixes = [
`${y}.${m}.${d}`, // 기본 생성 포맷: 2026.09.20
`${y}.${mNum}.${dNum}`, // 앞자리 0 없이 입력한 경우: 2026.9.20
date, // 배지와 동일한 대시 포맷: 2026-09-20
];

for (const prefix of candidatePrefixes) {
if (title.startsWith(prefix)) {
const rest = title.slice(prefix.length).replace(/^[\s.\-:·]+/, '').trim();
return rest || title;
}
}
return title;
}

function formatImageUrl(url: string): string {
const trimmed = url ? url.trim() : '';
if (!trimmed) return '';
if (trimmed.includes('drive.google.com')) {
const match = trimmed.match(/\/d\/([a-zA-Z0-9_-]+)/) || trimmed.match(/id=([a-zA-Z0-9_-]+)/);
if (match && match[1]) {
return `https://lh3.googleusercontent.com/d/${match[1]}`;
}
}
return trimmed;
}

function extractYouTubeVideoId(url?: string): string | null {
if (!url) return null;
const trimmed = url.trim();
const match =
trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/) ||
trimmed.match(/youtube\.com\/shorts\/([\w-]{11})/);
return match ? match[1] : null;
}

function getSafeDocId(title: string, key?: string | null): string {
const cleanTitle = (title || 'untitled').trim();
const cleanKey = (key || 'NOKEY').trim();
const rawId = `lib_${cleanTitle}_${cleanKey}`;
return rawId.replace(/[\/\s#?\[\]]/g, '_');
}

// 띄어쓰기/대소문자 차이를 무시하고 비교하기 위한 정규화
function normalizeTitleForCompare(title: string): string {
return (title || '').replace(/\s+/g, '').trim().toLowerCase();
}

// 두 문자열 사이의 편집 거리(오타 허용 수준 판단용)
function levenshteinDistance(a: string, b: string): number {
const m = a.length;
const n = b.length;
if (m === 0) return n;
if (n === 0) return m;
let prevRow = Array.from({ length: n + 1 }, (_, j) => j);
for (let i = 1; i <= m; i++) {
const currRow = [i];
for (let j = 1; j <= n; j++) {
const cost = a[i - 1] === b[j - 1] ? 0 : 1;
currRow[j] = Math.min(currRow[j - 1] + 1, prevRow[j] + 1, prevRow[j - 1] + cost);
}
prevRow = currRow;
}
return prevRow[n];
}

// 찬양 보관소에 이미 등록된 곡 중 띄어쓰기/오타 수준으로만 다른 동일 곡을 찾는다.
// 찾으면 그 곡의 문서 id를 반환해 같은 문서에 병합하고, 없으면 null을 반환해 새 문서를 만들게 한다.
function findDuplicateLibrarySongId(
title: string,
key: string | null | undefined,
existing: { id: string; title?: string | null; key?: string | null }[]
): string | null {
const cleanTitle = (title || '').trim();
if (!cleanTitle) return null;
const normNew = normalizeTitleForCompare(cleanTitle);
if (!normNew) return null;
const cleanKey = (key || '').trim().toLowerCase();

let bestMatch: { id: string; distance: number } | null = null;

for (const song of existing) {
const normExisting = normalizeTitleForCompare(song.title || '');
if (!normExisting) continue;

// 띄어쓰기/대소문자 차이만 있는 완전 동일 제목이면 바로 중복으로 판단
if (normExisting === normNew) {
return song.id;
}

// 오타 수준의 유사도는 같은 키에서만 인정한다 (다른 키는 편곡이 다른 별개 항목일 수 있음)
const existingKey = (song.key || '').trim().toLowerCase();
if (existingKey !== cleanKey) continue;

const maxLen = Math.max(normNew.length, normExisting.length);
if (maxLen === 0) continue;
const threshold = maxLen <= 6 ? 1 : maxLen <= 12 ? 2 : 3;
const distance = levenshteinDistance(normNew, normExisting);
if (distance <= threshold && (!bestMatch || distance < bestMatch.distance)) {
bestMatch = { id: song.id, distance };
}
}

return bestMatch ? bestMatch.id : null;
}

function formatAndFixLyrics(input: string): string {
if (!input) return '';
let text = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

const lines = text.split('\n').filter((l) => l.trim().length > 0);
if (lines.length >= 3) {
return text.trim();
}

text = text
.replace(/\s*(\([0-9]+\)|\[[0-9]+\]|[0-9]\.|\bV[1-4]\b|\bChorus\b|\[후렴\]|\[Bridge\]|후렴:)\s*/gi, '\n\n$1 ')
.replace(/([,.~!?])\s+/g, '$1\n')
.replace(/(하네|있네|리라|도다|니다|소서|노라|옵소서|주시네|채우네|임하네|찬양해|예배해|사랑해|영원히|예수님|하나님|성령님|할렐루야|아멘)\s+/g, '$1\n')
.replace(/\n{3,}/g, '\n\n')
.trim();

return text;
}

export default function Home() {
const [mounted, setMounted] = useState(false);
const [theme, setTheme] = useState<'dark' | 'light'>('light');
const [contis, setContis] = useState<Conti[]>([]);
  const [allSongs, setAllSongs] = useState<SongItem[]>([]);
const [librarySongs, setLibrarySongs] = useState<LibrarySong[]>([]);
const [selectedContiId, setSelectedContiId] = useState<string>('');
const [isReordering, setIsReordering] = useState(false);

const [viewLevel, setViewLevel] = useState<'home' | 'detail'>('home');
// 🌟 아이패드(가로 700px 이상): 왼쪽 콘티 목록 + 오른쪽 상세를 나란히 보여주는 분할 화면
const [isWide, setIsWide] = useState(false);
useEffect(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  const mq = window.matchMedia('(min-width: 700px)');
  const update = () => setIsWide(mq.matches);
  update();
  if (mq.addEventListener) mq.addEventListener('change', update);
  else mq.addListener(update);
  return () => {
    if (mq.removeEventListener) mq.removeEventListener('change', update);
    else mq.removeListener(update);
  };
}, []);
const [activeTab, setActiveTab] = useState<'conti' | 'library'>('conti');
const [showPastContis, setShowPastContis] = useState(false);

const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
const [isNoticeModalOpen, setIsNoticeModalOpen] = useState(false);
const [noticeInput, setNoticeInput] = useState('');
const [isNoticeExpanded, setIsNoticeExpanded] = useState(false);
const [isAttendanceModalOpen, setIsAttendanceModalOpen] = useState(false);
const [myAttendanceName, setMyAttendanceName] = useState('');
const [myAttendanceStatus, setMyAttendanceStatus] = useState<'yes' | 'no' | 'maybe'>('yes');

const [expandedLyricsSongId, setExpandedLyricsSongId] = useState<string | null>(null);
const [lyricsFontSize, setLyricsFontSize] = useState<'sm' | 'base' | 'lg'>('base');

const [isAdmin, setIsAdmin] = useState(false);
const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
const [authPasswordInput, setAuthPasswordInput] = useState('');
const [isChangePwModalOpen, setIsChangePwModalOpen] = useState(false);
const [newPwInput, setNewPwInput] = useState('');

const [librarySearchTerm, setLibrarySearchTerm] = useState('');
const [isSyncingLib, setIsSyncingLib] = useState(false);
  const [isLibraryLoaded, setIsLibraryLoaded] = useState(false);
const [previewLibSong, setPreviewLibSong] = useState<LibrarySong | null>(null);

const [isNewContiModalOpen, setIsNewContiModalOpen] = useState(false);
const [calendarSelectedDate, setCalendarSelectedDate] = useState<string>('');
const [contiTitleInput, setContiTitleInput] = useState<string>('');
const [currentCalMonth, setCurrentCalMonth] = useState<Date>(new Date());

const [masterSingers, setMasterSingers] = useState<string[]>([]);
const [newSingerName, setNewSingerName] = useState('');
const [isSingerModalOpen, setIsSingerModalOpen] = useState(false);
const [selectedSingers, setSelectedSingers] = useState<string[]>([]);
const [noteInput, setNoteInput] = useState('');

const [masterTags, setMasterTags] = useState<CustomTag[]>(DEFAULT_CUSTOM_TAGS);
const [newTagName, setNewTagName] = useState('');
const [newTagColor, setNewTagColor] = useState<string>('amber');
const [isTagModalOpen, setIsTagModalOpen] = useState(false);

const [searchModalTitle, setSearchModalTitle] = useState<string | null>(null);
    // 🌟 [검색 모아보기] 콘티 안의 모든 곡을 한 화면에 모아놓고, 곡마다 "가사 검색"/"악보 검색" 링크를
    // 바로 클릭할 수 있게 해서, 곡마다 모달을 열고 닫는 과정 없이 빠르게 여러 탭을 열어 복사해올 수 있게 한다.
    const [isBatchSearchModalOpen, setIsBatchSearchModalOpen] = useState(false);

const [isBatchImportModalOpen, setIsBatchImportModalOpen] = useState(false);
const [batchImportInput, setBatchImportInput] = useState('');

  // 🌟 [일괄등록 대상 자동 선택] 노트 첫머리의 "2026.10.11 9:50예배" 같은 날짜 줄을 읽어
  // 같은 날짜의 콘티를 등록 대상으로 자동 선택한다. 날짜 줄 자체는 곡으로 잘못 등록되지 않도록 본문에서 뺀다.
  const [batchImportDate, setBatchImportDate] = useState<string>('');
  const [batchImportTimeDigits, setBatchImportTimeDigits] = useState<string>('');

  const applyImportText = (raw: string) => {
    const lines = raw.replace(/\r\n/g, '\n').split('\n');
    let foundDate = '';
    let timeDigits = '';
    for (let i = 0; i < Math.min(lines.length, 5); i++) {
      const m = lines[i].match(/(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})/);
      if (m) {
        foundDate = `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
        const t = lines[i].slice((m.index || 0) + m[0].length).match(/(\d{1,2})\s*[:시]\s*(\d{2})/);
        if (t) timeDigits = `${Number(t[1])}${t[2]}`;
        // 날짜만 있는 제목 줄이면 제거 (곡명이 같은 줄에 붙어 있는 경우는 그대로 둔다)
        const rest = lines[i].replace(m[0], '').replace(/\d{1,2}\s*[:시]\s*\d{2}\s*분?/, '').replace(/[일\s]|예배|주일|오전|오후|\d/g, '');
        // 🌟 단축어가 첫 줄에 붙이는 노트 제목(예: "2026.10.18 9:50예배 벤쿠버시온합창단")은 곡이 아니므로
        // 날짜 뒤에 다른 말이 붙어 있어도 첫 줄이거나 '예배'가 들어 있으면 뺀다.
        if (!rest || i === 0 || /예배/.test(lines[i])) lines.splice(i, 1);
        break;
      }
    }
    setBatchImportDate(foundDate);
    setBatchImportTimeDigits(timeDigits);
    setBatchImportInput(lines.join('\n').replace(/^\s*\n+/, ''));
  };

  useEffect(() => {
    if (!batchImportDate || contis.length === 0) return;
    const sameDay = contis.filter((c) => c.date === batchImportDate);
    if (sameDay.length === 0) return;
    const best =
      (batchImportTimeDigits && sameDay.find((c) => (c.title || '').replace(/\D/g, '').endsWith(batchImportTimeDigits))) ||
      sameDay[0];
    setSelectedContiId(best.id);
  }, [batchImportDate, batchImportTimeDigits, contis]);

  const handleCreateContiForImportDate = async () => {
    if (!batchImportDate) return;
    const [y, m, d] = batchImportDate.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const newId = `c_${Date.now()}`;
    try {
      await setDoc(doc(db, 'contis_v2', newId), {
        id: newId,
        title: formatDateToTitle(dateObj, batchImportTimeDigits || '950'),
        date: batchImportDate,
        assignedSingers: [],
        customNote: '',
        notice: '',
        attendance: {},
      });
      setSelectedContiId(newId);
    } catch (e) {
      alert('콘티 생성 중 오류가 발생했습니다.');
    }
  };

  // 🌟 [아이폰 일괄등록] iOS 단축어/공유시트에서 #import=<텍스트> 로 열면 일괄등록 창에 자동으로 채운다.
  // 해시(#)는 서버로 전송되지 않으므로 콘티 내용이 외부 로그에 남지 않는다.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash || '';
    if (!hash.startsWith('#import=')) return;
    try {
      const text = decodeURIComponent(hash.slice('#import='.length).replace(/\+/g, ' '));
      if (text.trim()) {
        applyImportText(text);
        setIsBatchImportModalOpen(true);
      }
    } catch (e) {
      console.error('import hash decode failed', e);
    }
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  // 🌟 [아이폰 일괄등록] 입력창을 길게 누르지 않고 버튼 한 번으로 클립보드 내용 붙여넣기
  const handlePasteBatchFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (!text || !text.trim()) {
        alert('클립보드가 비어 있습니다. 에버노트에서 먼저 복사해 주세요.');
        return;
      }
      applyImportText(text);
    } catch (e) {
      alert('클립보드 접근이 거부되었습니다. 입력창을 길게 눌러 직접 붙여넣어 주세요.');
    }
  };

      // 🌟 [검색 모아보기] 악보 검색 결과를 새 탭 없이 바로 볼 수 있도록, 지금 이미지 미리보기가 펼쳐진
      // 곡의 id를 저장한다 (구글 이미지 검색을 igu=1 파라미터로 iframe에 그대로 임베드).
      const [expandedSheetPreviewId, setExpandedSheetPreviewId] = useState<string | null>(null);
  const [editOpenedFromBatchSearch, setEditOpenedFromBatchSearch] = useState(false);
const [activePipVideoId, setActivePipVideoId] = useState<string | null>(null);
const [activePipTitle, setActivePipTitle] = useState<string>('');
const [isPipMinimized, setIsPipMinimized] = useState(false);
const [pipPosition, setPipPosition] = useState<{ x: number; y: number }>({ x: 20, y: 80 });
const isDraggingPip = useRef(false);
const pipDragStart = useRef<{ mouseX: number; mouseY: number; startX: number; startY: number }>({ mouseX: 0, mouseY: 0, startX: 0, startY: 0 });

const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
const [dropTargetIdx, setDropTargetIdx] = useState<number | null>(null);
const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);
const [dragCardWidth, setDragCardWidth] = useState<number>(0);

const [isModalOpen, setIsModalOpen] = useState(false);
const [editingSongId, setEditingSongId] = useState<string | null>(null);
const [modalHeaderTag, setModalHeaderTag] = useState('');
const [modalTitle, setModalTitle] = useState('');
const [modalKey, setModalKey] = useState('');
const [modalBpm, setModalBpm] = useState('');
const [modalComment, setModalComment] = useState('');
const [modalLyrics, setModalLyrics] = useState('');
const [modalYoutubeUrl, setModalYoutubeUrl] = useState('');
const [isModalLibraryOpen, setIsModalLibraryOpen] = useState(false);
const [modalSheetUrls, setModalSheetUrls] = useState<string[]>([]);
const [modalLibrarySearch, setModalLibrarySearch] = useState('');
const [isProcessing, setIsProcessing] = useState(false);

const [viewingSongId, setViewingSongId] = useState<string | null>(null);
const [viewMode, setViewMode] = useState<'sheet' | 'lyrics'>('sheet');
const [currentPageIndex, setCurrentPageIndex] = useState(0);
const [scale, setScale] = useState(1.0);
const [position, setPosition] = useState({ x: 0, y: 0 });
const [isDrawingMode, setIsDrawingMode] = useState(false);
const [currentTool, setCurrentTool] = useState<'pen' | 'highlighter' | 'breath' | 'eraser'>('pen');
const [penColor, setPenColor] = useState('#B89C70');
const [showViewerControls, setShowViewerControls] = useState(true);
const [sheetImgError, setSheetImgError] = useState(false);

const canvasRef = useRef<HTMLCanvasElement>(null);
const imageRef = useRef<HTMLImageElement>(null);
const containerRef = useRef<HTMLDivElement>(null);
const isDrawing = useRef(false);
const history = useRef<ImageData[]>([]);
const isLocalDrawing = useRef(false);

const touchStartPos = useRef<{ x: number; y: number; time: number } | null>(null);
const isPanning = useRef(false);
const startPanPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
const initialPinchDist = useRef<number | null>(null);
const initialScaleOnPinch = useRef<number>(1.0);
const scaleRef = useRef<number>(1.0);
scaleRef.current = scale;
const sheetBoxRef = useRef<HTMLDivElement>(null);
const posRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
const gestureActive = useRef(false);
if (!gestureActive.current) posRef.current = position;

// 확대된 악보가 화면 밖으로 너무 멀리 밀려나지 않도록 이동 범위를 실제 크기에서 계산합니다.
const clampPos = (x: number, y: number, s: number) => {
const el = sheetBoxRef.current;
if (!el) return { x, y };
const maxX = Math.max(0, (el.offsetWidth * s - window.innerWidth) / 2) + 60;
const maxY = Math.max(0, (el.offsetHeight * s - window.innerHeight) / 2) + 80;
return { x: Math.max(-maxX, Math.min(maxX, x)), y: Math.max(-maxY, Math.min(maxY, y)) };
};
const paintSheet = (x: number, y: number, sc: number) => {
const el = sheetBoxRef.current;
if (el) el.style.transform = `translate3d(${x}px, ${y}px, 0px) scale(${sc})`;
};
const lastTapTime = useRef<number>(0);

  // 🌟 [추가된 기능 4]: 악보 뷰어 실행 시 화면 꺼짐 방지 (Wake Lock API)
useEffect(() => {
let wakeLock: any = null;
async function requestWakeLock() {
if (viewingSongId && 'wakeLock' in navigator) {
try {
wakeLock = await (navigator as any).wakeLock.request('screen');
} catch (err) {
console.warn('Wake Lock 에러:', err);
}
}
}
requestWakeLock();

return () => {
if (wakeLock) {
wakeLock.release().catch(() => {});
}
};
}, [viewingSongId]);

const toggleTheme = useCallback(() => {
setTheme((prev) => {
const next = prev === 'dark' ? 'light' : 'dark';
try {
localStorage.setItem('praise_app_theme', next);
} catch (e) {}
return next;
});
}, []);

useEffect(() => {
if (typeof window !== 'undefined') {
const root = document.documentElement;
if (theme === 'dark') {
root.classList.add('dark');
} else {
root.classList.remove('dark');
}
}
}, [theme]);

useEffect(() => {
setScale(1.0);
setPosition({ x: 0, y: 0 });
setSheetImgError(false);
}, [viewingSongId, currentPageIndex]);

useEffect(() => {
const container = containerRef.current;
if (!container || !viewingSongId || viewMode === 'lyrics') return;

let startDist = 0;
let startScale = 1.0;
let lastTap = 0;
let rafId = 0;
let pinching = false;
// 핀치 시작 시점의 기준값: 레이아웃 중심(L), 시작 위치(p0), 손가락 가운데 아래에 있던 악보 지점(u)
let L = { x: 0, y: 0 };
let uPt = { x: 0, y: 0 };
let cur = { x: 0, y: 0, s: 1.0 };

const onGestureStart = (e: any) => e.preventDefault();
const onGestureChange = (e: any) => e.preventDefault();

const onTouchStartNative = (e: TouchEvent) => {
if (isDrawingMode) return;

if (e.touches.length === 2) {
e.preventDefault();
const el = sheetBoxRef.current;
if (!el) return;
const t1 = e.touches[0];
const t2 = e.touches[1];
startDist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
startScale = scaleRef.current;
const p0 = posRef.current;
const rect = el.getBoundingClientRect();
// 확대/축소는 요소 중심 기준이라, 변환을 뺀 레이아웃 중심을 구합니다.
L = { x: rect.left + rect.width / 2 - p0.x, y: rect.top + rect.height / 2 - p0.y };
const mx = (t1.clientX + t2.clientX) / 2;
const my = (t1.clientY + t2.clientY) / 2;
// 두 손가락 가운데 아래에 있는 악보 위의 점(확대 전 기준 좌표)
uPt = { x: (mx - L.x - p0.x) / startScale, y: (my - L.y - p0.y) / startScale };
cur = { x: p0.x, y: p0.y, s: startScale };
pinching = true;
gestureActive.current = true;
return;
}

if (e.touches.length === 1) {
const now = Date.now();
if (now - lastTap < 300) {
e.preventDefault();
setScale((prev) => (prev > 1.05 ? 1.0 : 1.8));
setPosition({ x: 0, y: 0 });
lastTap = 0;
return;
}
lastTap = now;
}
};

const onTouchMoveNative = (e: TouchEvent) => {
if (isDrawingMode) return;

if (e.touches.length === 2 && startDist > 0 && pinching) {
e.preventDefault();
const t1 = e.touches[0];
const t2 = e.touches[1];
const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
const nextScale = Math.max(0.8, Math.min(3.0, startScale * (dist / startDist)));
const mx = (t1.clientX + t2.clientX) / 2;
const my = (t1.clientY + t2.clientY) / 2;
// 손가락 가운데 아래의 악보 지점이 계속 같은 자리에 있도록 위치를 계산합니다.
const pos = clampPos(mx - L.x - nextScale * uPt.x, my - L.y - nextScale * uPt.y, nextScale);
cur = { x: pos.x, y: pos.y, s: nextScale };
// 핀치 중에는 React 상태를 쓰지 않고, 프레임당 한 번 화면 변환만 직접 바꿉니다. (손을 뗄 때 한 번만 상태에 반영)
if (!rafId) {
rafId = requestAnimationFrame(() => {
rafId = 0;
paintSheet(cur.x, cur.y, cur.s);
});
}
}
};

const onTouchEndNative = (e: TouchEvent) => {
if (e.touches.length < 2) {
startDist = 0;
if (pinching) {
pinching = false;
if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
const fin = cur.s <= 1.0 ? { x: 0, y: 0 } : { x: cur.x, y: cur.y };
posRef.current = fin;
gestureActive.current = false;
paintSheet(fin.x, fin.y, cur.s);
setScale(cur.s);
setPosition(fin);
}
}
};

container.addEventListener('touchstart', onTouchStartNative, { passive: false });
container.addEventListener('touchmove', onTouchMoveNative, { passive: false });
container.addEventListener('touchend', onTouchEndNative);
container.addEventListener('gesturestart', onGestureStart, { passive: false });
container.addEventListener('gesturechange', onGestureChange, { passive: false });

return () => {
gestureActive.current = false;
if (rafId) cancelAnimationFrame(rafId);
container.removeEventListener('touchstart', onTouchStartNative);
container.removeEventListener('touchmove', onTouchMoveNative);
container.removeEventListener('touchend', onTouchEndNative);
container.removeEventListener('gesturestart', onGestureStart);
container.removeEventListener('gesturechange', onGestureChange);
};
}, [viewingSongId, viewMode, isDrawingMode]);

const handleToggleLyricsExpand = (songId: string) => {
setExpandedLyricsSongId((prev) => (prev === songId ? null : songId));
};

const handleOpenSearchGuide = (titleToSearch?: string) => {
const q = (titleToSearch || modalTitle || viewingSong?.title || '').trim();
if (!q) {
alert('곡 제목을 먼저 입력해주세요.');
return;
}
setSearchModalTitle(q);
};

const handleOpenPipPlayer = (youtubeUrl?: string, songTitle?: string) => {
const videoId = extractYouTubeVideoId(youtubeUrl);
if (!videoId) {
alert('등록된 올바른 유튜브 영상 링크가 없습니다. 곡 수정에서 링크를 등록해주세요.');
return;
}
setActivePipVideoId(videoId);
setActivePipTitle(songTitle || '찬양 영상');
setIsPipMinimized(false);
};

const handleStartPipDrag = (clientX: number, clientY: number) => {
isDraggingPip.current = true;
pipDragStart.current = {
mouseX: clientX,
mouseY: clientY,
startX: pipPosition.x,
startY: pipPosition.y,
};
};

useEffect(() => {
const onMouseMove = (e: MouseEvent) => {
if (!isDraggingPip.current) return;
const dx = e.clientX - pipDragStart.current.mouseX;
const dy = e.clientY - pipDragStart.current.mouseY;
setPipPosition({
x: Math.max(10, Math.min(window.innerWidth - 260, pipDragStart.current.startX + dx)),
y: Math.max(10, Math.min(window.innerHeight - 180, pipDragStart.current.startY + dy)),
});
};
const onTouchMove = (e: TouchEvent) => {
if (!isDraggingPip.current || e.touches.length !== 1) return;
const t = e.touches[0];
const dx = t.clientX - pipDragStart.current.mouseX;
const dy = t.clientY - pipDragStart.current.mouseY;
setPipPosition({
x: Math.max(10, Math.min(window.innerWidth - 260, pipDragStart.current.startX + dx)),
y: Math.max(10, Math.min(window.innerHeight - 180, pipDragStart.current.startY + dy)),
});
};
const onEnd = () => {
isDraggingPip.current = false;
};

window.addEventListener('mousemove', onMouseMove);
window.addEventListener('mouseup', onEnd);
window.addEventListener('touchmove', onTouchMove, { passive: false });
window.addEventListener('touchend', onEnd);

return () => {
window.removeEventListener('mousemove', onMouseMove);
window.removeEventListener('mouseup', onEnd);
window.removeEventListener('touchmove', onTouchMove);
window.removeEventListener('touchend', onEnd);
};
}, []);

const handlePasteLyricsDirect = async (targetSongId?: string) => {
let rawText = '';
try {
if (navigator.clipboard && navigator.clipboard.readText) {
rawText = await navigator.clipboard.readText();
}
} catch (e) {
console.warn('클립보드 접근 제한');
}

if (!rawText || !rawText.trim()) {
const promptText = window.prompt('복사하신 찬양 가사를 여기에 붙여넣어 주세요:');
if (promptText) rawText = promptText;
}

if (!rawText || !rawText.trim()) {
alert('붙여넣을 가사가 없습니다.');
return;
}

const fixedText = formatAndFixLyrics(rawText);

if (targetSongId) {
try {
await setDoc(doc(db, 'songs_v2', targetSongId), { lyrics: fixedText }, { merge: true });
        const targetSong = currentSongs.find((s) => s.id === targetSongId);
if (targetSong) {
const libDocId = getSafeDocId(targetSong.title, targetSong.key);
await setDoc(doc(db, 'song_library', libDocId), { lyrics: fixedText, updatedAt: Date.now() }, { merge: true });
}
alert('가사가 깔끔하게 줄바꿈되어 등록되었습니다!');
} catch (err) {
alert('가사 저장 오류');
}
} else {
setModalLyrics(fixedText);
alert('가사가 입력창에 줄바꿈되어 들어갔습니다!');
}
};

const handleCopyLyrics = (textToCopy: string) => {
if (!textToCopy) {
alert('복사할 가사가 없습니다.');
return;
}
navigator.clipboard.writeText(textToCopy);
alert('가사가 복사되었습니다.');
};

  // 구글 이미지 검색 등에서 "이미지 복사"로 캡처한 실제 이미지도, 이미지 주소(URL) 텍스트도
  // 한 번의 클릭으로 처리 — 이미지가 있으면 이미지를, 없으면 URL 텍스트를, 둘 다 없으면 직접 입력을 시도
const handlePasteClipboardUrl = async () => {
try {
if (navigator.clipboard && (navigator.clipboard as any).read) {
const clipboardItems = await (navigator.clipboard as any).read();
for (const item of clipboardItems) {
const imageType = item.types.find((t: string) => t.startsWith('image/'));
if (imageType) {
const blob = await item.getType(imageType);
const file = new File([blob], 'clipboard-image.png', { type: imageType });
await processAndAddSheetFiles([file]);
alert('클립보드의 이미지가 악보로 첨부되었습니다!');
return;
}
}
}
} catch (e) {
      // 이미지 클립보드 접근이 막혀 있으면 아래 URL 텍스트 방식으로 폴백
}

try {
const text = await navigator.clipboard.readText();
if (text && text.startsWith('http')) {
const formatted = formatImageUrl(text.trim());
setModalSheetUrls((prev) => [...prev, formatted]);
alert('악보 주소가 등록되었습니다!');
return;
}
} catch (e) {
      // 무시하고 아래 직접 입력으로 폴백
}

const directUrl = prompt('악보 이미지 주소(URL)를 붙여넣어 주세요:');
if (directUrl && directUrl.trim()) {
const formatted = formatImageUrl(directUrl.trim());
setModalSheetUrls((prev) => [...prev, formatted]);
} else {
alert('클립보드에 이미지나 올바른 주소(http로 시작)가 없습니다.');
}
};

  const loadLibrarySongs = useCallback(async () => {
    try {
      const qLib = query(collection(db, 'song_library'), orderBy('updatedAt', 'desc'));
      const snapshot = await getDocs(qLib);
      const libList: LibrarySong[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        let sheets: string[] = [];
        if (Array.isArray(data?.sheetUrls)) {
          sheets = data.sheetUrls.map(formatImageUrl).filter(Boolean);
        } else if (data?.sheetUrl && typeof data.sheetUrl === 'string') {
          sheets = [formatImageUrl(data.sheetUrl.trim())].filter(Boolean);
        }
        libList.push({
          id: d.id,
          title: data?.title || '',
          key: data?.key || null,
          bpm: data?.bpm || null,
          comment: data?.comment || '',
          lyrics: data?.lyrics || '',
          youtubeUrl: data?.youtubeUrl || '',
          sheetUrls: sheets,
          updatedAt: data?.updatedAt || Date.now(),
        });
      });
      setLibrarySongs(libList);
      setIsLibraryLoaded(true);
      return libList;
    } catch (e) {
      console.error('보관소 불러오기 실패:', e);
      return [];
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'library' && !isLibraryLoaded) {
      loadLibrarySongs();
    }
  }, [activeTab, isLibraryLoaded, loadLibrarySongs]);

  const syncAllSongsToLibrary = async (showSuccessAlert = true) => {
    // 🌟 이름과 달리 예전에는 "현재 보고 있는 콘티 한 개"만 동기화했던 버그가 있었음.
    // 찬양 보관소 화면에서 누르는 동기화는 당연히 전체 콘티의 곡을 대상으로 해야 하므로 allSongs(전체) 기준으로 동작하도록 수정.
    if (allSongs.length === 0) {
      if (showSuccessAlert) alert('동기화할 콘티 곡이 없습니다.');
      return;
    }
    setIsSyncingLib(true);
    try {
      const activeLib = isLibraryLoaded ? librarySongs : await loadLibrarySongs();
      const workingLib: LibrarySong[] = [...activeLib];
      const BATCH_LIMIT = 400; // Firestore 배치 1건당 최대 500 작업 제한을 넉넉히 피하기 위한 여유값
      let batch = writeBatch(db);
      let opCount = 0;
      const commitPromises: Promise<void>[] = [];

      for (const song of allSongs) {
        const cleanTitle = (song.title || '').trim();
        if (!cleanTitle) continue;

        const dupId = findDuplicateLibrarySongId(cleanTitle, song.key, workingLib);
        const libDocId = dupId || getSafeDocId(cleanTitle, song.key);
        const existingEntry = dupId ? workingLib.find((l) => l.id === dupId) : undefined;

        // 🌟 콘티 쪽 악보가 비어있다고 해서 보관소에 이미 등록돼 있던 악보(이미지든 링크든)를 지우지 않도록,
        // 콘티 곡에 악보가 있을 때만 그 값으로 덮어쓰고 없으면 보관소에 있던 값을 그대로 유지한다.
        const incomingSheets = song.sheetUrls || [];
        const finalSheets = incomingSheets.length > 0 ? incomingSheets : existingEntry?.sheetUrls || [];

        const libRef = doc(db, 'song_library', libDocId);
        const mergedEntry: LibrarySong = {
          id: libDocId,
          title: cleanTitle,
          key: song.key || existingEntry?.key || null,
          bpm: song.bpm || existingEntry?.bpm || null,
          comment: song.comment || existingEntry?.comment || '',
          lyrics: song.lyrics || existingEntry?.lyrics || '',
          youtubeUrl: song.youtubeUrl || existingEntry?.youtubeUrl || '',
          sheetUrls: finalSheets,
          updatedAt: Date.now(),
        };

        batch.set(libRef, mergedEntry, { merge: true });
        opCount++;

        if (dupId) {
          const idx = workingLib.findIndex((l) => l.id === dupId);
          if (idx >= 0) workingLib[idx] = mergedEntry;
        } else {
          workingLib.push(mergedEntry);
        }

        if (opCount >= BATCH_LIMIT) {
          commitPromises.push(batch.commit());
          batch = writeBatch(db);
          opCount = 0;
        }
      }

      if (opCount > 0) {
        commitPromises.push(batch.commit());
      }
      await Promise.all(commitPromises);
      await loadLibrarySongs();
      if (showSuccessAlert) {
        alert('찬양이 보관소로 안전하게 동기화되었습니다!');
      }
    } catch (e) {
      console.error('보관소 동기화 오류:', e);
      if (showSuccessAlert) alert('동기화 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsSyncingLib(false);
    }
  };

  // 🌟 에버노트 스마트 일괄 파싱 및 등록 로직
const handleBatchImportEvernote = async () => {
if (!batchImportInput.trim() || !currentConti) {
alert('붙여넣을 에버노트 텍스트가 없습니다.');
return;
}

const lines = batchImportInput.split('\n').map((l) => l.trim()).filter(Boolean);
    // 🌟 [일괄등록 개선] 실제 콘티 노트에는 곡 목록 사이사이에 "송폼 : V(*이름 - SOLO, 선창)- [V-C] 함께" 같은
    // 솔로/제창 안내 줄이나 유튜브 영상 카드가 섞여 있는 경우가 많다. 이런 줄이 엉뚱한 곡으로 등록되거나,
    // 대괄호 안의 영문자(예: [V-C]의 C)가 키(조성)로 잘못 인식되는 문제를 막기 위해 무시 키워드와 URL 처리를 추가했다.
    // 🌟 [기도송 누락 수정] 예전엔 줄 어디에든 '기도'가 들어 있으면 버려서 "<기도송>주께 기도드리오니",
    // "기도하는 이 시간" 같은 곡까지 사라졌다. 이제는 태그를 뗀 본문이 '대표기도', '기도:', '설교' 처럼
    // 순서 안내 줄만 무시한다.
    // 🌟 [v2] "입례 멘트", "회중찬양 멘트", "목회기도"처럼 안내 단어가 줄 중간·끝에 오는 경우도 무시.
    //  - 멘트/설교/축도/광고/봉독/목사님/사회자: 줄 어디에 있어도 순서 안내로 본다 (찬양 제목에 거의 안 쓰임)
    //  - 기도: '기도'로 '끝나는' 낱말(목회기도, 대표기도, 기도)이 있을 때만 무시.
    //    "주께 기도드리오니", "기도하는 이 시간", "기도의 집", "주기도문송"은 곡으로 남는다.
    const ignoreLineRegex = /^(?:송폼|성경\s*봉독|사회\s*[:：])/;
    const ignoreAnywhere = ['멘트', '설교', '축도', '광고', '봉독', '목사님', '사회자', '헌금기도'];
    const prayerWordRegex = /(?:^|[\s(\[<])[가-힣]*기도(?=$|[\s:：\-()\]>.,])/;
    const knownTagNames = new Set(masterTags.map((t) => t.name.replace(/\s/g, '')));
    // "<기도송> 나의 기도"처럼 곡 태그가 붙었거나 "나의 기도 G"처럼 키가 적힌 줄은 곡 제목으로 본다.
    const trailingKeyRegex = /\s[A-G][b#]?m?\s*(?:key|키)?\s*$/i;
    const isIgnorableLine = (body: string, hasSongTag: boolean) =>
      ignoreLineRegex.test(body) ||
      ignoreAnywhere.some((kw) => body.includes(kw)) ||
      (!hasSongTag && !trailingKeyRegex.test(body) && prayerWordRegex.test(body));
    // 🌟 [키 인식 수정] 대소문자 무시(/i) 때문에 "'I am'"의 am이 AM 키로 잡히던 문제 수정.
    // 키는 대문자 A~G로 시작하는 독립된 낱말(예: E, Bb, F#m, C Key)일 때만 인정한다.
const keyRegex = /(?:^|\s)([A-G][b#]?m?)(?:\s*(?:Key|key|KEY|키))?(?=\s|$)/;
const tagRegex = /^<([^>]+)>|^\[([^\]]+)\]/;
    // 🌟 [송폼 인식 강화] "V(*전태현 집사 Solo)-V-C", "IN - V1,2 C C C", "[V-C] 함께" 처럼
    // 괄호 속 안내(솔로/선창 등), 쉼표·숫자가 섞인 송폼 줄이 곡으로 잘못 등록되던 문제 수정.
    // 괄호 안 메모와 진행 안내 단어를 걷어낸 뒤 남은 토큰이 전부 송폼 기호일 때만 송폼 줄로 본다.
    const songFormTokenRegex =
      /^(?:IN|INTRO|OUT|OUTRO|END|ENDING|V\d*|VERSE\d*|C\d*|CH|CHORUS\d*|PC\d*|PRE|PRECHORUS|B\d*|BR|BRIDGE|RIT|TAG|INTER|INTERLUDE|INST|I|R|REPEAT|X?\d+X?|[×xX]\d+)$/i;
    const songFormNoiseRegex =
      /(솔로|solo|선창|제창|함께|다같이|같이|남자|여자|남|여|반복|후렴|간주|전주|후주|싱어|회중|모두|번)/gi;
    const isSongFormLine = (raw: string): boolean => {
      let s = raw.replace(/^송폼\s*[:：]?\s*/, '');
      s = s.replace(/\([^)]*\)/g, ' ').replace(/[\[\]{}]/g, ' ');
      s = s.replace(songFormNoiseRegex, ' ');
      const tokens = s.split(/[\s\-–—~>→,，/·.\+:]+/).filter(Boolean);
      if (tokens.length === 0) return false;
      if (!tokens.every((t) => songFormTokenRegex.test(t))) return false;
      // 숫자만 있는 줄(예: "1.")은 송폼이 아니다. 송폼 기호가 최소 1개는 있어야 한다.
      return tokens.some((t) => /[A-Za-z]/.test(t));
    };
    const urlLineRegex = /https?:\/\/\S+/i;

    const parsedList: {
      title: string;
      key: string | null;
      headerTag: string;
      comment: string;
      youtubeUrl: string;
      sheetIdx: number[];
      isPlaceholder?: boolean;
    }[] = [];
let currentTag = '';
    // 🌟 [구역 인식] 지금 구역(태그/구분선 단위)에 이미 곡이 나왔는지. 악보를 엉뚱한 앞 구역 곡에 붙이지 않기 위해 쓴다.
    let sectionHasSong = false;
    const setSection = (tag: string | null) => {
      if (tag !== null) currentTag = tag;
      sectionHasSong = false;
    };
    // 괄호 없이 적은 구역 제목 (예: "설교중 찬양", "헌금 찬양", "결단 찬양")
    const sectionHeaderRegex =
      /^(?:설교\s*(?:중|후|전)?|회중|경배(?:와)?|헌금|봉헌|입례|결단|파송|특별|성찬|기도|축복)\s*(?:찬양|송|곡)$/;
    // 🌟 영상 링크가 해당 곡의 제목 줄보다 먼저 나오는 경우(태그 위에 미리보기로 붙어있는 경우)를 대비해,
    // 아직 배정할 곡이 없을 때는 일단 보관해뒀다가 다음에 인식되는 곡에 붙여준다.
    let pendingYoutubeUrl = '';

    // 🌟 [에버노트 악보 가져오기] 아이폰 단축어가 노트 속 악보 이미지를 import_sheets 컬렉션에 미리 올리고,
    // 본문에는 이미지 자리마다 "[[악보 3]]", 맨 끝에 "[[악보ID=xxxx]]" 표식을 남긴다.
    // 악보 표식은 바로 위 곡에 붙이고, 아직 곡이 없으면 다음에 나오는 곡에 붙인다.
    const sheetMarkerRegex = /^\[\[\s*악보\s*(\d+)\s*\]\]$/;
    const sheetImportIdRegex = /^\[\[\s*악보ID\s*[=:]\s*([\w-]+)\s*\]\]$/;
    let sheetImportId = '';
    let pendingSheetIdx: number[] = [];

for (let i = 0; i < lines.length; i++) {
let line = lines[i];

      const idMatch = line.match(sheetImportIdRegex);
      if (idMatch) {
        sheetImportId = idMatch[1];
        continue;
      }
      if (/^\[\[\s*구분선\s*\]\]$/.test(line)) {
        setSection(null);
        continue;
      }
      const sheetMatch = line.match(sheetMarkerRegex);
      if (sheetMatch) {
        const n = Number(sheetMatch[1]);
        // 🌟 [구역별 악보 배정] 같은 구역에 곡이 있으면 그 곡에, 없으면(노트에 제목 없이 악보만 있는 경우)
        // "제목 확인 필요" 곡을 새로 만들어 붙인다. 예전엔 무조건 직전 곡에 붙여서
        // <회중찬양> 악보가 입례곡에, 설교중/결단곡 악보가 특순에 붙는 문제가 있었다.
        if (sectionHasSong && parsedList.length > 0) {
          parsedList[parsedList.length - 1].sheetIdx.push(n);
        } else {
          parsedList.push({
            title: `${currentTag || '찬양'} (제목 확인 필요)`,
            key: null,
            headerTag: currentTag,
            comment: '',
            youtubeUrl: pendingYoutubeUrl,
            sheetIdx: [...pendingSheetIdx, n],
            isPlaceholder: true,
          });
          pendingYoutubeUrl = '';
          pendingSheetIdx = [];
          sectionHasSong = true;
        }
        continue;
      }

      // 🌟 유튜브 링크(또는 다른 URL이 섞인 줄)는 곡으로 등록하지 않고, 유튜브면 직전(없으면 다음) 곡의
      // 유튜브 링크로 자동 연결한다.
      const ytId = extractYouTubeVideoId(line);
      if (ytId || urlLineRegex.test(line)) {
        if (ytId) {
          const cleanUrl = `https://www.youtube.com/watch?v=${ytId}`;
          if (parsedList.length > 0) {
            parsedList[parsedList.length - 1].youtubeUrl = cleanUrl;
          } else {
            pendingYoutubeUrl = cleanUrl;
          }
        }
        continue;
      }

const tagMatch = line.match(tagRegex);
if (tagMatch && line.replace(tagRegex, '').trim() === '') {
        setSection(tagMatch[1] || tagMatch[2] || '');
continue;
}
      if (tagMatch) sectionHasSong = false; // "<입례> 지금까지 에벤에셀"처럼 태그+곡이 한 줄이면 새 구역 시작

      // 송폼 줄은 절대 곡으로 등록하지 않는다. 직전 곡이 있으면 그 곡의 메모로 붙이고, 없으면 버린다.
      const lineWithoutTag = line.replace(tagRegex, '').trim();
      if (isSongFormLine(lineWithoutTag)) {
        if (parsedList.length > 0) {
          const lastSong = parsedList[parsedList.length - 1];
          lastSong.comment = lastSong.comment ? `${lastSong.comment} / ${lineWithoutTag}` : lineWithoutTag;
        }
        continue;
      }

      // 괄호 없이 "기도송", "결단곡:" 처럼 태그 이름만 단독으로 적힌 줄은 태그로 처리
      const bareTag = lineWithoutTag.replace(/[:：]\s*$/, '').replace(/\s/g, '');
      if (!tagMatch && (knownTagNames.has(bareTag) || sectionHeaderRegex.test(lineWithoutTag.replace(/[:：]\s*$/, '').trim()))) {
        setSection(lineWithoutTag.replace(/[:：]\s*$/, '').trim());
        continue;
      }

      const inlineTagName = tagMatch ? (tagMatch[1] || tagMatch[2] || '').replace(/\s/g, '') : '';
      if (isIgnorableLine(lineWithoutTag, knownTagNames.has(inlineTagName))) {
continue;
}

let songTag = currentTag;
if (tagMatch) {
songTag = tagMatch[1] || tagMatch[2] || currentTag;
line = line.replace(tagRegex, '').trim();
}

line = line.replace(/^[0-9]+[\.\)\-\s]+/, '').trim();
      // "특순 2 'GOD' / ○○합창단", "입례전특순 : ..." 같은 특별순서는 앞 구역 태그 대신 '특송' 태그로 분류
      if (!tagMatch && /^(?:[가-힣]{0,4}\s*)?특[순송]/.test(line)) songTag = '특송';

let comment = '';
if (line.includes(' - ')) {
const parts = line.split(' - ');
line = parts[0].trim();
comment = parts.slice(1).join(' - ').trim();
}

let songKey: string | null = null;
const keyMatch = line.match(keyRegex);
if (keyMatch) {
        songKey = keyMatch[1].charAt(0).toUpperCase() + keyMatch[1].slice(1);
        line = line.replace(keyRegex, ' ').replace(/\s+/g, ' ').trim();
}

const cleanTitle = line.trim();
if (!cleanTitle) continue;

      // 악보가 제목보다 먼저 나와서 "제목 확인 필요" 곡이 이미 만들어졌다면, 새 곡을 만들지 않고 그 곡에 제목을 채운다.
      const lastItem = parsedList[parsedList.length - 1];
      if (sectionHasSong && lastItem?.isPlaceholder) {
        lastItem.title = cleanTitle;
        lastItem.key = songKey;
        lastItem.headerTag = songTag;
        lastItem.comment = comment;
        lastItem.isPlaceholder = false;
        continue;
      }

      sectionHasSong = true;
parsedList.push({
title: cleanTitle,
key: songKey,
headerTag: songTag,
comment,
        youtubeUrl: pendingYoutubeUrl,
        sheetIdx: pendingSheetIdx,
      });
      pendingYoutubeUrl = '';
      pendingSheetIdx = [];
}

if (parsedList.length === 0) {
alert('인식 가능한 찬양 곡을 찾지 못했습니다.');
return;
}

setIsProcessing(true);
try {
      const activeLib = isLibraryLoaded ? librarySongs : await loadLibrarySongs();
      const workingLib: LibrarySong[] = [...activeLib];
      // 🌟 단축어가 미리 올려둔 악보 이미지를 불러온다. (없거나 실패한 장은 건너뛰고 개수만 알려준다)
      const noteSheetMap = new Map<number, string>();
      const allSheetIdx = parsedList.flatMap((p) => p.sheetIdx);
      let missingSheetCount = 0;
      if (sheetImportId && allSheetIdx.length > 0) {
        await Promise.all(
          allSheetIdx.map(async (n) => {
            try {
              const snap = await getDoc(doc(db, 'import_sheets', `${sheetImportId}_${n}`));
              const data = snap.exists() ? (snap.data() as any)?.data : '';
              if (typeof data === 'string' && data.startsWith('data:image')) noteSheetMap.set(n, data);
              else missingSheetCount++;
            } catch {
              missingSheetCount++;
            }
          })
        );
      } else if (allSheetIdx.length > 0) {
        missingSheetCount = allSheetIdx.length;
      }
      let noteSheetCount = 0;

      // 악보(이미지 문자열)가 들어가면 문서가 커지므로 한 번에 커밋하지 않고 3곡씩 나눠 커밋한다
      // (Firestore 한 번 커밋 용량 한도 초과 방지).
      let batch = writeBatch(db);
      let batchSongCount = 0;
      const pendingCommits: Promise<void>[] = [];
let startOrder = currentSongs.length > 0 ? Math.max(...currentSongs.map((s) => s.order || 0)) + 10 : 10;
      let matchedCount = 0;

parsedList.forEach((item, idx) => {
        if (batchSongCount >= 3) {
          pendingCommits.push(batch.commit());
          batch = writeBatch(db);
          batchSongCount = 0;
        }
        batchSongCount++;
const songDocId = `song_${Date.now()}_${idx}`;
const newSongRef = doc(db, 'songs_v2', songDocId);

        // 띄어쓰기/오타 차이만 있는 동일 곡이면 기존 보관소 문서를 재사용해 중복 등록을 막는다.
        // "제목 확인 필요" 임시 곡은 보관소와 매칭하거나 보관소에 저장하지 않는다 (제목을 고친 뒤 저장하면 보관소에 들어감).
        const dupId = item.isPlaceholder ? null : findDuplicateLibrarySongId(item.title, item.key, workingLib);
        const libDocId = dupId || getSafeDocId(item.title, item.key);
        const foundInLib = dupId ? workingLib.find((l) => l.id === dupId) : undefined;

        let finalKey = item.key;
        let finalSheets: string[] = [];
        let finalLyrics = '';
        // 🌟 이번에 붙여넣은 노트에서 직접 뽑아낸 유튜브 링크를 최우선으로 쓰고,
        // 노트에 링크가 없을 때만 보관소에 저장돼 있던 기존 링크로 보충한다.
        let finalYoutubeUrl = item.youtubeUrl || '';
        let finalBpm: number | null = null;

        if (foundInLib) {
          matchedCount++;
          if (!finalKey && foundInLib.key) finalKey = foundInLib.key;
          finalSheets = foundInLib.sheetUrls || [];
          finalLyrics = foundInLib.lyrics || '';
          if (!finalYoutubeUrl) finalYoutubeUrl = foundInLib.youtubeUrl || '';
          finalBpm = foundInLib.bpm || null;
        }

        // 노트에 악보가 붙어 있으면 그게 이번 예배용 최신 악보이므로 보관소 악보보다 우선한다.
        const noteSheets = item.sheetIdx.map((n) => noteSheetMap.get(n)).filter((s): s is string => !!s);
        if (noteSheets.length > 0) {
          finalSheets = noteSheets;
          noteSheetCount += noteSheets.length;
          if (foundInLib) foundInLib.sheetUrls = noteSheets;
        }

batch.set(newSongRef, {
id: songDocId,
contiId: currentConti.id,
headerTag: item.headerTag,
title: item.title,
          key: finalKey,
          bpm: finalBpm,
comment: item.comment,
          lyrics: finalLyrics,
          youtubeUrl: finalYoutubeUrl,
          sheetUrls: finalSheets,
order: startOrder + idx * 10,
});

        if (!item.isPlaceholder) batch.set(
doc(db, 'song_library', libDocId),
{
id: libDocId,
title: item.title,
            key: finalKey,
            bpm: finalBpm,
comment: item.comment,
            lyrics: finalLyrics,
            youtubeUrl: finalYoutubeUrl,
            sheetUrls: finalSheets,
updatedAt: Date.now(),
},
{ merge: true }
);

        if (!dupId && !item.isPlaceholder) {
          workingLib.push({
            id: libDocId,
            title: item.title,
            key: finalKey,
            bpm: finalBpm,
            comment: item.comment,
            lyrics: finalLyrics,
            youtubeUrl: finalYoutubeUrl,
            sheetUrls: finalSheets,
            updatedAt: Date.now(),
          });
        }
});

      if (batchSongCount > 0) pendingCommits.push(batch.commit());
      await Promise.all(pendingCommits);

      // 임시로 올려둔 악보 원본은 콘티/보관소에 옮겨 담았으니 정리한다 (실패해도 등록 결과에는 영향 없음).
      if (sheetImportId && noteSheetMap.size > 0) {
        await Promise.all(
          Array.from(noteSheetMap.keys()).map((n) =>
            deleteDoc(doc(db, 'import_sheets', `${sheetImportId}_${n}`)).catch(() => undefined)
          )
        );
      }

setIsBatchImportModalOpen(false);
setBatchImportInput('');
      const sheetMsg =
        noteSheetCount > 0 || missingSheetCount > 0
          ? `\n(노트에서 가져온 악보: ${noteSheetCount}장${missingSheetCount > 0 ? `, 못 가져온 악보: ${missingSheetCount}장` : ''})`
          : '';
      const placeholderCount = parsedList.filter((p) => p.isPlaceholder).length;
      const placeholderMsg =
        placeholderCount > 0
          ? `\n\n⚠️ 노트에 제목 없이 악보만 있던 곡 ${placeholderCount}개는 "(제목 확인 필요)"로 등록했어요. 제목을 직접 고쳐주세요.`
          : '';
      alert(
        `${parsedList.length}곡이 등록되었습니다!\n(보관소에서 악보/정보 자동 매칭: ${matchedCount}곡)${sheetMsg}${placeholderMsg}`
      );
} catch (err: any) {
alert('일괄 등록 중 오류 발생: ' + err?.message);
} finally {
setIsProcessing(false);
}
};

useEffect(() => {
try {
if (typeof window !== 'undefined') {
const savedTheme = localStorage.getItem('praise_app_theme') as 'dark' | 'light';
if (savedTheme) setTheme(savedTheme);

const savedAdmin = localStorage.getItem('praise_app_is_admin') === 'true';
if (savedAdmin) setIsAdmin(true);

const savedFontSize = localStorage.getItem('praise_lyrics_font_size') as 'sm' | 'base' | 'lg';
if (savedFontSize) setLyricsFontSize(savedFontSize);

const savedMyName = localStorage.getItem('praise_user_my_name');
if (savedMyName) setMyAttendanceName(savedMyName);
}
} catch (e) {}
setMounted(true);
}, []);

const handleChangeFontSize = (size: 'sm' | 'base' | 'lg') => {
setLyricsFontSize(size);
try {
localStorage.setItem('praise_lyrics_font_size', size);
} catch (e) {}
};

useEffect(() => {
if (!mounted) return;

let unsubContis = () => {};
    let unsubSongs = () => {};
    let unsubLib = () => {};
let unsubSingers = () => {};
let unsubTags = () => {};

try {
const qContis = query(collection(db, 'contis_v2'), orderBy('date', 'desc'));
unsubContis = onSnapshot(qContis, (snapshot) => {
const list: Conti[] = [];
snapshot.forEach((d) => {
const data = d.data();
list.push({
id: d.id,
title: data?.title || '',
date: data?.date || '',
assignedSingers: Array.isArray(data?.assignedSingers) ? data.assignedSingers : [],
customNote: data?.customNote || '',
notice: data?.notice || '',
attendance: data?.attendance && typeof data.attendance === 'object' ? data.attendance : {},
});
});
setContis(list);
if (list.length > 0) {
setSelectedContiId((prev) => {
if (prev && list.some((c) => c.id === prev)) return prev;
return list[0].id;
});
}
});

      const qSongs = query(collection(db, 'songs_v2'), orderBy('order', 'asc'));
      unsubSongs = onSnapshot(qSongs, (snapshot) => {
        const sList: SongItem[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          let sheets: string[] = [];
          if (Array.isArray(data?.sheetUrls)) {
            sheets = data.sheetUrls.map(formatImageUrl).filter(Boolean);
          } else if (data?.sheetUrl && typeof data.sheetUrl === 'string') {
            sheets = [formatImageUrl(data.sheetUrl.trim())].filter(Boolean);
          }
          sList.push({
            id: d.id,
            contiId: data?.contiId || '',
            headerTag: data?.headerTag || '',
            title: data?.title || '',
            key: data?.key || null,
            bpm: data?.bpm || null,
            comment: data?.comment || '',
            lyrics: data?.lyrics || '',
            youtubeUrl: data?.youtubeUrl || '',
            sheetUrls: sheets,
            order: data?.order ?? 0,
          });
        });
        setAllSongs(sList);
      });

      const qLib = query(collection(db, 'song_library'), orderBy('updatedAt', 'desc'));
      unsubLib = onSnapshot(qLib, (snapshot) => {
        const libList: LibrarySong[] = [];
        snapshot.forEach((d) => {
          const data = d.data();
          let sheets: string[] = [];
          if (Array.isArray(data?.sheetUrls)) {
            sheets = data.sheetUrls.map(formatImageUrl).filter(Boolean);
          } else if (data?.sheetUrl && typeof data.sheetUrl === 'string') {
            sheets = [formatImageUrl(data.sheetUrl.trim())].filter(Boolean);
          }
          libList.push({
            id: d.id,
            title: data?.title || '',
            key: data?.key || null,
            bpm: data?.bpm || null,
            comment: data?.comment || '',
            lyrics: data?.lyrics || '',
            youtubeUrl: data?.youtubeUrl || '',
            sheetUrls: sheets,
            updatedAt: data?.updatedAt || Date.now(),
          });
        });
        setLibrarySongs(libList);
      });

unsubSingers = onSnapshot(doc(db, 'settings', 'singers_pool'), (snap) => {
if (snap.exists()) {
const rawList = snap.data()?.list;
setMasterSingers(Array.isArray(rawList) ? rawList : []);
}
});

unsubTags = onSnapshot(doc(db, 'settings', 'tags_pool_v2'), (snap) => {
if (snap.exists()) {
const rawList = snap.data()?.list;
if (Array.isArray(rawList) && rawList.length > 0) {
const parsed: CustomTag[] = rawList.map((item: any) => {
if (typeof item === 'string') return { name: item.replace(/[<>]/g, ''), color: 'amber' };
return { name: item.name || '', color: item.color || 'amber' };
});
setMasterTags(parsed);
}
}
});
} catch (err) {
console.error('Firebase 로드 실패:', err);
}

return () => {
unsubContis();
      unsubSongs();
      unsubLib();
unsubSingers();
unsubTags();
};
}, [mounted]);

useEffect(() => {
if (!viewingSongId || viewMode === 'lyrics') return;

const pageDrawId = `${viewingSongId}_p${currentPageIndex}`;
const drawDocRef = doc(db, 'drawings_v2', pageDrawId);

const unsubDraw = onSnapshot(drawDocRef, (docSnap) => {
if (isLocalDrawing.current) return;

const data = docSnap.data();
const canvas = canvasRef.current;
const ctx = canvas?.getContext('2d');
if (!canvas || !ctx) return;

if (data?.drawingData) {
const dImg = new Image();
dImg.onload = () => {
ctx.clearRect(0, 0, canvas.width, canvas.height);
ctx.drawImage(dImg, 0, 0, canvas.width, canvas.height);
history.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
};
dImg.src = data.drawingData;
} else {
ctx.clearRect(0, 0, canvas.width, canvas.height);
history.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
}
});

return () => unsubDraw();
}, [viewingSongId, currentPageIndex, viewMode]);

const currentConti = contis.find((c) => c.id === selectedContiId) || contis[0];
  const viewingSong = allSongs.find((s) => s.id === viewingSongId) || null;

  const activeViewerContiId = viewingSong?.contiId || currentConti?.id;
  const currentSongs = allSongs
    .filter((s) => s.contiId === activeViewerContiId)
    .sort((a, b) => (a.order || 0) - (b.order || 0));
const currentSongIndex = currentSongs.findIndex((s) => s.id === viewingSongId);

const assignedSingers = Array.isArray(currentConti?.assignedSingers) ? currentConti.assignedSingers : [];
const customNote = currentConti?.customNote || '';
const currentNotice = currentConti?.notice || '';
const currentAttendance = currentConti?.attendance || {};

const yesCount = Object.values(currentAttendance).filter((v) => v === 'yes').length;
const noCount = Object.values(currentAttendance).filter((v) => v === 'no').length;
const maybeCount = Object.values(currentAttendance).filter((v) => v === 'maybe').length;

const todayStr = formatDateToStr(new Date());
const upcomingContis = contis.filter((c) => (c.date || '') >= todayStr);
const pastContis = contis.filter((c) => (c.date || '') < todayStr);

const handlePrevSong = () => {
if (currentSongIndex > 0) {
setViewingSongId(currentSongs[currentSongIndex - 1].id);
setCurrentPageIndex(0);
}
};

const handleNextSong = () => {
if (currentSongIndex < currentSongs.length - 1) {
setViewingSongId(currentSongs[currentSongIndex + 1].id);
setCurrentPageIndex(0);
}
};

const handleTouchStartViewer = (e: React.TouchEvent) => {
if (viewMode === 'lyrics') return;

if (e.touches.length === 2) {
const dx = e.touches[0].clientX - e.touches[1].clientX;
const dy = e.touches[0].clientY - e.touches[1].clientY;
initialPinchDist.current = Math.hypot(dx, dy);
initialScaleOnPinch.current = scale;
isPanning.current = false;
touchStartPos.current = null;
return;
}

if (e.touches.length === 1 && !isDrawingMode) {
const touch = e.touches[0];
const now = Date.now();

if (now - lastTapTime.current < 300) {
if (scale > 1.05) {
setScale(1.0);
setPosition({ x: 0, y: 0 });
} else {
setScale(1.8);
}
lastTapTime.current = 0;
return;
}
lastTapTime.current = now;

touchStartPos.current = { x: touch.clientX, y: touch.clientY, time: now };

if (scale > 1.0) {
isPanning.current = true;
startPanPos.current = { x: touch.clientX - posRef.current.x, y: touch.clientY - posRef.current.y };
}
}
};

const handleTouchMoveViewer = (e: React.TouchEvent) => {
if (viewMode === 'lyrics') return;

if (e.touches.length === 2 && initialPinchDist.current) {
const dx = e.touches[0].clientX - e.touches[1].clientX;
const dy = e.touches[0].clientY - e.touches[1].clientY;
const currentDist = Math.hypot(dx, dy);
// 핀치 배율은 위의 네이티브 핸들러 한 곳에서만 계산합니다. (두 핸들러가 서로 값을 덮어써서 떨리던 문제)
void currentDist;
return;
}

if (isPanning.current && scale > 1.0 && e.touches.length === 1 && !isDrawingMode) {
const touch = e.touches[0];
gestureActive.current = true;
const pos = clampPos(touch.clientX - startPanPos.current.x, touch.clientY - startPanPos.current.y, scaleRef.current);
posRef.current = pos;
paintSheet(pos.x, pos.y, scaleRef.current);
}
};

const handleTouchEndViewer = (e: React.TouchEvent) => {
if (viewMode === 'lyrics') return;

if (e.touches.length < 2) {
initialPinchDist.current = null;
}

if (scale <= 1.05 && touchStartPos.current && !isDrawingMode) {
const touch = e.changedTouches[0];
const diffX = touch.clientX - touchStartPos.current.x;
const diffY = touch.clientY - touchStartPos.current.y;
const elapsed = Date.now() - touchStartPos.current.time;

if (elapsed < 400 && Math.abs(diffX) > 55 && Math.abs(diffY) < 70) {
const validSheets = (viewingSong?.sheetUrls || []).map(formatImageUrl).filter(Boolean);
const totalPages = validSheets.length;

if (diffX < 0) {
if (currentPageIndex < totalPages - 1) {
setCurrentPageIndex((p) => p + 1);
} else {
handleNextSong();
}
} else {
if (currentPageIndex > 0) {
setCurrentPageIndex((p) => p - 1);
} else {
handlePrevSong();
}
}
}
}

if (isPanning.current && gestureActive.current && e.touches.length === 0) {
gestureActive.current = false;
setPosition({ ...posRef.current });
}
isPanning.current = false;
touchStartPos.current = null;
};

const handleUpdateViewingSongLyrics = async (newLyrics: string) => {
if (!viewingSong) return;
try {
await setDoc(doc(db, 'songs_v2', viewingSong.id), { lyrics: newLyrics }, { merge: true });
const libDocId = getSafeDocId(viewingSong.title, viewingSong.key);
await setDoc(doc(db, 'song_library', libDocId), { lyrics: newLyrics, updatedAt: Date.now() }, { merge: true });
} catch (e) {
console.error('가사 저장 오류:', e);
}
};

const handleSaveNotice = async () => {
if (!currentConti) return;
try {
await setDoc(doc(db, 'contis_v2', currentConti.id), { notice: noticeInput.trim() }, { merge: true });
setIsNoticeModalOpen(false);
alert('공지사항이 등록되었습니다.');
} catch (e) {
alert('공지사항 저장 실패');
}
};

const handleSubmitAttendance = async (status: 'yes' | 'no' | 'maybe') => {
if (!currentConti) return;
const name = myAttendanceName.trim();
if (!name) {
alert('이름을 입력해주세요.');
return;
}

try {
const currentAtt = currentConti.attendance || {};
const updatedAttendance = { ...currentAtt, [name]: status };

await setDoc(doc(db, 'contis_v2', currentConti.id), { attendance: updatedAttendance }, { merge: true });
try {
localStorage.setItem('praise_user_my_name', name);
} catch (e) {}

setIsAttendanceModalOpen(false);
alert(`[${name}]님의 참석 여부가 반영되었습니다!`);
} catch (e) {
alert('참석 여부 저장 실패');
}
};

const handleLoginAdmin = async (e: React.FormEvent) => {
e.preventDefault();
try {
const snap = await getDoc(doc(db, 'settings', 'admin_auth'));
const correctPw = snap.exists() ? snap.data()?.password : '1234';

if (authPasswordInput.trim() === correctPw) {
setIsAdmin(true);
localStorage.setItem('praise_app_is_admin', 'true');
setIsAuthModalOpen(false);
setAuthPasswordInput('');
alert('관리자 인증이 완료되었습니다.');
} else {
alert('비밀번호가 일치하지 않습니다.');
}
} catch (err) {
alert('인증 확인 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.');
}
};

const handleLogoutAdmin = () => {
if (confirm('수정 권한을 잠그시겠습니까? (일반 모드로 전환)')) {
setIsAdmin(false);
setIsReordering(false);
try {
localStorage.removeItem('praise_app_is_admin');
} catch (e) {}
}
};

const handleChangeAdminPassword = async (e: React.FormEvent) => {
e.preventDefault();
if (!newPwInput.trim()) return;
try {
await setDoc(doc(db, 'settings', 'admin_auth'), { password: newPwInput.trim() }, { merge: true });
alert('관리자 비밀번호가 변경되었습니다.');
setIsChangePwModalOpen(false);
setNewPwInput('');
} catch (err) {
alert('비밀번호 변경 실패');
}
};

const handleOpenAddContiModal = () => {
const defaultSunday = getUpcomingSunday();
const dateStr = formatDateToStr(defaultSunday);
setCalendarSelectedDate(dateStr);
setContiTitleInput(formatDateToTitle(defaultSunday, '950'));
setCurrentCalMonth(new Date(defaultSunday.getFullYear(), defaultSunday.getMonth(), 1));
setIsNewContiModalOpen(true);
};

const handleSelectCalendarDate = (dateObj: Date) => {
const dateStr = formatDateToStr(dateObj);
setCalendarSelectedDate(dateStr);
setContiTitleInput(formatDateToTitle(dateObj, '950'));
};

const handleConfirmCreateConti = async (e: React.FormEvent) => {
e.preventDefault();
if (!contiTitleInput.trim() || !calendarSelectedDate) {
alert('콘티 제목과 날짜를 확인해주세요.');
return;
}

try {
const newId = `c_${Date.now()}`;
const newConti: Conti = {
id: newId,
title: contiTitleInput.trim(),
date: calendarSelectedDate,
assignedSingers: [],
customNote: '',
notice: '',
attendance: {},
};

await setDoc(doc(db, 'contis_v2', newId), newConti);
setSelectedContiId(newId);
setViewLevel('detail');
setIsNewContiModalOpen(false);
} catch (err) {
alert('콘티 생성 중 오류가 발생했습니다.');
}
};

const handleDeleteConti = async () => {
if (!currentConti) return;
if (!confirm(`정말로 [${currentConti.title}] 콘티를 삭제하시겠습니까?`)) return;

try {
const batch = writeBatch(db);
const contiRef = doc(db, 'contis_v2', currentConti.id);
batch.delete(contiRef);

for (const song of currentSongs) {
const songRef = doc(db, 'songs_v2', song.id);
batch.delete(songRef);
}

await batch.commit();
if (viewingSongId) setViewingSongId(null);
setViewLevel('home');
alert(`[${currentConti.title}] 콘티가 삭제되었습니다.`);
} catch (err: any) {
alert('콘티 삭제 중 오류가 발생했습니다.');
}
};

const handleOpenSingerModal = () => {
setSelectedSingers(Array.isArray(currentConti?.assignedSingers) ? currentConti.assignedSingers : []);
setNoteInput(currentConti?.customNote || '');
setIsSingerModalOpen(true);
};

const handleAddMasterSinger = async (e: React.FormEvent) => {
e.preventDefault();
if (!newSingerName.trim()) return;
const name = newSingerName.trim();
if (masterSingers.includes(name)) {
alert('이미 등록된 싱어입니다.');
return;
}
const updated = [...masterSingers, name];
await setDoc(doc(db, 'settings', 'singers_pool'), { list: updated });
setNewSingerName('');
};

const handleDeleteMasterSinger = async (name: string) => {
if (!confirm(`'${name}' 싱어를 명단에서 삭제하시겠습니까?`)) return;
const updated = masterSingers.filter((n) => n !== name);
await setDoc(doc(db, 'settings', 'singers_pool'), { list: updated });
setSelectedSingers((prev) => prev.filter((n) => n !== name));
};

const handleToggleSinger = (name: string) => {
if (selectedSingers.includes(name)) {
setSelectedSingers(selectedSingers.filter((n) => n !== name));
} else {
setSelectedSingers([...selectedSingers, name]);
}
};

const handleSaveContiSingers = async () => {
if (!currentConti) return;
try {
await setDoc(
doc(db, 'contis_v2', currentConti.id),
{
assignedSingers: selectedSingers,
customNote: noteInput.trim(),
},
{ merge: true }
);
setIsSingerModalOpen(false);
} catch (err) {
alert('싱어 저장 실패');
}
};

const handleAddTag = async (e: React.FormEvent) => {
e.preventDefault();
const clean = newTagName.trim();
if (!clean) return;

if (masterTags.some((t) => t.name === clean)) {
alert('이미 존재하는 태그 이름입니다.');
return;
}

const updated: CustomTag[] = [...masterTags, { name: clean, color: newTagColor }];
setMasterTags(updated);
setNewTagName('');

try {
await setDoc(doc(db, 'settings', 'tags_pool_v2'), { list: updated }, { merge: true });
} catch (e) {
console.error('태그 저장 오류:', e);
}
};

const handleDeleteTag = async (tagNameToDelete: string) => {
if (!confirm(`'${tagNameToDelete}' 태그를 목록에서 삭제하시겠습니까?`)) return;
const updated = masterTags.filter((t) => t.name !== tagNameToDelete);
setMasterTags(updated);
if (modalHeaderTag === tagNameToDelete) setModalHeaderTag('');

try {
await setDoc(doc(db, 'settings', 'tags_pool_v2'), { list: updated }, { merge: true });
} catch (e) {
console.error('태그 삭제 오류:', e);
}
};

const getTagStyle = (tagStr?: string) => {
if (!tagStr) return null;
const clean = tagStr.replace(/[<>]/g, '').trim();
const matched = masterTags.find((t) => t.name === clean || `<${t.name}>` === tagStr || t.name === tagStr);
const colorKey = matched?.color || 'amber';
const themeObj = TAG_COLOR_THEMES[colorKey] || TAG_COLOR_THEMES.amber;
return { ...(isDark ? themeObj.dark : themeObj.light), colorKey };
};

const startDragAction = (idx: number, clientX: number, clientY: number, targetEl: HTMLElement) => {
const card = targetEl.closest('[data-song-index]') as HTMLElement;
if (card) setDragCardWidth(card.offsetWidth);
setDraggedIdx(idx);
setDropTargetIdx(idx);
setDragPos({ x: clientX, y: clientY });
};

const updateDragPos = (clientX: number, clientY: number) => {
if (draggedIdx === null) return;
setDragPos({ x: clientX, y: clientY });

const element = document.elementFromPoint(clientX, clientY);
const cardEl = element?.closest('[data-song-index]');
if (cardEl) {
const targetIndex = Number(cardEl.getAttribute('data-song-index'));
if (!isNaN(targetIndex) && targetIndex !== dropTargetIdx) {
setDropTargetIdx(targetIndex);
}
}
};

const endDragAction = async () => {
if (draggedIdx !== null && dropTargetIdx !== null && draggedIdx !== dropTargetIdx) {
await executeReorder(draggedIdx, dropTargetIdx);
}
setDraggedIdx(null);
setDropTargetIdx(null);
setDragPos(null);
};

const handleTouchStart = (idx: number, e: React.TouchEvent) => {
const t = e.touches[0];
startDragAction(idx, t.clientX, t.clientY, e.currentTarget);
};

const handleTouchMove = (e: React.TouchEvent) => {
if (draggedIdx === null) return;
const t = e.touches[0];
updateDragPos(t.clientX, t.clientY);
};

const handleMouseDown = (idx: number, e: React.MouseEvent) => {
startDragAction(idx, e.clientX, e.clientY, e.currentTarget);
};

useEffect(() => {
const onMouseMove = (e: MouseEvent) => {
if (draggedIdx !== null) updateDragPos(e.clientX, e.clientY);
};
const onMouseUp = () => {
if (draggedIdx !== null) endDragAction();
};

if (draggedIdx !== null) {
window.addEventListener('mousemove', onMouseMove);
window.addEventListener('mouseup', onMouseUp);
}
return () => {
window.removeEventListener('mousemove', onMouseMove);
window.removeEventListener('mouseup', onMouseUp);
};
}, [draggedIdx, dropTargetIdx]);

const executeReorder = async (fromIdx: number, toIdx: number) => {
const updated = [...currentSongs];
const [moved] = updated.splice(fromIdx, 1);
updated.splice(toIdx, 0, moved);

try {
const batch = writeBatch(db);
updated.forEach((song, newIdx) => {
const songRef = doc(db, 'songs_v2', song.id);
batch.update(songRef, { order: (newIdx + 1) * 10 });
});
await batch.commit();
} catch (e) {
alert('순서 저장 실패');
}
};

const handleEditContiTitle = async () => {
if (!currentConti) return;
const newTitle = prompt('콘티 제목을 수정하세요:', currentConti.title);
if (!newTitle || newTitle.trim() === '' || newTitle === currentConti.title) return;

try {
await setDoc(
doc(db, 'contis_v2', currentConti.id),
{ title: newTitle.trim() },
{ merge: true }
);
} catch (e) {
alert('콘티 제목 수정 오류');
}
};

  const handleOpenModal = async (song?: SongItem) => {
    if (!isLibraryLoaded) {
      loadLibrarySongs();
    }

if (song) {
setEditingSongId(song.id);
setModalHeaderTag(song.headerTag || '');
setModalTitle(song.title);
setModalKey(song.key || '');
setModalBpm(song.bpm ? String(song.bpm) : '');
setModalComment(song.comment || '');
setModalLyrics(song.lyrics || '');
setModalYoutubeUrl(song.youtubeUrl || '');
setModalSheetUrls(Array.isArray(song.sheetUrls) ? song.sheetUrls : []);
} else {
setEditingSongId(null);
setModalHeaderTag('');
setModalTitle('');
setModalKey('');
setModalBpm('');
setModalComment('');
setModalLyrics('');
setModalYoutubeUrl('');
setModalSheetUrls([]);
}
setIsModalLibraryOpen(false);
setModalLibrarySearch('');
setIsProcessing(false);
setIsModalOpen(true);
};

// 🌟 [검색 모아보기] 곡 수정 모달을 닫을 때 쓰는 공통 함수. 이 곡 바로 수정 버튼으로 검색 모아보기에서
// 넘어온 경우(editOpenedFromBatchSearch)에는 그냥 다 닫지 않고 검색 모아보기 모달로 돌아가게 한다.
const handleCloseModal = () => {
  setIsModalOpen(false);
  if (editOpenedFromBatchSearch) {
    setEditOpenedFromBatchSearch(false);
    setIsBatchSearchModalOpen(true);
  }
};

const handleSelectFromLibrary = (libSong: LibrarySong) => {
setModalTitle(libSong.title || '');
setModalKey(libSong.key || '');
setModalBpm(libSong.bpm ? String(libSong.bpm) : '');
setModalComment(libSong.comment || '');
setModalLyrics(libSong.lyrics || '');
setModalYoutubeUrl(libSong.youtubeUrl || '');
setModalSheetUrls(Array.isArray(libSong.sheetUrls) ? libSong.sheetUrls : []);
setIsModalLibraryOpen(false);
alert(`[${libSong.title}] 정보가 불러와졌습니다.`);
};

const handleDeleteFromLibrary = async (libId: string, libTitle: string) => {
if (!confirm(`찬양 보관소에서 [${libTitle}] 곡을 삭제하시겠습니까?`)) return;
try {
await deleteDoc(doc(db, 'song_library', libId));
      setLibrarySongs((prev) => prev.filter((s) => s.id !== libId));
} catch (e) {
alert('보관소 삭제 실패');
}
};

  // 🌟 [추가된 개선 1]: 악보 이미지 업로드 시 MAX_WIDTH 1000px, 퀄리티 0.68로 용량 최적화
const compressImageFile = (file: File): Promise<string> => {
return new Promise((resolve) => {
const reader = new FileReader();
reader.onload = (event) => {
const rawData = event.target?.result as string;
const img = new Image();
img.onload = () => {
try {
const canvas = document.createElement('canvas');
let { width, height } = img;
const MAX_WIDTH = 1000;
if (width > MAX_WIDTH) {
height = Math.round((height * MAX_WIDTH) / width);
width = MAX_WIDTH;
}
canvas.width = width;
canvas.height = height;
const ctx = canvas.getContext('2d');
if (ctx) {
ctx.fillStyle = '#FFFFFF';
ctx.fillRect(0, 0, width, height);
ctx.drawImage(img, 0, 0, width, height);
resolve(canvas.toDataURL('image/jpeg', 0.68));
} else {
resolve(rawData);
}
} catch {
resolve(rawData);
}
};
img.onerror = () => resolve(rawData);
img.src = rawData;
};
reader.readAsDataURL(file);
});
};

  // 🌟 [PDF 악보 지원] pdf.js를 필요할 때만 CDN에서 불러와서(번들 크기 증가 없음),
  // PDF의 각 페이지를 이미지(JPEG)로 바꿔 기존 이미지 악보와 똑같이 저장한다.
  // 이렇게 하면 뷰어/필기/페이지 넘김 등 기존 기능을 그대로 쓸 수 있다.
const PDF_JS_VERSION = '3.11.174';
const PDF_MAX_PAGES = 12;
const loadPdfJs = (): Promise<any> => {
return new Promise((resolve, reject) => {
const w = window as any;
if (w.pdfjsLib) {
resolve(w.pdfjsLib);
return;
}
const script = document.createElement('script');
script.src = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_JS_VERSION}/pdf.min.js`;
script.onload = () => {
if (w.pdfjsLib) {
w.pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDF_JS_VERSION}/pdf.worker.min.js`;
resolve(w.pdfjsLib);
} else {
reject(new Error('pdf.js 로드 실패'));
}
};
script.onerror = () => reject(new Error('pdf.js를 불러오지 못했어요. 인터넷 연결을 확인해주세요.'));
document.head.appendChild(script);
});
};

const isPdfFile = (f: File) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

  // PDF 한 개 → 페이지별 JPEG(data URL) 배열 (이미지 악보와 같은 가로 1000px / 품질 0.68)
const pdfFileToImages = async (file: File): Promise<{ images: string[]; skipped: number }> => {
const pdfjs = await loadPdfJs();
const buf = await file.arrayBuffer();
const pdf = await pdfjs.getDocument({ data: buf }).promise;
const total: number = pdf.numPages;
const count = Math.min(total, PDF_MAX_PAGES);
const images: string[] = [];
const TARGET_WIDTH = 1000;
for (let i = 1; i <= count; i++) {
const page = await pdf.getPage(i);
const base = page.getViewport({ scale: 1 });
const scale = TARGET_WIDTH / base.width;
const viewport = page.getViewport({ scale });
const canvas = document.createElement('canvas');
canvas.width = Math.round(viewport.width);
canvas.height = Math.round(viewport.height);
const ctx = canvas.getContext('2d');
if (!ctx) continue;
ctx.fillStyle = '#FFFFFF';
ctx.fillRect(0, 0, canvas.width, canvas.height);
await page.render({ canvasContext: ctx, viewport }).promise;
images.push(canvas.toDataURL('image/jpeg', 0.68));
page.cleanup();
}
try { await pdf.destroy(); } catch {}
return { images, skipped: total - count };
};

  // 🌟 [자동 리사이즈] 저장 용량(약 900KB)을 넘으면 악보를 단계적으로 더 작게(가로 폭·화질 ↓) 다시 만든다.
  // 원본(현재 첨부된 이미지)에서 매번 새로 줄여서 화질이 누적으로 나빠지지 않게 하고, 용량에 들어오는 첫 단계에서 멈춘다.
const SHEET_BYTES_LIMIT = 900000;
const resizeDataUrl = (dataUrl: string, maxWidth: number, quality: number): Promise<string> => {
return new Promise((resolve) => {
const img = new Image();
img.onload = () => {
try {
const scale = Math.min(1, maxWidth / img.width);
const canvas = document.createElement('canvas');
canvas.width = Math.max(1, Math.round(img.width * scale));
canvas.height = Math.max(1, Math.round(img.height * scale));
const ctx = canvas.getContext('2d');
if (!ctx) { resolve(dataUrl); return; }
ctx.fillStyle = '#FFFFFF';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
resolve(canvas.toDataURL('image/jpeg', quality));
} catch {
resolve(dataUrl);
}
};
img.onerror = () => resolve(dataUrl);
img.src = dataUrl;
});
};
const sheetsBytes = (urls: string[]) => urls.reduce((sum, u) => sum + (u.startsWith('data:') ? u.length : 0), 0);
const fitSheetsToLimit = async (urls: string[]): Promise<{ urls: string[]; shrunk: boolean }> => {
if (sheetsBytes(urls) <= SHEET_BYTES_LIMIT) return { urls, shrunk: false };
const steps: Array<[number, number]> = [[900, 0.6], [800, 0.55], [700, 0.5], [600, 0.45], [500, 0.4]];
let best = urls;
for (const [w, q] of steps) {
const next = await Promise.all(urls.map((u) => (u.startsWith('data:image') ? resizeDataUrl(u, w, q) : Promise.resolve(u))));
best = next;
if (sheetsBytes(next) <= SHEET_BYTES_LIMIT) return { urls: next, shrunk: true };
}
return { urls: best, shrunk: true };
};

  // 파일 선택 / 붙여넣기(Ctrl+V) / 드래그앤드롭 모두 이 함수로 처리해서 악보 등록 경로를 하나로 통일
const processAndAddSheetFiles = async (files: FileList | File[]) => {
const fileArr = Array.from(files).filter((f) => f.type.startsWith('image/') || isPdfFile(f));
if (fileArr.length === 0) return;

setIsProcessing(true);
try {
const newSheets: string[] = [];
const notes: string[] = [];
for (const file of fileArr) {
if (isPdfFile(file)) {
try {
const { images, skipped } = await pdfFileToImages(file);
newSheets.push(...images);
if (skipped > 0) notes.push(`${file.name}: 처음 ${PDF_MAX_PAGES}페이지만 등록했어요 (${skipped}페이지 제외)`);
} catch (pdfErr: any) {
notes.push(`${file.name}: PDF를 읽지 못했어요 (${pdfErr?.message || '알 수 없는 오류'})`);
}
} else {
const compressed = await compressImageFile(file);
newSheets.push(compressed);
}
}
if (newSheets.length > 0) setModalSheetUrls((prev) => [...prev, ...newSheets]);
if (notes.length > 0) alert(notes.join('\n'));
} catch (err: any) {
alert('파일 처리 오류');
} finally {
setIsProcessing(false);
}
};

const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
const files = e.target.files;
if (!files || files.length === 0) return;
await processAndAddSheetFiles(files);
    e.target.value = ''; // 같은 파일을 다시 선택해도 onChange가 동작하도록 초기화
};

  // 구글 이미지 검색 등 다른 탭/사이트에서 사진을 끌어다 놓은 경우, 브라우저는 실제 파일이 아니라
  // 이미지 주소(URL)만 넘겨주는 경우가 대부분이라 dataTransfer의 uri-list/html/plain 텍스트에서 주소를 찾아냄
const extractDraggedImageUrl = (dt: DataTransfer): string | null => {
try {
const uriList = dt.getData('text/uri-list');
if (uriList) {
const firstLine = uriList
.split('\n')
.map((s) => s.trim())
.find((s) => s && !s.startsWith('#'));
if (firstLine) return firstLine;
}
const html = dt.getData('text/html');
if (html) {
const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
if (match && match[1]) return match[1];
}
const plain = dt.getData('text/plain');
if (plain && /^https?:\/\//i.test(plain.trim())) {
return plain.trim();
}
} catch {
        // 일부 브라우저에서 접근 제한 시 무시
}
return null;
};

  // 악보 등록 영역 어디든 이미지를 드래그 앤 드롭하면 바로 첨부
  // - 컴퓨터의 사진 파일을 끌어놓으면: 파일로 인식해 압축 후 첨부
  // - 구글 검색 결과 등 다른 탭의 이미지를 그대로 끌어놓으면: 이미지 주소로 인식해 바로 첨부
const handleSheetDrop = (e: React.DragEvent<HTMLElement>) => {
e.preventDefault();
e.stopPropagation();
if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
processAndAddSheetFiles(e.dataTransfer.files);
return;
}
const draggedUrl = extractDraggedImageUrl(e.dataTransfer);
if (draggedUrl) {
const formatted = formatImageUrl(draggedUrl);
setModalSheetUrls((prev) => [...prev, formatted]);
}
};

const handleSheetDragOver = (e: React.DragEvent<HTMLElement>) => {
e.preventDefault();
e.stopPropagation();
};

  // 곡 추가/수정 모달 어디서든 Ctrl+V(붙여넣기)로 이미지를 넣으면 악보로 자동 첨부
  // (제목/가사 등 텍스트 입력창에 텍스트를 붙여넣을 때는 그대로 두어 기존 동작을 방해하지 않음)
const handleModalPaste = (e: React.ClipboardEvent) => {
const items = e.clipboardData?.items;
if (!items) return;
const imageItem = Array.from(items).find((it) => it.type.startsWith('image/'));
if (imageItem) {
const file = imageItem.getAsFile();
if (file) {
e.preventDefault();
processAndAddSheetFiles([file]);
}
}
};

const handleRemoveSheetPage = (indexToRemove: number) => {
setModalSheetUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
};

const handleSaveModal = async (e: React.FormEvent) => {
e.preventDefault();
if (!modalTitle.trim()) {
alert('곡 제목을 입력해주세요.');
return;
}

setIsProcessing(true);

try {
let activeContiId = currentConti?.id;
if (!activeContiId) {
const defaultSunday = getUpcomingSunday();
activeContiId = `c_${Date.now()}`;
await setDoc(doc(db, 'contis_v2', activeContiId), {
id: activeContiId,
title: formatDateToTitle(defaultSunday, '950'),
date: formatDateToStr(defaultSunday),
assignedSingers: [],
customNote: '',
notice: '',
attendance: {},
});
setSelectedContiId(activeContiId);
}

const rawSheets = modalSheetUrls.map(formatImageUrl).filter(Boolean);
      // Firestore 문서 하나는 약 1MB까지만 저장돼서 악보 용량이 크면 저장이 통째로 실패한다.
      // 한도를 넘으면 자동으로 리사이즈하고, 그래도 안 들어가면 그때만 알려준다.
const { urls: finalSheets } = await fitSheetsToLimit(rawSheets);
const sheetBytes = sheetsBytes(finalSheets);
if (sheetBytes > SHEET_BYTES_LIMIT) {
alert(`악보 용량이 너무 커서 저장할 수 없어요 (최대한 줄여도 약 ${Math.round(sheetBytes / 1024)}KB / 한도 약 900KB).\n페이지 수를 줄이거나 일부 페이지를 삭제한 뒤 다시 저장해주세요.`);
return;
}
const cleanTitle = modalTitle.trim();
const cleanHeader = modalHeaderTag.trim();

// 띄어쓰기/오타 차이만 있는 동일 곡이 보관소에 이미 있으면 그 문서에 병합한다.
const activeLib = isLibraryLoaded ? librarySongs : await loadLibrarySongs();
const dupId = findDuplicateLibrarySongId(cleanTitle, modalKey, activeLib);
const libDocId = dupId || getSafeDocId(cleanTitle, modalKey);

if (editingSongId) {
        const oldSong = currentSongs.find((s) => s.id === editingSongId);
if (oldSong) {
const oldLibDocId = getSafeDocId(oldSong.title, oldSong.key);
if (oldLibDocId !== libDocId) {
try {
await deleteDoc(doc(db, 'song_library', oldLibDocId));
} catch (e) {}
}
}
}

const songDocId = editingSongId || `song_${Date.now()}`;
const maxOrder = currentSongs.length > 0 ? Math.max(...currentSongs.map((s) => s.order || 0)) : 0;
const songOrder = editingSongId
        ? currentSongs.find((s) => s.id === editingSongId)?.order ?? maxOrder + 10
: maxOrder + 10;

const songData: SongItem = {
id: songDocId,
contiId: activeContiId,
headerTag: cleanHeader,
title: cleanTitle,
key: modalKey.trim() ? modalKey.trim() : null,
bpm: modalBpm.trim() ? parseInt(modalBpm.trim(), 10) : null,
comment: modalComment.trim(),
lyrics: modalLyrics,
youtubeUrl: modalYoutubeUrl.trim(),
sheetUrls: finalSheets,
order: songOrder,
};

await setDoc(doc(db, 'songs_v2', songDocId), songData);

await setDoc(
doc(db, 'song_library', libDocId),
{
id: libDocId,
title: cleanTitle,
key: modalKey.trim() ? modalKey.trim() : null,
bpm: modalBpm.trim() ? parseInt(modalBpm.trim(), 10) : null,
comment: modalComment.trim(),
lyrics: modalLyrics,
youtubeUrl: modalYoutubeUrl.trim(),
sheetUrls: finalSheets,
updatedAt: Date.now(),
},
{ merge: true }
);

      if (isLibraryLoaded) {
        setLibrarySongs((prev) => {
          const filtered = prev.filter((s) => s.id !== libDocId);
          return [
            {
              id: libDocId,
              title: cleanTitle,
              key: modalKey.trim() ? modalKey.trim() : null,
              bpm: modalBpm.trim() ? parseInt(modalBpm.trim(), 10) : null,
              comment: modalComment.trim(),
              lyrics: modalLyrics,
              youtubeUrl: modalYoutubeUrl.trim(),
              sheetUrls: finalSheets,
              updatedAt: Date.now(),
            },
            ...filtered,
          ];
        });
      }

handleCloseModal();
} catch (err: any) {
alert('저장 실패: ' + (err?.message || '네트워크 상태 확인'));
} finally {
setIsProcessing(false);
}
};

const handleDeleteSong = async (songId: string) => {
if (!confirm('이 곡을 삭제하시겠습니까?')) return;
try {
await deleteDoc(doc(db, 'songs_v2', songId));
await deleteDoc(doc(db, 'drawings_v2', songId));
if (viewingSongId === songId) setViewingSongId(null);
} catch (e) {
alert('삭제 중 오류 발생');
}
};

const initCanvas = () => {
const img = imageRef.current;
const canvas = canvasRef.current;
if (!img || !canvas) return;

canvas.width = img.naturalWidth || 800;
canvas.height = img.naturalHeight || 1100;
};

const getCanvasCoords = (e: React.MouseEvent | React.TouchEvent) => {
const canvas = canvasRef.current;
if (!canvas) return { x: 0, y: 0 };
const rect = canvas.getBoundingClientRect();
const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
return {
x: ((clientX - rect.left) * canvas.width) / rect.width,
y: ((clientY - rect.top) * canvas.height) / rect.height,
};
};

const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
if (!isDrawingMode || viewMode === 'lyrics') return;
const ctx = canvasRef.current?.getContext('2d');
if (!ctx) return;
const { x, y } = getCanvasCoords(e);

if (currentTool === 'breath') {
ctx.globalCompositeOperation = 'source-over';
ctx.fillStyle = penColor;
ctx.strokeStyle = penColor;
ctx.lineWidth = 3.5;
ctx.lineCap = 'round';
ctx.lineJoin = 'round';

ctx.beginPath();
ctx.moveTo(x - 6, y - 10);
ctx.lineTo(x, y);
ctx.lineTo(x + 9, y - 14);
ctx.stroke();

isDrawing.current = true;
stopDraw();
return;
}

isDrawing.current = true;
isLocalDrawing.current = true;
ctx.beginPath();
ctx.moveTo(x, y);

if (currentTool === 'eraser') {
ctx.globalCompositeOperation = 'destination-out';
ctx.lineWidth = 36;
ctx.lineCap = 'round';
} else if (currentTool === 'highlighter') {
ctx.globalCompositeOperation = 'multiply';
ctx.strokeStyle = `${penColor}33`;
ctx.lineWidth = 24;
ctx.lineCap = 'square';
} else {
ctx.globalCompositeOperation = 'source-over';
ctx.strokeStyle = penColor;
ctx.lineWidth = 5;
ctx.lineCap = 'round';
}
};

const onDraw = (e: React.MouseEvent | React.TouchEvent) => {
if (!isDrawingMode || !isDrawing.current || viewMode === 'lyrics' || currentTool === 'breath') return;
const ctx = canvasRef.current?.getContext('2d');
if (!ctx) return;
const { x, y } = getCanvasCoords(e);
ctx.lineTo(x, y);
ctx.stroke();
};

const stopDraw = async () => {
if (!isDrawing.current || viewMode === 'lyrics') return;
isDrawing.current = false;
const canvas = canvasRef.current;
const ctx = canvas?.getContext('2d');
if (!ctx || !canvas || !viewingSongId) {
isLocalDrawing.current = false;
return;
}
history.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));

try {
const pageDrawId = `${viewingSongId}_p${currentPageIndex}`;
const dataUrl = canvas.toDataURL('image/png');
await setDoc(doc(db, 'drawings_v2', pageDrawId), {
drawingData: dataUrl,
updatedAt: Date.now(),
});
} catch (e) {
console.warn('필기 동기화 오류:', e);
} finally {
isLocalDrawing.current = false;
}
};

const handleClearDrawing = async () => {
if (!confirm(`현재 페이지(${currentPageIndex + 1}p)의 필기를 지우시겠습니까?`)) return;
const canvas = canvasRef.current;
const ctx = canvas?.getContext('2d');
if (!ctx || !canvas || !viewingSongId) return;

ctx.clearRect(0, 0, canvas.width, canvas.height);
history.current = [];
try {
const pageDrawId = `${viewingSongId}_p${currentPageIndex}`;
await deleteDoc(doc(db, 'drawings_v2', pageDrawId));
} catch (e) {
console.error(e);
}
};

const renderCalendarDays = () => {
const year = currentCalMonth.getFullYear();
const month = currentCalMonth.getMonth();
const firstDay = new Date(year, month, 1).getDay();
const lastDate = new Date(year, month + 1, 0).getDate();

const days = [];
for (let i = 0; i < firstDay; i++) {
days.push(<div key={`empty-${i}`} className="h-9" />);
}

for (let d = 1; d <= lastDate; d++) {
const dateObj = new Date(year, month, d);
const dateStr = formatDateToStr(dateObj);
const isSunday = dateObj.getDay() === 0;
const isSelected = calendarSelectedDate === dateStr;

days.push(
<button
key={d}
type="button"
onClick={() => handleSelectCalendarDate(dateObj)}
className={`h-9 w-full rounded-xl flex flex-col items-center justify-center font-semibold text-xs transition-all ${
           isSelected
             ? 'bg-[#B89C70] text-white font-bold shadow-md shadow-[#B89C70]/25 scale-105'
             : isSunday
             ? isDark
               ? 'text-[#E07A5F] hover:bg-[#2F2C28] font-bold'
               : 'text-[#D96A4E] hover:bg-[#FBEBE7] font-bold'
             : isDark
             ? 'text-neutral-200 hover:bg-[#2F2C28]'
             : 'text-[#3E3A36] hover:bg-[#EFECE4]'
         }`}
>
<span>{d}</span>
{isSunday && !isSelected && (
<span className="w-1 h-1 bg-[#D96A4E] rounded-full mt-0.5"></span>
)}
</button>
);
}
return days;
};

if (!mounted) {
return (
<div className="min-h-screen flex items-center justify-center bg-[#F7F5F0] dark:bg-[#1A1816] text-[#7F7B74] text-sm font-medium">
950 찬양팀 Hub 불러오는 중...
</div>
);
}

const isDark = theme === 'dark';
const bgClass = isDark ? 'bg-[#1A1816] text-[#EDEAE1]' : 'bg-[#F7F5F0] text-[#2C2A28]';
const cardBgClass = isDark ? 'bg-[#242220] border-[#38342F] shadow-md' : 'bg-white border-[#E8E3D8] shadow-[0_4px_16px_rgba(160,145,120,0.08)]';
const subCardBg = isDark ? 'bg-[#2F2C29] border-[#443F38] text-neutral-200 hover:bg-[#3A3630]' : 'bg-[#F0EDE5] border-[#E2DDD2] text-[#4A4641] hover:bg-[#E8E4DA]';
const inputBgClass = isDark ? 'bg-[#2A2724] border-[#3D3833] text-white placeholder-neutral-500' : 'bg-[#FCFAF7] border-[#DDD7CB] text-[#2C2A28] placeholder-[#9E988D]';

const textTitleClass = isDark ? 'text-[#EDEAE1]' : 'text-[#2C2A28]';
const textSubClass = isDark ? 'text-[#9E988D]' : 'text-[#7F7B74]';
const goldAccentText = isDark ? 'text-[#D4AF77]' : 'text-[#9C7E52]';
const goldAccentBtn = 'bg-[#B89C70] hover:bg-[#A88B58] text-white';
// 🌟 프리미엄 엘리베이티드 카드 톤 (콘티 곡 카드 · 찬양 보관소 카드 공용): 미색 그라데이션 + 은은한 컬러 그림자
const premiumRowCardClass = isDark
? 'bg-gradient-to-br from-[#242220] to-[#2B2419] border-[#4A3D22]/40 shadow-[0_10px_26px_-18px_rgba(217,198,160,0.4)]'
: 'bg-gradient-to-br from-white to-[#FBF5E9] border-[#B89C70]/20 shadow-[0_10px_26px_-18px_rgba(139,111,71,0.4)]';

  // ==========================================
  // 1. 악보 & 가사 뷰어 화면
  // ==========================================
if (viewingSong) {
const validSheets = (viewingSong.sheetUrls || []).map(formatImageUrl).filter(Boolean);
const totalPages = validSheets.length;
const currentSheetUrl = validSheets[currentPageIndex] || validSheets[0] || '';

return (
<div
style={{ overscrollBehavior: 'none' }}
onTouchStart={handleTouchStartViewer}
onTouchMove={handleTouchMoveViewer}
onTouchEnd={handleTouchEndViewer}
className={`fixed inset-0 z-50 flex flex-col h-[100dvh] w-full select-none overflow-hidden touch-none ${
         isDark ? 'bg-[#181716] text-[#EDEAE1]' : 'bg-[#EDEAE1] text-[#2C2A28]'
       }`}
>
<header
className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
           showViewerControls ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-full pointer-events-none'
         } ${
           isDark
             ? 'bg-[#242220]/95 border-b border-[#38342F] text-[#EDEAE1]'
             : 'bg-[#F7F5F0]/95 border-b border-[#E2DDD2] text-[#2C2A28]'
         } shadow-sm backdrop-blur-md`}
style={{ paddingTop: 'max(env(safe-area-inset-top), 10px)' }}
>
<div className="max-w-4xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
            
<div className="flex items-center gap-1.5 shrink-0">
<button
onClick={() => {
setViewingSongId(null);
setCurrentPageIndex(0);
setViewMode('sheet');
setScale(1.0);
setPosition({ x: 0, y: 0 });
}}
className={`w-9 h-9 rounded-xl flex items-center justify-center transition active:scale-95 border ${
                 isDark
                   ? 'bg-[#2F2C29] border-[#443F38] text-neutral-200 hover:text-white'
                   : 'bg-white border-[#E2DDD2] text-[#4A4641] hover:bg-[#F0EDE5]'
               }`}
title="목록으로 나가기"
>
<ChevronLeft className="w-5 h-5" />
</button>

{viewingSong.key && (
<span className={`px-2 py-1 text-xs font-bold rounded-lg border shadow-xs ${
                 isDark
                   ? 'bg-[#3A3022] border-[#735A33]/60 text-[#E5C492]'
                   : 'bg-[#F4ECE1] border-[#DEC8A2] text-[#8C6D3E]'
               }`}>
{viewingSong.key} Key
</span>
)}

{viewingSong.bpm && (
<span className={`text-xs font-semibold hidden md:inline-flex px-1.5 py-0.5 rounded-md border ${
                 isDark ? 'bg-[#2A2724] border-[#3D3833] text-neutral-300' : 'bg-white border-[#E2DDD2] text-[#7F7B74]'
               }`}>
♩ {viewingSong.bpm}
</span>
)}
</div>

<div className="min-w-0 flex-1 px-2 text-center flex flex-col items-center justify-center">
<div className="flex items-center justify-center gap-1.5 max-w-full">
{currentSongs.length > 0 && currentSongIndex !== -1 && (
<span className={`text-[11px] font-bold px-1.5 py-0.5 rounded-md border shrink-0 ${
                   isDark ? 'bg-[#2A2724] border-[#3D3833] text-neutral-400' : 'bg-[#EFECE4] border-[#DDD7CB] text-[#7F7B74]'
                 }`}>
{currentSongIndex + 1}/{currentSongs.length}
</span>
)}
<h2 className={`font-bold text-sm sm:text-base truncate ${textTitleClass}`}>
{viewingSong.title}
</h2>
</div>

{viewingSong.comment && (
<p className={`text-[11px] sm:text-xs font-semibold truncate max-w-sm mt-0.5 flex items-center gap-1 ${goldAccentText}`}>
<MessageSquare className="w-3 h-3 shrink-0" />
<span className="truncate">{viewingSong.comment}</span>
</p>
)}
</div>

<div className="flex items-center gap-1.5 shrink-0">
{viewingSong.youtubeUrl && (
<button
onClick={() => handleOpenPipPlayer(viewingSong.youtubeUrl, viewingSong.title)}
className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 border shadow-xs bg-[#FBEBE7] dark:bg-[#471E1E]/60 border-[#F5C7BD] dark:border-[#783636]/60 text-[#D96A4E] dark:text-[#E5A1A1] hover:bg-[#F7DDD7]"
title="유튜브 미니플레이어 재생"
>
<Youtube className="w-4 h-4 text-[#D96A4E]" />
<span className="hidden sm:inline">영상</span>
</button>
)}

<button
onClick={() => setViewMode(viewMode === 'sheet' ? 'lyrics' : 'sheet')}
className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 border shadow-xs ${
                 viewMode === 'lyrics'
                   ? 'bg-[#8E7DBE] border-[#8E7DBE] text-white'
                   : isDark
                   ? 'bg-[#322345] border-[#584175]/60 text-[#C5B3DC] hover:bg-[#3D2C54]'
                   : 'bg-[#F2EDF6] border-[#DDD2E8] text-[#6F5B8B] hover:bg-[#E8DFF0]'
               }`}
>
{viewMode === 'sheet' ? <BookOpen className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
<span className="hidden xs:inline">{viewMode === 'sheet' ? '가사' : '악보'}</span>
</button>

{viewMode === 'sheet' && currentSheetUrl && (
<button
onClick={() => {
setIsDrawingMode(!isDrawingMode);
if (!isDrawingMode) {
setScale(1.0);
setPosition({ x: 0, y: 0 });
}
}}
className={`flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 border shadow-xs ${
                   isDrawingMode
                     ? 'bg-[#B89C70] border-[#9C7E52] text-white shadow-[#B89C70]/20 shadow-sm'
                     : isDark
                     ? 'bg-[#2F2C29] border-[#443F38] text-neutral-200 hover:text-white'
                     : 'bg-white border-[#E2DDD2] text-[#4A4641] hover:bg-[#F0EDE5]'
                 }`}
>
<PenTool className="w-3.5 h-3.5" />
<span className="hidden xs:inline">{isDrawingMode ? '완료' : '필기'}</span>
</button>
)}

{viewMode === 'sheet' && (
<div className={`flex items-center rounded-xl p-0.5 border ${
                 isDark ? 'bg-[#2A2724] border-[#3D3833]' : 'bg-white border-[#E2DDD2]'
               }`}>
<button
onClick={() => {
setScale((s) => {
const next = Math.max(s - 0.2, 0.8);
if (next <= 1.0) setPosition({ x: 0, y: 0 });
return next;
});
}}
className={`w-7 h-7 flex items-center justify-center text-xs font-bold transition ${
                     isDark ? 'text-neutral-300 hover:text-white' : 'text-[#4A4641] hover:text-black'
                   }`}
>
-
</button>
{scale > 1.05 && (
<button
onClick={() => {
setScale(1.0);
setPosition({ x: 0, y: 0 });
}}
className="px-1.5 h-7 flex items-center justify-center text-[10px] font-bold text-[#9C7E52] hover:underline"
title="100% 원본 비율로 복귀"
>
100%
</button>
)}
<button
onClick={() => setScale((s) => Math.min(s + 0.2, 3.0))}
className={`w-7 h-7 flex items-center justify-center text-xs font-bold transition ${
                     isDark ? 'text-neutral-300 hover:text-white' : 'text-[#4A4641] hover:text-black'
                   }`}
>
+
</button>
</div>
)}
</div>

</div>
</header>

{viewMode === 'sheet' && isDrawingMode && (
<div
className={`fixed top-16 sm:top-20 inset-x-0 z-40 flex justify-center transition-all duration-300 pointer-events-none ${
             showViewerControls ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-3'
           }`}
style={{ paddingTop: 'max(env(safe-area-inset-top), 10px)' }}
>
<div className={`pointer-events-auto flex items-center gap-2 p-1.5 rounded-2xl border shadow-xl backdrop-blur-xl ${
             isDark ? 'bg-[#242220]/95 border-[#38342F] text-white' : 'bg-white/95 border-[#E2DDD2] text-slate-800'
           }`}>
<div className={`flex items-center p-0.5 rounded-xl gap-0.5 border ${
               isDark ? 'bg-[#2A2724] border-[#3D3833]' : 'bg-[#F0EDE5] border-[#E2DDD2]'
             }`}>
<button
onClick={() => setCurrentTool('pen')}
className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                   currentTool === 'pen' ? 'bg-[#B89C70] text-white shadow-xs' : textSubClass
                 }`}
>
펜
</button>
<button
onClick={() => setCurrentTool('highlighter')}
className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                   currentTool === 'highlighter' ? 'bg-[#D4A373] text-white shadow-xs' : textSubClass
                 }`}
>
형광펜
</button>
<button
onClick={() => setCurrentTool('breath')}
className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                   currentTool === 'breath' ? 'bg-[#588B76] text-white shadow-xs' : textSubClass
                 }`}
title="터치한 자리에 숨표(V) 표시"
>
<span>숨표 V</span>
</button>
<button
onClick={() => setCurrentTool('eraser')}
className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                   currentTool === 'eraser' ? 'bg-[#545C6D] text-white shadow-xs' : textSubClass
                 }`}
>
지우개
</button>
</div>

<div className={`flex items-center gap-1.5 px-2 py-1 rounded-xl border ${
               isDark ? 'bg-[#2A2724] border-[#3D3833]' : 'bg-[#F0EDE5] border-[#E2DDD2]'
             }`}>
{['#B89C70', '#D96A4E', '#588B76', '#416279', '#2C2A28'].map((color) => (
<button
key={color}
onClick={() => setPenColor(color)}
style={{ backgroundColor: color }}
className={`w-4 h-4 rounded-full transition-transform ${
                     penColor === color ? 'scale-125 ring-2 ring-[#B89C70] shadow-xs' : 'opacity-70 hover:opacity-100'
                   }`}
/>
))}
</div>

<button
onClick={handleClearDrawing}
className={`p-1.5 rounded-xl border transition ${
                 isDark
                   ? 'bg-[#471E1E]/60 border-[#783636]/60 text-[#E5A1A1] hover:bg-[#592626]/60'
                   : 'bg-[#F8EAE8] border-[#ECCBC9] text-[#9E4E4E] hover:bg-[#F2D7D4]'
               }`}
title="현재 페이지 필기 지우기"
>
<RotateCcw className="w-4 h-4" />
</button>
</div>
</div>
)}

<main
ref={containerRef}
onClick={() => {
if (!isDrawingMode && !isPanning.current) setShowViewerControls(!showViewerControls);
}}
style={{ overscrollBehavior: 'contain', touchAction: isDrawingMode ? 'none' : 'none' }}
className={`flex-1 overflow-hidden flex items-center justify-center p-3 pb-24 relative ${
           isDrawingMode ? 'pt-36 sm:pt-40' : 'pt-24 sm:pt-28'
         } ${isDark ? 'bg-[#181716]' : 'bg-[#EDEAE1]'}`}
>
{viewMode === 'lyrics' ? (
<div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl h-full flex flex-col justify-center p-2">
<div className={`w-full h-full rounded-3xl p-5 border shadow-xl flex flex-col ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b mb-3 ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<span className={`text-sm font-bold flex items-center gap-1.5 ${goldAccentText}`}>
<BookOpen className="w-4 h-4" /> 찬양 가사
</span>
<div className="flex items-center gap-2">
<button
type="button"
onClick={() => handleOpenSearchGuide(viewingSong.title)}
className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition ${
                       isDark ? 'bg-[#1D2F3B]/60 border-[#325268]/60 text-[#96B8CE]' : 'bg-[#EBF1F5] border-[#CBDCE6] text-[#416279]'
                     }`}
>
가사 찾기 ↗
</button>
<button
onClick={() => handleCopyLyrics(viewingSong.lyrics || '')}
className={`text-xs font-bold px-2.5 py-1 rounded-lg ${goldAccentBtn} flex items-center gap-1 active:scale-95 transition shadow-xs`}
>
<Copy className="w-3.5 h-3.5" /> 복사
</button>
</div>
</div>

<textarea
value={viewingSong.lyrics || ''}
onChange={(e) => handleUpdateViewingSongLyrics(e.target.value)}
placeholder="등록된 가사가 없습니다. 가사를 입력하거나 붙여넣으세요."
style={{ whiteSpace: 'pre-wrap' }}
className={`w-full flex-1 p-3.5 rounded-2xl border text-base font-normal leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B89C70] resize-none ${inputBgClass}`}
/>
</div>
</div>
) : !currentSheetUrl || sheetImgError ? (
<div onClick={(e) => e.stopPropagation()} className={`text-center p-8 rounded-3xl border shadow-xl max-w-sm space-y-3 ${cardBgClass}`}>
<div className="w-12 h-12 rounded-2xl bg-[#DEC8A2]/20 border border-[#DEC8A2]/30 flex items-center justify-center mx-auto text-[#8C6D3E]">
<AlertCircle className="w-6 h-6" />
</div>
<div>
<p className={`font-bold text-base mb-1 ${textTitleClass}`}>
{sheetImgError ? '악보 이미지를 불러올 수 없습니다' : '등록된 악보 이미지가 없습니다'}
</p>
<p className={`text-xs ${textSubClass}`}>
{sheetImgError ? '링크가 만료되었거나 지원되지 않는 이미지 형식입니다.' : '곡 수정 메뉴에서 사진이나 파일로 악보를 등록해주세요.'}
</p>
</div>
<button
type="button"
onClick={() => {
setViewingSongId(null);
setEditOpenedFromBatchSearch(false);
  handleOpenModal(viewingSong);
}}
className={`px-4 py-2 ${goldAccentBtn} rounded-xl text-xs font-bold shadow-xs transition`}
>
+ 악보 이미지 첨부하기
</button>
</div>
) : (
<div
ref={sheetBoxRef}
className="relative origin-center inline-block max-w-full my-auto"
style={{
transform: `translate3d(${position.x}px, ${position.y}px, 0px) scale(${scale})`,
cursor: scale > 1.05 ? 'grab' : 'default',
willChange: 'transform',
}}
>
{/* eslint-disable-next-line @next/next/no-img-element */}
<img
ref={imageRef}
key={currentSheetUrl}
src={currentSheetUrl}
alt={`${viewingSong.title} - ${currentPageIndex + 1}p`}
onLoad={initCanvas}
onError={() => setSheetImgError(true)}
className="max-h-[78vh] w-auto max-w-full object-contain bg-white block select-none pointer-events-none rounded-xl shadow-lg border border-slate-200/80"
/>
<canvas
ref={canvasRef}
onMouseDown={startDraw}
onMouseMove={onDraw}
onMouseUp={stopDraw}
onMouseLeave={stopDraw}
onTouchStart={startDraw}
onTouchMove={onDraw}
onTouchEnd={stopDraw}
style={{ mixBlendMode: 'multiply' }}
className={`absolute inset-0 w-full h-full rounded-xl ${
                 isDrawingMode ? 'cursor-crosshair touch-none' : 'pointer-events-none'
               }`}
/>
</div>
)}
</main>

<footer
className={`fixed inset-x-0 z-50 flex justify-center items-center px-4 pointer-events-none transition-all duration-300 ${
           showViewerControls ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
         } `}
style={{ bottom: 'calc(1rem + max(env(safe-area-inset-bottom, 0px), 12px))' }}
>
<div className={`pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-full border shadow-xl backdrop-blur-xl ${
           isDark ? 'bg-[#242220]/95 border-[#38342F] text-[#EDEAE1]' : 'bg-white/95 border-[#E2DDD2] text-[#2C2A28]'
         }`}>
<button
onClick={handlePrevSong}
disabled={currentSongIndex <= 0}
className={`px-3.5 py-1.5 rounded-full text-xs font-bold disabled:opacity-30 active:scale-95 transition flex items-center gap-1 ${
               isDark ? 'hover:bg-[#2F2C29] text-neutral-200' : 'hover:bg-[#F0EDE5] text-[#2C2A28]'
             }`}
>
<SkipBack className={`w-3.5 h-3.5 ${goldAccentText}`} />
<span>이전 곡</span>
</button>

{viewMode === 'sheet' && totalPages > 1 && (
<div className={`flex items-center gap-1 px-2 border-x ${isDark ? 'border-[#38342F]' : 'border-[#E2DDD2]'}`}>
<button
onClick={() => setCurrentPageIndex((p) => Math.max(p - 1, 0))}
disabled={currentPageIndex === 0}
className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold disabled:opacity-20 hover:bg-[#F0EDE5] dark:hover:bg-[#2F2C29] transition"
>
<ChevronLeft className="w-4 h-4" />
</button>
<span className={`text-xs font-bold ${goldAccentText} px-1 min-w-[34px] text-center`}>
{currentPageIndex + 1}/{totalPages}
</span>
<button
onClick={() => setCurrentPageIndex((p) => Math.min(p + 1, totalPages - 1))}
disabled={currentPageIndex === totalPages - 1}
className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold disabled:opacity-20 hover:bg-[#F0EDE5] dark:hover:bg-[#2F2C29] transition"
>
<ChevronRight className="w-4 h-4" />
</button>
</div>
)}

<button
onClick={handleNextSong}
disabled={currentSongIndex >= currentSongs.length - 1}
className={`px-3.5 py-1.5 rounded-full text-xs font-bold disabled:opacity-30 active:scale-95 transition flex items-center gap-1 ${
               isDark ? 'hover:bg-[#2F2C29] text-neutral-200' : 'hover:bg-[#F0EDE5] text-[#2C2A28]'
             }`}
>
<span>다음 곡</span>
<SkipForward className={`w-3.5 h-3.5 ${goldAccentText}`} />
</button>
</div>
</footer>

{activePipVideoId && (
<div
style={{
transform: `translate3d(${pipPosition.x}px, ${pipPosition.y}px, 0px)`,
touchAction: 'none',
}}
className={`fixed top-0 left-0 z-[100] transition-shadow shadow-2xl rounded-2xl border overflow-hidden backdrop-blur-md ${
             isDark ? 'bg-[#242220]/95 border-[#38342F]' : 'bg-white/95 border-[#DEC8A2]'
           }`}
>
<div
onMouseDown={(e) => handleStartPipDrag(e.clientX, e.clientY)}
onTouchStart={(e) => {
if (e.touches.length === 1) {
handleStartPipDrag(e.touches[0].clientX, e.touches[0].clientY);
}
}}
className={`flex items-center justify-between px-3 py-2 cursor-grab active:cursor-grabbing border-b ${
               isDark ? 'bg-[#2A2724] border-[#38342F] text-white' : 'bg-[#F4ECE1] border-[#E8DFC8] text-[#2C2A28]'
             }`}
>
<div className="flex items-center gap-1.5 min-w-0 pr-2">
<Youtube className="w-4 h-4 text-[#D96A4E] shrink-0" />
<span className="text-xs font-bold truncate max-w-[130px]">{activePipTitle}</span>
</div>
<div className="flex items-center gap-1 shrink-0">
<button
type="button"
onClick={() => setIsPipMinimized(!isPipMinimized)}
className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-[#7F7B74]"
title={isPipMinimized ? '확대' : '최소화'}
>
{isPipMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
</button>
<button
type="button"
onClick={() => setActivePipVideoId(null)}
className="p-1 rounded-lg hover:bg-[#D96A4E] hover:text-white text-[#7F7B74] transition"
title="닫기"
>
<X className="w-3.5 h-3.5" />
</button>
</div>
</div>

{!isPipMinimized && (
<div className="w-[240px] sm:w-[280px] h-[135px] sm:h-[158px] bg-black">
<iframe
src={`https://www.youtube-nocookie.com/embed/${activePipVideoId}?autoplay=1&enablejsapi=1`}
title={activePipTitle}
allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
allowFullScreen
className="w-full h-full border-0"
/>
</div>
)}
</div>
)}
</div>
);
}

  // ==========================================
  // 2. 메인 화면
  // ==========================================
const filteredLibrary = librarySongs.filter((s) => {
const term = (librarySearchTerm || modalLibrarySearch).toLowerCase().trim();
if (!term) return true;
return (
(s.title || '').toLowerCase().includes(term) ||
(s.key || '').toLowerCase().includes(term) ||
(s.lyrics || '').toLowerCase().includes(term)
);
});

const googleSearchSheetUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
   `${modalTitle} ${modalKey ? `${modalKey} Key` : ''} 악보`.trim()
 )}`;

// 🌟 이전에는 p-4 sm:p-6(상하좌우 padding shorthand)와 pb-32(하단 전용 padding)를 한 요소에 같이 썼는데,
// Tailwind가 반응형(sm:) padding shorthand를 기본 유틸리티보다 뒤에 출력하는 바람에 화면 폭이 sm 이상일 때
// sm:p-6의 padding-bottom(24px)이 pb-32(128px)를 덮어써서 목록 맨 아래 항목이 하단 탭바 뒤에 깔려
// 클릭이 안 되는 문제가 있었음. 좌우/상단은 shorthand로, 하단만 별도 pb-*로 분리해서 절대 덮어써지지 않게 함.
return (
<div className={`min-h-[100dvh] transition-colors duration-200 pt-[max(env(safe-area-inset-top),20px)] px-4 sm:px-6 pb-36 sm:pb-40 w-full max-w-[100vw] overflow-x-hidden ${bgClass}`}>
<div className={`mx-auto space-y-4 w-full ${isWide ? (activeTab === 'conti' ? 'max-w-6xl' : 'max-w-3xl') : 'max-w-xl'}`}>
        
<header className="flex items-center justify-between gap-2 px-1 pt-1">
<div className="flex items-center gap-3">
<div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md shadow-[#B89C70]/15 shrink-0 border border-[#DEC8A2]/50">
{/* eslint-disable-next-line @next/next/no-img-element */}
<img src="/praise-team/apple-touch-icon.png?v=3" alt="찬양팀 Hub 아이콘" className="w-full h-full object-cover"
onError={(e) => {
const target = e.currentTarget;
if (!target.src.includes('/praise-team/')) {
target.src = '/apple-touch-icon.png?v=3';
}
}}
/>
</div>
<div>
<h1 className={`text-lg font-bold tracking-tight leading-none ${textTitleClass}`}>950 찬양팀</h1>
<p className={`text-xs mt-1 font-semibold ${textSubClass}`}>Worship Dashboard</p>
</div>
</div>

<div className="flex items-center gap-2">
<button
onClick={handleOpenAddContiModal}
className={`flex items-center gap-1.5 px-4 min-h-[44px] ${goldAccentBtn} rounded-2xl text-xs font-bold shadow-sm transition active:scale-95`}
>
<FolderPlus className="w-4 h-4" />
<span>새 콘티</span>
</button>
<button
onClick={() => setIsSettingsModalOpen(true)}
className={`w-11 h-11 flex items-center justify-center rounded-2xl border transition active:scale-95 ${subCardBg}`}
title="설정 및 관리"
>
<SlidersHorizontal className="w-4 h-4" />
</button>
</div>
</header>

{activeTab === 'conti' && (
<div className={isWide ? 'grid grid-cols-[minmax(300px,360px)_minmax(0,1fr)] gap-5 items-start' : ''}>
{(viewLevel === 'home' || isWide) && (
<div className={`space-y-4 ${isWide ? 'max-h-[calc(100dvh-9.5rem)] overflow-y-auto pr-1 pb-2' : ''}`}>
<div className={`rounded-3xl border p-4 space-y-3 ${cardBgClass}`}>
<div
role="button"
tabIndex={0}
onClick={() => setIsNoticeExpanded((prev) => !prev)}
onKeyDown={(e) => {
if (e.key === 'Enter' || e.key === ' ') {
e.preventDefault();
setIsNoticeExpanded((prev) => !prev);
}
}}
className="flex items-start gap-3 cursor-pointer"
>
<div className={`w-8 h-8 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${isDark ? 'bg-[#42331E]/60' : 'bg-[#F4ECE1]'}`}>
<Bell className="w-4 h-4 text-[#A88B58]" />
</div>
<div className="min-w-0 flex-1">
<div className="flex items-center justify-between w-full text-left">
<span className={`text-xs font-bold ${textSubClass}`}>찬양팀 공지사항</span>
<div className="flex items-center gap-2 shrink-0">
{currentConti && (
<button
type="button"
onClick={(e) => {
e.stopPropagation();
setNoticeInput(currentNotice);
setIsNoticeModalOpen(true);
}}
className={`text-xs font-bold ${goldAccentText} hover:underline`}
>
공지 작성 ↗
</button>
)}
{isNoticeExpanded ? (
<ChevronUp className={`w-3.5 h-3.5 ${textSubClass}`} />
) : (
<ChevronDown className={`w-3.5 h-3.5 ${textSubClass}`} />
)}
</div>
</div>
{isNoticeExpanded ? (
<p className={`text-sm font-medium mt-1 whitespace-pre-wrap leading-relaxed ${textTitleClass}`}>
{currentNotice || '등록된 예배 공지사항이 없습니다.'}
</p>
) : (
<p className={`text-xs mt-1 truncate ${textSubClass}`}>
{currentNotice || '등록된 예배 공지사항이 없습니다.'}
</p>
)}
</div>
</div>

{currentConti && (
<div className={`border-t pt-3 flex items-center justify-between gap-2 flex-wrap ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<div className="flex items-center gap-1.5 text-xs font-bold">
<span className={`px-2.5 py-1 rounded-xl flex items-center gap-1 ${isDark ? 'bg-[#1C3626]/60 text-[#9ACDB0]' : 'bg-[#ECF3ED] text-[#446F54]'}`}>
<CheckCircle2 className="w-3.5 h-3.5" /> 참석 {yesCount}
</span>
<span className={`px-2.5 py-1 rounded-xl flex items-center gap-1 ${isDark ? 'bg-[#471E1E]/60 text-[#E5A1A1]' : 'bg-[#F8EAE8] text-[#9E4E4E]'}`}>
<XCircle className="w-3.5 h-3.5" /> 불참 {noCount}
</span>
<span className={`px-2.5 py-1 rounded-xl flex items-center gap-1 ${isDark ? 'bg-[#42331E]/60 text-[#E5C492]' : 'bg-[#F4ECE1] text-[#8C6D3E]'}`}>
<HelpCircle className="w-3.5 h-3.5" /> 미정 {maybeCount}
</span>
</div>

<button
onClick={() => setIsAttendanceModalOpen(true)}
className={`px-3 py-1.5 ${goldAccentBtn} rounded-xl text-xs font-bold shadow-xs transition active:scale-95`}
>
출석 체크
</button>
</div>
)}
</div>

<div className="space-y-2.5">
<div className="flex items-center justify-between px-1">
<h2 className={`text-sm font-bold flex items-center gap-1.5 ${textTitleClass}`}>
<Calendar className="w-4 h-4 text-[#B89C70]" />
다가오는 예배 일정
</h2>
<span className={`text-xs font-bold px-2.5 py-0.5 rounded-lg ${isDark ? 'bg-[#42331E]/60 text-[#E5C492]' : 'bg-[#F4ECE1] text-[#8C6D3E]'}`}>
{upcomingContis.length}개 예정
</span>
</div>

{upcomingContis.length === 0 ? (
<div className={`text-center py-10 border rounded-3xl text-sm px-4 ${cardBgClass} ${textSubClass}`}>
예정된 예배 일정이 없습니다. 상단 <span className="text-[#A88B58] font-bold">[+ 새 콘티]</span>를 눌러 다가올 예배를 등록해보세요.
</div>
) : (
upcomingContis.map((c) => {
                  const songCount = allSongs.filter((s) => s.contiId === c.id).length;
                  const singers = c.assignedSingers || [];

return (
<div
key={c.id}
onClick={() => {
setSelectedContiId(c.id);
setViewLevel('detail');
}}
className={`p-4 rounded-3xl border transition active:scale-[0.99] cursor-pointer hover:border-[#B89C70]/60 flex items-center justify-between gap-3 ${cardBgClass} ${isWide && currentConti?.id === c.id ? 'ring-2 ring-[#B89C70]/70 border-[#B89C70]/60' : ''}`}
>
<div className="min-w-0 flex-1 space-y-1">
<div className="flex items-center gap-2 flex-wrap">
<span className={`px-2 py-0.5 text-xs font-bold rounded-lg ${isDark ? 'bg-[#42331E]/60 text-[#E5C492]' : 'bg-[#F4ECE1] text-[#8C6D3E]'}`}>
{c.date}
</span>
                          <span className={`text-xs font-semibold ${textSubClass}`}>
                            {songCount}곡 수록
                          </span>
</div>

<h3 className={`text-base font-bold truncate ${goldAccentText}`}>
{getContiDisplayTitle(c)}
</h3>

                        {singers.length > 0 && (
<div className={`flex items-center gap-1.5 text-xs truncate ${textSubClass}`}>
<Mic className="w-3.5 h-3.5 text-[#B89C70] shrink-0" />
                            <span className="truncate">싱어: {singers.join(', ')}</span>
</div>
)}
</div>

<div className={`flex items-center gap-1 ${goldAccentText} font-bold text-xs shrink-0 pl-2`}>
<span>콘티 보기</span>
<ArrowRight className="w-4 h-4" />
</div>
</div>
);
})
)}
</div>

{pastContis.length > 0 && (
<div className="space-y-2.5 pt-2">
<button
type="button"
onClick={() => setShowPastContis(!showPastContis)}
className={`w-full p-3 rounded-2xl border flex items-center justify-between transition active:scale-98 ${subCardBg}`}
>
<div className="flex items-center gap-2">
<History className="w-4 h-4 text-[#7F7B74]" />
<span className={`text-xs sm:text-sm font-bold ${textTitleClass}`}>
지난 예배 콘티 ({pastContis.length}개)
</span>
</div>
{showPastContis ? (
<ChevronUp className="w-4 h-4 text-[#7F7B74]" />
) : (
<ChevronDown className="w-4 h-4 text-[#7F7B74]" />
)}
</button>

{showPastContis && (
<div className="space-y-2 pl-1">
{pastContis.map((c) => {
                      const songCount = allSongs.filter((s) => s.contiId === c.id).length;
return (
<div
key={c.id}
onClick={() => {
setSelectedContiId(c.id);
setViewLevel('detail');
}}
className={`p-3.5 rounded-2xl border transition active:scale-[0.99] cursor-pointer flex items-center justify-between gap-3 ${cardBgClass}`}
>
<div className="min-w-0 flex-1 space-y-0.5">
<div className="flex items-center gap-2">
<span className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${isDark ? 'bg-[#2A2724] text-neutral-300' : 'bg-[#EFECE4] text-[#7F7B74]'}`}>
{c.date}
</span>
                              <span className="text-[11px] text-[#9E988D]">
                                {songCount}곡
                              </span>
</div>
<h4 className={`text-sm font-bold truncate ${textTitleClass}`}>
{getContiDisplayTitle(c)}
</h4>
</div>

<div className="flex items-center gap-1 text-[#7F7B74] font-semibold text-xs shrink-0">
<span>보기</span>
<ArrowRight className="w-3.5 h-3.5" />
</div>
</div>
);
})}
</div>
)}
</div>
)}

</div>
)}

        {/* 콘티 상세 곡 목록 */}
{(viewLevel === 'detail' || isWide) && currentConti && (
<div className="space-y-3.5 min-w-0">
<div className="flex items-center justify-between px-1 flex-wrap gap-2">
<button
onClick={() => setViewLevel('home')}
className={`${isWide ? 'hidden ' : ''}flex items-center gap-1.5 px-3.5 py-2 border rounded-2xl text-xs font-bold transition active:scale-95 ${subCardBg}`}
>
<ChevronLeft className="w-4 h-4" />
<span>목록으로</span>
</button>

<div className="flex items-center gap-2">
<button
onClick={() => setIsBatchImportModalOpen(true)}
className={`flex items-center gap-1 px-3 py-1.5 border rounded-2xl text-xs font-bold transition active:scale-95 shadow-xs ${
                   isDark ? 'bg-[#3A3022] border-[#735A33] text-[#E5C492]' : 'bg-[#F4ECE1] border-[#DEC8A2] text-[#8C6D3E]'
                 }`}
                  title="에버노트 텍스트 붙여넣기로 일괄 생성 및 보관소 자동 매칭"
>
<FileSpreadsheet className="w-3.5 h-3.5" />
<span>에버노트 일괄등록</span>
</button>

              <button
                onClick={() => setIsBatchSearchModalOpen(true)}
                className={`flex items-center gap-1 px-3 py-1.5 border rounded-2xl text-xs font-bold transition active:scale-95 shadow-xs ${
                  isDark ? 'bg-[#1D2F3B] border-[#325268] text-[#96B8CE]' : 'bg-[#EBF1F5] border-[#CBDCE6] text-[#416279]'
                }`}
                title="콘티 안의 모든 곡의 가사/악보 검색 링크를 한 화면에 모아서 보여줍니다"
              >
                <Search className="w-3.5 h-3.5" />
                <span>검색 모아보기</span>
              </button>

<button
onClick={() => { setEditOpenedFromBatchSearch(false); handleOpenModal(); }}
className={`flex items-center gap-1 px-3.5 py-1.5 ${goldAccentBtn} rounded-2xl text-xs font-bold shadow-xs transition active:scale-95`}
>
<Plus className="w-3.5 h-3.5" />
<span>곡 추가</span>
</button>
</div>
</div>

<div className={`p-4 rounded-3xl border space-y-2.5 ${cardBgClass}`}>
<div className="flex items-center justify-between">
<div className="flex items-center gap-2 min-w-0">
<Calendar className="w-4 h-4 text-[#B89C70]" />
<h2 className={`text-base font-bold truncate ${textTitleClass}`}>{currentConti.title}</h2>

<div className="flex items-center gap-1 shrink-0">
<button
onClick={handleEditContiTitle}
className={`p-1 border rounded-lg transition ${subCardBg}`}
title="콘티 제목 수정"
>
<Edit3 className="w-3.5 h-3.5 text-[#B89C70]" />
</button>
<div className={`w-px h-4 mx-0.5 ${isDark ? 'bg-[#443F38]' : 'bg-[#E2DDD2]'}`} />
<button
onClick={handleDeleteConti}
className={`p-1 border rounded-lg transition opacity-70 hover:opacity-100 ${isDark ? 'bg-[#2F2C29] text-[#E5A1A1] hover:text-rose-200' : 'bg-[#F8EAE8] text-[#9E4E4E] hover:text-[#D96A4E]'}`}
title="이 콘티 전체 삭제"
>
<Trash2 className="w-3.5 h-3.5" />
</button>
</div>
</div>

<button
onClick={handleOpenSingerModal}
className={`text-xs font-bold ${goldAccentText} hover:underline shrink-0`}
>추출된
  
+ 싱어 관리
</button>
</div>

{assignedSingers.length > 0 && (
<div className="flex flex-wrap gap-1.5 pt-1">
{assignedSingers.map((singer) => (
<span
key={singer}
className={`px-2.5 py-0.5 rounded-lg font-bold text-xs flex items-center gap-1 ${isDark ? 'bg-[#42331E]/60 text-[#E5C492] border border-[#735A33]/50' : 'bg-[#F4ECE1] text-[#8C6D3E] border border-[#DEC8A2]'}`}
>
<Mic className="w-3 h-3" /> {singer}
</span>
))}
</div>
)}

{customNote && (
<p className={`text-xs pt-1 border-t ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'} ${textSubClass}`}>
📝 {customNote}
</p>
)}
</div>

<div className="space-y-2.5 relative select-none w-full">
{currentSongs.length === 0 ? (
<div className={`text-center py-12 border rounded-3xl text-sm px-4 ${cardBgClass} ${textSubClass}`}>
등록된 찬양 곡이 없습니다. 상단 <span className="text-[#A88B58] font-bold">[에버노트 일괄등록]</span>을 눌러 콘티를 바로 붙여넣어 보세요.
</div>
) : (
currentSongs.map((song, idx) => {
const isBeingDragged = draggedIdx === idx;
const isDropTarget = dropTargetIdx === idx && draggedIdx !== null;
const isLyricsExpanded = expandedLyricsSongId === song.id;
const tagStyle = getTagStyle(song.headerTag);
const tagGradient = TAG_CHIP_GRADIENTS[(tagStyle as any)?.colorKey] || TAG_CHIP_GRADIENTS.amber;

return (
<div key={song.id} data-song-index={idx} className="relative flex flex-col w-full">
{isDropTarget && !isBeingDragged && (
<div className="absolute -top-1 inset-x-0 h-1 bg-[#B89C70] rounded-full z-10 animate-pulse" />
)}

<div
className={`flex flex-col border transition-all duration-150 overflow-hidden w-full ${
                         isLyricsExpanded ? 'rounded-3xl ring-2 ring-[#B89C70]/70' : 'rounded-3xl'
                       } ${
                         isBeingDragged
                           ? 'opacity-20 border-dashed border-neutral-500 scale-[0.98]'
                           : premiumRowCardClass
                       }`}
>
<div className="flex flex-col w-full p-3.5 sm:p-4 gap-2.5">
<div className="flex items-start justify-between gap-2.5">
<div
onClick={() => {
                              setSelectedContiId(song.contiId);
setViewingSongId(song.id);
setCurrentPageIndex(0);
setViewMode('sheet');
setShowViewerControls(true);
setScale(1.0);
setPosition({ x: 0, y: 0 });
}}
className="flex items-start gap-2.5 min-w-0 flex-1 cursor-pointer group"
>
<div
onClick={(e) => {
e.stopPropagation();
}}
onTouchStart={(e) => handleTouchStart(idx, e)}
onTouchMove={handleTouchMove}
onTouchEnd={endDragAction}
onMouseDown={(e) => handleMouseDown(idx, e)}
style={{ touchAction: 'none' }}
className={`p-1 -m-1 mt-0.5 cursor-grab active:cursor-grabbing shrink-0 transition ${isDark ? 'text-neutral-500 hover:text-white' : 'text-[#9E988D] hover:text-[#B89C70]'}`}
title="길게 눌러 순서 변경"
>
<GripVertical className="w-5 h-5" />
</div>

<div className="min-w-0 flex-1 space-y-1">
{song.headerTag && tagStyle && (
<span
className="inline-block px-2.5 py-0.5 text-xs font-bold rounded-full shrink-0 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.3),0_3px_8px_-4px_rgba(0,0,0,0.35)]"
style={{ backgroundImage: `linear-gradient(155deg, ${tagGradient[0]}, ${tagGradient[1]})` }}
>
{song.headerTag}
</span>
)}

<h3 className={`text-base sm:text-lg font-bold leading-snug break-words transition group-hover:text-[#A88B58] ${textTitleClass}`}>
{song.title}
</h3>

<div className="flex items-center gap-1.5 flex-wrap">
{song.key && (
<span className={`flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded-full border shrink-0 font-mono tracking-wide ${
                                   isDark
                                     ? 'bg-gradient-to-br from-[#2A241C] to-[#332B1E] border-[#7A5E33]/50 text-[#E5C492]'
                                     : 'bg-gradient-to-br from-white to-[#FBF3E3] border-[#DEC8A2] text-[#8C6D3E]'
                                 }`}>
{song.key} Key
</span>
)}

{song.sheetUrls && song.sheetUrls.length > 1 && (
<span className={`flex items-center gap-0.5 px-1.5 py-0.5 text-xs font-semibold rounded-full shrink-0 border ${
                                   isDark
                                     ? 'bg-[#2A2724] border-[#3D3833] text-neutral-300'
                                     : 'bg-[#EFECE4] border-[#DDD7CB] text-[#7F7B74]'
                                 }`}>
<Layers className="w-3 h-3" /> {song.sheetUrls.length}p
</span>
)}
</div>

{song.comment && (
<div className={`flex items-center gap-1 text-xs font-semibold ${goldAccentText}`}>
<MessageSquare className="w-3.5 h-3.5 shrink-0" />
<span className="truncate">{song.comment}</span>
</div>
)}
</div>
</div>

{song.youtubeUrl && (
<button
onClick={(e) => {
e.stopPropagation();
handleOpenPipPlayer(song.youtubeUrl, song.title);
}}
className="p-1.5 border rounded-xl transition active:scale-95 flex items-center justify-center shadow-xs bg-[#F8EAE8] dark:bg-[#471E1E]/60 border-[#ECCBC9] dark:border-[#783636]/60 text-[#9E4E4E] dark:text-[#E5A1A1] hover:bg-[#F2D7D4] shrink-0"
title="유튜브 미니플레이어 재생"
>
<Youtube className="w-4 h-4 text-[#D96A4E]" />
</button>
)}
</div>

<div className={`flex items-center justify-between pt-2.5 border-t border-dashed ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<span className={`text-[11px] font-semibold ${textSubClass}`}>{idx + 1}번째 곡</span>

{isReordering ? (
<div className="flex items-center gap-1">
<button
onClick={() => executeReorder(idx, idx - 1)}
disabled={idx === 0}
className={`px-2.5 py-1 rounded-xl border text-xs font-bold disabled:opacity-20 ${subCardBg}`}
>
위로
</button>
<button
onClick={() => executeReorder(idx, idx + 1)}
disabled={idx === currentSongs.length - 1}
className={`px-2.5 py-1 rounded-xl border text-xs font-bold disabled:opacity-20 ${subCardBg}`}
>
아래로
</button>
</div>
) : (
<div className={`flex items-center gap-0.5 p-1 rounded-full border ${
                                   isDark
                                     ? 'bg-gradient-to-br from-[#2A2724] to-[#332D24] border-[#4A3D22]/40 shadow-[0_3px_10px_-5px_rgba(0,0,0,0.5)]'
                                     : 'bg-gradient-to-br from-white to-[#FBF5E9] border-[#B89C70]/25 shadow-[0_3px_10px_-5px_rgba(139,111,71,0.35)]'
                                 }`}>
<button
onClick={() => handleToggleLyricsExpand(song.id)}
className={`p-1.5 rounded-full transition active:scale-95 flex items-center justify-center ${
                                   isLyricsExpanded
                                     ? 'text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]'
                                     : isDark
                                     ? 'text-[#C5B3DC] hover:bg-white/5'
                                     : 'text-[#6F5B8B] hover:bg-black/5'
                                 }`}
style={isLyricsExpanded ? { backgroundImage: 'linear-gradient(155deg,#D9BE8C,#B89C70)' } : undefined}
title={isLyricsExpanded ? '가사 접기' : '가사 펼치기'}
>
<BookOpen className="w-4 h-4" />
</button>

<span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-[#4A3D22]/50' : 'bg-[#B89C70]/25'}`} />

<button
onClick={() => { setEditOpenedFromBatchSearch(false); handleOpenModal(song); }}
className={`p-1.5 rounded-full transition active:scale-95 flex items-center justify-center ${
                                   isDark
                                     ? 'text-neutral-300 hover:text-white hover:bg-white/5'
                                     : 'text-[#6B655A] hover:text-[#2C2A28] hover:bg-black/5'
                                 }`}
title="곡 수정"
>
<Edit3 className="w-4 h-4" />
</button>
<span className={`w-px h-4 mx-0.5 ${isDark ? 'bg-[#4A3D22]/50' : 'bg-[#B89C70]/25'}`} />
<button
onClick={() => handleDeleteSong(song.id)}
className={`p-1.5 rounded-full transition active:scale-95 flex items-center justify-center opacity-80 hover:opacity-100 ${
                                   isDark
                                     ? 'text-[#E5A1A1] hover:bg-[#592626]/50'
                                     : 'text-[#9E4E4E] hover:bg-[#F2D7D4]'
                                 }`}
title="곡 삭제"
>
<Trash2 className="w-4 h-4" />
</button>
</div>
)}
</div>
</div>

                        {/* 가사 패널 */}
{isLyricsExpanded && (
<div className={`border-t px-4 py-3.5 space-y-3 ${
                           isDark ? 'bg-[#1C1B19] border-[#38342F]' : 'bg-[#FAF8F5] border-[#E8E3D8]'
                         }`}>
<div className="flex items-center justify-between flex-wrap gap-2">
<div className="flex items-center gap-2">
<span className={`text-xs font-bold flex items-center gap-1 ${goldAccentText}`}>
<BookOpen className="w-3.5 h-3.5" /> 찬양 가사
</span>

<div className={`flex items-center rounded-xl p-0.5 text-xs font-bold border ${isDark ? 'bg-[#2A2724] border-[#3D3833]' : 'bg-white border-[#E2DDD2]'}`}>
<button
onClick={() => handleChangeFontSize('sm')}
className={`px-2 py-0.5 rounded-lg transition ${lyricsFontSize === 'sm' ? 'bg-[#B89C70] text-white' : textSubClass}`}
>
소
</button>
<button
onClick={() => handleChangeFontSize('base')}
className={`px-2 py-0.5 rounded-lg transition ${lyricsFontSize === 'base' ? 'bg-[#B89C70] text-white' : textSubClass}`}
>
중
</button>
<button
onClick={() => handleChangeFontSize('lg')}
className={`px-2 py-0.5 rounded-lg transition ${lyricsFontSize === 'lg' ? 'bg-[#B89C70] text-white' : textSubClass}`}
>
대
</button>
</div>
</div>

<div className="flex items-center gap-1.5">
<button
type="button"
onClick={() => handlePasteLyricsDirect(song.id)}
className={`text-xs font-bold px-2.5 py-1 rounded-xl ${goldAccentBtn} flex items-center gap-1 shadow-xs transition active:scale-95`}
title="복사한 가사 원본 공백 그대로 붙여넣기"
>
<ClipboardPaste className="w-3.5 h-3.5 text-white" />
<span>가사 붙여넣기</span>
</button>
{song.lyrics && (
<button
type="button"
onClick={() => handleCopyLyrics(song.lyrics || '')}
className={`text-xs font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1 transition active:scale-95 ${subCardBg}`}
>
<Copy className={`w-3.5 h-3.5 ${goldAccentText}`} />
<span>복사</span>
</button>
)}
<button
type="button"
onClick={() => handleOpenSearchGuide(song.title)}
className={`text-xs font-bold px-2.5 py-1 rounded-xl border flex items-center gap-1 transition active:scale-95 shadow-xs ${
                                   isDark
                                     ? 'bg-[#1D2F3B]/60 border-[#325268]/50 text-[#96B8CE] hover:bg-[#253B4A]/60'
                                     : 'bg-[#EBF1F5] border-[#CBDCE6] text-[#416279] hover:bg-[#DDE7ED]'
                                 }`}
>
<Globe className="w-3.5 h-3.5" />
<span>가사 찾기 ↗</span>
</button>
</div>
</div>

{song.lyrics ? (
<div 
style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
className={`font-normal leading-relaxed p-4 rounded-2xl border max-h-80 overflow-y-auto font-sans tracking-normal ${
                                 lyricsFontSize === 'sm' ? 'text-xs' : lyricsFontSize === 'lg' ? 'text-base font-medium' : 'text-sm'
                               } ${isDark ? 'bg-[#242220] border-[#38342F] text-neutral-100' : 'bg-white border-[#E8E3D8] text-[#2C2A28]'}`}
>
{song.lyrics}
</div>
) : (
<div className={`py-6 text-center rounded-2xl border border-dashed space-y-2 ${isDark ? 'border-[#3D3833] bg-[#242220]' : 'border-[#DDD7CB] bg-white'}`}>
<p className={`text-xs font-medium ${textSubClass}`}>등록된 가사가 없습니다.</p>
<p className="text-[11px] text-[#9E988D]">가사를 복사한 후 상단 <span className={`font-bold ${goldAccentText}`}>[가사 붙여넣기]</span>를 누르세요.</p>
</div>
)}
</div>
)}
</div>
</div>
);
})
)}
</div>
</div>
)}
</div>
)}

        {/* 찬양 보관소 뷰 */}
{activeTab === 'library' && (
<div className="space-y-3.5">
<div className="flex items-center justify-between px-1">
<div>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Library className={`w-5 h-5 ${goldAccentText}`} />
찬양 보관소 ({librarySongs.length}곡)
</h2>
<p className={`text-xs mt-0.5 font-semibold ${textSubClass}`}>콘티에 자주 사용하는 곡들을 검색해 보세요</p>
</div>

<button
onClick={() => syncAllSongsToLibrary(true)}
disabled={isSyncingLib}
className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold border transition active:scale-95 ${subCardBg}`}
>
<RefreshCw className={`w-3.5 h-3.5 ${goldAccentText} ${isSyncingLib ? 'animate-spin' : ''}`} />
<span>동기화</span>
</button>
</div>

<div className="relative">
<Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[#9E988D]" />
<input
type="text"
value={librarySearchTerm}
onChange={(e) => setLibrarySearchTerm(e.target.value)}
placeholder="찬양 제목, Key, 가사 본문 검색"
className={`w-full border rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="space-y-2.5">
{filteredLibrary.length === 0 ? (
<div className={`p-12 rounded-3xl border text-center text-sm ${cardBgClass} ${textSubClass}`}>
검색된 찬양이 없습니다.
</div>
) : (
filteredLibrary.map((libSong) => (
<div
key={libSong.id}
onClick={() => setPreviewLibSong(libSong)}
className={`flex items-center justify-between p-4 rounded-3xl border gap-2.5 cursor-pointer transition active:scale-[0.99] hover:border-[#B89C70]/60 ${premiumRowCardClass}`}
>
<div className="min-w-0 flex-1">
<div className="flex items-center gap-2 flex-wrap">
<span className={`font-bold text-sm sm:text-base truncate ${textTitleClass}`}>
{libSong.title}
</span>
{libSong.key && (
<span className={`flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold rounded-full border font-mono tracking-wide ${
                           isDark
                             ? 'bg-gradient-to-br from-[#2A241C] to-[#332B1E] border-[#7A5E33]/50 text-[#E5C492]'
                             : 'bg-gradient-to-br from-white to-[#FBF3E3] border-[#DEC8A2] text-[#8C6D3E]'
                         }`}>
{libSong.key} Key
</span>
)}
{libSong.bpm && (
<span className={`text-xs font-semibold ${textSubClass}`}>♩ {libSong.bpm}</span>
)}
{(libSong.sheetUrls?.length || 0) === 0 ? (
<span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border shadow-xs ${
                           isDark ? 'bg-[#42331E]/60 text-[#E8B368] border-[#735A33]/50' : 'bg-[#FBF0DE] text-[#A9752E] border-[#EAD3A0]'
                         }`}>
<AlertTriangle className="w-3 h-3" /> 악보 없음
</span>
) : (
<span className="text-xs text-[#9E988D] font-medium">악보 {libSong.sheetUrls!.length}장</span>
)}
</div>
{libSong.lyrics && (
<p className={`text-xs truncate mt-1 ${textSubClass}`}>{libSong.lyrics}</p>
)}
</div>

<div className="flex items-center gap-1.5 shrink-0">
{libSong.youtubeUrl && (
<button
type="button"
onClick={(e) => {
e.stopPropagation();
handleOpenPipPlayer(libSong.youtubeUrl, libSong.title);
}}
className="p-1.5 border rounded-full bg-[#F8EAE8] dark:bg-[#471E1E]/60 border-[#ECCBC9] dark:border-[#783636]/60 text-[#9E4E4E] dark:text-[#E5A1A1] hover:bg-[#F2D7D4] transition shadow-xs"
title="유튜브 미니플레이어 재생"
>
<Youtube className="w-4 h-4 text-[#D96A4E]" />
</button>
)}
<span className={`text-xs font-bold px-3 py-1.5 rounded-full border shrink-0 font-mono tracking-wide ${
                       isDark
                         ? 'bg-gradient-to-br from-[#2A241C] to-[#332B1E] border-[#7A5E33]/50 text-[#E5C492]'
                         : 'bg-gradient-to-br from-white to-[#FBF3E3] border-[#DEC8A2] text-[#8C6D3E]'
                     }`}>
보기
</span>
</div>
</div>
))
)}
</div>
</div>
)}

</div>

      {/* 🌟 하단 플로팅 탭바 뒤에 배경색과 자연스럽게 이어지는 그라데이션을 깔아줘서,
          스크롤 중 목록 카드가 탭바 밑으로 지나갈 때 "잘려서 충돌"하는 느낌 대신
          배경 속으로 자연스럽게 사라지는 것처럼 보이게 함 (탭바 자체보다 아래 z축) */}
<div
className="fixed inset-x-0 bottom-0 z-30 pointer-events-none"
style={{
  height: 'calc(env(safe-area-inset-bottom, 0px) + 6.5rem)',
  background: isDark
    ? 'linear-gradient(to top, #1A1816 0%, #1A1816 42%, rgba(26,24,22,0) 100%)'
    : 'linear-gradient(to top, #F7F5F0 0%, #F7F5F0 42%, rgba(247,245,240,0) 100%)',
}}
/>

      {/* 하단 플로팅 탭바 */}
<nav
className="fixed inset-x-0 z-40 flex justify-center px-4 pointer-events-none"
        style={{ bottom: 'calc(env(safe-area-inset-bottom, 0px) + 1rem)' }}
>

<div className={`pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-full border backdrop-blur-2xl ${
         isDark
           ? 'bg-gradient-to-br from-[#242220]/95 to-[#2C2620]/95 border-[#4A3D22]/40 shadow-[0_16px_30px_-14px_rgba(217,198,160,0.35),inset_0_1px_0_rgba(255,255,255,0.06)]'
           : 'bg-gradient-to-br from-white/95 to-[#FBF5E9]/95 border-[#B89C70]/25 shadow-[0_16px_30px_-14px_rgba(139,111,71,0.4),inset_0_1px_0_rgba(255,255,255,0.6)]'
       }`}>
<button
onClick={() => {
setActiveTab('conti');
setViewLevel('home');
}}
className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
             activeTab === 'conti'
               ? 'text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]'
               : isDark
               ? 'text-[#D9C6A0] hover:bg-white/5'
               : 'text-[#A88B58] hover:bg-black/5'
           }`}
style={activeTab === 'conti' ? { backgroundImage: 'linear-gradient(155deg,#D9BE8C,#B89C70)' } : undefined}
>
<HomeIcon className="w-4 h-4" />
<span>예배 일정</span>
</button>

<button
onClick={() => setActiveTab('library')}
className={`flex items-center gap-2 px-5 py-2 rounded-full text-xs font-bold transition active:scale-95 ${
             activeTab === 'library'
               ? 'text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.5)]'
               : isDark
               ? 'text-[#C7B8E0] hover:bg-white/5'
               : 'text-[#7D6AA8] hover:bg-black/5'
           }`}
style={activeTab === 'library' ? { backgroundImage: 'linear-gradient(155deg,#9A86BE,#7D6AA8)' } : undefined}
>
<Library className="w-4 h-4" />
<span>찬양 보관소</span>
</button>
</div>
</nav>

{activePipVideoId && !viewingSongId && (
<div
style={{
transform: `translate3d(${pipPosition.x}px, ${pipPosition.y}px, 0px)`,
touchAction: 'none',
}}
className={`fixed top-0 left-0 z-[100] transition-shadow shadow-2xl rounded-2xl border overflow-hidden backdrop-blur-md ${
           isDark ? 'bg-[#242220]/95 border-[#38342F]' : 'bg-white/95 border-[#DEC8A2]'
         }`}
>
<div
onMouseDown={(e) => handleStartPipDrag(e.clientX, e.clientY)}
onTouchStart={(e) => {
if (e.touches.length === 1) {
handleStartPipDrag(e.touches[0].clientX, e.touches[0].clientY);
}
}}
className={`flex items-center justify-between px-3 py-2 cursor-grab active:cursor-grabbing border-b ${
             isDark ? 'bg-[#2A2724] border-[#38342F] text-white' : 'bg-[#F4ECE1] border-[#E8DFC8] text-[#2C2A28]'
           }`}
>
<div className="flex items-center gap-1.5 min-w-0 pr-2">
<Youtube className="w-4 h-4 text-[#D96A4E] shrink-0" />
<span className="text-xs font-bold truncate max-w-[130px]">{activePipTitle}</span>
</div>
<div className="flex items-center gap-1 shrink-0">
<button
type="button"
onClick={() => setIsPipMinimized(!isPipMinimized)}
className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 text-[#7F7B74]"
title={isPipMinimized ? '확대' : '최소화'}
>
{isPipMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
</button>
<button
type="button"
onClick={() => setActivePipVideoId(null)}
className="p-1 rounded-lg hover:bg-[#D96A4E] hover:text-white text-[#7F7B74] transition"
title="닫기"
>
<X className="w-3.5 h-3.5" />
</button>
</div>
</div>

{!isPipMinimized && (
<div className="w-[240px] sm:w-[280px] h-[135px] sm:h-[158px] bg-black">
<iframe
src={`https://www.youtube-nocookie.com/embed/${activePipVideoId}?autoplay=1&enablejsapi=1`}
title={activePipTitle}
allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
allowFullScreen
className="w-full h-full border-0"
/>
</div>
)}
</div>
)}

      {/* 모달: 에버노트 일괄 등록 */}
{isBatchImportModalOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
<div className={`rounded-3xl w-full max-w-lg p-5 shadow-2xl border space-y-3.5 ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-2 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h3 className={`font-bold text-base flex items-center gap-2 ${textTitleClass}`}>
<FileSpreadsheet className={`w-5 h-5 ${goldAccentText}`} />
에버노트 콘티 텍스트 일괄 등록
</h3>
<button onClick={() => setIsBatchImportModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<p className={`text-xs leading-relaxed ${textSubClass}`}>
에버노트 본문 전체를 복사해서 아래에 붙여넣으세요. <br />
              <span className={`font-bold ${goldAccentText}`}>태그(&lt;입례&gt;, &lt;회중찬양&gt; 등), 곡명, Key(Bb, E 등), 송폼(IN - V C C)</span>이 자동으로 완벽히 분리되어 등록됩니다.
              보관소에 있는 곡은 <span className={`font-bold ${goldAccentText}`}>악보, 가사, 유튜브 링크</span>가 자동으로 연결됩니다.
</p>

<div className="flex items-center justify-between gap-2">
<label className={`flex items-center gap-1.5 min-w-0 text-xs ${textSubClass}`}>
<span className="shrink-0">등록 대상</span>
<select
value={currentConti?.id || ''}
onChange={(e) => setSelectedContiId(e.target.value)}
className={`min-w-0 max-w-[11rem] truncate border rounded-lg px-2 py-1 text-xs font-bold ${inputBgClass} ${goldAccentText}`}
>
{contis.length === 0 && <option value="">콘티 없음</option>}
{contis.map((c) => (
<option key={c.id} value={c.id}>{c.date ? `${c.date.slice(5).replace('-', '/')} · ` : ''}{getContiDisplayTitle(c) || c.title}</option>
))}
</select>
</label>
<button
type="button"
onClick={handlePasteBatchFromClipboard}
className={`shrink-0 text-xs font-bold px-2.5 py-1.5 rounded-xl ${goldAccentBtn} flex items-center gap-1 text-white shadow-xs transition active:scale-95`}
>
<ClipboardPaste className="w-3.5 h-3.5 text-white" />
<span>클립보드 붙여넣기</span>
</button>
</div>

{batchImportDate && currentConti?.date !== batchImportDate && (
<div className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs ${isDark ? 'bg-[#3A2A22] text-[#F0C9A8]' : 'bg-[#FBEDE3] text-[#9A5B2E]'}`}>
<span>노트 날짜({batchImportDate.slice(5).replace('-', '/')}) 콘티가 {contis.some((c) => c.date === batchImportDate) ? '선택되지 않았습니다' : '없습니다'}</span>
{!contis.some((c) => c.date === batchImportDate) && (
<button type="button" onClick={handleCreateContiForImportDate} className={`shrink-0 font-bold px-2.5 py-1 rounded-lg ${goldAccentBtn} text-white`}>
이 날짜로 새 콘티
</button>
)}
</div>
)}

<textarea
rows={8}
value={batchImportInput}
onChange={(e) => setBatchImportInput(e.target.value)}
placeholder={`<입례> 지금까지 에벤에셀\n<회중찬양>\n1.주 믿는 사람 일어나(찬357)\n2.우릴 사용하소서 Bb\nIN - V C C\n<기도송>주께 기도드리오니\n축복합니다 E\n<결단곡>\n교회여일어나라 A`}
className={`w-full border rounded-2xl p-3.5 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B89C70] resize-none ${inputBgClass}`}
/>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsBatchImportModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${subCardBg}`}
>
취소
</button>
<button
type="button"
disabled={isProcessing}
onClick={handleBatchImportEvernote}
className={`flex-1 py-2.5 ${goldAccentBtn} disabled:opacity-50 rounded-xl font-bold text-xs text-white shadow-xs`}
>
                {isProcessing ? '자동 등록 및 보관소 매칭 중...' : '콘티 곡으로 한 번에 생성'}
</button>
</div>
</div>
</div>
)}

      {/* Safari PWA 안전 가사 검색 안내 모달 */}
{searchModalTitle && (
<div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
<div className={`rounded-3xl w-full max-w-sm p-5 shadow-2xl border space-y-4 ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-2 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h3 className={`font-bold text-sm flex items-center gap-2 ${textTitleClass}`}>
<Globe className={`w-4 h-4 ${goldAccentText}`} />
가사 검색 안내
</h3>
<button onClick={() => setSearchModalTitle(null)} className="p-1 text-[#9E988D]">
<X className="w-4 h-4" />
</button>
</div>

<p className={`text-xs leading-relaxed ${textSubClass}`}>
홈 화면 앱에서 구글로 바로 이동하면 앱이 멈추는 현상을 방지하기 위해 아래 버튼을 눌러 이동해 주세요.
</p>

<a
href={`https://www.google.com/search?q=${encodeURIComponent(`${searchModalTitle} 찬양 가사`)}`}
target="_blank"
rel="noopener noreferrer"
onClick={() => setSearchModalTitle(null)}
className={`w-full py-3 ${goldAccentBtn} rounded-2xl text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition`}
>
<span>구글에서 [{searchModalTitle}] 검색</span>
<ExternalLink className="w-3.5 h-3.5" />
</a>

<button
type="button"
onClick={() => setSearchModalTitle(null)}
className={`w-full py-2.5 rounded-2xl text-xs font-bold ${subCardBg}`}
>
닫기
</button>
</div>
</div>
)}

      {/* 모달: 검색 모아보기 - 콘티 안 모든 곡의 가사/악보 검색 링크를 한 화면에 모아서, 곡마다 모달을 열고 닫지 않고 빠르게 여러 탭을 열 수 있게 한다 */}
      {isBatchSearchModalOpen && currentConti && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-md p-0 sm:p-4">
          <div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[85vh] p-5 shadow-2xl border flex flex-col ${cardBgClass}`}>
            <div className={`flex items-center justify-between pb-3 border-b shrink-0 ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
              <h3 className={`font-bold text-sm flex items-center gap-2 min-w-0 ${textTitleClass}`}>
                <Search className={`w-4 h-4 shrink-0 ${goldAccentText}`} />
                <span className="truncate">검색 모아보기 · {currentConti.title}</span>
              </h3>
          <button onClick={() => { setIsBatchSearchModalOpen(false); setExpandedSheetPreviewId(null); }} className="p-1 text-[#9E988D] shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className={`text-xs leading-relaxed pt-3 shrink-0 ${textSubClass}`}>
              가사 검색은 새 탭에서 열리고, 악보 검색은 바로 아래에 미리보기로 펼쳐져요. 찾은 내용은 연필 아이콘으로 바로 그 곡 수정 화면을 열어 붙여넣어 주세요. 이미 등록된 항목은 초록색으로 표시돼요.
            </p>

            <div className="flex-1 overflow-y-auto mt-3 space-y-2 -mx-1 px-1">
              {currentSongs.length === 0 ? (
                <p className={`text-xs text-center py-6 ${textSubClass}`}>이 콘티에 등록된 곡이 없습니다.</p>
              ) : (
                currentSongs.map((song, idx) => {
                  const hasLyrics = !!(song.lyrics && song.lyrics.trim());
                  const hasSheet = Array.isArray(song.sheetUrls) && song.sheetUrls.length > 0;
                  const lyricsSearchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${song.title} 찬양 가사`)}`;
                  const sheetSearchUrl = `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                    `${song.title} ${song.key ? `${song.key} Key` : ''} 악보`.trim()
                  )}`;
                  const doneClass = isDark ? 'border-[#2F573C] text-[#9ACDB0]' : 'border-[#C8DFCD] text-[#446F54]';
                  const todoClass = isDark ? 'border-[#735A33] text-[#E5C492]' : 'border-[#DEC8A2] text-[#8C6D3E]';
                  return (
                    <div key={song.id} className={`rounded-2xl border p-3 ${subCardBg}`}>
                      <div className="flex items-center gap-2 min-w-0 mb-2">
                        <span className={`text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${goldAccentBtn}`}>
                          {idx + 1}
                        </span>
                        <span className={`text-sm font-bold truncate ${textTitleClass}`}>{song.title}</span>
                        {song.key && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#B89C70]/15 text-[#8C6D3E] shrink-0">
                            {song.key}
                          </span>
                        )}
                      </div>
                                            <div className="flex items-center gap-2">
                        <a
                          href={lyricsSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${hasLyrics ? doneClass : todoClass}`}
                        >
                          {hasLyrics ? <CheckCircle2 className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                          <span>가사 검색</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSheetPreviewId(expandedSheetPreviewId === song.id ? null : song.id)
                          }
                          className={`flex-1 flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold border transition active:scale-95 ${hasSheet ? doneClass : todoClass}`}
                        >
                          {hasSheet ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                          <span>악보 미리보기</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsBatchSearchModalOpen(false);
                            setExpandedSheetPreviewId(null);
                            setEditOpenedFromBatchSearch(true);
                            handleOpenModal(song);
                          }}
                          title="이 곡 바로 수정"
                          className={`p-2 rounded-xl border transition active:scale-95 shrink-0 ${subCardBg}`}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {expandedSheetPreviewId === song.id && (
                        <div className={`mt-2 rounded-xl overflow-hidden border ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
                          <div className={`flex items-center justify-between px-2 py-1 text-[10px] ${textSubClass}`}>
                            <span>구글 이미지 검색 미리보기</span>
                            <a href={sheetSearchUrl} target="_blank" rel="noopener noreferrer" className="underline shrink-0">
                              새 탭에서 크게 보기
                            </a>
                          </div>
                          <iframe
                            src={`${sheetSearchUrl}&igu=1`}
                            title={`${song.title} 악보 검색 미리보기`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="w-full h-64 border-0 bg-white"
                          />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <button
              type="button"
onClick={() => { setIsBatchSearchModalOpen(false); setExpandedSheetPreviewId(null); }}
              className={`w-full py-2.5 mt-3 rounded-2xl text-xs font-bold shrink-0 ${subCardBg}`}
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {/* 모달: 새 콘티 추가 */}
{isNewContiModalOpen && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Calendar className="w-4 h-4 text-[#B89C70]" />
950 콘티 날짜 선택
</h2>
<button onClick={() => setIsNewContiModalOpen(false)} className="p-1 text-[#9E988D] hover:text-[#4A4641]">
<X className="w-5 h-5" />
</button>
</div>

<form onSubmit={handleConfirmCreateConti} className="mt-3 space-y-3.5">
<div className="flex items-center justify-between px-1">
<span className={`font-bold text-sm ${textTitleClass}`}>
{currentCalMonth.getFullYear()}년 {currentCalMonth.getMonth() + 1}월
</span>
<div className="flex items-center gap-1">
<button
type="button"
onClick={() =>
setCurrentCalMonth(
new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() - 1, 1)
)
}
className={`p-1.5 rounded-xl border ${subCardBg}`}
>
<ChevronLeft className="w-4 h-4" />
</button>
<button
type="button"
onClick={() =>
setCurrentCalMonth(
new Date(currentCalMonth.getFullYear(), currentCalMonth.getMonth() + 1, 1)
)
}
className={`p-1.5 rounded-xl border ${subCardBg}`}
>
<ChevronRight className="w-4 h-4" />
</button>
</div>
</div>

<div className={`grid grid-cols-7 gap-1 text-center text-xs font-bold ${textSubClass}`}>
<span className="text-[#D96A4E]">일</span>
<span>월</span>
<span>화</span>
<span>수</span>
<span>목</span>
<span>금</span>
<span>토</span>
</div>

<div className="grid grid-cols-7 gap-1">{renderCalendarDays()}</div>

<div className="pt-1">
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>
생성될 콘티 제목
</label>
<input
type="text"
required
value={contiTitleInput}
onChange={(e) => setContiTitleInput(e.target.value)}
className={`w-full border rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsNewContiModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${subCardBg}`}
>
취소
</button>
<button
type="submit"
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
콘티 생성
</button>
</div>
</form>
</div>
</div>
)}

      {/* 모달: 곡 추가/수정 */}
{isModalOpen && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-lg p-5 shadow-2xl max-h-[90vh] overflow-y-auto border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Music className="w-4 h-4 text-[#B89C70]" />
{editingSongId ? '찬양 곡 수정' : '찬양 곡 추가'}
</h2>
<button onClick={handleCloseModal} className="p-1 text-[#9E988D] hover:text-[#4A4641]">
<X className="w-5 h-5" />
</button>
</div>

<form onSubmit={handleSaveModal} onPaste={handleModalPaste} className="mt-3.5 space-y-3.5 text-xs sm:text-sm">
<div>
<label className={`block text-xs font-bold mb-1 flex items-center gap-1.5 ${goldAccentText}`}>
곡 제목 <span className="text-[#D96A4E]">*필수</span>
</label>
<input
type="text"
required
value={modalTitle}
onChange={(e) => setModalTitle(e.target.value)}
placeholder="예: 꽃들도, 은혜 (여기에 곡 제목을 입력하세요)"
className={`w-full border-2 border-[#B89C70]/60 rounded-xl px-3.5 py-2.5 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className={`p-3 rounded-2xl border space-y-2 ${isDark ? 'bg-[#211E1B] border-[#38342F]' : 'bg-[#F7F4EE] border-[#EAE4D6]'}`}>
<div className="flex items-center justify-between">
<label className={`text-xs font-bold flex items-center gap-1.5 ${textSubClass}`}>
<Tag className="w-3.5 h-3.5 text-[#A88B58]" />
예배 순서 태그 (선택 · 곡 제목이 아닌 짧은 분류표)
</label>
<button
type="button"
onClick={() => setIsTagModalOpen(true)}
className={`text-xs font-bold ${goldAccentText} hover:underline flex items-center gap-1`}
>
<Settings className="w-3 h-3" />
<span>태그 색상/목록 관리</span>
</button>
</div>

<div className="flex gap-1.5 flex-wrap">
{masterTags.map((t) => {
const themeObj = TAG_COLOR_THEMES[t.color] || TAG_COLOR_THEMES.amber;
const style = isDark ? themeObj.dark : themeObj.light;
const isSelected = modalHeaderTag === t.name;

return (
<button
key={t.name}
type="button"
onClick={() => setModalHeaderTag(t.name)}
className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition shadow-xs ${
                         isSelected
                           ? 'ring-2 ring-[#B89C70] scale-105 ' + style.bg + ' ' + style.text + ' ' + style.border
                           : style.bg + ' ' + style.text + ' ' + style.border + ' opacity-85 hover:opacity-100'
                       }`}
>
{t.name}
</button>
);
})}
{modalHeaderTag && (
<button
type="button"
onClick={() => setModalHeaderTag('')}
className="px-2.5 py-1 rounded-xl text-xs font-bold border border-red-500/40 text-[#D96A4E] hover:bg-red-50"
>
선택 해제
</button>
)}
</div>
<div className="relative">
<Tag className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9E988D]" />
<input
type="text"
value={modalHeaderTag}
onChange={(e) => setModalHeaderTag(e.target.value)}
placeholder="짧은 태그만 직접 입력 (예: 특별찬양) · 곡 제목은 위 칸에!"
className={`w-full border border-dashed rounded-xl pl-7 pr-3 py-1.5 text-xs ${isDark ? 'border-[#443F38]' : 'border-[#D6CFC0]'} focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>
</div>

<div className="grid grid-cols-2 gap-2.5">
<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>Key (선택)</label>
<select
value={modalKey}
onChange={(e) => setModalKey(e.target.value)}
className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] font-semibold ${inputBgClass}`}
>
<option value="">- 선택 안 함 -</option>
{['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'].map((k) => (
<option key={k} value={k}>
{k} Key
</option>
))}
</select>
</div>
<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>BPM (템포, 선택)</label>
<input
type="number"
value={modalBpm}
onChange={(e) => setModalBpm(e.target.value)}
placeholder="예: 72"
className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>
</div>

<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>
진행 순서 / 연주 메모 (선택)
</label>
<input
type="text"
value={modalComment}
onChange={(e) => setModalComment(e.target.value)}
placeholder="예: Intro 4마디 후 시작 · 후렴 반복"
className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div>
<div className="flex items-center justify-between mb-1.5">
<label className={`text-xs font-bold flex items-center gap-1 ${textSubClass}`}>
<Youtube className="w-3.5 h-3.5 text-[#D96A4E]" /> 유튜브 영상 링크 (선택)
</label>
<a
href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                     `${modalTitle} ${modalKey ? `${modalKey} Key` : ''} 찬양`.trim()
                   )}`}
target="_blank"
rel="noopener noreferrer"
className="text-xs font-bold text-[#D96A4E] hover:underline flex items-center gap-1"
>
<span>유튜브 검색 ↗</span>
</a>
</div>
<input
type="url"
value={modalYoutubeUrl}
onChange={(e) => setModalYoutubeUrl(e.target.value)}
placeholder="예: https://www.youtube.com/watch?v=... 또는 공유 링크"
className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#D96A4E] ${inputBgClass}`}
/>
</div>

              {/* 가사 입력 및 정돈 버튼 */}
<div>
<div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
<label className={`text-xs font-bold flex items-center gap-1 ${textSubClass}`}>
<BookOpen className="w-3.5 h-3.5 text-[#8E7DBE]" /> 찬양 가사 (선택)
</label>
<div className="flex items-center gap-1">
<button
type="button"
onClick={() => {
if (!modalLyrics.trim()) {
alert('정돈할 가사가 없습니다.');
return;
}
setModalLyrics(formatAndFixLyrics(modalLyrics));
}}
className={`text-xs font-bold px-2 py-1 border rounded-lg flex items-center gap-1 transition active:scale-95 ${
                       isDark ? 'bg-[#42331E]/60 text-[#E5C492] border-[#735A33]/50' : 'bg-[#F4ECE1] text-[#8C6D3E] border-[#DEC8A2]'
                     }`}
title="한 줄로 붙은 가사를 소절 단위로 줄바꿈"
>
<Wand2 className="w-3 h-3" />
<span>줄바꿈 정돈</span>
</button>
<button
type="button"
onClick={() => handlePasteLyricsDirect()}
className={`text-xs font-bold px-2.5 py-1 border rounded-lg flex items-center gap-1 transition active:scale-95 ${
                       isDark ? 'bg-[#322345]/60 text-[#C5B3DC] border-[#584175]/50' : 'bg-[#F2EDF6] text-[#6F5B8B] border-[#DDD2E8]'
                     }`}
>
<ClipboardPaste className="w-3 h-3" />
<span>가사 붙여넣기</span>
</button>
<button
type="button"
onClick={() => handleOpenSearchGuide(modalTitle)}
className={`text-xs font-bold px-2.5 py-1 border rounded-lg flex items-center gap-1 transition active:scale-95 shadow-xs ${
                       isDark ? 'bg-[#1D2F3B]/60 border-[#325268]/50 text-[#96B8CE]' : 'bg-[#EBF1F5] border-[#CBDCE6] text-[#416279]'
                     }`}
>
<Globe className="w-3.5 h-3.5" />
<span>가사 찾기 ↗</span>
</button>
</div>
</div>
<textarea
rows={5}
value={modalLyrics}
onChange={(e) => setModalLyrics(e.target.value)}
placeholder="가사를 복사한 후 상단 [가사 붙여넣기]를 누르세요. 줄바꿈이 뭉개진 경우 [줄바꿈 정돈]을 누르면 소절별로 자동 분리됩니다."
style={{ whiteSpace: 'pre-wrap' }}
className={`w-full border rounded-xl p-3 text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B89C70] resize-none ${inputBgClass}`}
/>
</div>

<div>
<div className="flex items-center justify-between mb-2">
<label className={`text-xs font-bold ${textSubClass}`}>악보 등록</label>
<button
type="button"
onClick={() => setIsModalLibraryOpen(!isModalLibraryOpen)}
className={`text-xs font-bold px-2.5 py-1 rounded-xl border transition shadow-xs ${
                     isModalLibraryOpen
                       ? 'bg-[#7D6AA8] border-[#7D6AA8] text-white'
                       : subCardBg
                   }`}
>
<Library className="w-3.5 h-3.5 inline mr-1" />
<span>{isModalLibraryOpen ? '보관함 닫기' : `보관함에서 불러오기 (${librarySongs.length})`}</span>
</button>
</div>

{isModalLibraryOpen && (
<div className={`p-2.5 rounded-2xl border mb-2.5 space-y-2 ${isDark ? 'bg-[#1A1816] border-[#38342F]' : 'bg-[#FAF8F5] border-[#E8E3D8]'}`}>
<div className="relative">
<Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#9E988D]" />
<input
type="text"
value={modalLibrarySearch}
onChange={(e) => setModalLibrarySearch(e.target.value)}
placeholder="보관된 곡명 검색"
className={`w-full border rounded-xl pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="max-h-40 overflow-y-auto space-y-1.5 pr-0.5">
{filteredLibrary.length === 0 ? (
<p className="text-center py-3 text-xs text-[#9E988D]">보관된 곡이 없습니다.</p>
) : (
filteredLibrary.map((libSong) => (
<div
key={libSong.id}
onClick={() => handleSelectFromLibrary(libSong)}
className={`p-2 rounded-xl border flex items-center justify-between cursor-pointer transition active:scale-[0.99] ${cardBgClass}`}
>
<div className="min-w-0 flex-1">
<span className={`font-bold text-xs truncate block ${textTitleClass}`}>{libSong.title}</span>
<div className={`flex items-center gap-1.5 text-[10px] mt-0.5 ${textSubClass}`}>
{libSong.key && <span className={`font-bold ${goldAccentText}`}>{libSong.key} Key</span>}
<span>악보 {libSong.sheetUrls?.length || 0}장</span>
</div>
</div>
<span className={`px-2 py-0.5 rounded-lg ${goldAccentBtn} font-bold text-[11px] flex items-center gap-1 shrink-0 shadow-xs`}>
<ArrowDownToLine className="w-3 h-3 text-white" /> 선택
</span>
</div>
))
)}
</div>
</div>
)}

<div className="space-y-2">
<div className="flex gap-2">
<a
href={googleSearchSheetUrl}
target="_blank"
rel="noopener noreferrer"
className={`flex-1 py-2 px-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                       isDark ? 'bg-[#1D2F3B]/60 border-[#325268]/50 text-[#96B8CE]' : 'bg-[#EBF1F5] border-[#CBDCE6] text-[#416279]'
                     }`}
>
<Globe className="w-3.5 h-3.5" />
<span>구글 악보 찾기 ↗</span>
</a>
<button
type="button"
onClick={handlePasteClipboardUrl}
className={`flex-1 py-2 px-3 border rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                       isDark ? 'bg-[#322345]/60 border-[#584175]/50 text-[#C5B3DC]' : 'bg-[#F2EDF6] border-[#DDD2E8] text-[#6F5B8B]'
                     }`}
>
<ClipboardPaste className="w-3.5 h-3.5" />
<span>복사한 이미지/주소 넣기</span>
</button>
</div>

<label
onDragOver={handleSheetDragOver}
onDrop={handleSheetDrop}
className="w-full py-2.5 px-4 bg-[#588B76] hover:bg-[#47705F] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-xs transition active:scale-98"
>
<ImageIcon className="w-4 h-4" />
<span>악보 사진 / PDF 선택 (PC · 모바일)</span>
<input
type="file"
accept="image/*,application/pdf,.pdf"
multiple
onChange={handleFileChange}
className="hidden"
/>
</label>
<p className="text-[10px] text-[#9E988D] text-center -mt-1">
PDF는 페이지마다 이미지로 바뀌어 등록돼요 (최대 12페이지). 구글 검색 결과의 사진을 끌어놓거나(드래그 앤 드롭), 복사한 이미지를 Ctrl+V로 붙여넣어도 바로 등록됩니다.
</p>

{isProcessing && (
<span className={`text-xs ${goldAccentText} block animate-pulse font-bold text-center`}>
악보 최적화 처리 중...
</span>
)}

{modalSheetUrls.length > 0 && (
<div className={`grid grid-cols-3 gap-2 p-2.5 border rounded-2xl max-h-48 overflow-y-auto ${
                     isDark ? 'bg-[#1A1816] border-[#38342F]' : 'bg-[#EDEAE1] border-[#E2DDD2]'
                   }`}>
{modalSheetUrls.map((url, index) => (
<div key={index} className="relative group border rounded-xl p-1 flex flex-col items-center bg-white shadow-xs">
{/* eslint-disable-next-line @next/next/no-img-element */}
<img
src={url}
alt={`${index + 1}p`}
className="w-full h-16 object-contain rounded-lg bg-white"
/>
<span className="text-[11px] font-bold text-[#3E3A36] mt-1">
{index + 1} 페이지
</span>
<button
type="button"
onClick={() => handleRemoveSheetPage(index)}
className="absolute -top-1.5 -right-1.5 p-1 bg-[#D96A4E] text-white rounded-full shadow"
title="삭제"
>
<X className="w-3 h-3" />
</button>
</div>
))}
</div>
)}
</div>
</div>

<div className="flex gap-2 pt-2">
<button
type="button"
onClick={handleCloseModal}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${subCardBg}`}
>
취소
</button>
<button
type="submit"
disabled={isProcessing}
className={`flex-1 py-2.5 ${goldAccentBtn} disabled:opacity-50 rounded-xl font-bold text-xs text-white shadow-xs`}
>
{isProcessing ? '처리 중...' : editingSongId ? '수정 완료' : '콘티에 추가'}
</button>
</div>
</form>
</div>
</div>
)}

      {/* 모달: 태그 관리 */}
{isTagModalOpen && (
<div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 shadow-2xl max-h-[90vh] overflow-y-auto border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Palette className="w-4 h-4 text-[#B89C70]" />
예배 순서 태그 & 색상 관리
</h2>
<button onClick={() => setIsTagModalOpen(false)} className="p-1 text-[#9E988D] hover:text-[#4A4641]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3.5 space-y-4 text-xs sm:text-sm">
<form onSubmit={handleAddTag} className={`space-y-3 p-3.5 rounded-2xl border ${isDark ? 'bg-[#1A1816] border-[#38342F]' : 'bg-[#FCFAF7] border-[#E8E3D8]'}`}>
<label className={`block text-xs font-bold ${textSubClass}`}>
새 태그 추가 (괄호 없이 자유롭게 입력)
</label>

<input
type="text"
value={newTagName}
onChange={(e) => setNewTagName(e.target.value)}
placeholder="예: 묵도, 결단찬양, 헌금송, 앙코르"
className={`w-full border rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>

<div className="space-y-1.5">
<span className={`text-[11px] font-bold block ${textSubClass}`}>태그 색상 선택:</span>
<div className="grid grid-cols-3 gap-1.5">
{Object.entries(TAG_COLOR_THEMES).map(([colorKey, themeObj]) => {
const style = isDark ? themeObj.dark : themeObj.light;
return (
<button
key={colorKey}
type="button"
onClick={() => setNewTagColor(colorKey)}
className={`px-2 py-1.5 rounded-xl text-xs font-bold border flex items-center justify-center gap-1 transition shadow-xs ${style.bg} ${style.text} ${style.border} ${
                           newTagColor === colorKey ? 'ring-2 ring-[#B89C70] scale-102' : 'opacity-85 hover:opacity-100'
                         }`}
>
{newTagColor === colorKey && <Check className="w-3 h-3" />}
<span>{themeObj.label}</span>
</button>
);
})}
</div>
</div>

<button
type="submit"
className={`w-full py-2 ${goldAccentBtn} text-white rounded-xl text-xs font-bold shadow-xs transition active:scale-98`}
>
+ 태그 추가하기
</button>
</form>

<div className="space-y-2">
<span className={`text-xs font-bold block ${textSubClass}`}>
등록된 전체 태그 목록 ({masterTags.length}개)
</span>
<div className={`flex flex-wrap gap-2 max-h-56 overflow-y-auto p-2 border rounded-2xl ${isDark ? 'bg-[#1A1816] border-[#38342F]' : 'bg-white border-[#E8E3D8]'}`}>
{masterTags.map((t) => {
const themeObj = TAG_COLOR_THEMES[t.color] || TAG_COLOR_THEMES.amber;
const style = isDark ? themeObj.dark : themeObj.light;
return (
<span
key={t.name}
className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border shadow-xs ${style.bg} ${style.text} ${style.border}`}
>
<span>{t.name}</span>
<button
type="button"
onClick={() => handleDeleteTag(t.name)}
className="hover:opacity-75 ml-0.5"
title="태그 삭제"
>
<X className="w-3.5 h-3.5" />
</button>
</span>
);
})}
</div>
</div>

<div className="pt-2">
<button
type="button"
onClick={() => setIsTagModalOpen(false)}
className={`w-full py-2.5 rounded-xl font-bold text-xs transition ${subCardBg}`}
>
닫기
</button>
</div>
</div>
</div>
</div>
)}

      {/* 모달: 싱어 관리 */}
{isSingerModalOpen && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 shadow-2xl max-h-[90vh] overflow-y-auto border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Mic className="w-4 h-4 text-[#B89C70]" />
싱어 배정 & 관리
</h2>
<button onClick={() => setIsSingerModalOpen(false)} className="p-1 text-[#9E988D] hover:text-[#4A4641]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3.5 space-y-3.5 text-xs sm:text-sm">
<div>
<label className={`block text-xs font-bold mb-2 ${textSubClass}`}>
이번 주 찬양 싱어 선택
</label>
{masterSingers.length === 0 ? (
<div className={`p-4 rounded-2xl border text-center text-xs text-[#7F7B74] ${subCardBg}`}>
등록된 싱어가 없습니다. 아래에서 싱어를 먼저 추가해주세요.
</div>
) : (
<div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
{masterSingers.map((singer) => {
const isChecked = selectedSingers.includes(singer);
return (
<button
key={singer}
type="button"
onClick={() => handleToggleSinger(singer)}
className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold border transition ${
                           isChecked
                             ? `${goldAccentBtn} border-[#B89C70] shadow-xs`
                             : subCardBg
                         }`}
>
<span className="truncate">{singer}</span>
{isChecked && <Check className="w-3.5 h-3.5 shrink-0" />}
</button>
);
})}
</div>
)}
</div>

<div className={`p-3.5 rounded-2xl border space-y-2.5 ${isDark ? 'bg-[#1A1816] border-[#38342F]' : 'bg-[#FCFAF7] border-[#E8E3D8]'}`}>
<span className={`text-xs font-bold block ${textSubClass}`}>찬양팀 싱어 명단 추가</span>
<form onSubmit={handleAddMasterSinger} className="flex gap-2">
<input
type="text"
value={newSingerName}
onChange={(e) => setNewSingerName(e.target.value)}
placeholder="새 싱어 이름"
className={`flex-1 border rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
<button
type="submit"
className={`px-3 py-1.5 ${goldAccentBtn} rounded-xl text-xs font-bold shrink-0`}
>
추가
</button>
</form>

{masterSingers.length > 0 && (
<div className="flex flex-wrap gap-1.5 pt-1">
{masterSingers.map((singer) => (
<span
key={singer}
className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border font-semibold ${
                         isDark ? 'bg-[#2A2724] border-[#3D3833] text-neutral-200' : 'bg-white border-[#E8E3D8] text-[#3E3A36]'
                       }`}
>
<span>{singer}</span>
<button
type="button"
onClick={() => handleDeleteMasterSinger(singer)}
className="text-[#9E988D] hover:text-[#D96A4E]"
>
<X className="w-3 h-3" />
</button>
</span>
))}
</div>
)}
</div>

<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>
이번 주 콘티 특이사항 메모
</label>
<input
type="text"
value={noteInput}
onChange={(e) => setNoteInput(e.target.value)}
placeholder="예: 13:00 찬양팀 모임 / 단체복: 흰색"
className={`w-full border rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsSingerModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs transition ${subCardBg}`}
>
취소
</button>
<button
type="submit"
onClick={handleSaveContiSingers}
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
배정 저장
</button>
</div>
</div>
</div>
</div>
)}

      {/* 모달: 관리자 인증 */}
{isAuthModalOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
<div className={`rounded-3xl w-full max-w-xs p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Lock className={`w-4 h-4 ${goldAccentText}`} />
관리자 인증
</h2>
<button onClick={() => setIsAuthModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<form onSubmit={handleLoginAdmin} className="mt-3.5 space-y-3">
<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>비밀번호</label>
<input
type="password"
required
autoFocus
value={authPasswordInput}
onChange={(e) => setAuthPasswordInput(e.target.value)}
placeholder="비밀번호를 입력하세요"
className={`w-full border rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsAuthModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${subCardBg}`}
>
취소
</button>
<button
type="submit"
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
인증하기
</button>
</div>
</form>
</div>
</div>
)}

      {/* 모달: 공지사항 작성/수정 */}
{isNoticeModalOpen && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Bell className={`w-4 h-4 ${goldAccentText}`} />
공지사항 작성
</h2>
<button onClick={() => setIsNoticeModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3.5 space-y-3">
<textarea
autoFocus
rows={6}
value={noticeInput}
onChange={(e) => setNoticeInput(e.target.value)}
placeholder="예배팀에게 전달할 공지사항을 입력하세요."
className={`w-full border rounded-xl px-3.5 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#B89C70] resize-none ${inputBgClass}`}
/>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsNoticeModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${subCardBg}`}
>
취소
</button>
<button
type="button"
onClick={handleSaveNotice}
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
저장
</button>
</div>
</div>
</div>
</div>
)}

      {/* 모달: 앱 설정 */}
{isSettingsModalOpen && (
<div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-md p-0 sm:p-4">
<div className={`rounded-t-3xl sm:rounded-3xl w-full max-w-sm p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<SlidersHorizontal className="w-4 h-4 text-[#B89C70]" />
설정 및 모드
</h2>
<button onClick={() => setIsSettingsModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3.5 space-y-2.5 text-xs sm:text-sm">
<button
onClick={() => {
setIsSettingsModalOpen(false);
if (isAdmin) handleLogoutAdmin();
else setIsAuthModalOpen(true);
}}
className={`w-full p-3 rounded-2xl border flex items-center justify-between font-bold transition ${cardBgClass}`}
>
<div className="flex items-center gap-2.5">
{isAdmin ? <Unlock className="w-4 h-4 text-[#588B76]" /> : <Lock className="w-4 h-4 text-[#9E988D]" />}
<span>{isAdmin ? '관리자 모드 (활성화)' : '관리자 인증'}</span>
</div>
<span className="text-xs text-[#7F7B74]">{isAdmin ? '잠금' : '인증'}</span>
</button>

{isAdmin && (
<>
<button
onClick={() => {
setIsSettingsModalOpen(false);
setIsChangePwModalOpen(true);
}}
className={`w-full p-3 rounded-2xl border flex items-center gap-2.5 font-bold transition ${cardBgClass}`}
>
<KeyRound className="w-4 h-4 text-[#B89C70]" />
<span>비밀번호 변경</span>
</button>

<button
onClick={() => {
setIsSettingsModalOpen(false);
setIsReordering(!isReordering);
}}
className={`w-full p-3 rounded-2xl border flex items-center gap-2.5 font-bold transition ${
                     isReordering ? 'bg-[#42331E]/60 border-[#735A33]/50 text-[#E5C492]' : cardBgClass
                   }`}
>
<GripVertical className="w-4 h-4" />
<span>{isReordering ? '곡 순서 편집 종료' : '곡 순서 편집 모드'}</span>
</button>
</>
)}

<button
onClick={toggleTheme}
className={`w-full p-3 rounded-2xl border flex items-center justify-between font-bold transition ${cardBgClass}`}
>
<div className="flex items-center gap-2.5">
{isDark ? <Sun className="w-4 h-4 text-[#A88B58]" /> : <Moon className="w-4 h-4 text-[#7D6AA8]" />}
<span>화면 테마</span>
</div>
<span className="text-xs text-[#7F7B74]">{isDark ? '에스프레소 다크' : '웜 샴페인 라이트'}</span>
</button>
</div>
</div>
</div>
)}

      {/* 모달: 보관소 미리보기 */}
{previewLibSong && (
<div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-md p-3.5 sm:p-6">
<div className={`rounded-3xl w-full max-w-xl p-5 shadow-2xl border flex flex-col max-h-[90vh] ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'} shrink-0`}>
<div className="flex items-center gap-2 min-w-0">
<Music className="w-4 h-4 text-[#B89C70]" />
<h2 className={`text-base font-bold truncate ${textTitleClass}`}>{previewLibSong.title}</h2>
{previewLibSong.key && (
<span className={`px-2 py-0.5 text-xs font-bold rounded-lg border ${
                   isDark ? 'bg-[#3A3022] border-[#735A33]/50 text-[#E5C492]' : 'bg-[#F4ECE1] border-[#DEC8A2] text-[#8C6D3E]'
                 }`}>
{previewLibSong.key} Key
</span>
)}
</div>
<button onClick={() => setPreviewLibSong(null)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3 flex-1 overflow-y-auto space-y-3.5 pr-1">
{previewLibSong.sheetUrls && previewLibSong.sheetUrls.length > 0 ? (
<div className="space-y-2">
<span className={`text-xs font-bold block ${textSubClass}`}>등록된 악보 ({previewLibSong.sheetUrls.length}장)</span>
<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
{previewLibSong.sheetUrls.map((url, idx) => (
<div key={idx} className="border border-[#E2DDD2] rounded-2xl p-1 bg-white flex flex-col items-center shadow-xs">
{/* eslint-disable-next-line @next/next/no-img-element */}
<img src={url} alt={`${idx + 1}p`} className="w-full h-auto max-h-56 object-contain rounded-xl" />
<span className="text-xs font-bold text-[#3E3A36] mt-1">{idx + 1} 페이지</span>
</div>
))}
</div>
</div>
) : (
<p className="text-xs text-[#9E988D]">등록된 악보 이미지가 없습니다.</p>
)}

<div className={`space-y-1.5 pt-2 border-t ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<div className="flex items-center justify-between">
<span className={`text-xs font-bold flex items-center gap-1.5 ${goldAccentText}`}>
<BookOpen className="w-3.5 h-3.5" /> 찬양 가사
</span>
{previewLibSong.lyrics && (
<button
onClick={() => handleCopyLyrics(previewLibSong.lyrics || '')}
className={`text-xs font-bold px-2.5 py-1 rounded-xl ${goldAccentBtn} flex items-center gap-1 shadow-xs`}
>
<Copy className="w-3.5 h-3.5" /> 복사
</button>
)}
</div>
{previewLibSong.lyrics ? (
<div 
style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}
className={`p-3.5 rounded-2xl border text-sm font-normal leading-relaxed ${
                     isDark ? 'bg-[#1A1816] border-[#38342F] text-neutral-100' : 'bg-[#FCFAF7] border-[#E8E3D8] text-[#2C2A28]'
                   }`}
>
{previewLibSong.lyrics}
</div>
) : (
<p className="text-xs text-slate-400">등록된 가사가 없습니다.</p>
)}
</div>
</div>

<div className={`pt-3 border-t flex justify-between items-center shrink-0 ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<button
onClick={() => {
handleDeleteFromLibrary(previewLibSong.id, previewLibSong.title);
setPreviewLibSong(null);
}}
className="px-3 py-1.5 text-xs text-[#D96A4E] hover:bg-[#F8EAE8] rounded-xl font-bold"
>
보관소에서 삭제
</button>
<button
onClick={() => setPreviewLibSong(null)}
className={`px-4 py-1.5 rounded-xl text-xs font-bold ${subCardBg}`}
>
닫기
</button>
</div>
</div>
</div>
)}

      {/* 모달: 비밀번호 변경 */}
{isChangePwModalOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
<div className={`rounded-3xl w-full max-w-xs p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<KeyRound className="w-4 h-4 text-[#B89C70]" />
비밀번호 변경
</h2>
<button onClick={() => setIsChangePwModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<form onSubmit={handleChangeAdminPassword} className="mt-3.5 space-y-3">
<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>새 비밀번호</label>
<input
type="password"
required
value={newPwInput}
onChange={(e) => setNewPwInput(e.target.value)}
placeholder="새 비밀번호 입력"
className={`w-full border rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsChangePwModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${subCardBg}`}
>
취소
</button>
<button
type="submit"
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
변경 완료
</button>
</div>
</form>
</div>
</div>
)}

      {/* 모달: 출석 체크 */}
{isAttendanceModalOpen && (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-md p-4">
<div className={`rounded-3xl w-full max-w-sm p-5 shadow-2xl border ${cardBgClass}`}>
<div className={`flex items-center justify-between pb-3 border-b ${isDark ? 'border-[#38342F]' : 'border-[#E8E3D8]'}`}>
<h2 className={`text-base font-bold flex items-center gap-2 ${textTitleClass}`}>
<Users className="w-4 h-4 text-[#B89C70]" />
예배 참석 여부
</h2>
<button onClick={() => setIsAttendanceModalOpen(false)} className="p-1 text-[#9E988D]">
<X className="w-5 h-5" />
</button>
</div>

<div className="mt-3.5 space-y-3.5">
<div>
<label className={`block text-xs font-bold mb-1 ${textSubClass}`}>이름 (또는 직분)</label>
<input
type="text"
value={myAttendanceName}
onChange={(e) => setMyAttendanceName(e.target.value)}
placeholder="예: 김지은 싱어"
className={`w-full border rounded-xl px-3.5 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#B89C70] ${inputBgClass}`}
/>
</div>

<div>
<label className={`block text-xs font-bold mb-1.5 ${textSubClass}`}>참석 상태 선택</label>
<div className="grid grid-cols-3 gap-2">
<button
type="button"
onClick={() => setMyAttendanceStatus('yes')}
className={`py-2 rounded-xl text-xs font-bold border transition ${
                     myAttendanceStatus === 'yes'
                       ? 'bg-[#588B76] border-[#588B76] text-white shadow-xs'
                       : subCardBg
                   }`}
>
참석
</button>
<button
type="button"
onClick={() => setMyAttendanceStatus('no')}
className={`py-2 rounded-xl text-xs font-bold border transition ${
                     myAttendanceStatus === 'no'
                       ? 'bg-[#D96A4E] border-[#D96A4E] text-white shadow-xs'
                       : subCardBg
                   }`}
>
불참
</button>
<button
type="button"
onClick={() => setMyAttendanceStatus('maybe')}
className={`py-2 rounded-xl text-xs font-bold border transition ${
                     myAttendanceStatus === 'maybe'
                       ? 'bg-[#B89C70] border-[#B89C70] text-white shadow-xs'
                       : subCardBg
                   }`}
>
미정
</button>
</div>
</div>

<div className="flex gap-2 pt-1">
<button
type="button"
onClick={() => setIsAttendanceModalOpen(false)}
className={`flex-1 py-2.5 rounded-xl font-bold text-xs ${subCardBg}`}
>
취소
</button>
<button
type="submit"
onClick={() => handleSubmitAttendance(myAttendanceStatus)}
className={`flex-1 py-2.5 ${goldAccentBtn} rounded-xl font-bold text-xs text-white shadow-xs`}
>
출석 제출
</button>
</div>
</div>
</div>
</div>
)}
</div>
);
}