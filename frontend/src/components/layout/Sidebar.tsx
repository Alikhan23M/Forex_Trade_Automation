import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Clock,
  Cpu,
  Bot,
  Shield,
  Settings,
  TrendingUp,
  History,
  AlertTriangle
} from 'lucide-react';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
  { icon: TrendingUp, label: 'Open Trades', path: '/trades' },
  { icon: Clock, label: 'Scheduled', path: '/scheduled' },
  { icon: Cpu, label: 'Strategies', path: '/strategies' },
  { icon: Bot, label: 'AI Signals', path: '/signals' },
  { icon: History, label: 'History', path: '/history' },
  { icon: Shield, label: 'Risk', path: '/risk' },
  { icon: Settings, label: 'Settings', path: '/settings' },
];

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 z-40 h-screen w-64 border-r border-border bg-sidebar">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
          <TrendingUp className="h-4 w-4 text-primary-foreground" />
        </div>
        <span className="text-xl font-semibold text-foreground">ForexFlow</span>
      </div>

      <nav className="flex flex-col gap-1 p-4">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground'
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="absolute bottom-0 left-0 right-0 border-t border-border p-4">
        <div className="flex items-center gap-2 rounded-lg bg-warning/10 px-3 py-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          <span className="text-xs text-muted-foreground">Demo Mode Active</span>
        </div>
      </div>
    </aside>
  );
}
