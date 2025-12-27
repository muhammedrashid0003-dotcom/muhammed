
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        // Return the full Data URL for consistency.
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read file as base64 string.'));
      }
    };
    reader.onerror = error => reject(error);
  });
};

export const base64ToFile = (base64OrDataUrl: string, filename: string, mimeType: string): File => {
  // A more robust way to handle both raw base64 and data URLs.
  // Find the comma that separates the header from the data.
  const commaIndex = base64OrDataUrl.indexOf(',');
  // If there's a comma, get the substring after it. Otherwise, use the whole string.
  const base64 = commaIndex !== -1 ? base64OrDataUrl.substring(commaIndex + 1) : base64OrDataUrl;

  if (!base64) {
      throw new Error("Cannot create file from empty base64 string.");
  }

  try {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });
    return new File([blob], filename, { type: mimeType });
  } catch (error) {
    console.error("Error decoding base64 string:", error);
    // This improved error will help diagnose if the issue persists.
    throw new Error(`Failed to decode base64 string for file "${filename}". The data may be corrupted.`);
  }
};
