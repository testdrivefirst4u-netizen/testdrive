'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Tag,
  Car,
  List,
  Settings2,
  Zap,
  Newspaper,
  BookOpen,
  HelpCircle,
  Users,
  Image as ImageIcon,
  BrainCircuit,
  Settings,
  Globe,
  ChevronDown,
  ChevronRight,
  MonitorPlay,
  ExternalLink,
  ShieldCheck,
  Inbox,
  Building2,
  Mail,
  CalendarClock,
  Upload,
  MapPin,
  Navigation,
  HeartPulse,
  RefreshCw,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

const nav = [
  { label: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard },
  {
    label: 'Vehicles',
    icon: Car,
    children: [
      { label: 'All Vehicles', href: '/admin/vehicles', icon: Car },
      { label: 'Brands', href: '/admin/brands', icon: Tag },
      { label: 'Categories', href: '/admin/categories', icon: List },
      { label: 'Variants', href: '/admin/variants', icon: Settings2 },
      { label: 'Spec Groups', href: '/admin/spec-groups', icon: Zap },
      { label: 'Colours', href: '/admin/colours', icon: Globe },
    ],
  },
  {
    label: 'Content',
    icon: BookOpen,
    children: [
      { label: 'News', href: '/admin/news', icon: Newspaper },
      { label: 'Blogs', href: '/admin/blogs', icon: BookOpen },
      { label: 'FAQs', href: '/admin/faqs', icon: HelpCircle },
    ],
  },
  {
    label: 'Leads',
    icon: Inbox,
    children: [
      { label: 'All Leads',    href: '/admin/leads',             icon: Inbox    },
      { label: 'Bulk Upload',  href: '/admin/leads/bulk-upload', icon: Upload   },
    ],
  },
  { label: 'Follow-ups', href: '/admin/follow-ups', icon: CalendarClock },
  { label: 'Test Drives', href: '/admin/test-drives', icon: MapPin },
  { label: 'Newsletter', href: '/admin/newsletter', icon: Mail },
  { label: 'Dealers',    href: '/admin/dealers',    icon: Building2 },
  { label: 'Test Drive Executives', href: '/admin/drivers', icon: Navigation },
  { label: 'Banners', href: '/admin/banners', icon: MonitorPlay },
  { label: 'Media Library', href: '/admin/media', icon: ImageIcon },
  { label: 'Users', href: '/admin/users', icon: Users },
  { label: 'AI Settings', href: '/admin/ai-settings', icon: BrainCircuit },
  { label: 'Vehicle Updates', href: '/admin/vehicle-updates', icon: RefreshCw },
  { label: 'SEO', href: '/admin/seo', icon: Globe },
  { label: 'System Health', href: '/admin/system-health', icon: HeartPulse },
  { label: 'Site Settings', href: '/admin/settings', icon: Settings },
];

interface Props {
  user: { name?: string | null; email?: string | null; role: string };
  permissions?: string[];
  newLeadsCount?: number;
}

export function AdminSidebar({
  user,
  permissions = [],
  newLeadsCount = 0,
}: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState<string[]>(['Vehicles', 'Content']);

  // Customer reviews captured from feedback-email replies, awaiting a dealer's approval
  const [reviewPending, setReviewPending] = useState(0);
  useEffect(() => {
    async function poll() {
      try {
        const res = await fetch('/api/admin/test-drives/pending-reviews');
        if (res.ok) {
          const data = await res.json();
          setReviewPending(data.pending ?? 0);
        }
      } catch {}
    }
    poll();
    const id = setInterval(poll, 60_000);
    return () => clearInterval(id);
  }, []);

  const isEditor = user.role === 'EDITOR';
  // Extract the segment key from an href like "/admin/spec-groups" → "spec-groups"
  function canSee(href: string) {
    if (!isEditor) return true;
    const segment = href.split('/')[2] ?? '';
    if (!segment || segment === 'dashboard') return true;
    return permissions.includes(segment);
  }

  function toggle(label: string) {
    setOpen((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
    );
  }

  const initials = user.name
    ? user.name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'A';

  return (
    <aside className='w-64 bg-[#0c1524] text-white flex flex-col shrink-0 border-r border-white/5 h-screen'>
      {/* Logo */}
      <div className='px-4 py-3 border-b border-white/5 flex items-center justify-between'>
        <Link href='/admin/dashboard'>
          <Image
            src='/images/logo.png'
            alt='TestDriveFirst'
            width={500}
            height={120}
            className='h-14 sm:h-20 lg:h-24 w-auto object-contain brightness-0 invert'
            priority
          />
        </Link>
        <span className='text-[9px] font-bold text-blue-400 bg-blue-900/50 border border-blue-700/50 px-1.5 py-0.5 rounded-md shrink-0'>
          CMS
        </span>
      </div>

      {/* Nav */}
      <nav className='flex-1 px-3 py-3 space-y-0.5 overflow-y-auto min-h-0 no-scrollbar'>
        {nav.map((item) => {
          if (!item.children) {
            if (!canSee(item.href!)) return null;
            const active =
              pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.label}
                href={item.href!}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150',
                  active
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white',
                )}
              >
                <item.icon className='w-4 h-4 shrink-0' />
                {item.label}
                {item.label === 'Follow-ups' && (
                  <span className='ml-auto text-[9px] font-black bg-blue-500 text-white px-1.5 py-0.5 rounded-full leading-none opacity-80'>
                    ↗
                  </span>
                )}
                {item.label === 'Test Drives' && reviewPending > 0 && (
                  <span className='ml-auto text-[9px] font-black bg-amber-500 text-white px-1.5 py-0.5 rounded-full leading-none animate-pulse'>
                    {reviewPending > 99 ? '99+' : reviewPending}
                  </span>
                )}
              </Link>
            );
          }

          const visibleChildren = item.children.filter((c) => canSee(c.href));
          if (visibleChildren.length === 0) return null;

          const isOpen = open.includes(item.label);
          const anyActive = visibleChildren.some((c) =>
            pathname.startsWith(c.href),
          );

          return (
            <div key={item.label}>
              <button
                onClick={() => toggle(item.label)}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm w-full transition-all duration-150',
                  anyActive
                    ? 'text-white bg-white/5'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white',
                )}
              >
                <item.icon className='w-4 h-4 shrink-0' />
                <span className='flex-1 text-left'>{item.label}</span>
                {isOpen ? (
                  <ChevronDown className='w-3.5 h-3.5 opacity-50' />
                ) : (
                  <ChevronRight className='w-3.5 h-3.5 opacity-50' />
                )}
              </button>

              {isOpen && (
                <div className='ml-3.5 mt-0.5 space-y-0.5 border-l border-white/10 pl-3'>
                  {visibleChildren.map((child) => {
                    const active = pathname.startsWith(child.href);
                    return (
                      <Link
                        key={child.href}
                        href={child.href}
                        className={cn(
                          'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all duration-150',
                          active
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-400 hover:bg-white/5 hover:text-slate-200',
                        )}
                      >
                        <child.icon className='w-3.5 h-3.5 shrink-0' />
                        <span className='flex-1'>{child.label}</span>
                        {child.href === '/admin/leads' && newLeadsCount > 0 && (
                          <span className='text-[9px] font-black bg-amber-500 text-white px-1.5 py-0.5 rounded-full leading-none'>
                            {newLeadsCount}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* View site link */}
      <div className='px-3 pb-2'>
        <Link
          href='/'
          target='_blank'
          className='flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:bg-white/5 hover:text-white transition-all'
        >
          <ExternalLink className='w-4 h-4' />
          View Live Site
        </Link>
      </div>

      {/* User profile */}
      <div className='px-4 py-4 border-t border-white/5'>
        <div className='flex items-center gap-3'>
          <div className='w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0'>
            {initials}
          </div>
          <div className='flex-1 min-w-0'>
            <p className='font-semibold text-white text-sm truncate'>
              {user.name || 'Admin'}
            </p>
            <p className='text-slate-400 text-[10px] truncate'>{user.email}</p>
          </div>
          <div className='flex items-center gap-1 bg-blue-900/50 border border-blue-700/50 rounded-lg px-1.5 py-0.5'>
            <ShieldCheck className='w-2.5 h-2.5 text-blue-400' />
            <span className='text-[9px] font-bold text-blue-300 uppercase tracking-wide'>
              {user.role}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
