import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Cpu, Plus, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { apiClient } from '@/services/api';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { ScheduledTrade } from '@/types/trading';
import { useToast } from '@/hooks/use-toast';

export default function ScheduledPage() {
  const [trades, setTrades] = useState<ScheduledTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [currencyPairs, setCurrencyPairs] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    pair: 'EUR_USD',
    type: 'BUY',
    amount: 1000,
    executionTime: '',
    stopLoss: undefined as number | undefined,
    takeProfit: undefined as number | undefined,
    conditions: [] as any[],
  });
  const { toast } = useToast();

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch scheduled trades
        const tradesResponse = await apiClient.getScheduledTrades();
        if (tradesResponse.success) {
          setTrades(tradesResponse.data);
        }
        
        // Fetch currency pairs
        const pairsResponse = await apiClient.getCurrencyPairs();
        if (pairsResponse.success) {
          setCurrencyPairs(pairsResponse.data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast({
          title: "Error",
          description: "Failed to load data",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  const handleScheduleTrade = async (e: React.FormEvent, type: 'time' | 'condition') => {
    e.preventDefault();
    
    try {
      let executionTime: Date | undefined;
      let conditions: any[] = [];
      
      if (type === 'time') {
        executionTime = formData.executionTime ? new Date(formData.executionTime) : undefined;
      } else {
        // For condition-based, we'll create a condition object
        conditions = [{
          indicator: formData.conditions[0]?.indicator || 'RSI',
          operator: formData.conditions[0]?.operator || 'below',
          value: formData.conditions[0]?.value || 30,
        }];
      }
      
      const response = await apiClient.scheduleTrade(
        formData.pair,
        formData.type as 'BUY' | 'SELL',
        formData.amount,
        executionTime,
        conditions,
        formData.stopLoss,
        formData.takeProfit
      );
      
      if (response.success) {
        toast({
          title: "Success",
          description: "Trade scheduled successfully"
        });
        
        // Refresh the list
        const tradesResponse = await apiClient.getScheduledTrades();
        if (tradesResponse.success) {
          setTrades(tradesResponse.data);
        }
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
    }
  };

  const handleToggleTrade = async (tradeId: string, enabled: boolean) => {
    try {
      const response = await apiClient.toggleScheduledTrade(tradeId, enabled);
      
      if (response.success) {
        setTrades(prev => prev.map(trade => 
          trade.id === tradeId ? { ...trade, enabled } : trade
        ));
        
        toast({
          title: "Success",
          description: `Trade ${enabled ? 'enabled' : 'disabled'} successfully`
        });
      } else {
        toast({
          title: "Error",
          description: response.message || `Failed to ${enabled ? 'enable' : 'disable'} trade`,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error(`Error toggling trade:`, error);
      toast({
        title: "Error",
        description: `Failed to ${enabled ? 'enable' : 'disable'} trade`,
        variant: "destructive"
      });
    }
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const activeTradesCount = trades.filter(t => t.enabled).length;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Scheduled Trades</h1>
              <p className="text-sm text-muted-foreground">
                Schedule trades by time or market conditions
              </p>
            </div>
            <Button className="gap-2" disabled>
              <Plus className="h-4 w-4" />
              Schedule Trade
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create Scheduled Trade</CardTitle>
                  <CardDescription>Set up time-based or condition-based trade execution</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="time" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-2">
                      <TabsTrigger value="time" className="gap-2">
                        <Clock className="h-4 w-4" />
                        Time-Based
                      </TabsTrigger>
                      <TabsTrigger value="condition" className="gap-2">
                        <Cpu className="h-4 w-4" />
                        Condition-Based
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="time" className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="pair">Currency Pair</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pair" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EUR_USD">EUR/USD</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="type">Order Type</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BUY">BUY</SelectItem>
                              <SelectItem value="SELL">SELL</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="amount">Amount (USD)</Label>
                          <Input type="number" id="amount" placeholder="10000" disabled />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="execution">Execution Time</Label>
                          <Input type="datetime-local" id="execution" disabled />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="sl">Stop Loss</Label>
                          <Input type="number" step="0.0001" id="sl" placeholder="1.0800" disabled />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="tp">Take Profit</Label>
                          <Input type="number" step="0.0001" id="tp" placeholder="1.0950" disabled />
                        </div>
                      </div>

                      <Button className="w-full" disabled>Loading...</Button>
                    </TabsContent>

                    <TabsContent value="condition" className="space-y-4">
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Currency Pair</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EUR_USD">EUR/USD</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Order Type</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BUY">BUY</SelectItem>
                              <SelectItem value="SELL">SELL</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Indicator</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="RSI">RSI</SelectItem>
                              <SelectItem value="MACD">MACD</SelectItem>
                              <SelectItem value="EMA">EMA</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Condition</Label>
                          <Select disabled>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="above">Above</SelectItem>
                              <SelectItem value="below">Below</SelectItem>
                              <SelectItem value="crosses_above">Crosses Above</SelectItem>
                              <SelectItem value="crosses_below">Crosses Below</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Value</Label>
                          <Input type="number" placeholder="30" disabled />
                        </div>

                        <div className="space-y-2">
                          <Label>Amount (USD)</Label>
                          <Input type="number" placeholder="10000" disabled />
                        </div>
                      </div>

                      <Button className="w-full" disabled>Loading...</Button>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Scheduled Trades</CardTitle>
                <CardDescription>
                  Loading trades...
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="rounded-lg border border-border p-3 bg-muted/30">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded bg-muted animate-pulse"></div>
                        <div>
                          <div className="h-4 w-16 bg-muted rounded mb-1 animate-pulse"></div>
                          <div className="h-3 w-20 bg-muted rounded animate-pulse"></div>
                        </div>
                      </div>
                      <div className="h-5 w-10 bg-muted rounded animate-pulse"></div>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <div className="h-3 w-24 bg-muted rounded animate-pulse"></div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Scheduled Trades</h1>
            <p className="text-sm text-muted-foreground">
              Schedule trades by time or market conditions
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Schedule Trade
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create Scheduled Trade</CardTitle>
                <CardDescription>Set up time-based or condition-based trade execution</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="time" className="space-y-4">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="time" className="gap-2">
                      <Clock className="h-4 w-4" />
                      Time-Based
                    </TabsTrigger>
                    <TabsTrigger value="condition" className="gap-2">
                      <Cpu className="h-4 w-4" />
                      Condition-Based
                    </TabsTrigger>
                  </TabsList>

                  <TabsContent value="time" className="space-y-4">
                    <form onSubmit={(e) => handleScheduleTrade(e, 'time')}>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="pair">Currency Pair</Label>
                          <Select value={formData.pair} onValueChange={(value) => handleInputChange('pair', value)}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select pair" />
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
                          <Label htmlFor="type">Order Type</Label>
                          <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BUY">BUY</SelectItem>
                              <SelectItem value="SELL">SELL</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="amount">Amount (USD)</Label>
                          <Input 
                            type="number" 
                            id="amount" 
                            value={formData.amount}
                            onChange={(e) => handleInputChange('amount', parseFloat(e.target.value))}
                            placeholder="10000" 
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="execution">Execution Time</Label>
                          <Input 
                            type="datetime-local" 
                            id="execution" 
                            value={formData.executionTime}
                            onChange={(e) => handleInputChange('executionTime', e.target.value)}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="sl">Stop Loss</Label>
                          <Input 
                            type="number" 
                            step="0.0001" 
                            id="sl" 
                            value={formData.stopLoss || ''}
                            onChange={(e) => handleInputChange('stopLoss', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="1.0800" 
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="tp">Take Profit</Label>
                          <Input 
                            type="number" 
                            step="0.0001" 
                            id="tp" 
                            value={formData.takeProfit || ''}
                            onChange={(e) => handleInputChange('takeProfit', e.target.value ? parseFloat(e.target.value) : undefined)}
                            placeholder="1.0950" 
                          />
                        </div>
                      </div>

                      <Button type="submit" className="w-full mt-4">Schedule Trade</Button>
                    </form>
                  </TabsContent>

                  <TabsContent value="condition" className="space-y-4">
                    <form onSubmit={(e) => handleScheduleTrade(e, 'condition')}>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label>Currency Pair</Label>
                          <Select value={formData.pair} onValueChange={(value) => handleInputChange('pair', value)}>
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
                          <Label>Order Type</Label>
                          <Select value={formData.type} onValueChange={(value) => handleInputChange('type', value)}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="BUY">BUY</SelectItem>
                              <SelectItem value="SELL">SELL</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Indicator</Label>
                          <Select defaultValue="RSI" onValueChange={(value) => handleInputChange('conditions', [{indicator: value, operator: 'below', value: 30}])}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="RSI">RSI</SelectItem>
                              <SelectItem value="MACD">MACD</SelectItem>
                              <SelectItem value="EMA">EMA</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Condition</Label>
                          <Select defaultValue="below" onValueChange={(value) => handleInputChange('conditions', [{indicator: 'RSI', operator: value, value: 30}])}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="above">Above</SelectItem>
                              <SelectItem value="below">Below</SelectItem>
                              <SelectItem value="crosses_above">Crosses Above</SelectItem>
                              <SelectItem value="crosses_below">Crosses Below</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <Label>Value</Label>
                          <Input type="number" placeholder="30" />
                        </div>

                        <div className="space-y-2">
                          <Label>Amount (USD)</Label>
                          <Input 
                            type="number" 
                            value={formData.amount}
                            onChange={(e) => handleInputChange('amount', parseFloat(e.target.value))}
                            placeholder="10000" 
                          />
                        </div>
                      </div>

                      <Button type="submit" className="w-full mt-4">Create Condition Trade</Button>
                    </form>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Scheduled Trades</CardTitle>
              <CardDescription>
                {activeTradesCount} active, {trades.length} total
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {trades.length > 0 ? (
                trades.map((trade) => {
                  const isBuy = trade.type === 'BUY';
                  const hasConditions = trade.conditions && trade.conditions.length > 0;
                  
                  return (
                    <div 
                      key={trade.id}
                      className={cn(
                        "rounded-lg border border-border p-3",
                        trade.enabled ? "bg-muted/30" : "bg-muted/10 opacity-60"
                      )}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "flex h-6 w-6 items-center justify-center rounded",
                            isBuy ? "bg-success/10" : "bg-destructive/10"
                          )}>
                            {isBuy ? (
                              <ArrowUpRight className="h-3 w-3 text-success" />
                            ) : (
                              <ArrowDownRight className="h-3 w-3 text-destructive" />
                            )}
                          </div>
                          <span className="font-medium text-sm">{trade.pair.replace('_', '/')}</span>
                          <Badge variant={isBuy ? 'default' : 'destructive'} className="text-xs">
                            {trade.type}
                          </Badge>
                        </div>
                        <Switch 
                          checked={trade.enabled} 
                          onCheckedChange={(checked) => handleToggleTrade(trade.id, checked)}
                        />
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
                            <Calendar className="h-3 w-3" />
                            <span>{trade.executionTime ? format(new Date(trade.executionTime), 'MMM d, h:mm a') : 'Not set'}</span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">No scheduled trades</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
