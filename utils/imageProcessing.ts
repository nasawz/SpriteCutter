import JSZip from 'jszip';
import { CroppedImage, GridConfig } from '../types';

export const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
};

const getSlicePositions = (lines: number[], count: number, totalSize: number): number[] => {
  // Always start at 0 and end at totalSize
  // lines are percentages (0-100)
  const internalPositions = lines.map(p => (p / 100) * totalSize);
  return [0, ...internalPositions, totalSize].sort((a, b) => a - b);
};

// Helper to find the bounding box of visible pixels
const scanVisibleBounds = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // If image is fully transparent
  if (maxX === -1) return null;

  return {
    x: minX,
    y: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1
  };
};

export const cropImage = async (
  image: HTMLImageElement,
  config: GridConfig,
  filenamePrefix: string,
  trimWhitespace: boolean = false
): Promise<CroppedImage[]> => {
  const { columns, rows, verticalLines, horizontalLines } = config;
  
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) throw new Error("Could not get canvas context");

  const croppedImages: CroppedImage[] = [];

  // Calculate actual pixel positions for all cuts
  // Fallback to uniform if lines aren't properly set (though they should be)
  const safeVerticalLines = verticalLines.length === columns - 1 
    ? verticalLines 
    : Array.from({length: columns - 1}, (_, i) => ((i + 1) / columns) * 100);

  const safeHorizontalLines = horizontalLines.length === rows - 1 
    ? horizontalLines 
    : Array.from({length: rows - 1}, (_, i) => ((i + 1) / rows) * 100);

  const xPositions = getSlicePositions(safeVerticalLines, columns, image.naturalWidth);
  const yPositions = getSlicePositions(safeHorizontalLines, rows, image.naturalHeight);

  let index = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const x = xPositions[c];
      const y = yPositions[r];
      const width = xPositions[c + 1] - x;
      const height = yPositions[r + 1] - y;

      // Skip invalid dimensions
      if (width <= 0 || height <= 0) continue;

      // Resize canvas to fit this specific tile
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      
      // Clear previous draw
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Draw slice
      ctx.drawImage(
        image,
        x, y, width, height, // Source
        0, 0, canvas.width, canvas.height // Destination
      );

      // Trim whitespace if requested
      let finalCanvas = canvas;
      if (trimWhitespace) {
        const bounds = scanVisibleBounds(ctx, canvas.width, canvas.height);
        if (bounds) {
          const trimmedCanvas = document.createElement('canvas');
          trimmedCanvas.width = bounds.width;
          trimmedCanvas.height = bounds.height;
          const trimmedCtx = trimmedCanvas.getContext('2d');
          if (trimmedCtx) {
            trimmedCtx.drawImage(
              canvas,
              bounds.x, bounds.y, bounds.width, bounds.height,
              0, 0, bounds.width, bounds.height
            );
            finalCanvas = trimmedCanvas;
          }
        }
        // If bounds is null (fully transparent), we keep the original full-size transparent canvas
        // or we could skip it. For now, we keep it to maintain grid count consistency.
      }

      // Convert to blob
      const blob = await new Promise<Blob | null>(resolve => 
        finalCanvas.toBlob(resolve, 'image/png')
      );

      if (blob) {
        const url = URL.createObjectURL(blob);
        croppedImages.push({
          id: `crop-${index}`,
          blob,
          url,
          name: `${filenamePrefix}_${r + 1}_${c + 1}.png`,
          originalIndex: index
        });
      }
      index++;
    }
  }

  return croppedImages;
};

export const generateZip = async (images: CroppedImage[]): Promise<Blob> => {
  const zip = new JSZip();
  
  images.forEach(img => {
    zip.file(img.name, img.blob);
  });

  return await zip.generateAsync({ type: 'blob' });
};