import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useEffect, useState } from 'react';
import { apiClient } from '@/services/api';
import { ArrowUpRight, ArrowDownRight, X } from 'lucide-react';
import { Trade } from '@/types/trading';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

export function OpenTrades() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(value);
  };

  useEffect(() => {
    const fetchTrades = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getOpenTrades();
        
        if (response.success) {
          setTrades(response.data);
        }
      } catch (error) {
        console.error('Error fetching trades:', error);
        toast({
          title: "Error",
          description: "Failed to load open trades",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchTrades();
  }, [toast]);

  const handleCloseTrade = async (tradeId: string) => {
    try {
      const response = await apiClient.closeTrade(tradeId);
      
      if (response.success) {
        setTrades(prev => prev.filter(t => t.id !== tradeId));
        toast({
          title: "Success",
          description: "Trade closed successfully"
        });
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to close trade",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error closing trade:', error);
      toast({
        title: "Error",
        description: "Failed to close trade",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Open Trades</CardTitle>
          <Badge variant="secondary">Loading...</Badge>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-muted rounded-lg animate-pulse"></div>
                  <div>
                    <div className="h-4 w-16 bg-muted rounded mb-1 animate-pulse"></div>
                    <div className="h-3 w-24 bg-muted rounded animate-pulse"></div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="h-4 w-12 bg-muted rounded mb-1 animate-pulse"></div>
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

  const openTrades = trades.filter(t => t.status === 'executed' || t.status === 'OPEN');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">Open Trades</CardTitle>
        <Badge variant="secondary">{openTrades.length} Active</Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {openTrades.map((trade) => (
            <TradeItem 
              key={trade.id} 
              trade={trade} 
              formatCurrency={formatCurrency} 
              onClose={() => handleCloseTrade(trade.id)}
            />
          ))}
          {openTrades.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">No open trades</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface TradeItemProps {
  trade: Trade;
  formatCurrency: (value: number) => string;
  onClose: () => void;
}

function TradeItem({ trade, formatCurrency, onClose }: TradeItemProps) {
  const isBuy = trade.type === 'BUY';
  const isProfit = (trade.profit ?? 0) >= 0;

  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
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
          <div className="text-xs text-muted-foreground">
            {formatCurrency(trade.amount)} @ {trade.entryPrice.toFixed(4)}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className={cn(
            "font-medium",
            isProfit ? "text-success" : "text-destructive"
          )}>
            {isProfit ? '+' : ''}{formatCurrency(trade.profit ?? 0)}
          </div>
          <div className="text-xs text-muted-foreground">
            Current: {trade.currentPrice?.toFixed(4)}
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-muted-foreground hover:text-destructive"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
