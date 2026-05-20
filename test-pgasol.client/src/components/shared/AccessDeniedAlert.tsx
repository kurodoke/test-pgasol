import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface AccessDeniedAlertProps {
  onDismiss: () => void;
}

export function AccessDeniedAlert({ onDismiss }: AccessDeniedAlertProps) {

  useEffect(() => {
    document.querySelector('main')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <Alert variant="destructive" className="flex items-start gap-3">
      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
      <div className="flex-1">
        <AlertTitle>Access Denied</AlertTitle>
        <AlertDescription>
          Access denied: Only admins can perform this action.
        </AlertDescription>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="h-6 w-6 shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
        onClick={onDismiss}
      >
        <X className="h-3.5 w-3.5" />
      </Button>
    </Alert>
  );
}
