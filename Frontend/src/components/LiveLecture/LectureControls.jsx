import { useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  MonitorUp,
  MonitorOff,
  Users,
  MessageSquare,
  PenTool,
  FileText,
  Code2,
  PhoneOff,
  LogOut,
  Sparkles,
} from 'lucide-react';

const LectureControls = ({
  isHost,
  isPresenter = false,
  onLeave,
  onEndLecture,
  activeTab = 'whiteboard',
  onChangeActiveTab,
  showParticipants,
  setShowParticipants,
  showChat,
  setShowChat,
  unreadCount = 0,
  participantCount = 0,
  isMicOn = false,
  onToggleMic,
  isCamOn = false,
  onToggleCam,
  isScreenSharing = false,
  onToggleScreenShare,
}) => {
  const [internalMic, setInternalMic] = useState(false);
  const [internalCam, setInternalCam] = useState(false);
  const [internalScreen, setInternalScreen] = useState(false);
  const [permissionError, setPermissionError] = useState(null);

  const activeMic = onToggleMic ? isMicOn : internalMic;
  const activeCam = onToggleCam ? isCamOn : internalCam;
  const activeScreen = onToggleScreenShare ? isScreenSharing : internalScreen;

  const handleMicToggle = async () => {
    try {
      setPermissionError(null);
      if (onToggleMic) {
        onToggleMic();
      } else {
        setInternalMic(!internalMic);
      }
    } catch (err) {
      console.error('Microphone toggle failed:', err);
      setPermissionError('Microphone permission denied or device unavailable');
      setTimeout(() => setPermissionError(null), 4000);
    }
  };

  const handleCamToggle = async () => {
    try {
      setPermissionError(null);
      if (onToggleCam) {
        onToggleCam();
      } else {
        setInternalCam(!internalCam);
      }
    } catch (err) {
      console.error('Camera toggle failed:', err);
      setPermissionError('Camera permission denied or device unavailable');
      setTimeout(() => setPermissionError(null), 4000);
    }
  };

  const handleScreenToggle = async () => {
    try {
      setPermissionError(null);
      if (!isPresenter && !isHost) {
        setPermissionError('Only the active presenter can share their screen');
        setTimeout(() => setPermissionError(null), 3000);
        return;
      }

      if (onToggleScreenShare) {
        onToggleScreenShare();
      } else {
        setInternalScreen(!internalScreen);
      }
    } catch (err) {
      console.error('Screen share toggle failed:', err);
      setPermissionError('Screen share canceled or unavailable');
      setTimeout(() => setPermissionError(null), 4000);
    }
  };

  const handleTabChange = (tab) => {
    if (!isPresenter && !isHost) {
      setPermissionError('Only the active presenter can switch presentation mode for the classroom');
      setTimeout(() => setPermissionError(null), 3000);
      return;
    }
    if (onChangeActiveTab) {
      onChangeActiveTab(tab);
    }
  };

  return (
    <>
      {/* Toast Notice */}
      {permissionError && (
        <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-purple-950/95 border border-purple-500/80 text-white px-4 py-2 rounded-xl shadow-2xl text-xs sm:text-sm backdrop-blur-md">
            ⚠️ {permissionError}
          </div>
        </div>
      )}

      {/* Main Bottom Floating Bar */}
      <div className="fixed bottom-4 left-1/2 transform -translate-x-1/2 z-40 max-w-full px-2">
        <div className="flex items-center gap-1.5 sm:gap-2.5 px-3 sm:px-5 py-2.5 bg-slate-900/90 backdrop-blur-xl border border-purple-500/30 rounded-2xl shadow-2xl">
          {/* Audio Toggle */}
          <button
            onClick={handleMicToggle}
            className={`p-2.5 rounded-xl transition duration-200 flex items-center justify-center ${
              activeMic
                ? 'bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/50'
                : 'bg-red-600/80 hover:bg-red-700 text-white shadow-lg shadow-red-600/30'
            }`}
            title={activeMic ? 'Mute Microphone' : 'Unmute Microphone'}
          >
            {activeMic ? <Mic className="w-4 h-4 sm:w-5 sm:h-5" /> : <MicOff className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Video Toggle */}
          <button
            onClick={handleCamToggle}
            className={`p-2.5 rounded-xl transition duration-200 flex items-center justify-center ${
              activeCam
                ? 'bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 border border-purple-500/50'
                : 'bg-red-600/80 hover:bg-red-700 text-white shadow-lg shadow-red-600/30'
            }`}
            title={activeCam ? 'Turn Off Camera' : 'Turn On Camera'}
          >
            {activeCam ? <Video className="w-4 h-4 sm:w-5 sm:h-5" /> : <VideoOff className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          {/* Screen Share (Presenter / Host) */}
          <button
            onClick={handleScreenToggle}
            className={`p-2.5 rounded-xl transition duration-200 flex items-center justify-center ${
              activeScreen
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30'
                : 'bg-slate-800/80 hover:bg-slate-700 text-purple-200 border border-purple-700/30'
            }`}
            title={activeScreen ? 'Stop Screen Share' : 'Share Screen'}
          >
            {activeScreen ? (
              <MonitorOff className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <MonitorUp className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </button>

          <div className="h-6 w-px bg-purple-800/50 mx-1 hidden sm:block" />

          {/* Classroom Mode Selectors (Presenter & Room Synchronized) */}
          <div className="flex items-center bg-slate-950/70 p-1 rounded-xl border border-purple-900/40 gap-1">
            {/* Whiteboard */}
            <button
              onClick={() => handleTabChange('whiteboard')}
              className={`p-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                activeTab === 'whiteboard'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'text-purple-300/70 hover:text-white'
              }`}
              title="Switch Classroom to Whiteboard"
            >
              <PenTool className="w-4 h-4" />
              <span className="hidden md:inline">Board</span>
            </button>

            {/* PDF Presentation */}
            <button
              onClick={() => handleTabChange('pdf')}
              className={`p-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                activeTab === 'pdf'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'text-purple-300/70 hover:text-white'
              }`}
              title="Switch Classroom to PDF Presentation"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden md:inline">PDF</span>
            </button>

            {/* Live IDE */}
            <button
              onClick={() => handleTabChange('ide')}
              className={`p-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                activeTab === 'ide'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'text-purple-300/70 hover:text-white'
              }`}
              title="Switch Classroom to Live Collaborative IDE"
            >
              <Code2 className="w-4 h-4" />
              <span className="hidden md:inline">IDE</span>
            </button>

            {/* Video-Only Mode */}
            <button
              onClick={() => handleTabChange('video')}
              className={`p-2 rounded-lg text-xs font-medium transition flex items-center gap-1 ${
                activeTab === 'video'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                  : 'text-purple-300/70 hover:text-white'
              }`}
              title="Switch to Full Video Mode"
            >
              <Video className="w-4 h-4" />
              <span className="hidden md:inline">Video</span>
            </button>
          </div>

          <div className="h-6 w-px bg-purple-800/50 mx-1 hidden sm:block" />

          {/* Chat Toggle with Unread Badge */}
          <button
            onClick={() => setShowChat(!showChat)}
            className={`p-2.5 rounded-xl transition duration-200 flex items-center justify-center relative ${
              showChat
                ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30'
                : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border border-purple-700/30'
            }`}
            title="Toggle Classroom Chat"
          >
            <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
            {!showChat && unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full animate-pulse shadow-md">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          {/* Participants Toggle */}
          <button
            onClick={() => setShowParticipants(!showParticipants)}
            className={`p-2.5 rounded-xl transition duration-200 flex items-center justify-center relative ${
              showParticipants
                ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/30'
                : 'bg-slate-800/80 hover:bg-slate-700 text-purple-300 border border-purple-700/30'
            }`}
            title="Toggle Participants Panel"
          >
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
            {participantCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-purple-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {participantCount}
              </span>
            )}
          </button>

          <div className="h-6 w-px bg-purple-800/50 mx-1" />

          {/* Leave Button */}
          <button
            onClick={onLeave}
            className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-red-400 border border-red-500/40 text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition"
            title="Leave this classroom"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Leave</span>
          </button>

          {/* Host: End Lecture for Everyone */}
          {isHost && (
            <button
              onClick={onEndLecture}
              className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 shadow-lg shadow-red-600/30 transition"
              title="End lecture for all attendees"
            >
              <PhoneOff className="w-4 h-4" />
              <span className="hidden sm:inline">End Lecture</span>
            </button>
          )}
        </div>
      </div>
    </>
  );
};

export default LectureControls;
