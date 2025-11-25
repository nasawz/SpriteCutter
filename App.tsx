import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, Settings, Scissors, Image as ImageIcon, LayoutGrid, FileImage, RefreshCw, Wand2 } from 'lucide-react';
import { loadImage, cropImage, generateZip } from './utils/imageProcessing';
import { GridOverlay } from './components/GridOverlay';
import { ResultsGallery } from './components/ResultsGallery';
import { GridConfig, CroppedImage } from './types';
import JSZip from 'jszip'; 
import FileSaver from 'file-saver';

// Helper to generate uniform percentage points
const generateUniformLines = (count: number) => {
  if (count <= 1) return [];
  return Array.from({ length: count - 1 }, (_, i) => ((i + 1) / count) * 100);
};

const App: React.FC = () => {
  // State
  const [file, setFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [imageDimensions, setImageDimensions] = useState<{width: number, height: number} | null>(null);
  
  // Initialize with uniform lines
  const [config, setConfig] = useState<GridConfig>(() => ({ 
    columns: 6, 
    rows: 4,
    verticalLines: generateUniformLines(6),
    horizontalLines: generateUniformLines(4)
  }));
  
  const [trimWhitespace, setTrimWhitespace] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [croppedImages, setCroppedImages] = useState<CroppedImage[] | null>(null);
  const [isZipping, setIsZipping] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handlers
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      const selectedFile = event.target.files[0];
      setFile(selectedFile);
      
      // Create preview URL
      const url = URL.createObjectURL(selectedFile);
      setImagePreviewUrl(url);

      // Get dimensions
      const img = await loadImage(selectedFile);
      setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      
      // Reset previous results
      setCroppedImages(null);
    }
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      if (!droppedFile.type.startsWith('image/')) return;
      
      setFile(droppedFile);
      const url = URL.createObjectURL(droppedFile);
      setImagePreviewUrl(url);
      
      loadImage(droppedFile).then(img => {
        setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        setCroppedImages(null);
      });
    }
  }, []);

  // Handle configuration changes (Columns/Rows count)
  const handleConfigCountChange = (key: 'columns' | 'rows', value: number) => {
    const newValue = Math.max(1, value);
    setConfig(prev => ({
      ...prev,
      [key]: newValue,
      // Regenerate lines when count changes
      verticalLines: key === 'columns' ? generateUniformLines(newValue) : prev.verticalLines,
      horizontalLines: key === 'rows' ? generateUniformLines(newValue) : prev.horizontalLines,
    }));
  };

  // Handle Dragging Lines
  const handleLineUpdate = (type: 'vertical' | 'horizontal', index: number, newValue: number) => {
    setConfig(prev => {
      const lines = type === 'vertical' ? [...prev.verticalLines] : [...prev.horizontalLines];
      lines[index] = newValue;
      // Sort to ensure lines don't cross over logically (though visually they might overlap)
      lines.sort((a, b) => a - b);
      
      return {
        ...prev,
        [type === 'vertical' ? 'verticalLines' : 'horizontalLines']: lines
      };
    });
  };

  const handleProcess = async () => {
    if (!file || !imagePreviewUrl) return;

    try {
      setIsProcessing(true);
      const img = await loadImage(file);
      // Wait a tick to allow UI to update
      await new Promise(r => setTimeout(r, 100));
      
      const results = await cropImage(img, config, file.name.split('.')[0], trimWhitespace);
      setCroppedImages(results);
    } catch (error) {
      console.error("Processing error:", error);
      alert("Failed to process image.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!croppedImages) return;
    try {
      setIsZipping(true);
      const content = await generateZip(croppedImages);
      const zipName = `${file?.name.split('.')[0]}_cropped.zip`;
      
      const saveFile = (FileSaver as any).saveAs || FileSaver;
      saveFile(content, zipName);
    } catch (e) {
      console.error(e);
      alert("Failed to create zip");
    } finally {
      setIsZipping(false);
    }
  };

  const handleReset = () => {
    setFile(null);
    setImagePreviewUrl(null);
    setImageDimensions(null);
    setCroppedImages(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Cleanup URLs on unmount
  useEffect(() => {
    return () => {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      croppedImages?.forEach(img => URL.revokeObjectURL(img.url));
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-indigo-600 rounded-xl shadow-lg shadow-indigo-500/20">
              <Scissors className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                SpriteCutter
              </h1>
              <p className="text-slate-400 text-sm">Crop sprite sheets & grids with draggable lines</p>
            </div>
          </div>
          
          {file && (
            <button 
              onClick={handleReset}
              className="text-sm text-slate-500 hover:text-white transition-colors underline decoration-slate-700 hover:decoration-white"
            >
              Start Over
            </button>
          )}
        </header>

        {/* Main Content Area */}
        <main className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Input & Controls */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Upload Area */}
            {!file ? (
              <div 
                className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-2xl p-8 transition-all cursor-pointer bg-slate-800/50 hover:bg-slate-800 flex flex-col items-center justify-center min-h-[300px] group"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept="image/*" 
                  className="hidden" 
                />
                <div className="p-4 bg-slate-900 rounded-full mb-4 group-hover:scale-110 transition-transform duration-300">
                   <Upload className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">Upload Image</h3>
                <p className="text-slate-400 text-center text-sm max-w-[200px]">
                  Drag & drop your sprite sheet or click to browse
                </p>
              </div>
            ) : (
              // Configuration Panel (Visible after upload)
              <div className="bg-slate-800 rounded-2xl p-6 border border-slate-700 shadow-xl sticky top-4">
                <div className="flex items-center gap-2 mb-6 text-indigo-400">
                  <Settings className="w-5 h-5" />
                  <h3 className="font-semibold text-white">Configuration</h3>
                </div>

                <div className="space-y-6">
                  {/* File Info */}
                  <div className="bg-slate-900/50 p-4 rounded-xl flex items-center gap-3 border border-slate-700/50">
                    <FileImage className="text-slate-500" />
                    <div className="overflow-hidden">
                      <p className="text-sm font-medium text-white truncate">{file.name}</p>
                      <p className="text-xs text-slate-500">
                        {imageDimensions ? `${imageDimensions.width} × ${imageDimensions.height} px` : 'Loading...'}
                      </p>
                    </div>
                  </div>

                  {/* Grid Inputs */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Columns</label>
                      <div className="relative">
                        <LayoutGrid className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={config.columns}
                          onChange={(e) => handleConfigCountChange('columns', parseInt(e.target.value) || 1)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rows</label>
                      <div className="relative">
                        <LayoutGrid className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 rotate-90" />
                        <input
                          type="number"
                          min="1"
                          max="50"
                          value={config.rows}
                          onChange={(e) => handleConfigCountChange('rows', parseInt(e.target.value) || 1)}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Trim Option */}
                  <div 
                    className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-slate-700/50 cursor-pointer hover:bg-slate-900 transition-colors"
                    onClick={() => setTrimWhitespace(!trimWhitespace)}
                  >
                     <div className="flex items-center gap-2">
                        <Wand2 size={16} className={trimWhitespace ? "text-indigo-400" : "text-slate-500"} />
                        <span className="text-sm font-medium text-slate-300">Trim Whitespace</span>
                     </div>
                     <div className={`w-10 h-5 rounded-full relative transition-colors ${trimWhitespace ? 'bg-indigo-600' : 'bg-slate-700'}`}>
                        <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${trimWhitespace ? 'left-6' : 'left-1'}`} />
                     </div>
                  </div>

                  <div className="bg-indigo-900/30 border border-indigo-500/30 p-3 rounded-lg text-xs text-indigo-200">
                     <p>Tip: You can drag the grid lines in the preview to adjust cut positions.</p>
                  </div>

                  <button
                    onClick={() => {
                        setConfig(prev => ({
                            ...prev,
                            verticalLines: generateUniformLines(prev.columns),
                            horizontalLines: generateUniformLines(prev.rows)
                        }));
                    }}
                    className="w-full flex items-center justify-center gap-2 text-sm text-slate-400 hover:text-white py-2 transition-colors border border-dashed border-slate-700 hover:border-slate-500 rounded-lg"
                  >
                    <RefreshCw size={14} /> Reset Grid Lines
                  </button>

                  <button
                    onClick={handleProcess}
                    disabled={isProcessing}
                    className="w-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold py-3 px-6 rounded-xl shadow-lg shadow-indigo-500/25 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-4"
                  >
                    {isProcessing ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <Scissors className="w-5 h-5" />
                        Crop Image
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Preview & Results */}
          <div className="lg:col-span-8 space-y-6">
            
            {imagePreviewUrl && !croppedImages && (
              <div className="bg-slate-800 rounded-2xl p-1 border border-slate-700 shadow-2xl overflow-hidden relative group">
                <div className="absolute top-4 left-4 z-10 bg-slate-900/80 backdrop-blur px-3 py-1 rounded-full text-xs font-medium text-white border border-slate-700/50 pointer-events-none">
                  Preview (Draggable Grid)
                </div>
                
                {/* 
                  Container logic for perfect overlay alignment:
                  The outer div centers content.
                  The inner div has 'relative' and wraps the img.
                  This inner div shrinks to fit the image dimensions exactly (w-fit).
                  The img has display block to remove bottom gap.
                  This ensures GridOverlay with inset-0 covers exactly the image area.
                */}
                <div className="flex justify-center bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] bg-slate-950 rounded-xl overflow-hidden min-h-[200px] py-4">
                  <div className="relative w-fit h-fit shadow-2xl">
                    <img 
                      src={imagePreviewUrl} 
                      alt="Preview" 
                      className="max-h-[70vh] max-w-full block select-none pointer-events-none"
                      draggable={false}
                    />
                    <GridOverlay 
                        config={config} 
                        onUpdateLines={handleLineUpdate}
                    />
                  </div>
                </div>
              </div>
            )}

            {croppedImages && (
              <ResultsGallery 
                images={croppedImages} 
                onDownloadZip={handleDownloadZip}
                onReset={() => setCroppedImages(null)}
                isZipping={isZipping}
              />
            )}

            {!file && (
              // Empty State Illustration
              <div className="h-full flex flex-col items-center justify-center opacity-30 select-none min-h-[400px]">
                 <ImageIcon className="w-24 h-24 mb-4" />
                 <p className="text-xl font-medium">No image selected</p>
                 <p className="text-sm">Upload an image to start cropping</p>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;