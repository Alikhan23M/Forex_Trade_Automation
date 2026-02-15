import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { apiClient } from '@/services/api';
import { Bot, ArrowUpRight, ArrowDownRight, Minus, Sparkles } from 'lucide-react';
import { AISignal } from '@/types/trading';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { useEffect, useState } from 'react';

export function AISignalsPanel() {
  const [signals, setSignals] = useState<AISignal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSignals = async () => {
      try {
        setLoading(true);
        const response = await apiClient.getAISignals();
        
        if (response.success) {
          setSignals(response.data);
        }
      } catch (error) {
        console.error('Error fetching AI signals:', error);
        // Fallback to empty array
        setSignals([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSignals();
  }, []);

  const handleRefresh = async () => {
    try {
      setLoading(true);
      const response = await apiClient.getAISignals();
      
      if (response.success) {
        setSignals(response.data);
      }
    } catch (error) {
      console.error('Error refreshing AI signals:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4 text-primary" />
            AI Signal Assistant
          </CardTitle>
          <Button size="sm" variant="outline" className="gap-1" disabled>
            <Sparkles className="h-3 w-3" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="rounded-lg border border-border bg-muted/30 p-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted animate-pulse"></div>
                    <div className="animate-pulse">
                      <div className="h-4 w-24 bg-muted rounded mb-2"></div>
                      <div className="h-3 w-32 bg-muted rounded mb-1"></div>
                      <div className="h-3 w-40 bg-muted rounded"></div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="h-4 w-12 bg-muted rounded animate-pulse"></div>
                    <div className="h-1 w-16 bg-muted rounded animate-pulse"></div>
                    <div className="h-3 w-16 bg-muted rounded animate-pulse"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-warning/5 border border-warning/20 p-3">
            <p className="text-xs text-warning">
              ⚠️ AI signals are advisory only. Trading involves risk. This platform does not guarantee profits.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2 text-base">
          <Bot className="h-4 w-4 text-primary" />
          AI Signal Assistant
        </CardTitle>
        <Button size="sm" variant="outline" className="gap-1" onClick={handleRefresh}>
          <Sparkles className="h-3 w-3" />
          Refresh
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {signals.length > 0 ? (
            signals.map((signal) => (
              <SignalItem key={signal.id} signal={signal} />
            ))
          ) : (
            <p className="py-4 text-center text-sm text-muted-foreground">No AI signals available</p>
          )}
        </div>
        <div className="mt-4 rounded-lg bg-warning/5 border border-warning/20 p-3">
          <p className="text-xs text-warning">
            ⚠️ AI signals are advisory only. Trading involves risk. This platform does not guarantee profits.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

interface SignalItemProps {
  signal: AISignal;
}

function SignalItem({ signal }: SignalItemProps) {
  const actionIcons = {
    BUY: <ArrowUpRight className="h-4 w-4" />,
    SELL: <ArrowDownRight className="h-4 w-4" />,
    HOLD: <Minus className="h-4 w-4" />,
  };

  const actionColors = {
    BUY: 'text-success bg-success/10',
    SELL: 'text-destructive bg-destructive/10',
    HOLD: 'text-muted-foreground bg-muted',
  };

  const confidenceColor = signal.confidence >= 70 ? 'bg-success' : signal.confidence >= 50 ? 'bg-warning' : 'bg-muted-foreground';

  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className={cn(
            "flex h-8 w-8 items-center justify-center rounded-lg",
            actionColors[signal.action]
          )}>
            {actionIcons[signal.action]}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="font-medium">{signal.pair}</span>
              <Badge variant="outline" className={cn(
                "text-xs",
                signal.action === 'BUY' && "border-success text-success",
                signal.action === 'SELL' && "border-destructive text-destructive"
              )}>
                {signal.action}
              </Badge>
              <span className="text-xs text-muted-foreground">{signal.timeframe}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
              {signal.reasoning}
            </p>
            {(signal.suggestedStopLoss || signal.suggestedTakeProfit) && (
              <div className="mt-2 flex gap-4 text-xs">
                {signal.suggestedStopLoss && (
                  <span className="text-muted-foreground">
                    SL: <span className="font-medium text-destructive">{signal.suggestedStopLoss}</span>
                  </span>
                )}
                {signal.suggestedTakeProfit && (
                  <span className="text-muted-foreground">
                    TP: <span className="font-medium text-success">{signal.suggestedTakeProfit}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <div className="text-right">
            <span className="text-sm font-semibold">{signal.confidence}%</span>
            <span className="text-xs text-muted-foreground ml-1">conf.</span>
          </div>
          <Progress value={signal.confidence} className={cn("h-1 w-16", confidenceColor)} />
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(signal.createdAt, { addSuffix: true })}
          </span>
        </div>
      </div>
    </div>
  );
}
