import {
  BadgeCheck,
  CheckCircle2,
  CirclePlus,
  Compass,
  Cpu,
  Download,
  Eye,
  KeyRound,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import type { ActionCategory } from '../data/history';

// Icône représentative de chaque catégorie d'action — partagée entre la
// timeline (`action-card`) et le widget d'accès rapide.
export const CATEGORY_ICONS: Record<ActionCategory, LucideIcon> = {
  creation: CirclePlus,
  modification: Pencil,
  suppression: Trash2,
  consultation: Eye,
  authentification: KeyRound,
  navigation: Compass,
  validation: BadgeCheck,
  export: Download,
  systeme: Cpu,
};

export const FALLBACK_ICON: LucideIcon = CheckCircle2;
