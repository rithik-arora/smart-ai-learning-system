import { useEffect, useRef, useState, useCallback } from 'react';
import { Excalidraw } from '@excalidraw/excalidraw';
import '@excalidraw/excalidraw/index.css';
import {
  Trash2,
  Maximize2,
  Minimize2,
  Radio,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

const CollaborativeWhiteboard = ({ lectureId, socket, isHost = false, isPresenter = false }) => {
  const [excalidrawAPI, setExcalidrawAPI] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('connecting'); // 'connecting' | 'synced' | 'updating'
  const containerRef = useRef(null);

  // References to prevent infinite loops and track element versions
  const isRemoteUpdateRef = useRef(false);
  const elementsMapRef = useRef(new Map());
  const debounceTimerRef = useRef(null);

  // Merge incoming elements and update scene
  const applyElementsToScene = useCallback(
    (newElements) => {
      if (!excalidrawAPI || !Array.isArray(newElements)) return;

      let hasChanges = false;
      const currentMap = elementsMapRef.current;

      newElements.forEach((el) => {
        if (!el || !el.id) return;
        const existing = currentMap.get(el.id);
        if (!existing || (el.version !== undefined && el.version >= (existing.version || 0))) {
          currentMap.set(el.id, el);
          hasChanges = true;
        }
      });

      if (hasChanges) {
        isRemoteUpdateRef.current = true;
        const mergedList = Array.from(currentMap.values());
        excalidrawAPI.updateScene({ elements: mergedList });

        // Reset remote update flag after render cycle
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 50);
      }
    },
    [excalidrawAPI]
  );

  // Listen to Socket.IO events
  useEffect(() => {
    if (!socket || !lectureId) return;

    setSyncStatus('synced');

    const handleRoomState = (data) => {
      if (data?.elements && Array.isArray(data.elements)) {
        console.log(`🎨 Hydrating whiteboard with ${data.elements.length} elements`);
        applyElementsToScene(data.elements);
      }
      setSyncStatus('synced');
    };

    const handleWhiteboardUpdate = (data) => {
      if (data?.elements && Array.isArray(data.elements)) {
        setSyncStatus('updating');
        applyElementsToScene(data.elements);
        setTimeout(() => setSyncStatus('synced'), 300);
      }
    };

    const handleWhiteboardClear = () => {
      console.log('🎨 Whiteboard cleared by peer/host');
      elementsMapRef.current.clear();
      if (excalidrawAPI) {
        isRemoteUpdateRef.current = true;
        excalidrawAPI.resetScene();
        setTimeout(() => {
          isRemoteUpdateRef.current = false;
        }, 50);
      }
      setSyncStatus('synced');
    };

    socket.on('room-state', handleRoomState);
    socket.on('whiteboard:update', handleWhiteboardUpdate);
    socket.on('whiteboard:clear', handleWhiteboardClear);

    return () => {
      socket.off('room-state', handleRoomState);
      socket.off('whiteboard:update', handleWhiteboardUpdate);
      socket.off('whiteboard:clear', handleWhiteboardClear);
    };
  }, [socket, lectureId, excalidrawAPI, applyElementsToScene]);

  // Handle local user drawing/editing in Excalidraw
  const handleChange = (elements, appState) => {
    // If update came from remote peer, ignore to avoid reflection loop
    if (isRemoteUpdateRef.current) return;

    // Detect which elements were actually modified or added
    const changedElements = [];
    const currentMap = elementsMapRef.current;

    elements.forEach((el) => {
      if (!el || !el.id) return;
      const prev = currentMap.get(el.id);
      if (!prev || el.version !== prev.version || el.versionNonce !== prev.versionNonce) {
        changedElements.push(el);
        currentMap.set(el.id, el);
      }
    });

    if (changedElements.length === 0) return;

    // Debounce network emit for smooth 60fps drawing without flooding websocket
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (socket && socket.connected) {
        setSyncStatus('updating');
        socket.emit('whiteboard:update', {
          lectureId,
          elements: changedElements,
        });
        setTimeout(() => setSyncStatus('synced'), 200);
      }
    }, 80);
  };

  const handleClearWhiteboard = () => {
    if (!window.confirm('Are you sure you want to clear the entire whiteboard?')) {
      return;
    }

    elementsMapRef.current.clear();
    if (excalidrawAPI) {
      isRemoteUpdateRef.current = true;
      excalidrawAPI.resetScene();
      setTimeout(() => {
        isRemoteUpdateRef.current = false;
      }, 50);
    }

    if (socket && socket.connected) {
      socket.emit('whiteboard:clear', { lectureId });
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div
      ref={containerRef}
      className={`flex flex-col bg-slate-950 rounded-2xl overflow-hidden border border-purple-900/40 shadow-2xl transition-all duration-300 relative ${
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none w-screen h-screen'
          : 'w-full h-full min-h-[420px]'
      }`}
    >
      {/* Whiteboard Top Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-900/90 border-b border-purple-900/40 z-10 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 animate-pulse" />
            <h3 className="text-sm font-semibold text-white tracking-wide">
              Collaborative Whiteboard
            </h3>
          </div>

          {/* Real-time Sync Indicator */}
          <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs bg-slate-800/80 border border-purple-700/30">
            {syncStatus === 'synced' && (
              <>
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span className="text-emerald-300 text-[11px]">Synced</span>
              </>
            )}
            {syncStatus === 'updating' && (
              <>
                <RefreshCw className="w-3 h-3 text-blue-400 animate-spin" />
                <span className="text-blue-300 text-[11px]">Syncing</span>
              </>
            )}
            {syncStatus === 'connecting' && (
              <>
                <Radio className="w-3 h-3 text-yellow-400 animate-pulse" />
                <span className="text-yellow-300 text-[11px]">Connecting</span>
              </>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {(isPresenter || isHost) && (
            <button
              onClick={handleClearWhiteboard}
              className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 border border-red-800/40 transition hover:scale-105 active:scale-95"
              title="Clear all drawings"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Clear Board</span>
            </button>
          )}

          <button
            onClick={toggleFullscreen}
            className="p-1.5 text-purple-200 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg border border-purple-700/30 transition hover:scale-105"
            title={isFullscreen ? 'Exit Fullscreen' : 'Expand Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Excalidraw Canvas Area */}
      <div className="relative flex-1 w-full h-[calc(100%-44px)] bg-neutral-900">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          onChange={handleChange}
          theme="dark"
          viewModeEnabled={!isPresenter && !isHost}
          UIOptions={{
            canvasActions: {
              loadScene: false,
              saveToActiveFile: false,
              export: { saveFileToDisk: true },
            },
          }}
        />
      </div>
    </div>
  );
};

export default CollaborativeWhiteboard;

