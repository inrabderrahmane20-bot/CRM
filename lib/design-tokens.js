// ─── Design tokens shared across the entire CRM panel ───────────────────────

/** Legacy T tokens (used by most view components) */
export const T = {
  deepBlack: '#3B82F6',
  sandBeige: '#E3D0BC',
  champagne: '#C7A67A',
  offWhite:  '#F7F1EA',
  blue:      '#2563EB',
  purple:    '#7C3AED',
  green:     '#059669',
  orange:    '#D97706',
  red:       '#DC2626',
  teal:      '#0D9488',
  bg:        '#FFFFFF',
  card:      '#FFFFFF',
  border:    '#E8EBF0',
  muted:     '#64748B',
  text:      '#1E293B',
  textSoft:  '#475569',
};

/** Widad-style W tokens (used by dashboard & W-prefixed components) */
export const W = {
  white:    '#FFFFFF',
  bg:       '#FFFFFF',
  canvas:   '#F6F7F9',
  bgSoft:   '#F8FAFC',
  border:   '#E8EBF0',
  text:     '#1E293B',
  textSoft: '#475569',
  muted:    '#64748B',
  mutedLt:  '#94A3B8',
  blue:     '#3B82F6',
  blueDeep: '#2563EB',
  blueText: '#1D4ED8',
  blueLt:   '#EFF6FF',
  green:    '#16A34A',
  greenLt:  '#DCFCE7',
  red:      '#DC2626',
  redLt:    '#FEE2E2',
  orange:   '#EA580C',
  orangeLt: '#FFEDD5',
  purple:   '#7C3AED',
  purpleLt: '#EDE9FE',
  teal:     '#0891B2',
  tealLt:   '#CFFAFE',
  dark:     '#334155',
  shadow:   '0 1px 3px rgba(16,24,40,0.06), 0 1px 2px rgba(16,24,40,0.04)',
  shadowMd: '0 4px 12px rgba(16,24,40,0.08), 0 2px 4px rgba(16,24,40,0.04)',
};

export const BRAND = (process.env.NEXT_PUBLIC_CRM_BRAND || 'CRM').trim() || 'CRM';

// ─── Status / source / interaction / priority config ────────────────────────

export const PRIORITY = {
  high:   { label: 'Élevé',  color: T.red,    bg: '#FEF2F2' },
  medium: { label: 'Moyen',  color: T.orange, bg: '#FFFBEB' },
  low:    { label: 'Faible', color: T.muted,  bg: '#FAFAFA' },
};

export const INTERACTION = {
  note:    { icon: 'MessageSquare', color: T.purple, label: 'Note' },
  call:    { icon: 'PhoneCall',     color: T.green,  label: 'Appel' },
  email:   { icon: 'AtSign',        color: T.blue,   label: 'Email' },
  meeting: { icon: 'Calendar',      color: T.orange, label: 'Réunion' },
};

export const SOURCE = {
  booking: { label: 'Réservation', color: T.green,  bg: '#D1FAE5' },
  partner: { label: 'Partenaire',  color: T.purple, bg: '#EDE9FE' },
  manual:  { label: 'Manuel',      color: T.muted,  bg: '#F3F4F6' },
};

export const STATUS_CFG = {
  pending_confirmation: { label: 'En attente',  color: T.orange,   bg: '#FFFBEB' },
  active:               { label: 'Actif',        color: T.green,    bg: '#ECFDF5' },
  inactive:             { label: 'Inactif',       color: T.muted,    bg: '#F3F4F6' },
  refused:              { label: 'Refusé',        color: T.red,      bg: '#FEF2F2' },
  vip:                  { label: 'VIP priorité',  color: '#92400E',  bg: '#FEFCE8' },
  cancelled:            { label: 'Annulé',        color: T.red,      bg: '#FEF2F2' },
};

export const ACTION_CFG = {
  'contact.create':      { label: 'a ajouté un contact',      color: '#059669', bg: '#ECFDF5' },
  'contact.update':      { label: 'a modifié un contact',     color: '#2563EB', bg: '#EFF6FF' },
  'contact.delete':      { label: 'a supprimé un contact',    color: '#DC2626', bg: '#FEF2F2' },
  'deal.create':         { label: 'a créé une affaire',        color: '#059669', bg: '#ECFDF5' },
  'deal.update':         { label: 'a modifié une affaire',    color: '#2563EB', bg: '#EFF6FF' },
  'deal.delete':         { label: 'a supprimé une affaire',   color: '#DC2626', bg: '#FEF2F2' },
  'interaction.create':  { label: 'a ajouté une interaction', color: '#7C3AED', bg: '#F5F3FF' },
};

// ─── Section config ────────────────────────────────────────────────────────

export const SECTION_CONFIG = {
  dashboard:    { icon: 'Home',           label: 'Tableau de bord', superAdminOnly: false, sub: [] },
  prospects:    { icon: 'UserPlus',       label: 'Prospects',       superAdminOnly: false, sub: [
    { id: 'pending', label: 'En attente', icon: 'Clock' },
    { id: 'archive', label: 'Archive',    icon: 'Archive' },
  ]},
  clients:      { icon: 'Users',          label: 'Clients',         superAdminOnly: false, sub: [
    { id: 'list', label: 'Tous les clients',  icon: 'Users' },
    { id: 'vip',  label: 'Clients VIP',       icon: 'Crown' },
  ]},
  factures:     { icon: 'FileText',       label: 'Factures',        superAdminOnly: false, sub: [
    { id: 'all',   label: 'Factures & Devis',  icon: 'FileText' },
    { id: 'stats', label: 'Statistiques',       icon: 'BarChart2' },
  ]},
  demandes:     { icon: 'Briefcase',      label: 'Demandes',        superAdminOnly: false, sub: [
    { id: 'pipeline', label: 'Pipeline Kanban', icon: 'Briefcase' },
  ]},
  fournisseurs: { icon: 'Package',        label: 'Fournisseurs',    superAdminOnly: false, sub: [
    { id: 'all', label: 'Tous les fournisseurs', icon: 'Package' },
  ]},
  partenaires:  { icon: 'Handshake',      label: 'Partenaires',     superAdminOnly: false, sub: [
    { id: 'liste',       label: 'Partenaires',       icon: 'Users' },
    { id: 'contacts',    label: 'Contacts',           icon: 'Phone' },
    { id: 'catalogue',   label: 'Catalogue',          icon: 'Package' },
    { id: 'commissions', label: 'Commissions',        icon: 'CreditCard' },
    { id: 'devis',       label: 'Devis',              icon: 'FileText' },
    { id: 'suivi',       label: 'Suivi Commercial',   icon: 'Activity' },
    { id: 'tableau',     label: 'Dashboard',          icon: 'Home' },
  ]},
  calendrier:   { icon: 'Calendar',       label: 'Calendrier',      superAdminOnly: false, sub: [
    { id: 'month', label: 'Vue mensuelle', icon: 'Calendar' },
  ]},
  equipe:       { icon: 'Activity',       label: 'Activité équipe', superAdminOnly: true, sub: [
    { id: 'log', label: "Journal d'activité", icon: 'Activity' },
  ]},
  admins:       { icon: 'Shield',         label: 'Gestion admins',  superAdminOnly: true, sub: [
    { id: 'users',    label: 'Utilisateurs',    icon: 'Users' },
    { id: 'sessions', label: 'Sessions',         icon: 'Lock' },
  ]},
};

export const SECTION_ORDER = ['dashboard','prospects','clients','factures','demandes','fournisseurs','partenaires','calendrier','equipe','admins'];
export const DEFAULT_SUB   = { dashboard:'', prospects:'pending', clients:'list', factures:'all', demandes:'pipeline', fournisseurs:'all', partenaires:'liste', calendrier:'month', equipe:'log', admins:'users' };
