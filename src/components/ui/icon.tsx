import {
  AlertCircle,
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BadgeCheck,
  Ban,
  Bookmark,
  BookOpen,
  Brain,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Globe,
  Home,
  Info,
  KeyRound,
  Layers,
  Link2,
  ListChecks,
  Loader2,
  Lock,
  LogOut,
  type LucideIcon,
  Mail,
  Menu,
  MessageCircle,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  Save,
  Search,
  Settings,
  Share2,
  Shield,
  ShieldOff,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  TriangleAlert,
  Unlock,
  User,
  UserPlus,
  Users,
  UserX,
  Volume2,
  X,
} from "lucide-react";

/**
 * Registro centralizado de íconos semánticos de DolyNation respaldado por `lucide-react`.
 */
const ICON_REGISTRY = {
  home: Home,
  "book-open": BookOpen,
  "plus-circle": PlusCircle,
  user: User,
  users: Users,
  "user-plus": UserPlus,
  "user-x": UserX,
  sparkles: Sparkles,
  flame: Flame,
  bookmark: Bookmark,
  settings: Settings,
  menu: Menu,
  close: X,
  eye: Eye,
  "eye-off": EyeOff,
  check: Check,
  "check-circle": CircleCheck,
  "help-circle": CircleHelp,
  "alert-circle": AlertCircle,
  "alert-triangle": TriangleAlert,
  info: Info,
  "chevron-left": ChevronLeft,
  "chevron-right": ChevronRight,
  "chevron-down": ChevronDown,
  "arrow-left": ArrowLeft,
  "arrow-right": ArrowRight,
  search: Search,
  "volume-2": Volume2,
  "log-out": LogOut,
  calendar: Calendar,
  sliders: SlidersHorizontal,
  brain: Brain,
  pencil: Pencil,
  globe: Globe,
  clock: Clock,
  plus: Plus,
  play: Play,
  save: Save,
  "arrow-up-down": ArrowUpDown,
  "file-text": FileText,
  archive: Archive,
  "badge-check": BadgeCheck,
  "list-checks": ListChecks,
  layers: Layers,
  loader: Loader2,
  trash: Trash2,
  lock: Lock,
  unlock: Unlock,
  shield: Shield,
  "shield-off": ShieldOff,
  "key-round": KeyRound,
  monitor: Monitor,
  smartphone: Smartphone,
  refresh: RefreshCw,
  link: Link2,
  copy: Copy,
  share: Share2,
  mail: Mail,
  ban: Ban,
  "message-circle": MessageCircle,
  "external-link": ExternalLink,
  download: Download,
  "panel-left-close": PanelLeftClose,
  "panel-left-open": PanelLeftOpen,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICON_REGISTRY;

export type IconSize = "xs" | "sm" | "md" | "lg";

const SIZE_CLASSES: Record<IconSize, string> = {
  xs: "h-3 w-3",
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

export interface IconProps {
  /** Identificador semántico del ícono dentro del catálogo oficial. */
  name: IconName;
  /** Escala visual estándar del trazo. */
  size?: IconSize;
  /** Clases Tailwind adicionales para ajuste contextual. */
  className?: string;
  /** Grosor del trazo vectorial monocromático. */
  strokeWidth?: number;
  /** Etiqueta accesible cuando el ícono no es meramente decorativo. */
  label?: string;
}

/**
 * Lista de nombres disponibles para documentación e inspección en el catálogo UI.
 */
export const AVAILABLE_ICON_NAMES = Object.keys(ICON_REGISTRY) as IconName[];

/**
 * Componente único de iconografía del sistema de diseño DolyNation.
 * Encapsula `lucide-react` para que ninguna vista dependa directamente del paquete externo.
 */
export function Icon({
  name,
  size = "md",
  className = "",
  strokeWidth = 1.75,
  label,
}: IconProps) {
  const LucideComponent = ICON_REGISTRY[name];
  const isDecorative = !label;

  return (
    <LucideComponent
      aria-hidden={isDecorative ? true : undefined}
      aria-label={label}
      role={isDecorative ? undefined : "img"}
      strokeWidth={strokeWidth}
      className={`shrink-0 ${SIZE_CLASSES[size]} ${className}`.trim()}
    />
  );
}
