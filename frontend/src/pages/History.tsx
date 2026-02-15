import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { ArrowUpRight, ArrowDownRight, Download, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// Extended mock data for history
const tradeHistory = [
  { id: '1', pair: 'EUR/USD', type: 'BUY', amount: 10000, entryPrice: 1.0820, exitPrice: 1.0876, profit: 56.00, openedAt: new Date('2024-01-28T10:30:00'), closedAt: new Date('2024-01-28T14:45:00') },
  { id: '2', pair: 'GBP/USD', type: 'SELL', amount: 5000, entryPrice: 1.2700, exitPrice: 1.2650, profit: 25.00, openedAt: new Date('2024-01-27T09:15:00'), closedAt: new Date('2024-01-27T16:30:00') },
  { id: '3', pair: 'USD/JPY', type: 'BUY', amount: 15000, entryPrice: 148.50, exitPrice: 149.20, profit: 70.00, openedAt: new Date('2024-01-26T08:00:00'), closedAt: new Date('2024-01-26T20:00:00') },
  { id: '4', pair: 'EUR/USD', type: 'SELL', amount: 8000, entryPrice: 1.0900, exitPrice: 1.0920, profit: -16.00, openedAt: new Date('2024-01-25T11:00:00'), closedAt: new Date('2024-01-25T15:30:00') },
  { id: '5', pair: 'AUD/USD', type: 'BUY', amount: 12000, entryPrice: 0.6520, exitPrice: 0.6490, profit: -36.00, openedAt: new Date('2024-01-24T07:45:00'), closedAt: new Date('2024-01-24T18:00:00') },
  { id: '6', pair: 'USD/CHF', type: 'SELL', amount: 10000, entryPrice: 0.8850, exitPrice: 0.8810, profit: 40.00, openedAt: new Date('2024-01-23T10:00:00'), closedAt: new Date('2024-01-23T17:00:00') },
  { id: '7', pair: 'GBP/USD', type: 'BUY', amount: 7500, entryPrice: 1.2600, exitPrice: 1.2680, profit: 60.00, openedAt: new Date('2024-01-22T08:30:00'), closedAt: new Date('2024-01-22T16:15:00') },
  { id: '8', pair: 'USD/JPY', type: 'SELL', amount: 20000, entryPrice: 150.00, exitPrice: 149.50, profit: 66.67, openedAt: new Date('2024-01-21T09:00:00'), closedAt: new Date('2024-01-21T19:00:00') },
];

export default function HistoryPage() {
  const totalProfit = tradeHistory.reduce((sum, t) => sum + t.profit, 0);
  const winningTrades = tradeHistory.filter(t => t.profit > 0).length;
  const winRate = (winningTrades / tradeHistory.length) * 100;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Trade History</h1>
            <p className="text-sm text-muted-foreground">
              Review your past trading performance
            </p>
          </div>
          <Button variant="outline" className="gap-2">
            <Download className="h-4 w-4" />
            Export
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{tradeHistory.length}</div>
              <p className="text-xs text-muted-foreground">Total Trades</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className={cn(
                "text-2xl font-bold",
                totalProfit >= 0 ? "text-success" : "text-destructive"
              )}>
                {totalProfit >= 0 ? '+' : ''}${totalProfit.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground">Total P&L</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-success">{winningTrades}</div>
              <p className="text-xs text-muted-foreground">Winning Trades</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold">{winRate.toFixed(0)}%</div>
              <p className="text-xs text-muted-foreground">Win Rate</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Trade Records</CardTitle>
            <div className="flex gap-2">
              <Select defaultValue="all">
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Trades</SelectItem>
                  <SelectItem value="winning">Winning</SelectItem>
                  <SelectItem value="losing">Losing</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pair</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Entry</TableHead>
                  <TableHead>Exit</TableHead>
                  <TableHead>P&L</TableHead>
                  <TableHead>Opened</TableHead>
                  <TableHead>Closed</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tradeHistory.map((trade) => {
                  const isBuy = trade.type === 'BUY';
                  const isProfit = trade.profit >= 0;
                  
                  return (
                    <TableRow key={trade.id}>
                      <TableCell className="font-medium">{trade.pair}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={isBuy ? 'default' : 'destructive'}
                          className="gap-1"
                        >
                          {isBuy ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          {trade.type}
                        </Badge>
                      </TableCell>
                      <TableCell>${trade.amount.toLocaleString()}</TableCell>
                      <TableCell className="font-mono">{trade.entryPrice.toFixed(trade.pair.includes('JPY') ? 2 : 4)}</TableCell>
                      <TableCell className="font-mono">{trade.exitPrice.toFixed(trade.pair.includes('JPY') ? 2 : 4)}</TableCell>
                      <TableCell className={cn(
                        "font-medium",
                        isProfit ? "text-success" : "text-destructive"
                      )}>
                        {isProfit ? '+' : ''}${trade.profit.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {format(trade.openedAt, 'MMM d, h:mm a')}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {format(trade.closedAt, 'MMM d, h:mm a')}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
