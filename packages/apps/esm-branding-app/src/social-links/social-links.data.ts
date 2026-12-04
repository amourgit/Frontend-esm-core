import {
  IconBrandDiscord,
  IconBrandFacebook,
  IconBrandGmail,
  IconBrandGithub,
  IconBrandInstagram,
  IconBrandLinkedin,
  IconBrandWhatsapp,
  IconBrandX,
  IconBrandYoutube,
} from '@tabler/icons-react';
import type { Icon } from '@tabler/icons-react';

// =============================================================================
//  LIENS RÉSEAUX SOCIAUX — exemples en attendant les vraies URL de l'entreprise
//
//  Reprend les réseaux du composant d'origine (ClipPathLinks) : ce sont des
//  EXEMPLES de mise en forme, à remplacer par les comptes officiels de
//  l'organisation. `icon` (composant @tabler/icons-react) ou `imgSrc` (logo
//  image) — au moins l'un des deux. Le nombre de cases d'une rangée = nombre
//  de liens du tableau.
// =============================================================================

export interface SocialLink {
  id: string;
  /** Nom du réseau : légende sous le glyphe et nom accessible de la case. */
  label: string;
  href: string;
  icon?: Icon;
  imgSrc?: string;
  imgAlt?: string;
}

export interface SocialLinkRow {
  id: string;
  links: SocialLink[];
}

export const socialLinkRows: SocialLinkRow[] = [
  {
    id: 'row-1',
    links: [
      {
        id: 'gmail',
        label: 'Gmail',
        href: 'https://mail.google.com/mail/u/0/?fs=1&to=contact@example.org&tf=cm',
        icon: IconBrandGmail,
      },
      { id: 'github', label: 'GitHub', href: 'https://github.com/', icon: IconBrandGithub },
    ],
  },
  {
    id: 'row-2',
    links: [
      { id: 'x', label: 'X', href: 'https://x.com/', icon: IconBrandX },
      { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/', icon: IconBrandLinkedin },
      { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/', icon: IconBrandInstagram },
      { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/', icon: IconBrandFacebook },
    ],
  },
  {
    id: 'row-3',
    links: [
      { id: 'discord', label: 'Discord', href: 'https://discord.com/', icon: IconBrandDiscord },
      { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/', icon: IconBrandYoutube },
      { id: 'whatsapp', label: 'WhatsApp', href: 'https://wa.me/', icon: IconBrandWhatsapp },
    ],
  },
];
