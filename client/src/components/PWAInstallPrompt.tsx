import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, X, Smartphone } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    
    setIsIOS(isIOSDevice);

    if (isIOSDevice && !isStandalone) {
      const dismissed = localStorage.getItem('pwa_ios_dismissed');
      if (!dismissed) {
        setTimeout(() => setShowPrompt(true), 3000);
      }
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      const dismissed = localStorage.getItem('pwa_dismissed');
      if (!dismissed) {
        setTimeout(() => setShowPrompt(true), 3000);
      }
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
        setShowPrompt(false);
      }
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem(isIOS ? 'pwa_ios_dismissed' : 'pwa_dismissed', 'true');
  };

  if (!showPrompt) return null;

  if (isIOS) {
    return (
      <div className="fixed bottom-4 left-4 right-4 z-50">
        <Card className="shadow-lg border-primary/20">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">ثبّت IraqFit</CardTitle>
              </div>
              <Button size="icon" variant="ghost" onClick={handleDismiss} data-testid="button-dismiss-pwa">
                <X className="h-4 w-4" />
              </Button>
            </div>
            <CardDescription>استخدم التطبيق بشكل أسرع من الشاشة الرئيسية</CardDescription>
          </CardHeader>
          <CardContent>
            {showIOSInstructions ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">1</span>
                  <p>اضغط على زر المشاركة <span className="inline-block">⬆️</span> في أسفل الشاشة</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">2</span>
                  <p>اختر "إضافة إلى الشاشة الرئيسية" من القائمة</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">3</span>
                  <p>اضغط "إضافة" في الزاوية</p>
                </div>
              </div>
            ) : (
              <Button onClick={() => setShowIOSInstructions(true)} className="w-full" data-testid="button-show-ios-instructions">
                <Download className="h-4 w-4 ml-2" />
                شوف الخطوات
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!deferredPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50">
      <Card className="shadow-lg border-primary/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Smartphone className="h-5 w-5 text-primary" />
              <CardTitle className="text-lg">ثبّت IraqFit</CardTitle>
            </div>
            <Button size="icon" variant="ghost" onClick={handleDismiss} data-testid="button-dismiss-pwa-android">
              <X className="h-4 w-4" />
            </Button>
          </div>
          <CardDescription>استخدم التطبيق بشكل أسرع من الشاشة الرئيسية</CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={handleInstall} className="w-full" data-testid="button-install-pwa">
            <Download className="h-4 w-4 ml-2" />
            ثبّت التطبيق
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
