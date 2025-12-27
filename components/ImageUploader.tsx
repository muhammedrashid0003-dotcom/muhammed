
import React, { useCallback } from 'react';
import { ImageState } from '../types';
import { UploadIcon } from './icons/UploadIcon';

interface ImageUploaderProps {
  id: string;
  label: string;
  imageState: ImageState;
  onImageChange: (state: ImageState) => void;
}

const ImageUploader: React.FC<ImageUploaderProps> = ({ id, label, imageState, onImageChange }) => {
  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const previewUrl = URL.createObjectURL(file);
      onImageChange({ id: imageState.id, preview: previewUrl, file: file });
    }
  }, [onImageChange, imageState.id]);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-medium text-base-content">
        {label}
      </label>
      <div className="aspect-square w-full bg-slate-50 rounded-[1rem_0.25rem_1rem_0.5rem] border-2 border-dashed border-base-content/50 hover:border-brand-primary transition-colors duration-300 flex items-center justify-center relative overflow-hidden group">
        <input
          type="file"
          id={id}
          name={id}
          accept="image/*"
          onChange={handleFileChange}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
        />
        {imageState.preview ? (
          <>
            <img src={imageState.preview} alt={label} className="w-full h-full object-cover rounded-[1rem_0.25rem_1rem_0.5rem]" />
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[1rem_0.25rem_1rem_0.5rem]">
                <span className="text-white font-semibold">Change Image</span>
            </div>
          </>
        ) : (
          <div className="text-center text-base-content-secondary/80 p-4">
            <UploadIcon className="w-8 h-8 mx-auto" />
            <p className="mt-2">Click to upload</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageUploader;
