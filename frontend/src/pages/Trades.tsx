import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { OpenTrades } from '@/components/dashboard/OpenTrades';
import { TradingChart } from '@/components/charts/TradingChart';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiClient } from '@/services/api';
import { Plus, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';

export default function TradesPage() {
  const [selectedPair, setSelectedPair] = useState('EUR_USD');
  const [orderType, setOrderType] = useState<'BUY' | 'SELL'>('BUY');
  const [currencyPairs, setCurrencyPairs] = useState<any[]>([]);
  const [currentPrices, setCurrentPrices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch currency pairs
        const pairsResponse = await apiClient.getCurrencyPairs();
        if (pairsResponse.success) {
          // For each pair, we'll format it for display
          const formattedPairs = pairsResponse.data.map((pair: string) => ({
            symbol: pair,
            displayName: pair.replace('_', '/'),
          }));
          setCurrencyPairs(formattedPairs);
          
          // Set default pair if none selected
          if (!selectedPair && formattedPairs.length > 0) {
            setSelectedPair(formattedPairs[0].symbol);
          }
        }
        
        // Fetch current prices
        if (pairsResponse.success && pairsResponse.data.length > 0) {
          const samplePairs = pairsResponse.data.slice(0, 10); // Limit to first 10 pairs
          const pricesResponse = await apiClient.getCurrentPrices(samplePairs);
          if (pricesResponse.success) {
            setCurrentPrices(pricesResponse.data);
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        // Fallback to common pairs
        const fallbackPairs = [
          { symbol: 'EUR_USD', displayName: 'EUR/USD' },
          { symbol: 'GBP_USD', displayName: 'GBP/USD' },
          { symbol: 'USD_JPY', displayName: 'USD/JPY' },
          { symbol: 'AUD_USD', displayName: 'AUD/USD' },
        ];
        setCurrencyPairs(fallbackPairs);
        setSelectedPair('EUR_USD');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedPair]);

  const selectedPairInfo = currentPrices.find(p => p.pair === selectedPair);
  
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Open Trades</h1>
            <p className="text-sm text-muted-foreground">
              Manage your active trading positions
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <TradingChart pair={selectedPair.replace('_', '/')} />
            <OpenTrades />
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Quick Trade
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Currency Pair</Label>
                  <Select value={selectedPair} onValueChange={setSelectedPair}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencyPairs.map((pair) => (
                        <SelectItem key={pair.symbol} value={pair.symbol}>
                          {pair.displayName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant={orderType === 'BUY' ? 'default' : 'outline'}
                    className={cn(
                      "gap-2",
                      orderType === 'BUY' && "bg-success hover:bg-success/90"
                    )}
                    onClick={() => setOrderType('BUY')}
                  >
                    <ArrowUpRight className="h-4 w-4" />
                    BUY
                  </Button>
                  <Button
                    variant={orderType === 'SELL' ? 'default' : 'outline'}
                    className={cn(
                      "gap-2",
                      orderType === 'SELL' && "bg-destructive hover:bg-destructive/90"
                    )}
                    onClick={() => setOrderType('SELL')}
                  >
                    <ArrowDownRight className="h-4 w-4" />
                    SELL
                  </Button>
                </div>

                <div className="space-y-2">
                  <Label>Amount (USD)</Label>
                  <Input type="number" placeholder="10000" defaultValue="10000" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Stop Loss</Label>
                    <Input type="number" step="0.0001" placeholder="1.0800" />
                  </div>
                  <div className="space-y-2">
                    <Label>Take Profit</Label>
                    <Input type="number" step="0.0001" placeholder="1.0950" />
                  </div>
                </div>

                <Button 
                  className={cn(
                    "w-full",
                    orderType === 'BUY' ? "bg-success hover:bg-success/90" : "bg-destructive hover:bg-destructive/90"
                  )}
                >
                  Place {orderType} Order
                </Button>

                <p className="text-xs text-center text-muted-foreground">
                  Trading live with your broker account
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Market Info</CardTitle>
              </CardHeader>
              <CardContent>
                {selectedPairInfo ? (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Price</span>
                      <span className="font-mono font-medium">
                        {selectedPairInfo.bid.toFixed(selectedPair.includes('JPY') ? 2 : 4)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ask Price</span>
                      <span className="font-mono">
                        {selectedPairInfo.ask.toFixed(selectedPair.includes('JPY') ? 2 : 4)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Spread</span>
                      <span className="font-mono">
                        {(selectedPairInfo.ask - selectedPairInfo.bid).toFixed(selectedPair.includes('JPY') ? 4 : 6)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current Price</span>
                      <span className="font-mono font-medium">-</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Ask Price</span>
                      <span className="font-mono">-</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Spread</span>
                      <span className="font-mono">-</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
