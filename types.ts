export interface CroppedImage {
  id: string;
  blob: Blob;
  url: string;
  name: string;
  originalIndex: number;
}

export interface GridConfig {
  columns: number;
  rows: number;
  verticalLines: number[];   // Positions in % (0-100)
  horizontalLines: number[]; // Positions in % (0-100)
}

export interface ImageDimensions {
  width: number;
  height: number;
}