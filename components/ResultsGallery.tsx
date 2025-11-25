import React from 'react';
import { CroppedImage } from '../types';
import { Download, X } from 'lucide-react';

interface ResultsGalleryProps {
  images: CroppedImage[];
  onDownloadZip: () => void;
  onReset: () => void;
  isZipping: boolean;
}

export const ResultsGallery: React.FC<ResultsGalleryProps> = ({ images, onDownloadZip, onReset, isZipping }) => {
  return (
    <div className="w-full space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between sticky top-4 z-20 bg-slate-800/90 backdrop-blur p-4 rounded-xl border border-slate-700 shadow-xl">
        <div>
          <h2 className="text-xl font-bold text-white">Results</h2>
          <p className="text-slate-400 text-sm">{images.length} images generated</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onReset}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
            title="Clear Results"
          >
            <X size={20} />
          </button>
          <button
            onClick={onDownloadZip}
            disabled={isZipping}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg font-medium transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isZipping ? (
              <span className="animate-pulse">Zipping...</span>
            ) : (
              <>
                <Download size={18} />
                Download ZIP
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-4 p-4 bg-slate-800/50 rounded-xl border border-slate-700/50">
        {images.map((img) => (
          <div key={img.id} className="group relative bg-slate-900 rounded-lg p-2 border border-slate-700 hover:border-indigo-500 transition-colors">
            <div className="aspect-square flex items-center justify-center overflow-hidden rounded bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] bg-slate-950">
               <img src={img.url} alt={img.name} className="max-w-full max-h-full object-contain" />
            </div>
            <div className="mt-2 text-center">
              <p className="text-[10px] text-slate-500 truncate px-1" title={img.name}>{img.name}</p>
            </div>
            <a 
              href={img.url} 
              download={img.name}
              className="absolute top-1 right-1 p-1 bg-indigo-600 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-indigo-500"
              title="Download single image"
            >
              <Download size={12} />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};
