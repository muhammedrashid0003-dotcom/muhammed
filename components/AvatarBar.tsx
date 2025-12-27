
import React, { useCallback, useRef } from 'react';
import { ImageState } from '../types';
import { PlusIcon } from './icons/PlusIcon';
import { CloseIcon } from './icons/CloseIcon';

interface AvatarBarProps {
  avatars: ImageState[];
  selectedAvatarId: string | number | null;
  onSelectAvatar: (avatar: ImageState) => void;
  onUploadAvatar: (state: ImageState) => void;
  onDeleteAvatar: (avatarId: string | number) => void;
}

const AvatarBar: React.FC<AvatarBarProps> = ({ avatars, selectedAvatarId, onSelectAvatar, onUploadAvatar, onDeleteAvatar }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const newAvatar: ImageState = {
        id: `custom-${Date.now()}`,
        preview: URL.createObjectURL(file),
        file: file,
      };
      onUploadAvatar(newAvatar);
    }
    // Reset file input to allow uploading the same file again
    if (event.target) {
        event.target.value = '';
    }
  }, [onUploadAvatar]);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-2">
        <label className="font-medium text-base-content">2. Select Model</label>
        <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-[1rem_0.25rem_1rem_0.5rem] border-2 border-dashed border-base-content/50 overflow-x-auto">
            {avatars.map((avatar) => (
              <div key={avatar.id} className="relative group flex-shrink-0">
                <button
                    type="button"
                    onClick={() => onSelectAvatar(avatar)}
                    className={`w-16 h-16 rounded-[0.8rem_0.2rem_0.8rem_0.3rem] overflow-hidden border-4 transition-all duration-300 ${
                        selectedAvatarId === avatar.id ? 'border-brand-primary scale-110' : 'border-transparent hover:border-brand-primary/50'
                    }`}
                >
                    <img
                        src={avatar.preview ?? ''}
                        alt={`Avatar ${avatar.id}`}
                        className="w-full h-full object-cover"
                    />
                </button>
                {typeof avatar.id === 'string' && avatar.id.startsWith('custom-') && (
                  <button
                      type="button"
                      onClick={(e) => {
                          e.stopPropagation();
                          onDeleteAvatar(avatar.id);
                      }}
                      className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 transform translate-x-1/4 -translate-y-1/4 hover:scale-110 z-10"
                      aria-label={`Delete custom avatar ${avatar.id}`}
                      title="Delete Avatar"
                  >
                      <CloseIcon className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
            <button
                type="button"
                onClick={handleUploadClick}
                className="flex-shrink-0 w-16 h-16 bg-base-300/50 rounded-[0.8rem_0.2rem_0.8rem_0.3rem] flex items-center justify-center border-2 border-dashed border-base-content/50 hover:border-brand-accent hover:text-brand-accent transition-colors duration-300"
                aria-label="Upload custom model"
            >
                <PlusIcon className="w-8 h-8" />
                <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                />
            </button>
        </div>
    </div>
  );
};

export default AvatarBar;
