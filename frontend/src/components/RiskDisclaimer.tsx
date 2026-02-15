import { AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function RiskDisclaimer() {
  return (
    <Alert variant="destructive" className="border-warning/50 bg-warning/5 text-warning">
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription className="text-xs">
        <strong>Risk Warning:</strong> Trading forex involves substantial risk of loss and is not suitable for all investors. 
        Past performance is not indicative of future results. This platform does not guarantee profits and operates in demo mode only.
      </AlertDescription>
    </Alert>
  );
}
