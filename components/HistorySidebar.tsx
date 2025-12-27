
import React from 'react';
import { HistoryItem } from '../types';

interface HistorySidebarProps {
  history: HistoryItem[];
  onLoadHistory: (item: HistoryItem) => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ history, onLoadHistory }) => {
  const formatTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((new Date().getTime() - timestamp) / 1000);
    if (seconds < 60) return "Just now";
    
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + " years ago";
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + " months ago";
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + " days ago";
    interval = seconds / 3600;
    if (interval > 1) return Math.floor(interval) + " hours ago";
    interval = seconds / 60;
    if (interval > 1) return Math.floor(interval) + " minutes ago";
    return Math.floor(seconds) + " seconds ago";
  };

  return (
    <aside className="xl:col-span-3 bg-base-200 p-6 border-4 border-base-content rounded-[98%_2%_99%_1%_/_1%_99%_2%_98%] shadow-[-8px_8px_0px_theme(colors.brand-accent)] h-fit xl:sticky xl:top-8">
      <h2 className="text-2xl font-semibold text-base-content mb-4 text-center">History</h2>
      {history.length === 0 ? (
        <p className="text-base-content-secondary text-center py-4">
          Your creations will appear here.
        </p>
      ) : (
        <div className="flex flex-col gap-4 max-h-[80vh] overflow-y-auto pr-2 -mr-2">
          {history.map((item) => (
            <button
              key={item.id}
              onClick={() => onLoadHistory(item)}
              className="w-full text-left bg-base-100/50 p-3 rounded-[1rem_0.25rem_1rem_0.5rem] border-2 border-base-content/20 hover:border-brand-primary hover:bg-base-100 transition-all duration-300 group flex gap-4 items-center"
            >
              <div className="flex-shrink-0 w-20 h-20 rounded-[0.8rem_0.2rem] overflow-hidden border-2 border-base-content/50">
                 <img
                    src={item.generatedImages[0]}
                    alt={`Generated on ${new Date(item.id).toLocaleTimeString()}`}
                    className="w-full h-full object-cover"
                 />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="font-semibold text-base-content truncate group-hover:text-brand-primary" title={item.settings.formData.clothingDetails}>
                    {item.settings.formData.clothingDetails}
                </p>
                <p className="text-sm text-base-content-secondary truncate">
                  Style: {item.settings.formData.photoStyle || 'Photorealistic'}
                </p>
                <p className="text-xs text-base-content-secondary/70 mt-1">
                  {formatTimeAgo(item.id)}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </aside>
  );
};

export default HistorySidebar;
