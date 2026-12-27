import { useState } from 'react';

interface ReferralToolProps {
  referrals: {
    coldEmail: string;
    referralMessage: string;
    socialProofHook: string;
  };
}

const ReferralTool: React.FC<ReferralToolProps> = ({ referrals }) => {
  const [activeType, setActiveType] = useState<'email' | 'linkedin'>('email');

  if (!referrals) return null;

  const content = activeType === 'email' ? referrals.coldEmail : referrals.referralMessage;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(content);
    alert('Copied to clipboard!');
  };

  return (
    <div className="card-glass border-brand-500/10 p-0 overflow-hidden">
      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setActiveType('email')}
          className={`flex-1 py-4 text-sm font-bold transition-colors ${activeType === 'email' ? 'bg-brand-600/10 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}
        >
          Cold Email Template
        </button>
        <button
          onClick={() => setActiveType('linkedin')}
          className={`flex-1 py-4 text-sm font-bold transition-colors ${activeType === 'linkedin' ? 'bg-brand-600/10 text-brand-400' : 'text-gray-500 hover:text-gray-300'}`}
        >
          LinkedIn Referral
        </button>
      </div>
      
      <div className="p-8 space-y-6">
        <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4 flex items-center gap-4">
          <div className="text-2xl">💡</div>
          <p className="text-xs text-emerald-300 font-medium leading-relaxed">
            <span className="font-black">Recruiter Tip:</span> {referrals.socialProofHook}
          </p>
        </div>

        <div className="relative">
          <pre className="p-6 bg-black/40 rounded-2xl border border-gray-800 text-sm text-gray-300 leading-relaxed font-sans whitespace-pre-wrap min-h-[200px]">
            {content}
          </pre>
          <button
            onClick={copyToClipboard}
            className="absolute top-4 right-4 bg-gray-800 hover:bg-gray-700 p-2 rounded-lg transition-colors border border-white/5"
            title="Copy to clipboard"
          >
            📋
          </button>
        </div>
        
        <p className="text-[10px] text-gray-600 text-center font-bold uppercase tracking-widest">
          Personalise the bracketed [ ... ] sections before sending
        </p>
      </div>
    </div>
  );
};

export default ReferralTool;
