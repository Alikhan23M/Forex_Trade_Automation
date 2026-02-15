import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEffect, useState } from 'react';
import { apiClient } from '@/services/api';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MarketPair {
  pair: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: string;
}

export function MarketWatch() {
  const [pairs, setPairs] = useState<MarketPair[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMarketData = async () => {
      try {
        setLoading(true);
        
        // Get available currency pairs
        const pairsResponse = await apiClient.getCurrencyPairs();
        
        if (pairsResponse.success) {
          const availablePairs = pairsResponse.data.slice(0, 8); // Show top 8 pairs
          
          // Get current prices for these pairs
          const pricesResponse = await apiClient.getCurrentPrices(availablePairs);
          
          if (pricesResponse.success) {
            setPairs(pricesResponse.data);
          }
        }
      } catch (error) {
        console.error('Error fetching market data:', error);
        // Fallback to mock data if API fails
        setPairs([
          { pair: 'EUR_USD', bid: 1.0852, ask: 1.0854, spread: 0.0002, timestamp: new Date().toISOString() },
          { pair: 'GBP_USD', bid: 1.2685, ask: 1.2687, spread: 0.0002, timestamp: new Date().toISOString() },
          { pair: 'USD_JPY', bid: 149.25, ask: 149.27, spread: 0.02, timestamp: new Date().toISOString() },
          { pair: 'USD_CHF', bid: 0.8825, ask: 0.8827, spread: 0.0002, timestamp: new Date().toISOString() }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchMarketData();
    
    // Set up polling for real-time updates
    const interval = setInterval(fetchMarketData, 30000); // Update every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  if (loading && pairs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Market Watch</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3">
                <div>
                  <div className="h-4 w-16 bg-muted rounded mb-1 animate-pulse"></div>
                  <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
                </div>
                <div className="text-right">
                  <div className="h-4 w-12 bg-muted rounded mb-1 animate-pulse"></div>
                  <div className="h-3 w-16 bg-muted rounded animate-pulse"></div>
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
      <CardHeader>
        <CardTitle className="text-base">Market Watch</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {pairs.map((pair) => {
            const symbol = pair.pair.replace('_', '/');
            
            return (
              <div 
                key={pair.pair}
                className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-3 cursor-pointer hover:bg-muted/50 transition-colors"
              >
                <div>
                  <div className="font-medium">{symbol}</div>
                  <div className="text-xs text-muted-foreground">Spread: {pair.spread.toFixed(4)}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono font-medium">{pair.bid.toFixed(symbol.includes('JPY') ? 2 : 4)}</div>
                  <div className="text-xs text-muted-foreground">
                    Ask: {pair.ask.toFixed(symbol.includes('JPY') ? 2 : 4)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
