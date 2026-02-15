import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AISignalsPanel } from '@/components/dashboard/AISignalsPanel';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { apiClient } from '@/services/api';
import { Bot, Sparkles, RefreshCw, AlertTriangle } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function SignalsPage() {
  const [currencyPairs, setCurrencyPairs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCurrencyPairs = async () => {
      try {
        const response = await apiClient.getCurrencyPairs();
        if (response.success) {
          setCurrencyPairs(response.data);
        }
      } catch (error) {
        console.error('Error fetching currency pairs:', error);
        // Fallback to common pairs
        setCurrencyPairs(['EUR_USD', 'GBP_USD', 'USD_JPY', 'AUD_USD', 'USD_CAD', 'USD_CHF']);
      } finally {
        setLoading(false);
      }
    };

    fetchCurrencyPairs();
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Signal Assistant</h1>
            <p className="text-sm text-muted-foreground">
              AI-powered market analysis and trade suggestions
            </p>
          </div>
          <Button className="gap-2">
            <Sparkles className="h-4 w-4" />
            Request Analysis
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <AISignalsPanel />
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-primary" />
                  Request Signal
                </CardTitle>
                <CardDescription>
                  Get AI analysis for a specific currency pair
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Currency Pair</label>
                  <Select defaultValue={currencyPairs[0] || "EUR_USD"}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencyPairs.map((pair) => (
                        <SelectItem key={pair} value={pair}>
                          {pair.replace('_', '/')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Timeframe</label>
                  <Select defaultValue="4H">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15M">15 Minutes</SelectItem>
                      <SelectItem value="1H">1 Hour</SelectItem>
                      <SelectItem value="4H">4 Hours</SelectItem>
                      <SelectItem value="1D">1 Day</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button className="w-full gap-2" disabled={loading}>
                  <RefreshCw className="h-4 w-4" />
                  Analyze Market
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>How AI Signals Work</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  The AI assistant analyzes market data including price action, 
                  technical indicators, and volatility to provide trade suggestions.
                </p>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-success border-success">BUY</Badge>
                    <span>Bullish conditions detected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-destructive border-destructive">SELL</Badge>
                    <span>Bearish conditions detected</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">HOLD</Badge>
                    <span>No clear signal, wait</span>
                  </div>
                </div>
                <div className="rounded-lg bg-warning/5 border border-warning/20 p-3">
                  <div className="flex gap-2">
                    <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                    <p className="text-xs text-warning">
                      AI provides advisory signals only and does not execute trades. 
                      Always use proper risk management.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
