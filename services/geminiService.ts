
import { GoogleGenAI, Modality } from '@google/genai';
import { TryOnData } from '../types';

const fileToGenerativePart = (file: File) => {
  return new Promise<{inlineData: {data: string, mimeType: string}}>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const base64Data = reader.result.split(',')[1];
        if (base64Data) {
            resolve({
              inlineData: {
                data: base64Data,
                mimeType: file.type,
              },
            });
        } else {
            reject(new Error('Could not extract base64 data from file.'));
        }
      } else {
        reject(new Error('Failed to read file as a data URL.'));
      }
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const base64ToGenerativePart = (dataUrl: string) => {
    const [header, base64Data] = dataUrl.split(',');
    const mimeType = header.match(/:(.*?);/)?.[1] ?? 'image/png';
    return {
        inlineData: {
            data: base64Data,
            mimeType,
        }
    }
};

// Helper for delay
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const generateVirtualTryOnImage = async (data: TryOnData, prompt: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const clothingPart = await fileToGenerativePart(data.clothingImage);
  const avatarPart = await fileToGenerativePart(data.avatarImage);
  
  const parts: ({ inlineData: { data: string; mimeType: string; } } | { text: string })[] = [clothingPart, avatarPart];

  if (data.backgroundImage) {
    const backgroundPart = await fileToGenerativePart(data.backgroundImage);
    parts.push(backgroundPart);
  }

  parts.push({ text: prompt });

  const maxRetries = 3;
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts,
        },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });
      
      const firstPart = response.candidates?.[0]?.content?.parts?.[0];
      if (firstPart && firstPart.inlineData) {
        const base64ImageBytes: string = firstPart.inlineData.data;
        const mimeType = firstPart.inlineData.mimeType || 'image/png';
        return `data:${mimeType};base64,${base64ImageBytes}`;
      }
      throw new Error('Image generation failed or returned an unexpected format.');

    } catch (error: any) {
      lastError = error;
      // Check for 429 (Too Many Requests) or 503 (Service Unavailable)
      if (error.status === 429 || error.status === 503 || (error.message && error.message.includes('429'))) {
        console.warn(`Attempt ${attempt + 1} failed with ${error.status || 'quota error'}. Retrying...`);
        await wait(2000 * (attempt + 1)); // Exponential-ish backoff: 2s, 4s, 6s
        continue;
      }
      throw error; // Throw other errors immediately
    }
  }
  throw lastError || new Error('Image generation failed after retries.');
};


export const refineGeneratedImage = async (base64ImageDataUrl: string, prompt: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const imagePart = base64ToGenerativePart(base64ImageDataUrl);
  
  const maxRetries = 3;
  let lastError;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            imagePart,
            { text: prompt },
          ],
        },
        config: {
          responseModalities: [Modality.IMAGE],
        },
      });

      const firstPart = response.candidates?.[0]?.content?.parts?.[0];
      if (firstPart && firstPart.inlineData) {
        const base64ImageBytes: string = firstPart.inlineData.data;
        const mimeType = firstPart.inlineData.mimeType || 'image/png';
        return `data:${mimeType};base64,${base64ImageBytes}`;
      }
      throw new Error('Image refinement failed or returned an unexpected format.');
    } catch (error: any) {
      lastError = error;
      if (error.status === 429 || error.status === 503 || (error.message && error.message.includes('429'))) {
        console.warn(`Refinement attempt ${attempt + 1} failed. Retrying...`);
        await wait(2000 * (attempt + 1));
        continue;
      }
      throw error;
    }
  }
  throw lastError || new Error('Image refinement failed after retries.');
};
