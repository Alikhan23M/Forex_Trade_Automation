import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User, Key, Bell, Palette, Shield, Link2, CheckCircle, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiClient } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';

export default function SettingsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [brokerData, setBrokerData] = useState({
    broker: 'oanda',
    accountId: '',
    apiKey: '',
    environment: 'practice',
    connected: false
  });
  const [loading, setLoading] = useState(true);
  const [brokerLoading, setBrokerLoading] = useState(false);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;
      
      try {
        // Fetch user profile
        setProfile({ name: user.name, email: user.email });
        
        // Fetch broker accounts
        const accountsResponse = await apiClient.getAccounts();
        if (accountsResponse.success && accountsResponse.data.length > 0) {
          const account = accountsResponse.data[0]; // Use first account
          setBrokerData({
            broker: account.broker,
            accountId: account.accountId,
            apiKey: '', // Don't expose API key for security
            environment: account.environment,
            connected: account.status === 'active'
          });
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  const handleProfileSave = async () => {
    // Profile saving would be implemented here
    toast({
      title: "Success",
      description: "Profile updated successfully"
    });
  };

  const handleBrokerConnect = async () => {
    if (!brokerData.accountId || !brokerData.apiKey) {
      toast({
        title: "Error",
        description: "Please enter both Account ID and API Key",
        variant: "destructive"
      });
      return;
    }

    setBrokerLoading(true);
    try {
      const response = await apiClient.connectAccount(
        brokerData.broker,
        brokerData.accountId,
        brokerData.apiKey,
        brokerData.environment
      );
      
      if (response.success) {
        setBrokerData(prev => ({ ...prev, connected: true }));
        toast({
          title: "Success",
          description: "Broker account connected successfully"
        });
      } else {
        toast({
          title: "Error",
          description: response.message || "Failed to connect broker account",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error connecting broker:', error);
      toast({
        title: "Error",
        description: "Failed to connect broker account",
        variant: "destructive"
      });
    } finally {
      setBrokerLoading(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setBrokerData(prev => ({ ...prev, [field]: value }));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Settings</h1>
            <p className="text-sm text-muted-foreground">
              Loading settings...
            </p>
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
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">
            Manage your account and application preferences
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  Profile Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input 
                      value={profile.name} 
                      onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input 
                      type="email" 
                      value={profile.email} 
                      onChange={(e) => setProfile(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                </div>
                <Button onClick={handleProfileSave}>Save Changes</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Broker Connection
                </CardTitle>
                <CardDescription>Connect to your trading broker account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {brokerData.connected ? (
                  <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-green-50 dark:bg-green-950/20">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      </div>
                      <div>
                        <div className="font-medium">{brokerData.broker.toUpperCase()} Broker</div>
                        <div className="text-sm text-muted-foreground">{brokerData.environment} environment</div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1 bg-green-500/10 text-green-700 dark:text-green-300">
                      <CheckCircle className="h-3 w-3" />
                      Connected
                    </Badge>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-lg border border-border p-4 bg-yellow-50 dark:bg-yellow-950/20">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-500/10">
                        <AlertCircle className="h-5 w-5 text-yellow-500" />
                      </div>
                      <div>
                        <div className="font-medium">No Broker Connected</div>
                        <div className="text-sm text-muted-foreground">Connect to start live trading</div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="gap-1 bg-yellow-500/10 text-yellow-700 dark:text-yellow-300">
                      Disconnected
                    </Badge>
                  </div>
                )}

                <div className="space-y-4 pt-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Broker</Label>
                      <Select value={brokerData.broker} onValueChange={(value) => handleInputChange('broker', value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="oanda">OANDA</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Environment</Label>
                      <Select value={brokerData.environment} onValueChange={(value) => handleInputChange('environment', value)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="practice">Practice</SelectItem>
                          <SelectItem value="live">Live</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Account ID</Label>
                    <Input 
                      value={brokerData.accountId}
                      onChange={(e) => handleInputChange('accountId', e.target.value)}
                      placeholder="Enter your broker account ID"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>API Key</Label>
                    <Input 
                      type="password" 
                      value={brokerData.apiKey}
                      onChange={(e) => handleInputChange('apiKey', e.target.value)}
                      placeholder="Enter your broker API key"
                    />
                    <p className="text-xs text-muted-foreground">
                      API keys are encrypted and stored securely. Required for live trading.
                    </p>
                  </div>

                  <Button 
                    onClick={handleBrokerConnect} 
                    disabled={brokerLoading}
                    className="w-full"
                  >
                    {brokerLoading ? 'Connecting...' : brokerData.connected ? 'Reconnect' : 'Connect Broker'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Trade Executions</div>
                    <div className="text-xs text-muted-foreground">Get notified when trades are executed</div>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">AI Signal Alerts</div>
                    <div className="text-xs text-muted-foreground">Receive alerts for new AI signals</div>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Risk Warnings</div>
                    <div className="text-xs text-muted-foreground">Alerts when approaching risk limits</div>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Strategy Updates</div>
                    <div className="text-xs text-muted-foreground">Notifications about strategy performance</div>
                  </div>
                  <Switch />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-4 w-4" />
                  Appearance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <div className="text-sm font-medium">Dark Mode</div>
                    <div className="text-xs text-muted-foreground">Use dark theme</div>
                  </div>
                  <Switch defaultChecked />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  Security
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button variant="outline" className="w-full">Change Password</Button>
                <Button variant="outline" className="w-full">Enable 2FA</Button>
                <div className="rounded-lg bg-muted/50 p-3">
                  <p className="text-xs text-muted-foreground">
                    Last login: Today at 10:30 AM from 192.168.1.1
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Account Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Account Type</span>
                  <Badge>Demo</Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Member Since</span>
                  <span>Jan 2024</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">API Version</span>
                  <span>v1.0.0</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
