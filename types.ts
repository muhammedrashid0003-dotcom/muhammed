
export interface ImageState {
  id: string | number;
  preview: string | null;
  file: File | null;
}

export interface TryOnData {
  clothingImage: File;
  avatarImage: File;
  backgroundImage?: File;
  background: string;
  clothingDetails: string;
  pose: string;
  material: string;
  fit: string;
  photoStyle: string;
  generativeBackground: boolean;
}

export interface SelectOption {
  value: string;
  label: string;
}

// Types for the new Generation History feature
export interface HistorySettings {
  formData: Omit<TryOnData, 'clothingImage' | 'avatarImage' | 'backgroundImage'>;
  clothingImage: {
    base64: string;
    name: string;
    type: string;
  };
  avatarImage: {
    base64: string;
    name: string;
    type: string;
  };
  backgroundImage?: {
    base64: string;
    name: string;
    type: string;
  };
}

export interface HistoryItem {
  id: number; // timestamp
  generatedImages: string[]; // result image data urls
  settings: HistorySettings;
}
