import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatsOverview } from '@/components/dashboard/StatsOverview';
import { TradingChart } from '@/components/charts/TradingChart';
import { OpenTrades } from '@/components/dashboard/OpenTrades';
import { ScheduledTradesList } from '@/components/dashboard/ScheduledTradesList';
import { StrategiesOverview } from '@/components/dashboard/StrategiesOverview';
import { AISignalsPanel } from '@/components/dashboard/AISignalsPanel';
import { MarketWatch } from '@/components/dashboard/MarketWatch';
import { RiskDisclaimer } from '@/components/RiskDisclaimer';
import { OANDATradingWidget } from '@/components/dashboard/TradingView'

const Index = () => {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              Monitor your trades, strategies, and market signals
            </p>
          </div>
        </div>

        <RiskDisclaimer />

        <StatsOverview />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {/* <TradingChart pair="EUR/USD" /> */}
          <OANDATradingWidget/>
          </div>
          {/* <MarketWatch /> */}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <OpenTrades />
          <ScheduledTradesList />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <StrategiesOverview />
          <AISignalsPanel />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Index;
