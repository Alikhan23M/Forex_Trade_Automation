import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiClient } from '@/services/api';
import { ArrowUpRight, ArrowDownRight, TrendingUp, TrendingDown, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OANDAPrice {
  pair: string;
  bid: number;
  ask: number;
  spread: number;
  timestamp: string;
}

export function OANDATradingWidget() {
  const [selectedPair, setSelectedPair] = useState('EUR_USD');
  const [orderType, setOrderType] = useState<'BUY' | 'SELL'>('BUY');
  const [amount, setAmount] = useState('1000');
  const [stopLoss, setStopLoss] = useState('');
  const [takeProfit, setTakeProfit] = useState('');
  const [currentPrice, setCurrentPrice] = useState<OANDAPrice | null>(null);
  const [currencyPairs, setCurrencyPairs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch available currency pairs
        const pairsResponse = await apiClient.getCurrencyPairs();
        if (pairsResponse.success) {
          setCurrencyPairs(pairsResponse.data);
        }

        // Fetch current price for selected pair
        if (selectedPair) {
          const pricesResponse = await apiClient.getCurrentPrices([selectedPair]);
          if (pricesResponse.success && pricesResponse.data.length > 0) {
            const priceData = pricesResponse.data[0];
            setCurrentPrice({
              pair: priceData.pair,
              bid: priceData.bid,
              ask: priceData.ask,
              spread: priceData.ask - priceData.bid,
              timestamp: priceData.timestamp
            });
          }
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: "Error",
          description: "Failed to load market data",
          variant: "destructive"
        });
      }
    };

    fetchData();
    // Refresh prices every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [selectedPair, toast]);

  const handlePlaceOrder = async () => {
    if (!selectedPair || !amount) {
      toast({
        title: "Error",
        description: "Please select a currency pair and amount",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.executeTrade(
        selectedPair,
        orderType,
        parseFloat(amount),
        stopLoss ? parseFloat(stopLoss) : undefined,
        takeProfit ? parseFloat(takeProfit) : undefined
      );

      if (response.success) {
        toast({
          title: "Success",
          description: `${orderType} order placed successfully for ${selectedPair}`
        });
        // Reset form
        setStopLoss('');
        setTakeProfit('');
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to place order",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error placing order:', error);
      toast({
        title: "Error",
        description: "Failed to place order",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleTrade = async () => {
    if (!selectedPair || !amount) {
      toast({
        title: "Error",
        description: "Please select a currency pair and amount",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // For scheduled trades, we'll set it for 1 hour from now as an example
      const executionTime = new Date(Date.now() + 3600000);
      
      const response = await apiClient.scheduleTrade(
        selectedPair,
        orderType,
        parseFloat(amount),
        executionTime,
        [], // No conditions for time-based scheduling
        stopLoss ? parseFloat(stopLoss) : undefined,
        takeProfit ? parseFloat(takeProfit) : undefined
      );

      if (response.success) {
        toast({
          title: "Success",
          description: `Trade scheduled for ${executionTime.toLocaleString()} for ${selectedPair}`
        });
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to schedule trade",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error scheduling trade:', error);
      toast({
        title: "Error",
        description: "Failed to schedule trade",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>OANDA Trading Terminal</span>
          <Badge variant="secondary" className="text-xs">
            Live Trading
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Market Data Display */}
        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="flex items-center justify-between mb-3">
            <Label className="font-medium">Market Price</Label>
            <Select value={selectedPair} onValueChange={setSelectedPair}>
              <SelectTrigger className="w-32">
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
          
          {currentPrice ? (
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Bid:</span>
                <span className="font-mono font-medium">
                  {currentPrice.bid.toFixed(selectedPair.includes('JPY') ? 3 : 5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ask:</span>
                <span className="font-mono font-medium">
                  {currentPrice.ask.toFixed(selectedPair.includes('JPY') ? 3 : 5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Spread:</span>
                <span className="font-mono text-sm">
                  {currentPrice.spread.toFixed(selectedPair.includes('JPY') ? 3 : 5)}
                </span>
              </div>
              <div className="text-xs text-muted-foreground mt-2">
                Last update: {new Date(currentPrice.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-muted-foreground">
              Loading market data...
            </div>
          )}
        </div>

        {/* Trading Controls */}
        <div className="space-y-4">
          <div>
            <Label className="mb-2 block">Order Type</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant={orderType === 'BUY' ? 'default' : 'outline'}
                className={cn(
                  "gap-2",
                  orderType === 'BUY' && "bg-success hover:bg-success/90 text-white"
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
                  orderType === 'SELL' && "bg-destructive hover:bg-destructive/90 text-white"
                )}
                onClick={() => setOrderType('SELL')}
              >
                <ArrowDownRight className="h-4 w-4" />
                SELL
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor="amount">Amount (USD)</Label>
            <Input
              id="amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1000"
              min="1"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stopLoss">Stop Loss</Label>
              <Input
                id="stopLoss"
                type="number"
                step="0.0001"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div>
              <Label htmlFor="takeProfit">Take Profit</Label>
              <Input
                id="takeProfit"
                type="number"
                step="0.0001"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button
              className="flex-1 gap-2"
              onClick={handlePlaceOrder}
              disabled={loading}
            >
              <DollarSign className="h-4 w-4" />
              Place Order
            </Button>
            <Button
              variant="secondary"
              className="flex-1 gap-2"
              onClick={handleScheduleTrade}
              disabled={loading}
            >
              <TrendingUp className="h-4 w-4" />
              Schedule Trade
            </Button>
          </div>
        </div>

        {/* Account Info */}
        <div className="rounded-lg border bg-muted/20 p-3 text-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="h-2 w-2 rounded-full bg-green-500"></div>
            <span className="font-medium">Connected to OANDA</span>
          </div>
          <p className="text-muted-foreground text-xs">
            All trades will be executed on your connected OANDA account.
            Make sure you have sufficient margin before placing orders.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default OANDATradingWidget;
