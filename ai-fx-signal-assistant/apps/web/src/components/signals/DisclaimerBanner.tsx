import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface DisclaimerBannerProps {
  compact?: boolean;
}

export default function DisclaimerBanner({ compact = false }: DisclaimerBannerProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-md text-xs text-amber-400">
        <AlertTriangle className="h-3 w-3 flex-shrink-0" />
        <span>Educational/decision-support only. Not financial advice.</span>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 px-4 py-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
      <AlertTriangle className="h-4 w-4 text-amber-400 flex-shrink-0 mt-0.5" />
      <div className="text-sm text-amber-300">
        <p className="font-semibold mb-0.5">Educational Use Only — Not Financial Advice</p>
        <p className="text-amber-400/80 text-xs leading-relaxed">
          This tool provides decision-support signals for educational purposes only. 
          Forex trading involves significant risk of loss and is not suitable for all investors. 
          Past performance is not indicative of future results. 
          Always conduct your own research and consider your financial situation before trading.
          <strong className="text-amber-400"> Never trade with money you cannot afford to lose.</strong>
        </p>
      </div>
    </div>
  );
}