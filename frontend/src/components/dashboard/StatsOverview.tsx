import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign, Activity, Target, AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiClient } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: 'up' | 'down' | 'neutral';
}

function StatCard({ title, value, subtitle, icon, trend }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <div className="rounded-lg bg-muted p-2">{icon}</div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {subtitle && (
          <p className={`text-xs ${trend === 'up' ? 'text-success' : trend === 'down' ? 'text-destructive' : 'text-muted-foreground'}`}>
            {subtitle}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export function StatsOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    availableBalance: 0,
    openTrades: 0,
    scheduledTrades: 0,
    activeStrategies: 0,
    totalPnL: 0,
    winRate: 0,
    unrealizedPnL: 0,
    margin: 0
  });
  const [loading, setLoading] = useState(true);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  useEffect(() => {
    const fetchStats = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        // Fetch all required data
        const [tradesResponse, scheduledResponse, strategiesResponse, accountsResponse] = await Promise.all([
          apiClient.getOpenTrades(),
          apiClient.getScheduledTrades(),
          apiClient.getStrategies(),
          apiClient.getAccounts()
        ]);

        // Process trades data
        let openTrades = 0;
        let totalPnL = 0;
        let unrealizedPnL = 0;
        
        if (tradesResponse.success) {
          const trades = tradesResponse.data;
          openTrades = trades.filter((t: any) => t.status === 'OPEN').length;
          totalPnL = trades.reduce((sum: number, t: any) => sum + (t.profit || 0), 0);
          unrealizedPnL = trades
            .filter((t: any) => t.status === 'OPEN')
            .reduce((sum: number, t: any) => sum + (t.profit || 0), 0);
        }

        // Process scheduled trades
        let scheduledTrades = 0;
        if (scheduledResponse.success) {
          scheduledTrades = scheduledResponse.data.filter((t: any) => t.enabled).length;
        }

        // Process strategies
        let activeStrategies = 0;
        let winRate = 0;
        if (strategiesResponse.success) {
          const strategies = strategiesResponse.data;
          activeStrategies = strategies.filter((s: any) => s.status === 'active').length;
          const totalWinRate = strategies.reduce((sum: number, s: any) => sum + (s.winRate || 0), 0);
          winRate = strategies.length > 0 ? totalWinRate / strategies.length : 0;
        }

        // Process account balance
        let availableBalance = 0;
        let margin = 0;
        if (accountsResponse.success && accountsResponse.data.length > 0) {
          // Use first account for demo purposes
          const account = accountsResponse.data[0];
          availableBalance = account.balance || 0;
          margin = account.usedMargin || 0;
        }

        setStats({
          availableBalance,
          openTrades,
          scheduledTrades,
          activeStrategies,
          totalPnL,
          winRate,
          unrealizedPnL,
          margin
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div className="h-4 w-24 bg-muted rounded animate-pulse"></div>
              <div className="h-8 w-8 bg-muted rounded-lg animate-pulse"></div>
            </CardHeader>
            <CardContent>
              <div className="h-8 w-16 bg-muted rounded animate-pulse mb-2"></div>
              <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard
        title="Available Balance"
        value={formatCurrency(stats.availableBalance)}
        subtitle={`${formatCurrency(stats.margin)} in margin`}
        icon={<DollarSign className="h-4 w-4 text-primary" />}
      />
      <StatCard
        title="Open Trades"
        value={stats.openTrades.toString()}
        subtitle={`${formatCurrency(stats.unrealizedPnL)} unrealized`}
        icon={<Activity className="h-4 w-4 text-primary" />}
        trend={stats.unrealizedPnL >= 0 ? 'up' : 'down'}
      />
      <StatCard
        title="Scheduled"
        value={stats.scheduledTrades.toString()}
        subtitle={`${stats.scheduledTrades} total`}
        icon={<Target className="h-4 w-4 text-primary" />}
      />
      <StatCard
        title="Active Strategies"
        value={stats.activeStrategies.toString()}
        subtitle={`${stats.activeStrategies} configured`}
        icon={<TrendingUp className="h-4 w-4 text-primary" />}
      />
      <StatCard
        title="Total P&L"
        value={formatCurrency(stats.totalPnL)}
        subtitle={stats.totalPnL >= 0 ? 'Profit' : 'Loss'}
        icon={stats.totalPnL >= 0 ? <TrendingUp className="h-4 w-4 text-success" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
        trend={stats.totalPnL >= 0 ? 'up' : 'down'}
      />
      <StatCard
        title="Win Rate"
        value={`${stats.winRate.toFixed(0)}%`}
        subtitle="Average across strategies"
        icon={<AlertTriangle className="h-4 w-4 text-warning" />}
        trend={stats.winRate >= 50 ? 'up' : 'down'}
      />
    </div>
  );
}
