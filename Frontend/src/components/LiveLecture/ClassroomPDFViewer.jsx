import { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import axiosClient from '../../Utils/axiosClient';
import {
  FileText,
  UploadCloud,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  XCircle,
  Loader2,
  AlertCircle,
  Download,
} from 'lucide-react';

// Configure pdfjs worker to reliable CDN worker
if (typeof window !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version || '3.11.174'}/pdf.worker.min.js`;
}

const ClassroomPDFViewer = ({
  lectureId,
  socket,
  isPresenter = false,
  initialPdf = null,
  onStopSharing,
}) => {
  const [currentPdf, setCurrentPdf] = useState(initialPdf);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [currentPage, setCurrentPage] = useState(initialPdf?.currentPage || 1);
  const [totalPages, setTotalPages] = useState(initialPdf?.totalPages || 1);
  const [zoomScale, setZoomScale] = useState(initialPdf?.zoom || 1.2);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState(null);

  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const fileInputRef = useRef(null);

  // Sync initialPdf prop if changed
  useEffect(() => {
    if (initialPdf) {
      setCurrentPdf(initialPdf);
      if (initialPdf.currentPage) setCurrentPage(initialPdf.currentPage);
      if (initialPdf.totalPages) setTotalPages(initialPdf.totalPages);
      if (initialPdf.zoom) setZoomScale(initialPdf.zoom);
    }
  }, [initialPdf]);

  // Socket listener for PDF events
  useEffect(() => {
    if (!socket) return;

    const handlePdfShared = (data) => {
      if (data?.sharedPdf) {
        setCurrentPdf(data.sharedPdf);
        setCurrentPage(data.sharedPdf.currentPage || 1);
        setTotalPages(data.sharedPdf.totalPages || 1);
        setZoomScale(data.sharedPdf.zoom || 1.2);
      }
    };

    const handlePdfPage = (data) => {
      if (data?.currentPage) {
        setCurrentPage(Number(data.currentPage));
      }
      if (data?.zoom) {
        setZoomScale(Number(data.zoom));
      }
    };

    const handlePdfStop = () => {
      setCurrentPdf(null);
      setPdfDoc(null);
      if (onStopSharing) onStopSharing();
    };

    socket.on('lecture:pdf:shared', handlePdfShared);
    socket.on('lecture:pdf:page', handlePdfPage);
    socket.on('lecture:pdf:stop', handlePdfStop);

    return () => {
      socket.off('lecture:pdf:shared', handlePdfShared);
      socket.off('lecture:pdf:page', handlePdfPage);
      socket.off('lecture:pdf:stop', handlePdfStop);
    };
  }, [socket, onStopSharing]);

  // Load PDF document using pdfjsLib
  useEffect(() => {
    if (!currentPdf?.url) {
      setPdfDoc(null);
      return;
    }

    let isMounted = true;
    const loadDocument = async () => {
      try {
        setLoading(true);
        setError(null);

        const pdfUrl = currentPdf.url.startsWith('http')
          ? currentPdf.url
          : `http://localhost:5005${currentPdf.url}`;

        const loadingTask = pdfjsLib.getDocument({
          url: pdfUrl,
          withCredentials: false,
        });

        const doc = await loadingTask.promise;
        if (isMounted) {
          setPdfDoc(doc);
          setTotalPages(doc.numPages);
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load PDF document:', err);
        if (isMounted) {
          setError('Unable to render PDF document. Please check file format.');
          setLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      isMounted = false;
    };
  }, [currentPdf?.url]);

  // Render current page onto canvas
  useEffect(() => {
    if (!pdfDoc || !canvasRef.current) return;

    let isCancelled = false;

    const renderPage = async () => {
      try {
        // Cancel previous page rendering if in progress
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }

        const page = await pdfDoc.getPage(currentPage);
        if (isCancelled) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');

        const viewport = page.getViewport({ scale: zoomScale });
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        const renderContext = {
          canvasContext: ctx,
          viewport: viewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Error rendering PDF page:', err);
        }
      }
    };

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdfDoc, currentPage, zoomScale]);

  // Upload handler for presenter
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      alert('Please upload a valid PDF file');
      return;
    }

    try {
      setUploading(true);
      setError(null);

      const formData = new FormData();
      formData.append('pdf', file);

      const res = await axiosClient.post(`/api/lectures/${lectureId}/pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data?.success && res.data?.sharedPdf) {
        setCurrentPdf(res.data.sharedPdf);
        setCurrentPage(1);
        setZoomScale(1.2);
      }
    } catch (err) {
      console.error('Failed to upload PDF:', err);
      setError(err.response?.data?.message || 'Failed to upload and share PDF');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Page navigation (presenter only)
  const changePage = async (newPage) => {
    if (!isPresenter || newPage < 1 || newPage > totalPages) return;
    setCurrentPage(newPage);

    if (socket) {
      socket.emit('lecture:pdf:page', {
        lectureId,
        page: newPage,
        zoom: zoomScale,
      });
    }

    try {
      await axiosClient.post(`/api/lectures/${lectureId}/pdf/page`, {
        page: newPage,
        zoom: zoomScale,
      });
    } catch (err) {
      console.error('Failed to sync page in DB:', err);
    }
  };

  // Zoom control (presenter only)
  const changeZoom = async (newZoom) => {
    if (!isPresenter) return;
    const clampedZoom = Math.min(Math.max(newZoom, 0.6), 2.5);
    setZoomScale(clampedZoom);

    if (socket) {
      socket.emit('lecture:pdf:page', {
        lectureId,
        page: currentPage,
        zoom: clampedZoom,
      });
    }

    try {
      await axiosClient.post(`/api/lectures/${lectureId}/pdf/page`, {
        page: currentPage,
        zoom: clampedZoom,
      });
    } catch (err) {
      console.error('Failed to sync zoom in DB:', err);
    }
  };

  // Stop sharing PDF
  const handleStopSharing = async () => {
    if (!isPresenter) return;
    if (!window.confirm('Stop sharing this PDF presentation?')) return;

    if (socket) {
      socket.emit('lecture:pdf:stop', { lectureId });
    }

    try {
      await axiosClient.post(`/api/lectures/${lectureId}/pdf/stop`);
    } catch (err) {
      console.error('Failed to stop PDF share in DB:', err);
    }

    setCurrentPdf(null);
    setPdfDoc(null);
    if (onStopSharing) onStopSharing();
  };

  // Fallback when no PDF is loaded
  if (!currentPdf?.url) {
    return (
      <div className="w-full h-full min-h-[440px] bg-slate-950 rounded-2xl border border-purple-900/40 p-6 flex flex-col items-center justify-center text-center shadow-2xl relative">
        <div className="w-16 h-16 rounded-2xl bg-purple-900/40 border border-purple-700/40 flex items-center justify-center mb-4 text-purple-400">
          <FileText className="w-8 h-8" />
        </div>

        <h3 className="text-lg font-bold text-white mb-2">Classroom PDF Presentation</h3>
        <p className="text-sm text-purple-300/70 max-w-md mb-6">
          {isPresenter
            ? 'Upload lecture slides, problem briefs, or textbook PDFs to present and synchronize with all classroom attendees in real time.'
            : 'No presentation is currently being shared. The classroom will automatically sync when the presenter loads lecture slides.'}
        </p>

        {isPresenter && (
          <div>
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,application/pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-semibold text-sm transition shadow-lg shadow-purple-600/30 active:scale-95 disabled:opacity-60"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Uploading Presentation...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload & Present PDF</span>
                </>
              )}
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 flex items-center gap-2 text-xs text-red-400 bg-red-950/40 px-3 py-1.5 rounded-lg border border-red-800/40">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}
      </div>
    );
  }

  const pdfDownloadUrl = currentPdf.url.startsWith('http')
    ? currentPdf.url
    : `http://localhost:5005${currentPdf.url}`;

  return (
    <div className="w-full h-full min-h-[440px] bg-slate-950 rounded-2xl border border-purple-900/40 flex flex-col shadow-2xl overflow-hidden relative">
      {/* Top Controls Toolbar */}
      <div className="h-12 px-4 bg-slate-900/90 border-b border-purple-900/40 flex items-center justify-between z-10 backdrop-blur-md">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-4 h-4 text-purple-400 flex-shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-white truncate max-w-[150px] sm:max-w-xs">
            {currentPdf.originalName || 'Presentation.pdf'}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-900/50 text-purple-300 border border-purple-700/30 hidden sm:inline">
            {isPresenter ? 'Presenter Controls' : 'Synced with Presenter'}
          </span>
        </div>

        {/* Center: Page Controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={() => changePage(currentPage - 1)}
            disabled={!isPresenter || currentPage <= 1}
            className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 disabled:opacity-30 transition"
            title="Previous Page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <span className="text-xs font-mono text-purple-200 px-2 py-0.5 bg-slate-950/80 rounded-md border border-purple-900/40">
            {currentPage} / {totalPages || 1}
          </span>

          <button
            onClick={() => changePage(currentPage + 1)}
            disabled={!isPresenter || currentPage >= totalPages}
            className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 disabled:opacity-30 transition"
            title="Next Page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Right: Zoom & Close Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {isPresenter && (
            <>
              <button
                onClick={() => changeZoom(zoomScale - 0.2)}
                className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 transition"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>

              <span className="text-[11px] font-mono text-purple-300/80 hidden sm:inline">
                {Math.round(zoomScale * 100)}%
              </span>

              <button
                onClick={() => changeZoom(zoomScale + 0.2)}
                className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 transition"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </>
          )}

          <a
            href={pdfDownloadUrl}
            target="_blank"
            rel="noreferrer"
            download
            className="p-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 hover:text-white transition"
            title="Download PDF"
          >
            <Download className="w-4 h-4" />
          </a>

          {isPresenter && (
            <button
              onClick={handleStopSharing}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 text-xs font-medium transition"
              title="Stop Sharing PDF"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Stop</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Scroll Area */}
      <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-neutral-900/80 scrollbar-thin scrollbar-thumb-purple-900">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
            <span className="text-xs text-purple-300/70">Rendering presentation slides...</span>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-2xl p-1 overflow-hidden transition-all duration-200">
            <canvas ref={canvasRef} className="block max-w-full max-h-full" />
          </div>
        )}
      </div>
    </div>
  );
};

export default ClassroomPDFViewer;

