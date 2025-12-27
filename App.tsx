
import React, { useState, useCallback, useEffect } from 'react';
import { TryOnData, ImageState, HistoryItem } from './types';
import { MATERIAL_OPTIONS, FIT_OPTIONS, PHOTO_STYLE_OPTIONS, MAN_IN_RED_KURTA_BASE64, WOMAN_IN_BLUE_DRESS_BASE64, FULL_BODY_POSES, MEDIUM_SHOT_POSES, CLOSE_UP_SHOT_POSES } from './constants';
import { generateVirtualTryOnImage, refineGeneratedImage } from './services/geminiService';
import { fileToBase64, base64ToFile } from './utils';

import ImageUploader from './components/ImageUploader';
import TextInput from './components/TextInput';
import SelectInput from './components/SelectInput';
import Checkbox from './components/Checkbox';
import HistorySidebar from './components/HistorySidebar';
import AvatarBar from './components/AvatarBar';
import { SpinnerIcon } from './components/icons/SpinnerIcon';
import { MagicWandIcon } from './components/icons/MagicWandIcon';
import { DownloadIcon } from './components/icons/DownloadIcon';

const CUSTOM_AVATARS_STORAGE_KEY = 'virtualTryOn_customAvatars';

const generateMasterPrompt = (currentFormData: Omit<TryOnData, 'clothingImage' | 'avatarImage' | 'backgroundImage'>, hasBackgroundImage: boolean): string => {
    let prompt = `**Primary Goal:** Generate an ultra-realistic, masterpiece-quality photorealistic image suitable for a high-fashion magazine cover.

**Core Task:** Using the provided Clothing/Material Image and the Avatar Image, create a new image where the person from the Avatar Image is wearing the garment from the Clothing Image.
- **Identity Preservation:** The model's facial features, hair, and physical characteristics from the Avatar Image must be perfectly preserved.
- **Garment Realism:** The garment must perfectly conform to the body. Emphasize extremely detailed and realistic draping, texture, shadows, and folds. The clothing details are: "${currentFormData.clothingDetails}".`;

    if (hasBackgroundImage) {
        prompt = prompt.replace('create a new image where the person from the Avatar Image is wearing the garment from the Clothing Image.', 'create a new image where the person from the Avatar Image is wearing the garment from the Clothing Image, using the provided Background Image.');
        prompt += `\n- **Background:** Use the provided "Background Image" as the backdrop for the scene. The model and their clothing must be seamlessly integrated into this background, matching its lighting, perspective, and style.`;
    } else if (currentFormData.generativeBackground) {
        prompt += `\n- **Background:** Generate an entirely new, imaginative, and contextually relevant scene that in a style that complements the garment.`;
    } else {
        prompt += `\n- **Background:** Place the entire scene within this setting: "${currentFormData.background}".`;
    }
    
    prompt += `\n- **Lighting:** The lighting and color temperature must be perfectly consistent across the model, the garment, and the background. Ensure the lighting is cinematic and natural, casting realistic soft shadows to enhance the depth and realism.`;

    if (currentFormData.pose) {
        prompt += `\n- **Pose:** The model should be posed as described: "${currentFormData.pose}".`;
    }
    
    if (currentFormData.material) {
        prompt += `\n- **Material Enhancement:** Render the garment's texture as ${currentFormData.material}, precisely maintaining the pattern and color palette from the original image.`;
    }

    if (currentFormData.fit) {
        prompt += `\n- **Fit Style:** The garment's overall fit should be ${currentFormData.fit}.`;
    }

    if (currentFormData.photoStyle) {
        prompt += `\n- **Artistic Style:** The final image must be rendered in the style of ${currentFormData.photoStyle}, with a shallow depth of field to keep the model in sharp focus.`;
    } else {
        prompt += `\n- **Final Quality Mandate:** Focus on achieving hyperrealistic quality with sharp focus, 8k high-resolution detail, and seamless integration of all elements. The final output must be indistinguishable from a professional photograph shot on a high-end DSLR camera.`;
    }
    return prompt;
};

const App: React.FC = () => {
  const [clothingImage, setClothingImage] = useState<ImageState>({ id: 'clothing', preview: null, file: null });
  const [avatars, setAvatars] = useState<ImageState[]>([]);
  const [avatarImage, setAvatarImage] = useState<ImageState>({ id: '', preview: null, file: null });
  const [backgroundImage, setBackgroundImage] = useState<ImageState>({ id: 'background', preview: null, file: null });
  
  const [formData, setFormData] = useState<Omit<TryOnData, 'clothingImage' | 'avatarImage' | 'backgroundImage'>>({
    background: 'A warm, neutral-toned studio backdrop',
    clothingDetails: 'A vibrant red kurta with intricate embroidery and mirror work',
    pose: 'The model is standing casually, looking towards the camera, adjusting the sleeve of the kurta',
    material: '',
    fit: '',
    photoStyle: '',
    generativeBackground: false,
  });

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [selectedGeneratedImageIndex, setSelectedGeneratedImageIndex] = useState<number | null>(null);
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    try {
      const defaultAvatarData = [
        { id: 'man-kurta', base64: MAN_IN_RED_KURTA_BASE64, name: 'avatar1.jpg' },
        { id: 'woman-dress', base64: WOMAN_IN_BLUE_DRESS_BASE64, name: 'avatar2.jpg' },
      ];

      const defaultAvatars = defaultAvatarData.map(avatarData => {
        const file = base64ToFile(avatarData.base64, avatarData.name, 'image/jpeg');
        return {
          id: avatarData.id,
          preview: avatarData.base64,
          file: file,
        };
      });

      // Load custom avatars from localStorage
      const storedAvatarsRaw = localStorage.getItem(CUSTOM_AVATARS_STORAGE_KEY);
      const customAvatars: ImageState[] = [];
      if (storedAvatarsRaw) {
        const storedAvatars = JSON.parse(storedAvatarsRaw);
        for (const stored of storedAvatars) {
          const file = base64ToFile(stored.base64, stored.name, stored.type);
          customAvatars.push({
            id: stored.id,
            preview: stored.base64,
            file: file,
          });
        }
      }

      const allAvatars = [...defaultAvatars, ...customAvatars];
      setAvatars(allAvatars);

      if (allAvatars.length > 0) {
        setAvatarImage(allAvatars[0]);
      }
    } catch (err) {
      console.error("Failed to initialize avatars:", err);
      localStorage.removeItem(CUSTOM_AVATARS_STORAGE_KEY); // Clear corrupted data
      setError("Failed to load avatars. Custom avatars may have been reset.");
    }
  }, []);

  useEffect(() => {
    // This effect is responsible for cleaning up ALL object URLs created for previews
    // to prevent memory leaks. The cleanup function from the previous render cycle will
    // run before the next render, revoking the old URLs if they have changed.
    return () => {
      // The state variables in this closure are from the *previous* render.
      const allImageStates = [clothingImage, backgroundImage, ...avatars];
      allImageStates.forEach(img => {
        if (img && img.preview && img.preview.startsWith('blob:')) {
          URL.revokeObjectURL(img.preview);
        }
      });
    };
  }, [clothingImage, backgroundImage, avatars]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleCheckboxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: checked }));
  };
  
  const handleBackgroundImageUpload = (state: ImageState) => {
    setBackgroundImage(state);
    if (state.file) {
      setFormData(prev => ({
        ...prev,
        background: 'Using the provided background image.',
        generativeBackground: false,
      }));
    }
  };

  const handleSelectAvatar = (avatar: ImageState) => {
    setAvatarImage(avatar);
  };
  
  const handleUploadAvatar = useCallback(async (newAvatar: ImageState) => {
    setAvatars(prev => [...prev, newAvatar]);
    setAvatarImage(newAvatar);

    // Persist to localStorage
    if (newAvatar.file) {
      try {
        const base64 = await fileToBase64(newAvatar.file);
        const storedAvatarsRaw = localStorage.getItem(CUSTOM_AVATARS_STORAGE_KEY);
        const storedAvatars = storedAvatarsRaw ? JSON.parse(storedAvatarsRaw) : [];
        
        const newStoredAvatar = {
          id: newAvatar.id,
          base64,
          name: newAvatar.file.name,
          type: newAvatar.file.type,
        };

        storedAvatars.push(newStoredAvatar);
        localStorage.setItem(CUSTOM_AVATARS_STORAGE_KEY, JSON.stringify(storedAvatars));
      } catch (err) {
        console.error("Failed to save custom avatar:", err);
        setError("Could not save the new avatar permanently.");
      }
    }
  }, []);

  const handleDeleteAvatar = useCallback((avatarIdToDelete: string | number) => {
    // Prevent deleting default avatars
    if (typeof avatarIdToDelete === 'string' && !avatarIdToDelete.startsWith('custom-')) {
        return;
    }

    setAvatars(prev => {
        const newAvatars = prev.filter(a => a.id !== avatarIdToDelete);
        // If the deleted avatar was the selected one, select the first avatar
        if (avatarImage.id === avatarIdToDelete && newAvatars.length > 0) {
            setAvatarImage(newAvatars[0]);
        } else if (newAvatars.length === 0) {
            // Handle case where all avatars are deleted
            setAvatarImage({ id: '', preview: null, file: null });
        }
        return newAvatars;
    });

    // Remove from localStorage
    try {
        const storedAvatarsRaw = localStorage.getItem(CUSTOM_AVATARS_STORAGE_KEY);
        if (storedAvatarsRaw) {
            let storedAvatars = JSON.parse(storedAvatarsRaw);
            storedAvatars = storedAvatars.filter((a: any) => a.id !== avatarIdToDelete);
            localStorage.setItem(CUSTOM_AVATARS_STORAGE_KEY, JSON.stringify(storedAvatars));
        }
    } catch (err) {
        console.error("Failed to delete custom avatar from storage:", err);
        setError("Could not delete the avatar from permanent storage.");
    }
  }, [avatarImage]);

  const canGenerate = !!clothingImage.file && !!avatarImage.file && !loading;

  const addCurrentStateToHistory = useCallback(async (newGeneratedImages: string[]) => {
    if (!clothingImage.file || !avatarImage.file || newGeneratedImages.length === 0) return;

    const clothingImageBase64 = await fileToBase64(clothingImage.file);
    const avatarImageBase64 = await fileToBase64(avatarImage.file);
    
    let backgroundImageData;
    if (backgroundImage.file) {
        const backgroundImageBase64 = await fileToBase64(backgroundImage.file);
        backgroundImageData = {
            base64: backgroundImageBase64,
            name: backgroundImage.file.name,
            type: backgroundImage.file.type,
        };
    }

    const newHistoryItem: HistoryItem = {
      id: Date.now(),
      generatedImages: newGeneratedImages,
      settings: {
        formData: { ...formData },
        clothingImage: {
          base64: clothingImageBase64,
          name: clothingImage.file.name,
          type: clothingImage.file.type,
        },
        avatarImage: {
            base64: avatarImageBase64,
            name: avatarImage.file.name,
            type: avatarImage.file.type,
        },
        backgroundImage: backgroundImageData
      }
    };
    setHistory(prev => [newHistoryItem, ...prev.slice(0, 9)]);
  }, [clothingImage, avatarImage, backgroundImage, formData]);


  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canGenerate) return;

    setLoading(true);
    setError(null);
    setGeneratedImages([]);
    setSelectedGeneratedImageIndex(null);
    setRefinementPrompt('');

    const successfulImages: string[] = [];
    const allPoses = [...FULL_BODY_POSES, ...MEDIUM_SHOT_POSES, ...CLOSE_UP_SHOT_POSES];

    try {
      // Process poses sequentially to avoid hitting rate limits
      for (const pose of allPoses) {
        const currentFormData = { ...formData, pose };
        const currentMasterPrompt = generateMasterPrompt(currentFormData, !!backgroundImage.file);
        const fullData: TryOnData = {
          ...currentFormData,
          clothingImage: clothingImage.file!,
          avatarImage: avatarImage.file!,
          backgroundImage: backgroundImage.file ?? undefined,
        };

        try {
            const img = await generateVirtualTryOnImage(fullData, currentMasterPrompt);
            successfulImages.push(img);
            
            setGeneratedImages(prev => {
               const newState = [...prev, img];
               return newState;
            });
            
            // Automatically select the first image generated so user sees progress
            if (successfulImages.length === 1) {
                setSelectedGeneratedImageIndex(0);
            }

            // Add a small delay between requests to be polite to the API
            await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (poseError) {
            console.warn(`Skipping pose due to error:`, poseError);
            // Continue to next pose despite error
        }
      }

      if (successfulImages.length === 0) {
         throw new Error('Image generation failed for all poses. Please try again later.');
      }

      await addCurrentStateToHistory(successfulImages);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  }, [formData, clothingImage, avatarImage, backgroundImage, canGenerate, addCurrentStateToHistory]);

  const handleRefineSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const selectedImage = selectedGeneratedImageIndex !== null ? generatedImages[selectedGeneratedImageIndex] : null;

    if (!selectedImage || !refinementPrompt.trim() || loading) return;

    setLoading(true);
    setError(null);

    try {
      const result = await refineGeneratedImage(selectedImage, refinementPrompt);
      
      const newImages = [...generatedImages];
      if(selectedGeneratedImageIndex !== null) {
          newImages[selectedGeneratedImageIndex] = result;
      }
      setGeneratedImages(newImages);
      await addCurrentStateToHistory(newImages);
      setRefinementPrompt('');
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setLoading(false);
    }
  }, [generatedImages, selectedGeneratedImageIndex, refinementPrompt, loading, addCurrentStateToHistory]);

  const handleLoadHistory = useCallback((item: HistoryItem) => {
    setHistoryLoading(true);
    // Use setTimeout to allow the UI to update to the loading state
    // before the potentially blocking file conversion operations start.
    setTimeout(() => {
      try {
        const { settings } = item;
        
        setFormData(settings.formData);
        setGeneratedImages(item.generatedImages);
        setSelectedGeneratedImageIndex(item.generatedImages.length > 0 ? 0 : null);
        setError(null);
        setRefinementPrompt('');
    
        const clothingFile = base64ToFile(settings.clothingImage.base64, settings.clothingImage.name, settings.clothingImage.type);
        setClothingImage({ id: 'clothing', file: clothingFile, preview: URL.createObjectURL(clothingFile) });
    
        if (settings.avatarImage) {
          const avatarFile = base64ToFile(settings.avatarImage.base64, settings.avatarImage.name, settings.avatarImage.type);
          const loadedAvatar: ImageState = {
              id: `history-${item.id}`,
              file: avatarFile,
              preview: URL.createObjectURL(avatarFile)
          };
          
          setAvatars(prev => {
              const exists = prev.some(a => a.id === loadedAvatar.id);
              return exists ? prev : [...prev, loadedAvatar];
          });
          setAvatarImage(loadedAvatar);
        }
    
        if (settings.backgroundImage) {
            const backgroundFile = base64ToFile(settings.backgroundImage.base64, settings.backgroundImage.name, settings.backgroundImage.type);
            setBackgroundImage({ id: 'background', file: backgroundFile, preview: URL.createObjectURL(backgroundFile) });
        } else {
            setBackgroundImage({ id: 'background', preview: null, file: null });
        }
      } catch (err) {
        console.error("Failed to load history item:", err);
        setError("Failed to load history item. The data may be corrupted.");
      } finally {
        setHistoryLoading(false);
      }
    }, 50);
  }, []);

  const handleDownloadImage = useCallback(() => {
    const selectedImage = selectedGeneratedImageIndex !== null ? generatedImages[selectedGeneratedImageIndex] : null;
    if (!selectedImage) return;

    const link = document.createElement('a');
    link.href = selectedImage;
    link.download = `virtual-try-on-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [generatedImages, selectedGeneratedImageIndex]);
  
  const selectedImage = selectedGeneratedImageIndex !== null ? generatedImages[selectedGeneratedImageIndex] : null;

  return (
    <div className="min-h-screen bg-base-100 text-base-content p-4 sm:p-6 lg:p-8">
      <main className="max-w-screen-2xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-8">
        
        {/* Left Panel: Controls */}
        <form onSubmit={handleSubmit} className="col-span-1 xl:col-span-4 flex flex-col gap-8 relative">
          {historyLoading && (
              <div className="absolute inset-0 bg-base-100/70 backdrop-blur-sm flex items-center justify-center z-20 rounded-lg">
                  <SpinnerIcon className="w-10 h-10 text-brand-primary" />
              </div>
          )}
          <div className="bg-base-200 p-6 border-4 border-base-content rounded-[2%_98%_1%_99%_/_99%_2%_98%_1%] shadow-[8px_8px_0px_theme(colors.brand-primary)]">
            <h2 className="text-2xl font-semibold text-base-content mb-4">Model & Clothing</h2>
            <div className="flex flex-col gap-6">
                <ImageUploader id="clothingImage" label="1. Upload Clothing" imageState={clothingImage} onImageChange={(state) => setClothingImage(state)} />
                <AvatarBar 
                  avatars={avatars} 
                  selectedAvatarId={avatarImage.id} 
                  onSelectAvatar={handleSelectAvatar} 
                  onUploadAvatar={handleUploadAvatar} 
                  onDeleteAvatar={handleDeleteAvatar}
                />
            </div>
            <div className="mt-6">
                <TextInput id="clothingDetails" name="clothingDetails" label="3. Describe the Clothing" value={formData.clothingDetails} onChange={handleInputChange} type="textarea" placeholder="e.g., A blue silk dress with golden embroidery..." />
            </div>
          </div>

          <div className="bg-base-200 p-6 border-4 border-base-content rounded-[98%_2%_99%_1%_/_1%_99%_2%_98%] shadow-[-8px_8px_0px_theme(colors.brand-secondary)]">
            <h2 className="text-2xl font-semibold text-base-content mb-4">Scene & Pose Details</h2>
            <div className="flex flex-col gap-4">
              <ImageUploader id="backgroundImage" label="Upload Custom Background (Optional)" imageState={backgroundImage} onImageChange={handleBackgroundImageUpload} />
              <TextInput id="background" name="background" label="Or Describe Scene" value={formData.background} onChange={handleInputChange} type="textarea" placeholder="e.g., A futuristic cityscape at night..." disabled={!!backgroundImage.file || formData.generativeBackground} />
              <Checkbox id="generativeBackground" name="generativeBackground" label="AI generate background" checked={formData.generativeBackground} onChange={handleCheckboxChange} />
              <TextInput id="pose" name="pose" label="Pose (for single generation)" value={formData.pose} onChange={handleInputChange} type="textarea" placeholder="e.g., Standing confidently with hands on hips..." />
            </div>
          </div>
          
          <div className="bg-base-200 p-6 border-4 border-base-content rounded-[2%_98%_1%_99%_/_99%_2%_98%_1%] shadow-[8px_8px_0px_theme(colors.brand-accent)]">
            <h2 className="text-2xl font-semibold text-base-content mb-4">Artistic Style</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SelectInput id="material" name="material" label="Material" value={formData.material} onChange={handleSelectChange} options={MATERIAL_OPTIONS} />
              <SelectInput id="fit" name="fit" label="Fit" value={formData.fit} onChange={handleSelectChange} options={FIT_OPTIONS} />
              <SelectInput id="photoStyle" name="photoStyle" label="Photo Style" value={formData.photoStyle} onChange={handleSelectChange} options={PHOTO_STYLE_OPTIONS} className="md:col-span-2" />
            </div>
          </div>

          <button
            type="submit"
            disabled={!canGenerate || historyLoading}
            className="w-full bg-brand-primary text-base-content font-bold text-xl py-3 px-6 border-4 border-base-content rounded-[0.5rem_2rem] hover:bg-yellow-400 active:bg-yellow-500 transition-all duration-300 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-base-300 disabled:transform-none flex items-center justify-center gap-3"
          >
            {loading ? <SpinnerIcon className="w-6 h-6" /> : <MagicWandIcon className="w-6 h-6" />}
            <span>{loading ? 'Generating...' : 'Generate 10 Poses'}</span>
          </button>

          {error && <p className="text-red-500 text-center">{error}</p>}
        </form>

        {/* Center Panel: Output */}
        <div className="col-span-1 xl:col-span-5">
          <div className="sticky top-8 bg-base-200 p-6 border-4 border-base-content rounded-[98%_2%_99%_1%_/_1%_99%_2%_98%] shadow-[-8px_8px_0px_theme(colors.brand-primary)]">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-semibold text-base-content">Generated Image</h2>
              {selectedImage && (
                <button
                    onClick={handleDownloadImage}
                    className="p-2 rounded-full hover:bg-base-300 transition-colors duration-200"
                    aria-label="Download generated image"
                    title="Download Image"
                >
                    <DownloadIcon className="w-6 h-6 text-base-content" />
                </button>
              )}
            </div>
            <div className="aspect-square w-full bg-base-300/50 rounded-[1rem_2rem] border-2 border-dashed border-base-content/50 flex items-center justify-center relative">
              {(loading || historyLoading) && generatedImages.length === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 rounded-[1rem_2rem] z-10">
                  <SpinnerIcon className="w-12 h-12 text-white animate-pulse-fast" />
                  <p className="text-white mt-4 font-semibold">
                    {loading ? 'Generating your images...' : 'Loading History...'}
                  </p>
                </div>
              )}
              {selectedImage ? (
                <img src={selectedImage} alt="Generated try-on" className="w-full h-full object-contain rounded-[1rem_2rem]" />
              ) : (
                !loading && !historyLoading && <p className="text-base-content-secondary">Your creation will appear here</p>
              )}
            </div>
             {generatedImages.length > 0 && (
              <div className="mt-4 flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
                {generatedImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedGeneratedImageIndex(index)}
                    className={`w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden border-4 transition-all duration-200 ${
                      selectedGeneratedImageIndex === index ? 'border-brand-primary' : 'border-transparent hover:border-brand-primary/50'
                    }`}
                    aria-label={`Select generated pose ${index + 1}`}
                  >
                    <img src={img} alt={`Generated pose ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
            {selectedImage && (
              <form onSubmit={handleRefineSubmit} className="mt-4 flex flex-col gap-2">
                <TextInput 
                  id="refinementPrompt" 
                  name="refinementPrompt" 
                  label=""
                  value={refinementPrompt} 
                  onChange={(e) => setRefinementPrompt(e.target.value)} 
                  placeholder="Describe your refinements... (e.g., 'make the background darker')"
                />
                <button
                  type="submit"
                  disabled={!refinementPrompt.trim() || loading}
                  className="w-full bg-brand-secondary text-white font-bold py-2 px-4 border-2 border-base-content rounded-[0.5rem_1rem] hover:bg-pink-600 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Refining...' : 'Refine Image'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right Panel: History */}
        <HistorySidebar history={history} onLoadHistory={handleLoadHistory} />

      </main>
    </div>
  );
};

export default App;
