import { Bell, Moon, Sun, User, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useTheme } from '@/hooks/useTheme';
import { useAuth } from '@/contexts/AuthContext';
import { apiClient } from '@/services/api';
import { useQuery } from '@tanstack/react-query';

export function Header() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();

  // Fetch account balance
  const { data: accountData } = useQuery({
    queryKey: ['accountBalance'],
    queryFn: async () => {
      // For now, return mock data. In real implementation, fetch from API
      return {
        total: 52450.75,
        available: 48250.25,
        margin: 4200.50,
        unrealizedPnL: 78.00,
        currency: 'USD'
      };
    },
    staleTime: 30000, // 30 seconds
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex items-center gap-6">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Account Balance</span>
          <span className="text-lg font-semibold text-foreground">
            {accountData ? formatCurrency(accountData.total) : '$0.00'}
          </span>
        </div>
        <div className="h-8 w-px bg-border" />
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">Unrealized P&L</span>
          <span className={`text-lg font-semibold ${accountData?.unrealizedPnL >= 0 ? 'text-success' : 'text-destructive'}`}>
            {accountData?.unrealizedPnL >= 0 ? '+' : ''}{accountData ? formatCurrency(accountData.unrealizedPnL) : '$0.00'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={toggleTheme}>
          {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </Button>

        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted">
                <User className="h-4 w-4" />
              </div>
              <span className="hidden text-sm font-medium md:inline">{user?.name || 'User'}</span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>My Account</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
