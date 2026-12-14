import {forwardRef} from 'react';
import type {LucideIcon, LucideProps} from 'lucide-react';
import {
  ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ArrowUpRightIcon, BotIcon, BrainIcon, CalendarIcon, ChartLineIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, ChevronsUpDownIcon, CircleAlertIcon, CircleCheckIcon, CircleXIcon, ClockIcon, CodeIcon, Columns2Icon, CopyIcon, CornerDownLeftIcon, CornerDownRightIcon, DownloadIcon, EllipsisIcon, EyeIcon, EyeOffIcon, FileIcon, FileArchiveIcon, FileAudioIcon, FileCodeIcon, FileImageIcon, FileSpreadsheetIcon, FileTextIcon, FileVideoIcon, FoldVerticalIcon, FunnelIcon, GlobeIcon, HandIcon, HeartIcon, HourglassIcon, InboxIcon, InfoIcon, KeyIcon, LinkIcon, LoaderCircleIcon, LockIcon, MenuIcon, MessageCircleIcon, MicIcon, MicOffIcon, MinusIcon, MoonIcon, PaperclipIcon, PauseIcon, PencilIcon, PlayIcon, PlusIcon, RotateCwIcon, RulerIcon, SearchIcon, SendHorizontalIcon, SettingsIcon, ShieldOffIcon, ShoppingBagIcon, SparkleIcon, SquareIcon, SquareArrowOutUpRightIcon, SquareTerminalIcon, StarIcon, StoreIcon, SunIcon, TableIcon, Trash2Icon, TriangleAlertIcon, TruckIcon, Undo2Icon, UnfoldVerticalIcon, UploadIcon, UserIcon, WrapTextIcon, WrenchIcon, XIcon,
} from 'lucide-react';
import {cn} from '@/lib/glaze/utils';

export const Instagram: LucideIcon = forwardRef<SVGSVGElement, LucideProps>(function Instagram(
  {size = 24, strokeWidth = 2, ...props},
  ref,
) {
  return <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>;
});

export const WhatsApp: LucideIcon = forwardRef<SVGSVGElement, LucideProps>(function WhatsApp(
  {size = 24, strokeWidth = 2, ...props},
  ref,
) {
  return <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9z"/>
    <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1a.5.5 0 0 0 0 1"/>
  </svg>;
});

export const Add = PlusIcon;
export const Bag = ShoppingBagIcon;
export const Chat = MessageCircleIcon;
export const Handmade = HandIcon;
export const Heart = HeartIcon;
export const Menu = MenuIcon;
export const Ruler = RulerIcon;
export const Star = StarIcon;
export const Store = StoreIcon;
export const Truck = TruckIcon;
export const ArrowDown = ArrowDownIcon;
export const ArrowLeft = ArrowLeftIcon;
export const ArrowRight = ArrowRightIcon;
export const ArrowUp = ArrowUpIcon;
export const ArrowUpRight = ArrowUpRightIcon;
export const Attachment = PaperclipIcon;
export const Bot = BotIcon;
export const Calendar = CalendarIcon;
export const Check = CheckIcon;
export const ChevronDown = ChevronDownIcon;
export const ChevronLeft = ChevronLeftIcon;
export const ChevronRight = ChevronRightIcon;
export const ChevronSort = ChevronsUpDownIcon;
export const ChevronUp = ChevronUpIcon;
export const ChartLine = ChartLineIcon;
export const Close = XIcon;
export const CollapseAll = FoldVerticalIcon;
export const Code = CodeIcon;
export const Columns = Columns2Icon;
export const Copy = CopyIcon;
export const Dark = MoonIcon;
export const Document = FileTextIcon;
export const DocumentBlank = FileIcon;
export const Download = DownloadIcon;
export const Edit = PencilIcon;
export const Empty = InboxIcon;
export const ExpandAll = UnfoldVerticalIcon;
export const Failed = CircleAlertIcon;
export const FailedMark = CircleXIcon;
export const External = SquareArrowOutUpRightIcon;
export const FileArchive = FileArchiveIcon;
export const FileAudio = FileAudioIcon;
export const FileCode = FileCodeIcon;
export const FileImage = FileImageIcon;
export const FileTable = FileSpreadsheetIcon;
export const FileVideo = FileVideoIcon;
export const Filter = FunnelIcon;
export const FollowUp = CornerDownRightIcon;
export const Globe = GlobeIcon;
export const Hide = EyeOffIcon;
export const Information = InfoIcon;
export const Key = KeyIcon;
export const Light = SunIcon;
export const Link = LinkIcon;
export const Locked = LockIcon;
export const NoAccess = ShieldOffIcon;
export const NoResults = SearchIcon;
export const Microphone = MicIcon;
export const MicrophoneOff = MicOffIcon;
export const Model = BrainIcon;
export const More = EllipsisIcon;
export const Pause = PauseIcon;
export const Pending = LoaderCircleIcon;
export const Play = PlayIcon;
export const Retry = RotateCwIcon;
export const Return = CornerDownLeftIcon;
export const Search = SearchIcon;
export const Send = SendHorizontalIcon;
export const Settings = SettingsIcon;
export const Show = EyeIcon;
export const Sparkle = SparkleIcon;
export const Stop = SquareIcon;
export const Subtract = MinusIcon;
export const Success = CircleCheckIcon;
export const TableView = TableIcon;
export const Terminal = SquareTerminalIcon;
export const Time = ClockIcon;
export const Tool = WrenchIcon;
export const TrashCan = Trash2Icon;
export const Undo = Undo2Icon;
export const Upload = UploadIcon;
export const UserAvatar = UserIcon;
export const Warning = TriangleAlertIcon;
export const Waiting = HourglassIcon;
export const Wrap = WrapTextIcon;

export type GlazeIcon = LucideIcon;

export type IconWeight = 'light' | 'regular' | 'bold' | 'fill';

const stroke: Record<IconWeight, number> = {light: 1.5, regular: 2, bold: 2.5, fill: 2.5};

type IconProps = Omit<LucideProps, 'size' | 'strokeWidth' | 'color' | 'absoluteStrokeWidth'> & {
  icon: GlazeIcon;
  size?: 12 | 14 | 16 | 20 | 24 | 32 | 40;
  weight?: IconWeight;
  label?: string;
};

export function Icon({icon: Glyph, size = 14, weight = 'regular', label, className, ...props}: IconProps) {
  return <Glyph
    size={size}
    strokeWidth={stroke[weight]}
    focusable="false"
    aria-hidden={label ? undefined : true}
    aria-label={label}
    role={label ? 'img' : undefined}
    className={cn('shrink-0', className)}
    {...props}
  />;
}
