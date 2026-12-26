import {
  Activity,
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Book,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Compass,
  Copy,
  Disc,
  Download,
  Droplets,
  FileText,
  Flame,
  Gauge,
  Home,
  Info,
  Layers,
  Link as LinkIcon,
  Minus,
  NotebookPen,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Scale,
  Search,
  Settings,
  Share2,
  SkipForward,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Star,
  Thermometer,
  Timer,
  Trash2,
  Upload,
  X,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP = {
  activity: Activity,
  home: Home,
  timer: Timer,
  'book-open': BookOpen,
  book: Book,
  bookmark: Bookmark,
  disc: Disc,
  gauge: Gauge,
  'notebook-pen': NotebookPen,
  settings: Settings,
  sliders: SlidersHorizontal,
  smartphone: Smartphone,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'chevron-down': ChevronDown,
  'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft,
  compare: ArrowLeftRight,
  close: X,
  'x-circle': XCircle,
  plus: Plus,
  minus: Minus,
  play: Play,
  pause: Pause,
  repeat: Repeat,
  reset: RotateCcw,
  save: Save,
  'skip-forward': SkipForward,
  check: Check,
  'check-circle': CheckCircle2,
  star: Star,
  copy: Copy,
  trash: Trash2,
  edit: Pencil,
  share: Share2,
  download: Download,
  upload: Upload,
  coffee: Coffee,
  droplets: Droplets,
  thermometer: Thermometer,
  scale: Scale,
  search: Search,
  clock: Clock,
  'alert-circle': AlertCircle,
  info: Info,
  'file-text': FileText,
  compass: Compass,
  flame: Flame,
  layers: Layers,
  archive: Archive,
  snowflake: Snowflake,
  link: LinkIcon,
} as const satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICON_MAP;

interface IconProps {
  name: IconName;
  size?: number;
  /** Defaults to the colour of the surrounding text. */
  color?: string;
  strokeWidth?: number;
  filled?: boolean;
}

/** Always decorative: the control or text next to it carries the name. */
export function Icon({
  name,
  size = 18,
  color = 'currentColor',
  strokeWidth = 1.65,
  filled = false,
}: IconProps) {
  const Component = ICON_MAP[name];
  return (
    <Component
      aria-hidden
      size={size}
      color={color}
      strokeWidth={strokeWidth}
      fill={filled ? color : 'none'}
    />
  );
}
