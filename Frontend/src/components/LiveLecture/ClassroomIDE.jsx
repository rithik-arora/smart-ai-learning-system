import { useState, useEffect, useRef } from 'react';
import Editor from '@monaco-editor/react';
import axiosClient from '../../Utils/axiosClient';
import {
  Play,
  RotateCcw,
  Terminal,
  Code2,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  FileCode,
  Sliders,
} from 'lucide-react';

const LANGUAGE_CONFIG = {
  javascript: {
    id: 63,
    name: 'JavaScript',
    monacoLang: 'javascript',
    template: `// Interactive Classroom Live IDE\nfunction solve() {\n  console.log("Hello from live code session!");\n}\n\nsolve();\n`,
  },
  python: {
    id: 71,
    name: 'Python 3',
    monacoLang: 'python',
    template: `# Interactive Classroom Live IDE\ndef solve():\n    print("Hello from live code session!")\n\nsolve()\n`,
  },
  cpp: {
    id: 54,
    name: 'C++ (GCC 9.2.0)',
    monacoLang: 'cpp',
    template: `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello from live code session!" << endl;\n    return 0;\n}\n`,
  },
  java: {
    id: 62,
    name: 'Java (OpenJDK 13)',
    monacoLang: 'java',
    template: `public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from live code session!");\n    }\n}\n`,
  },
};

const ClassroomIDE = ({
  lectureId,
  socket,
  isPresenter = false,
  initialState = null,
}) => {
  const [language, setLanguage] = useState(initialState?.language || 'javascript');
  const [code, setCode] = useState(
    initialState?.code || LANGUAGE_CONFIG.javascript.template
  );
  const [stdin, setStdin] = useState(initialState?.stdin || '');
  const [showStdin, setShowStdin] = useState(false);
  const [output, setOutput] = useState(initialState?.output || '');
  const [isRunning, setIsRunning] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [execTime, setExecTime] = useState(null);

  const debounceTimerRef = useRef(null);
  const isRemoteChangeRef = useRef(false);

  // Sync initial state if provided
  useEffect(() => {
    if (initialState) {
      if (initialState.language && LANGUAGE_CONFIG[initialState.language]) {
        setLanguage(initialState.language);
      }
      if (initialState.code !== undefined) {
        setCode(initialState.code);
      }
      if (initialState.stdin !== undefined) {
        setStdin(initialState.stdin);
      }
      if (initialState.output !== undefined) {
        setOutput(initialState.output);
      }
    }
  }, [initialState]);

  // Listen to Socket.IO events for live code syncing and execution outputs
  useEffect(() => {
    if (!socket) return;

    const handleIdeCode = (data) => {
      isRemoteChangeRef.current = true;
      if (data?.code !== undefined) setCode(data.code);
      if (data?.language && LANGUAGE_CONFIG[data.language]) setLanguage(data.language);
      if (data?.stdin !== undefined) setStdin(data.stdin);
      setTimeout(() => {
        isRemoteChangeRef.current = false;
      }, 50);
    };

    const handleIdeRunning = (data) => {
      setIsRunning(!!data?.isRunning);
    };

    const handleIdeOutput = (data) => {
      setIsRunning(false);
      setOutput(data?.output || '');
      if (data?.result?.stderr) {
        setHasError(true);
      } else {
        setHasError(false);
      }
      if (data?.result?.time) {
        setExecTime(data.result.time);
      }
    };

    socket.on('lecture:ide:code', handleIdeCode);
    socket.on('lecture:ide:running', handleIdeRunning);
    socket.on('lecture:ide:output', handleIdeOutput);

    return () => {
      socket.off('lecture:ide:code', handleIdeCode);
      socket.off('lecture:ide:running', handleIdeRunning);
      socket.off('lecture:ide:output', handleIdeOutput);
    };
  }, [socket]);

  // Editor change handler (presenter only)
  const handleEditorChange = (newCode) => {
    if (isRemoteChangeRef.current) return;
    setCode(newCode || '');

    if (!isPresenter) return;

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const langConfig = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.javascript;
      if (socket && socket.connected) {
        socket.emit('lecture:ide:code', {
          lectureId,
          code: newCode,
          language,
          languageId: langConfig.id,
          stdin,
        });
      }
      axiosClient
        .post(`/api/lectures/${lectureId}/ide/state`, {
          code: newCode,
          language,
          languageId: langConfig.id,
          stdin,
        })
        .catch(() => {});
    }, 120);
  };

  // Language selection handler
  const handleLanguageChange = (newLang) => {
    if (!isPresenter) return;
    const config = LANGUAGE_CONFIG[newLang];
    if (!config) return;

    setLanguage(newLang);
    setCode(config.template);

    if (socket && socket.connected) {
      socket.emit('lecture:ide:code', {
        lectureId,
        code: config.template,
        language: newLang,
        languageId: config.id,
        stdin,
      });
    }

    axiosClient
      .post(`/api/lectures/${lectureId}/ide/state`, {
        code: config.template,
        language: newLang,
        languageId: config.id,
        stdin,
      })
      .catch(() => {});
  };

  // Run Code execution
  const handleRunCode = async () => {
    const langConfig = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.javascript;
    setIsRunning(true);
    setOutput('Executing code in sandbox...');
    setHasError(false);

    if (socket && socket.connected) {
      socket.emit('lecture:ide:run', {
        lectureId,
        language_id: langConfig.id,
        source_code: code,
        stdin,
        language,
      });
    }

    try {
      const res = await axiosClient.post(`/api/lectures/${lectureId}/ide/run`, {
        language_id: langConfig.id,
        source_code: code,
        stdin,
        language,
      });

      if (res.data?.success) {
        setOutput(res.data.output);
        setHasError(!!res.data.result?.stderr);
        setExecTime(res.data.result?.time || '0.05s');
      }
    } catch (err) {
      console.error('Run code error:', err);
      const errMsg = err.response?.data?.message || err.message || 'Execution error';
      setOutput(`Error: ${errMsg}`);
      setHasError(true);
    } finally {
      setIsRunning(false);
    }
  };

  // Reset code to default starter template
  const handleResetCode = () => {
    if (!isPresenter) return;
    if (!window.confirm('Reset code to default template?')) return;

    const config = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.javascript;
    setCode(config.template);
    setOutput('');

    if (socket && socket.connected) {
      socket.emit('lecture:ide:code', {
        lectureId,
        code: config.template,
        language,
        languageId: config.id,
        stdin,
      });
    }

    axiosClient
      .post(`/api/lectures/${lectureId}/ide/state`, {
        code: config.template,
        language,
        languageId: config.id,
        stdin,
      })
      .catch(() => {});
  };

  const currentConfig = LANGUAGE_CONFIG[language] || LANGUAGE_CONFIG.javascript;

  return (
    <div className="w-full h-full min-h-[440px] bg-slate-950 rounded-2xl border border-purple-900/40 flex flex-col shadow-2xl overflow-hidden relative">
      {/* Top Toolbar */}
      <div className="h-12 px-4 bg-slate-900/90 border-b border-purple-900/40 flex items-center justify-between z-10 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-purple-400" />
            <h3 className="text-xs sm:text-sm font-semibold text-white tracking-wide">
              Live Collaborative IDE
            </h3>
          </div>

          {/* Language Selector */}
          <select
            value={language}
            onChange={(e) => handleLanguageChange(e.target.value)}
            disabled={!isPresenter}
            className="bg-slate-800 text-purple-200 border border-purple-700/40 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-purple-500 disabled:opacity-60 cursor-pointer"
          >
            {Object.entries(LANGUAGE_CONFIG).map(([key, config]) => (
              <option key={key} value={key} className="bg-slate-900 text-white">
                {config.name}
              </option>
            ))}
          </select>

          <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-900/40 text-purple-300 border border-purple-700/30 hidden sm:inline">
            {isPresenter ? 'Presenter Editing' : 'Viewer (Synced with Presenter)'}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Custom Input Toggle */}
          <button
            onClick={() => setShowStdin(!showStdin)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
              showStdin
                ? 'bg-purple-600/30 text-purple-200 border-purple-500'
                : 'bg-slate-800/80 text-purple-300 border-purple-700/30 hover:bg-slate-700'
            }`}
            title="Toggle Custom Input (stdin)"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Input</span>
          </button>

          {isPresenter && (
            <button
              onClick={handleResetCode}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 border border-purple-700/30 transition hover:scale-105"
              title="Reset Code Template"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Run Code Button */}
          <button
            onClick={handleRunCode}
            disabled={isRunning || !isPresenter}
            className="flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold transition shadow-md shadow-emerald-600/20 active:scale-95 disabled:opacity-50"
            title={isPresenter ? 'Run Code' : 'Only presenter can trigger global execution'}
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Run</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Code Editor & Console Split */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Editor Area */}
        <div className="flex-1 h-full min-h-[220px] relative">
          <Editor
            height="100%"
            language={currentConfig.monacoLang}
            value={code}
            onChange={handleEditorChange}
            theme="vs-dark"
            options={{
              readOnly: !isPresenter,
              fontSize: 13,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              automaticLayout: true,
              tabSize: 2,
              lineNumbers: 'on',
              padding: { top: 8 },
            }}
          />
        </div>

        {/* Right / Bottom Output & Console Area */}
        <div className="w-full md:w-80 lg:w-96 border-t md:border-t-0 md:border-l border-purple-900/40 bg-slate-900/95 flex flex-col z-10">
          {/* Stdin Area (if toggled) */}
          {showStdin && (
            <div className="p-3 border-b border-purple-900/40 bg-slate-950/60 flex flex-col">
              <span className="text-[11px] font-semibold text-purple-300 mb-1">
                Custom Input (stdin):
              </span>
              <textarea
                value={stdin}
                onChange={(e) => setStdin(e.target.value)}
                disabled={!isPresenter}
                placeholder="Enter input for the program..."
                rows={3}
                className="w-full bg-slate-900 border border-purple-800/40 rounded-lg p-2 text-xs font-mono text-white placeholder-purple-400/40 focus:outline-none focus:border-purple-500 resize-none disabled:opacity-60"
              />
            </div>
          )}

          {/* Console Output Header */}
          <div className="h-9 px-3 bg-slate-950/80 border-b border-purple-900/40 flex items-center justify-between text-xs font-medium">
            <div className="flex items-center gap-1.5 text-purple-300">
              <Terminal className="w-3.5 h-3.5" />
              <span>Execution Output</span>
            </div>
            {execTime && (
              <span className="text-[10px] text-purple-400/60 font-mono">
                {execTime}
              </span>
            )}
          </div>

          {/* Output Display */}
          <div className="flex-1 p-3 overflow-auto font-mono text-xs text-slate-200 select-text bg-[#0e0918] scrollbar-thin scrollbar-thumb-purple-900 whitespace-pre-wrap">
            {output ? (
              <div className={hasError ? 'text-red-400' : 'text-emerald-300'}>
                {output}
              </div>
            ) : (
              <div className="text-purple-400/40 italic">
                Output will appear here after running code...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClassroomIDE;

