import {forwardRef} from 'react';
import type {LucideIcon, LucideProps} from 'lucide-react';
import {
  ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon, ArrowUpRightIcon, BanIcon, BanknoteIcon, BookmarkIcon, BotIcon, BrainIcon, CalendarIcon, ChartLineIcon, CheckIcon, ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, ChevronUpIcon, ChevronsUpDownIcon, CircleAlertIcon, CircleCheckIcon, CircleXIcon, ClockIcon, CodeIcon, Columns2Icon, CopyIcon, CornerDownLeftIcon, CornerDownRightIcon, CreditCardIcon, DownloadIcon, EllipsisIcon, EyeIcon, EyeOffIcon, FileIcon, FileArchiveIcon, FileAudioIcon, FileCodeIcon, FileImageIcon, FileSpreadsheetIcon, FileTextIcon, FileVideoIcon, FoldVerticalIcon, FunnelIcon, GlobeIcon, HandIcon, HeartIcon, HourglassIcon, InboxIcon, InfoIcon, KeyIcon, LinkIcon, LoaderCircleIcon, LockIcon, LogOutIcon, MenuIcon, MessageCircleIcon, MicIcon, MicOffIcon, MinusIcon, MoonIcon, PackageIcon, PaperclipIcon, PauseIcon, PencilIcon, PercentIcon, PlayIcon, PlusIcon, PrinterIcon, QrCodeIcon, ReceiptTextIcon, RotateCwIcon, RulerIcon, SearchIcon, SendHorizontalIcon, SettingsIcon, ShieldOffIcon, ShoppingBagIcon, SquareIcon, SquareArrowOutUpRightIcon, SquareTerminalIcon, StarIcon, StoreIcon, SunIcon, TableIcon, Trash2Icon, TrendingUpIcon, TriangleAlertIcon, TruckIcon, Undo2Icon, UnfoldVerticalIcon, UploadIcon, UserIcon, UsersIcon, WrapTextIcon, WrenchIcon, XIcon,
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

export const Sparkle: LucideIcon = forwardRef<SVGSVGElement, LucideProps>(function Sparkle(
  {size = 24, strokeWidth: _strokeWidth, ...props},
  ref,
) {
  // Batik Kawung sparkle: sculpted 4-point star with a pierced kawung diamond eye, upper-right glint, and canting cecek pearl.
  return <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" stroke="none" {...props}>
    <path
      fillRule="evenodd"
      d="M11 2.25C12.05 7.95 14.8 10.7 20.5 11.75C14.8 12.8 12.05 15.55 11 21.25C9.95 15.55 7.2 12.8 1.5 11.75C7.2 10.7 9.95 7.95 11 2.25ZM11 8.55C10.35 10.15 9.4 11.1 7.8 11.75C9.4 12.4 10.35 13.35 11 14.95C11.65 13.35 12.6 12.4 14.2 11.75C12.6 11.1 11.65 10.15 11 8.55Z"
    />
    <path d="M18.75 2.25C19.15 4.2 20.05 5.1 22 5.5C20.05 5.9 19.15 6.8 18.75 8.75C18.35 6.8 17.45 5.9 15.5 5.5C17.45 5.1 18.35 4.2 18.75 2.25Z"/>
    <circle cx="5.25" cy="18.5" r="1.35"/>
  </svg>;
});

export const Add = PlusIcon;
export const Bag = ShoppingBagIcon;
export const Ban = BanIcon;
export const Banknote = BanknoteIcon;
export const Bookmark = BookmarkIcon;
export const Chat = MessageCircleIcon;
export const CreditCard = CreditCardIcon;
export const Handmade = HandIcon;
export const Heart = HeartIcon;
export const LogOut = LogOutIcon;
export const Menu = MenuIcon;
export const Package = PackageIcon;
export const Percent = PercentIcon;
export const Printer = PrinterIcon;
export const QrCode = QrCodeIcon;
export const Receipt = ReceiptTextIcon;
export const Ruler = RulerIcon;
export const Star = StarIcon;
export const Store = StoreIcon;
export const TrendingUp = TrendingUpIcon;
export const Truck = TruckIcon;
export const Users = UsersIcon;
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
