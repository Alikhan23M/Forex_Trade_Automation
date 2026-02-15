import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { apiClient } from '@/services/api';
import { Play, Pause, Settings, Plus, TrendingUp, TrendingDown, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { Strategy } from '@/types/trading';

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [currencyPairs, setCurrencyPairs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch strategies
        const strategiesResponse = await apiClient.getStrategies();
        if (strategiesResponse.success) {
          setStrategies(strategiesResponse.data);
        }
        
        // Fetch currency pairs
        const pairsResponse = await apiClient.getCurrencyPairs();
        if (pairsResponse.success) {
          setCurrencyPairs(pairsResponse.data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const activeStrategiesCount = strategies.filter(s => s.status === 'active').length;

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Strategy Engine</h1>
              <p className="text-sm text-muted-foreground">
                Configure and manage automated trading strategies
              </p>
            </div>
            <Button className="gap-2" disabled>
              <Plus className="h-4 w-4" />
              Create Strategy
            </Button>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Create New Strategy</CardTitle>
                  <CardDescription>Build a rule-based trading strategy using technical indicators</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Strategy Name</Label>
                      <Input placeholder="e.g., RSI Reversal Strategy" disabled />
                    </div>
                    <div className="space-y-2">
                      <Label>Currency Pairs</Label>
                      <Select disabled>
                        <SelectTrigger>
                          <SelectValue placeholder="Select pairs" />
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
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium">Indicator Configuration</h4>
                    
                    <div className="rounded-lg border border-border p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">RSI (Relative Strength Index)</span>
                        <Switch disabled />
                      </div>
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                          <Label className="text-xs">Period</Label>
                          <Input type="number" defaultValue={14} disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Oversold Level</Label>
                          <Input type="number" defaultValue={30} disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Overbought Level</Label>
                          <Input type="number" defaultValue={70} disabled />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">EMA (Exponential Moving Average)</span>
                        <Switch disabled />
                      </div>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label className="text-xs">Fast Period</Label>
                          <Input type="number" defaultValue={20} disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Slow Period</Label>
                          <Input type="number" defaultValue={50} disabled />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-border p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">MACD</span>
                        <Switch disabled />
                      </div>
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-2">
                          <Label className="text-xs">Fast Period</Label>
                          <Input type="number" defaultValue={12} disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Slow Period</Label>
                          <Input type="number" defaultValue={26} disabled />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Signal Period</Label>
                          <Input type="number" defaultValue={9} disabled />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h4 className="font-medium">Risk Management</h4>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <Label>Risk Per Trade</Label>
                          <span className="text-sm text-muted-foreground">2%</span>
                        </div>
                        <Slider defaultValue={[2]} max={5} step={0.5} disabled />
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <Label>Max Daily Loss</Label>
                          <span className="text-sm text-muted-foreground">5%</span>
                        </div>
                        <Slider defaultValue={[5]} max={10} step={0.5} disabled />
                      </div>
                    </div>
                  </div>

                  <Button className="w-full" disabled>Loading...</Button>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Active Strategies</CardTitle>
                <CardDescription>
                  Loading strategies...
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="flex h-6 w-6 items-center justify-center rounded bg-muted animate-pulse"></div>
                        <div>
                          <div className="h-4 w-24 bg-muted rounded mb-1 animate-pulse"></div>
                          <div className="h-3 w-32 bg-muted rounded animate-pulse"></div>
                        </div>
                      </div>
                      <div className="h-5 w-16 bg-muted rounded animate-pulse"></div>
                    </div>
                    
                    <div className="h-3 w-full bg-muted rounded animate-pulse"></div>
                    
                    <div className="flex items-center justify-between pt-2 border-t border-border">
                      <div className="h-4 w-16 bg-muted rounded animate-pulse"></div>
                      <div className="flex gap-1">
                        <div className="h-6 w-6 bg-muted rounded animate-pulse"></div>
                        <div className="h-6 w-6 bg-muted rounded animate-pulse"></div>
                      </div>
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
            <h1 className="text-2xl font-bold text-foreground">Strategy Engine</h1>
            <p className="text-sm text-muted-foreground">
              Configure and manage automated trading strategies
            </p>
          </div>
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Create Strategy
          </Button>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Strategy</CardTitle>
                <CardDescription>Build a rule-based trading strategy using technical indicators</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Strategy Name</Label>
                    <Input placeholder="e.g., RSI Reversal Strategy" />
                  </div>
                  <div className="space-y-2">
                    <Label>Currency Pairs</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select pairs" />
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
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Indicator Configuration</h4>
                  
                  <div className="rounded-lg border border-border p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">RSI (Relative Strength Index)</span>
                      <Switch defaultChecked />
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label className="text-xs">Period</Label>
                        <Input type="number" defaultValue={14} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Oversold Level</Label>
                        <Input type="number" defaultValue={30} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Overbought Level</Label>
                        <Input type="number" defaultValue={70} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">EMA (Exponential Moving Average)</span>
                      <Switch />
                    </div>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label className="text-xs">Fast Period</Label>
                        <Input type="number" defaultValue={20} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Slow Period</Label>
                        <Input type="number" defaultValue={50} />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">MACD</span>
                      <Switch />
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-2">
                        <Label className="text-xs">Fast Period</Label>
                        <Input type="number" defaultValue={12} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Slow Period</Label>
                        <Input type="number" defaultValue={26} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs">Signal Period</Label>
                        <Input type="number" defaultValue={9} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Risk Management</h4>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <Label>Risk Per Trade</Label>
                        <span className="text-sm text-muted-foreground">2%</span>
                      </div>
                      <Slider defaultValue={[2]} max={5} step={0.5} />
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <Label>Max Daily Loss</Label>
                        <span className="text-sm text-muted-foreground">5%</span>
                      </div>
                      <Slider defaultValue={[5]} max={10} step={0.5} />
                    </div>
                  </div>
                </div>

                <Button className="w-full">Create Strategy</Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Active Strategies</CardTitle>
              <CardDescription>
                {activeStrategiesCount} running
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {strategies.length > 0 ? (
                strategies.map((strategy) => {
                  const isActive = strategy.status === 'active';
                  const isProfit = strategy.profitLoss >= 0;

                  return (
                    <div key={strategy.id} className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "flex h-6 w-6 items-center justify-center rounded",
                            isActive ? "bg-success/10" : "bg-warning/10"
                          )}>
                            {isActive ? (
                              <Play className="h-3 w-3 text-success" />
                            ) : (
                              <Pause className="h-3 w-3 text-warning" />
                            )}
                          </div>
                          <span className="font-medium text-sm">{strategy.name}</span>
                        </div>
                        <Badge variant="outline" className="text-xs capitalize">
                          {strategy.status}
                        </Badge>
                      </div>
                      
                      <div className="text-xs text-muted-foreground">
                        {strategy.pairs.join(', ')}
                      </div>
                      
                      <div className="flex items-center justify-between pt-2 border-t border-border">
                        <div className={cn(
                          "flex items-center gap-1 text-sm font-medium",
                          isProfit ? "text-success" : "text-destructive"
                        )}>
                          {isProfit ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          ${Math.abs(strategy.profitLoss).toFixed(2)}
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-6 w-6">
                            <Settings className="h-3 w-3" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="py-4 text-center text-sm text-muted-foreground">No strategies configured</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
