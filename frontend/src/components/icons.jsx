const base = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const MailIcon = () => <svg {...base}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
export const LockIcon = () => <svg {...base}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
export const UserIcon = () => <svg {...base}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
export const BookIcon = () => <svg {...base}><path d="M2 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H2zM22 5h-7a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h8z" /></svg>
export const BoardIcon = () => <svg {...base}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20l4-4 4 4" /></svg>
export const EyeIcon = ({ off }) => <svg {...base}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" />{off && <path d="M4 4l16 16" />}</svg>
export const ShieldIcon = () => <svg {...base} width={14} height={14}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" /><path d="m9 12 2 2 4-4" /></svg>
export const HomeIcon = () => <svg {...base}><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /><path d="M10 20v-6h4v6" /></svg>
export const ClassIcon = () => <svg {...base}><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8M12 17v4" /></svg>
export const UsersIcon = () => <svg {...base}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17.5" cy="9" r="2.5" /><path d="M17 14.500a5 5 0 0 1 5 5" /></svg>
export const TaskIcon = () => <svg {...base}><rect x="4" y="3" width="16" height="18" rx="2" /><path d="m8.5 10 1.8 1.800L14 8M8.5 16h7" /></svg>
export const InboxIcon = () => <svg {...base}><path d="M3 13l3-8h12l3 8v6H3z" /><path d="M3 13h5l1 3h6l1-3h5" /></svg>
export const MegaphoneIcon = () => <svg {...base}><path d="M3 10v4l11 5V5z" /><path d="M14 8a4 4 0 0 1 0 8M6 15l1.5 5" /></svg>
export const GearIcon = () => <svg {...base}><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.100M4.9 19.1 7 17M17 7l2.1-2.1" /></svg>
export const ChartIcon = () => <svg {...base}><path d="M4 20V10M10 20V4M16 20v-8M22 20H2" /></svg>
export const BellIcon = () => <svg {...base} width={20} height={20}><path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15z" /><path d="M10 21a2 2 0 0 0 4 0" /></svg>
export const PlusIcon = () => <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
export const CalendarIcon = () => <svg {...base}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>
export const PulseIcon = () => <svg {...base}><path d="M3 12h4l3-8 4 16 3-8h4" /></svg>
export const LogoutIcon = () => <svg {...base}><path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 8l4 4-4 4M20 12H9" /></svg>
export const FlagIcon = () => <svg {...base}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
