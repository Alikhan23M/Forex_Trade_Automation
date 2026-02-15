import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle, ShieldAlert, Zap, Target, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';
import { apiClient } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export default function RiskPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [riskSettings, setRiskSettings] = useState({
    maxRiskPerTrade: 2,
    maxDailyLoss: 5,
    maxOpenTrades: 5,
    emergencyStopEnabled: false
  });
  const [accountBalance, setAccountBalance] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [emergencyStop, setEmergencyStop] = useState(false);
  
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      
      try {
        setLoading(true);
        
        // Fetch risk settings
        const riskResponse = await apiClient.getRiskSettings();
        if (riskResponse.success) {
          setRiskSettings(riskResponse.data);
          setEmergencyStop(riskResponse.data.emergencyStopEnabled);
        }
        
        // Fetch account balance
        const accountsResponse = await apiClient.getAccounts();
        if (accountsResponse.success && accountsResponse.data.length > 0) {
          const account = accountsResponse.data[0]; // Use first account
          // We would fetch actual balance with getAccountBalance API call
          setAccountBalance({ total: account.balance || 10000 }); // Default to 10000 if no balance
        }
      } catch (error) {
        console.error('Error fetching risk data:', error);
        toast({
          title: "Error",
          description: "Failed to load risk settings",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user, toast]);
  
  const handleRiskSettingsChange = (field: keyof typeof riskSettings, value: number) => {
    setRiskSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };
  
  const handleEmergencyStopToggle = async () => {
    const newStatus = !emergencyStop;
    
    try {
      const response = await apiClient.updateRiskSettings({ emergencyStopEnabled: newStatus });
      
      if (response.success) {
        setEmergencyStop(newStatus);
        setRiskSettings(prev => ({ ...prev, emergencyStopEnabled: newStatus }));
        
        toast({
          title: "Success",
          description: `Emergency Stop ${newStatus ? 'activated' : 'deactivated'}`
        });
      } else {
        toast({
          title: "Error",
          description: response.message || `Failed to ${newStatus ? 'activate' : 'deactivate'} Emergency Stop`,
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error toggling emergency stop:', error);
      toast({
        title: "Error",
        description: `Failed to ${newStatus ? 'activate' : 'deactivate'} Emergency Stop`,
        variant: "destructive"
      });
    }
  };
  
  const handleSaveSettings = async () => {
    try {
      const response = await apiClient.updateRiskSettings(riskSettings);
      
      if (response.success) {
        toast({
          title: "Success",
          description: "Risk settings updated successfully"
        });
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to update risk settings",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error saving risk settings:', error);
      toast({
        title: "Error",
        description: "Failed to update risk settings",
        variant: "destructive"
      });
    }
  };
  
  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Risk Management</h1>
              <p className="text-sm text-muted-foreground">
                Loading risk settings...
              </p>
            </div>
          </div>
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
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
            <h1 className="text-2xl font-bold text-foreground">Risk Management</h1>
            <p className="text-sm text-muted-foreground">
              Configure risk parameters and safety limits
            </p>
          </div>
          <Button 
            variant={emergencyStop ? 'destructive' : 'outline'} 
            className="gap-2"
            onClick={handleEmergencyStopToggle}
          >
            <ShieldAlert className="h-4 w-4" />
            {emergencyStop ? 'Emergency Stop ACTIVE' : 'Enable Emergency Stop'}
          </Button>
        </div>

        {emergencyStop && (
          <div className="rounded-lg bg-destructive/10 border border-destructive p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            <div>
              <p className="font-medium text-destructive">Emergency Stop Active</p>
              <p className="text-sm text-muted-foreground">
                All trading activities have been halted. Disable to resume trading.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  Risk Parameters
                </CardTitle>
                <CardDescription>Set your trading risk limits</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Maximum Risk Per Trade</Label>
                      <Badge variant="outline">{riskSettings.maxRiskPerTrade}% of balance</Badge>
                    </div>
                    <Slider 
                      value={[riskSettings.maxRiskPerTrade]} 
                      max={5} 
                      step={0.5} 
                      onValueChange={(value) => handleRiskSettingsChange('maxRiskPerTrade', value[0])}
                    />
                    <p className="text-xs text-muted-foreground">
                      Maximum amount to risk on a single trade: ${(accountBalance.total * riskSettings.maxRiskPerTrade / 100).toFixed(2)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Maximum Daily Loss</Label>
                      <Badge variant="outline">{riskSettings.maxDailyLoss}% of balance</Badge>
                    </div>
                    <Slider 
                      value={[riskSettings.maxDailyLoss]} 
                      max={10} 
                      step={0.5} 
                      onValueChange={(value) => handleRiskSettingsChange('maxDailyLoss', value[0])}
                    />
                    <p className="text-xs text-muted-foreground">
                      Trading stops if daily loss exceeds: ${(accountBalance.total * riskSettings.maxDailyLoss / 100).toFixed(2)}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <Label>Maximum Open Trades</Label>
                      <Badge variant="outline">{riskSettings.maxOpenTrades} trades</Badge>
                    </div>
                    <Slider 
                      value={[riskSettings.maxOpenTrades]} 
                      max={10} 
                      step={1} 
                      onValueChange={(value) => handleRiskSettingsChange('maxOpenTrades', value[0])}
                    />
                    <p className="text-xs text-muted-foreground">
                      Limit concurrent open positions to manage exposure
                    </p>
                  </div>
                </div>

                <div className="border-t border-border pt-6 space-y-4">
                  <h4 className="font-medium">Additional Safeguards</h4>
                  
                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <div className="font-medium text-sm">Require Confirmation for Trades</div>
                      <div className="text-xs text-muted-foreground">Show confirmation dialog before executing trades</div>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <div className="font-medium text-sm">Auto Stop-Loss</div>
                      <div className="text-xs text-muted-foreground">Automatically set stop-loss on all trades</div>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-border p-4">
                    <div className="space-y-0.5">
                      <div className="font-medium text-sm">Weekend Trading Prevention</div>
                      <div className="text-xs text-muted-foreground">Block trades during market closure</div>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>

                <Button className="w-full" onClick={handleSaveSettings}>Save Risk Settings</Button>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Risk Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-primary" />
                    <span className="text-sm">Account Balance</span>
                  </div>
                  <span className="font-medium">${accountBalance.total.toLocaleString()}</span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-primary" />
                    <span className="text-sm">Max Risk/Trade</span>
                  </div>
                  <span className="font-medium">${(accountBalance.total * riskSettings.maxRiskPerTrade / 100).toFixed(0)}</span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-primary" />
                    <span className="text-sm">Daily Loss Limit</span>
                  </div>
                  <span className="font-medium">${(accountBalance.total * riskSettings.maxDailyLoss / 100).toFixed(0)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Risk Guidelines</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-muted-foreground">
                <div className="flex gap-2">
                  <span className="text-primary">•</span>
                  <p>Never risk more than 2% of your account on a single trade</p>
                </div>
                <div className="flex gap-2">
                  <span className="text-primary">•</span>
                  <p>Set stop-losses on every trade to limit potential losses</p>
                </div>
                <div className="flex gap-2">
                  <span className="text-primary">•</span>
                  <p>Avoid over-leveraging your positions</p>
                </div>
                <div className="flex gap-2">
                  <span className="text-primary">•</span>
                  <p>Use the emergency stop if markets become too volatile</p>
                </div>
                <div className="rounded-lg bg-warning/5 border border-warning/20 p-3 mt-4">
                  <p className="text-xs text-warning">
                    <strong>Remember:</strong> Trading involves substantial risk. Never trade with money you cannot afford to lose.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
