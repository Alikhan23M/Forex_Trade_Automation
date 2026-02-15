import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/services/api';
import { Play, Pause, Settings, TrendingUp, TrendingDown } from 'lucide-react';
import { Strategy } from '@/types/trading';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';

export function StrategiesOverview() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStrategies = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getStrategies();
        
        if (response.success) {
          setStrategies(response.data);
        }
      } catch (error) {
        console.error('Error fetching strategies:', error);
        // Fallback to empty array
        setStrategies([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStrategies();
  }, []);

  const activeStrategiesCount = strategies.filter(s => s.status === 'active').length;

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Active Strategies</CardTitle>
          <Badge variant="secondary">Loading...</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted animate-pulse"></div>
                    <div>
                      <div className="h-4 w-24 bg-muted rounded mb-2 animate-pulse"></div>
                      <div className="h-3 w-32 bg-muted rounded animate-pulse"></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="h-4 w-16 bg-muted rounded mb-1 animate-pulse"></div>
                      <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
                    </div>
                    <div className="h-8 w-8 bg-muted rounded animate-pulse"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Active Strategies</CardTitle>
        <Badge variant="secondary">{activeStrategiesCount} Running</Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {strategies.length > 0 ? (
            strategies.map((strategy) => (
              <StrategyItem key={strategy.id} strategy={strategy} />
            ))
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">No strategies configured</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface StrategyItemProps {
  strategy: Strategy;
}

function StrategyItem({ strategy }: StrategyItemProps) {
  const isActive = strategy.status === 'active';
  const isProfit = strategy.profitLoss >= 0;

  const statusColors = {
    active: 'bg-success/10 text-success',
    paused: 'bg-warning/10 text-warning',
    stopped: 'bg-destructive/10 text-destructive',
  };

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            statusColors[strategy.status]
          )}>
            {isActive ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-medium">{strategy.name}</span>
              <Badge variant="outline" className="text-xs capitalize">
                {strategy.status}
              </Badge>
            </div>
            <div className="text-xs text-muted-foreground">
              {strategy.pairs.join(', ')} • {strategy.indicators.map(i => i.type).join(', ')}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className={cn(
              "flex items-center gap-1 font-medium",
              isProfit ? "text-success" : "text-destructive"
            )}>
              {isProfit ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
              ${Math.abs(strategy.profitLoss).toFixed(2)}
            </div>
            <div className="text-xs text-muted-foreground">
              {strategy.winRate}% win rate • {strategy.tradesExecuted} trades
            </div>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
