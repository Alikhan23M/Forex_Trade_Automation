import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { apiClient } from '@/services/api';
import { Clock, Cpu, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { ScheduledTrade } from '@/types/trading';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { useEffect, useState } from 'react';

export function ScheduledTradesList() {
  const [trades, setTrades] = useState<ScheduledTrade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTrades = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getScheduledTrades();
        
        if (response.success) {
          setTrades(response.data);
        }
      } catch (error) {
        console.error('Error fetching scheduled trades:', error);
        // Fallback to empty array
        setTrades([]);
      } finally {
        setLoading(false);
      }
    };

    fetchTrades();
  }, []);

  const activeTradesCount = trades.filter(t => t.enabled).length;

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Scheduled Trades</CardTitle>
          <Badge variant="secondary">Loading...</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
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
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Scheduled Trades</CardTitle>
        <Badge variant="secondary">{activeTradesCount} Active</Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {trades.length > 0 ? (
            trades.map((trade) => (
              <ScheduledTradeItem key={trade.id} trade={trade} />
            ))
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">No scheduled trades</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface ScheduledTradeItemProps {
  trade: ScheduledTrade;
}

function ScheduledTradeItem({ trade }: ScheduledTradeItemProps) {
  const isBuy = trade.type === 'BUY';
  const hasConditions = trade.conditions && trade.conditions.length > 0;

  return (
    <div className={cn(
      "flex items-center justify-between rounded-lg border border-border p-3",
      trade.enabled ? "bg-muted/30" : "bg-muted/10 opacity-60"
    )}>
      <div className="flex items-center gap-3">
        <div className={cn(
          "flex h-8 w-8 items-center justify-center rounded-lg",
          isBuy ? "bg-success/10" : "bg-destructive/10"
        )}>
          {isBuy ? (
            <ArrowUpRight className="h-4 w-4 text-success" />
          ) : (
            <ArrowDownRight className="h-4 w-4 text-destructive" />
          )}
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium">{trade.pair}</span>
            <Badge variant={isBuy ? 'default' : 'destructive'} className="text-xs">
              {trade.type}
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {hasConditions ? (
              <>
                <Cpu className="h-3 w-3" />
                <span>
                  {trade.conditions![0].indicator} {trade.conditions![0].operator.replace('_', ' ')} {trade.conditions![0].value}
                </span>
              </>
            ) : (
              <>
                <Clock className="h-3 w-3" />
                <span>{trade.executionTime ? format(trade.executionTime, 'MMM d, h:mm a') : 'Not scheduled'}</span>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right text-sm">
          <div className="font-medium">${trade.amount.toLocaleString()}</div>
          <div className="text-xs text-muted-foreground">
            SL: {trade.stopLoss} | TP: {trade.takeProfit}
          </div>
        </div>
        <Switch checked={trade.enabled} />
      </div>
    </div>
  );
}
