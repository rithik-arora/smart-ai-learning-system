import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import axiosClient from '../Utils/axiosClient';
import WebRTCVideoLayout from '../components/LiveLecture/WebRTCVideoLayout';
import CollaborativeWhiteboard from '../components/LiveLecture/CollaborativeWhiteboard';
import ClassroomPDFViewer from '../components/LiveLecture/ClassroomPDFViewer';
import ClassroomIDE from '../components/LiveLecture/ClassroomIDE';
import LectureControls from '../components/LiveLecture/LectureControls';
import ParticipantsPanel from '../components/LiveLecture/ParticipantsPanel';
import LectureChat from '../components/LiveLecture/LectureChat';
import {
  Video,
  PenTool,
  FileText,
  Code2,
  Crown,
  Clock,
  ArrowLeft,
  AlertTriangle,
  Sparkles,
  Columns,
  Maximize2,
  Minimize2,
  Monitor,
} from 'lucide-react';

const LiveLectureRoom = () => {
  const { id: lectureId } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [roomData, setRoomData] = useState(null); // { token, serverUrl, isHost, lecture }
  const [socket, setSocket] = useState(null);

  // Presenter & Classroom Content Modes
  // activeTab: 'whiteboard' | 'pdf' | 'ide' | 'video' | 'screen'
  const [activeTab, setActiveTab] = useState('whiteboard');
  const [presenter, setPresenter] = useState(null);
  const [sharedPdf, setSharedPdf] = useState(null);
  const [ideState, setIdeState] = useState(null);

  // Layout View: 'split' (video strip + main board) vs 'full' (presentation only)
  const [layoutMode, setLayoutMode] = useState('split');
  const [showParticipants, setShowParticipants] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [participantCount, setParticipantCount] = useState(1);
  const [participantsList, setParticipantsList] = useState([]);
  const [lectureEndedMessage, setLectureEndedMessage] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Local media control states (synced across controls and layout)
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // Classroom Session Timer
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  // Fetch lecture metadata & join permissions
  useEffect(() => {
    const fetchJoinDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await axiosClient.get(`/api/lectures/${lectureId}/token`);
        if (res.data?.success) {
          setRoomData(res.data);
          if (res.data.lecture) {
            if (res.data.lecture.activeTab) setActiveTab(res.data.lecture.activeTab);
            if (res.data.lecture.presenter) setPresenter(res.data.lecture.presenter);
            if (res.data.lecture.sharedPdf) setSharedPdf(res.data.lecture.sharedPdf);
            if (res.data.lecture.ideState) setIdeState(res.data.lecture.ideState);
          }
        } else {
          setError(res.data?.message || 'Failed to obtain access token');
        }
      } catch (err) {
        console.error('Failed to get join token:', err);
        setError(
          err.response?.data?.message ||
            'Unable to connect to live classroom. Please ensure you are authorized.'
        );
      } finally {
        setLoading(false);
      }
    };

    if (lectureId) {
      fetchJoinDetails();
    }
  }, [lectureId]);

  // Compute if the current logged-in user is the active presenter
  const myId = String(user?._id || user?.id || '');
  const presenterId = String(presenter?._id || presenter?.id || roomData?.lecture?.instructor?._id || '');
  const isPresenter = !!(myId && presenterId && myId === presenterId);
  const isHost = !!(roomData?.isHost || (myId && roomData?.lecture?.instructor?._id && myId === String(roomData.lecture.instructor._id)));

  // Initialize Socket.IO connection
  useEffect(() => {
    if (!lectureId || !roomData) return;

    const socketUrl = 'http://localhost:5005';
    const s = io(socketUrl, {
      withCredentials: true,
      auth: {
        userId: user?._id || user?.id,
        userName: user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Participant',
        token: roomData.token,
      },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });

    s.on('connect', () => {
      console.log('⚡ Connected to classroom socket server');
      s.emit('join-room', { lectureId });
    });

    s.on('room-state', (data) => {
      if (data?.participantCount) {
        setParticipantCount(data.participantCount);
      }
      if (data?.participants && Array.isArray(data.participants)) {
        setParticipantsList(data.participants);
      }
      if (data?.presenter) {
        setPresenter(data.presenter);
      }
      if (data?.activeTab) {
        setActiveTab(data.activeTab);
      }
      if (data?.sharedPdf) {
        setSharedPdf(data.sharedPdf);
      }
      if (data?.ideState) {
        setIdeState(data.ideState);
      }
    });

    s.on('participant-joined', (data) => {
      if (data?.participantCount) {
        setParticipantCount(data.participantCount);
      }
      if (data?.user) {
        setParticipantsList((prev) => [
          ...prev.filter((p) => (p._id || p.id) !== (data.user._id || data.user.id)),
          data.user,
        ]);
      }
    });

    s.on('participant-left', (data) => {
      if (data?.participantCount) {
        setParticipantCount(data.participantCount);
      }
      if (data?.user) {
        setParticipantsList((prev) =>
          prev.filter((p) => (p._id || p.id) !== (data.user._id || data.user.id))
        );
      }
    });

    // Presenter Changed Event
    s.on('lecture:presenter:changed', (data) => {
      if (data?.presenter) {
        setPresenter(data.presenter);
        const presName =
          data.presenter.firstName
            ? `${data.presenter.firstName} ${data.presenter.lastName || ''}`.trim()
            : data.presenter.emailId || 'Instructor';
        showToast(`✨ ${presName} is now the active presenter`);
      }
    });

    // Tab / Mode Changed Event
    s.on('lecture:tab:changed', (data) => {
      if (data?.activeTab) {
        setActiveTab(data.activeTab);
      }
    });

    // PDF Events
    s.on('lecture:pdf:shared', (data) => {
      if (data?.sharedPdf) {
        setSharedPdf(data.sharedPdf);
        setActiveTab('pdf');
        showToast('📄 Presenter opened a PDF presentation');
      }
    });

    s.on('lecture:pdf:stop', () => {
      setSharedPdf(null);
      setActiveTab('whiteboard');
      showToast('Presenter stopped PDF presentation');
    });

    // Chat incoming message counter
    s.on('chat:message', () => {
      setShowChat((currentShowChat) => {
        if (!currentShowChat) {
          setUnreadChatCount((prev) => prev + 1);
        }
        return currentShowChat;
      });
    });

    s.on('lecture:ended', (data) => {
      setLectureEndedMessage(
        data?.message || 'The instructor has ended this live classroom session.'
      );
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [lectureId, roomData, user]);

  // Handle presenter switching classroom tab
  const handleTabChange = async (newTab) => {
    setActiveTab(newTab);

    if (socket && socket.connected) {
      socket.emit('lecture:tab:change', {
        lectureId,
        tab: newTab,
      });
    }

    try {
      await axiosClient.post(`/api/lectures/${lectureId}/tab`, { tab: newTab });
    } catch (err) {
      console.error('Failed to change tab in DB:', err);
    }
  };

  const handleUserLeave = () => {
    if (socket) {
      socket.disconnect();
    }
    navigate('/lectures');
  };

  const handleEndLecture = async () => {
    if (!window.confirm('Are you sure you want to end this lecture for all attendees?')) {
      return;
    }

    try {
      if (socket) {
        socket.emit('lecture:end', { lectureId });
      }
      await axiosClient.post(`/api/lectures/${lectureId}/end`);
      navigate('/lectures');
    } catch (err) {
      console.error('Failed to end lecture:', err);
      alert('Failed to end lecture');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white">
        <span className="loading loading-spinner loading-lg text-purple-400 mb-4" />
        <p className="text-sm text-purple-300 animate-pulse">
          Joining live classroom & preparing media streams...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-white text-center">
        <div className="w-16 h-16 rounded-full bg-red-950/60 border border-red-500/50 flex items-center justify-center mb-4">
          <AlertTriangle className="w-8 h-8 text-red-400" />
        </div>
        <h2 className="text-xl font-bold mb-2">Unable to Join Classroom</h2>
        <p className="text-purple-300/70 text-sm max-w-md mb-6">{error}</p>
        <button
          onClick={() => navigate('/lectures')}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold transition"
        >
          <ArrowLeft className="w-4 h-4" /> Return to Lectures
        </button>
      </div>
    );
  }

  const { lecture } = roomData;
  const presenterName =
    presenter?.firstName
      ? `${presenter.firstName} ${presenter.lastName || ''}`.trim()
      : presenter?.emailId || 'Instructor';

  return (
    <div className="h-screen w-screen bg-[#07040d] text-white flex flex-col overflow-hidden select-none">
      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 transform -translate-x-1/2 z-50 animate-fade-in">
          <div className="bg-purple-900/95 border border-purple-400/80 text-white px-4 py-2 rounded-2xl shadow-2xl text-xs sm:text-sm font-medium backdrop-blur-md flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-300" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Lecture Ended Modal Alert */}
      {lectureEndedMessage && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-purple-500/40 rounded-3xl p-6 sm:p-8 max-w-md w-full text-center shadow-2xl">
            <div className="w-16 h-16 rounded-full bg-purple-900/60 flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-8 h-8 text-purple-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Classroom Session Ended</h3>
            <p className="text-purple-300/80 text-sm mb-6">{lectureEndedMessage}</p>
            <button
              onClick={() => navigate('/lectures')}
              className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition"
            >
              Back to Lecture List
            </button>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="h-14 px-4 bg-slate-950/90 border-b border-purple-900/30 flex items-center justify-between z-30 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate('/lectures')}
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-purple-300 hover:text-white transition"
            title="Back to Lecture List"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-white truncate max-w-[160px] sm:max-w-xs md:max-w-md">
              {lecture?.title || 'Interactive Live Classroom'}
            </h1>
            <div className="flex items-center gap-2 text-[10px] text-purple-400/70">
              {lecture?.instructor && (
                <span className="flex items-center gap-1">
                  <Crown className="w-3 h-3 text-yellow-400" />
                  Host: {lecture.instructor.firstName} {lecture.instructor.lastName}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Live Indicator, Timer & Presenter Banner */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-950/60 border border-red-500/40 text-red-400 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
            <span>LIVE</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-xs text-purple-300 font-mono bg-slate-900/80 px-2.5 py-1 rounded-lg border border-purple-900/40">
            <Clock className="w-3.5 h-3.5 text-purple-400" />
            <span>{formatTimer(secondsElapsed)}</span>
          </div>

          {/* Presenter Status Badge */}
          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${
              isPresenter
                ? 'bg-purple-600/30 border-purple-400/60 text-purple-200 animate-pulse'
                : 'bg-slate-900/90 border-purple-900/40 text-purple-300/80'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span className="truncate max-w-[140px]">
              {isPresenter ? 'You are Presenting' : `Presenter: ${presenterName}`}
            </span>
          </div>
        </div>

        {/* Right: Layout Switcher (Split Video Strip vs Full Presentation) */}
        <div className="flex items-center gap-2">
          {activeTab !== 'video' && (
            <div className="hidden sm:flex items-center bg-slate-900/80 border border-purple-900/40 rounded-xl p-0.5">
              <button
                onClick={() => setLayoutMode('split')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                  layoutMode === 'split'
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-300/70 hover:text-white'
                }`}
                title="Split Screen: Side Video Strip + Presentation"
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Split</span>
              </button>

              <button
                onClick={() => setLayoutMode('full')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                  layoutMode === 'full'
                    ? 'bg-purple-600 text-white'
                    : 'text-purple-300/70 hover:text-white'
                }`}
                title="Maximized Presentation View"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Focus</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Classroom Workspace */}
      <div className="flex-1 relative flex overflow-hidden">
        {/* Workspace Canvas Area */}
        <div className="flex-1 flex flex-col md:flex-row gap-3 p-3 pb-24 overflow-hidden relative">
          {/* Main Presentation / Content Area */}
          <div
            className={`transition-all duration-300 h-full flex flex-col ${
              activeTab === 'video'
                ? 'w-full'
                : layoutMode === 'split'
                ? 'w-full md:w-8/12 lg:w-9/12 order-2 md:order-1'
                : 'w-full'
            }`}
          >
            {/* Whiteboard Mode */}
            {activeTab === 'whiteboard' && (
              <CollaborativeWhiteboard
                lectureId={lectureId}
                socket={socket}
                isHost={isHost}
                isPresenter={isPresenter}
              />
            )}

            {/* PDF Presentation Mode */}
            {activeTab === 'pdf' && (
              <ClassroomPDFViewer
                lectureId={lectureId}
                socket={socket}
                isPresenter={isPresenter}
                initialPdf={sharedPdf}
                onStopSharing={() => handleTabChange('whiteboard')}
              />
            )}

            {/* Live Collaborative IDE Mode */}
            {activeTab === 'ide' && (
              <ClassroomIDE
                lectureId={lectureId}
                socket={socket}
                isPresenter={isPresenter}
                initialState={ideState}
              />
            )}

            {/* Screen Share Mode */}
            {activeTab === 'screen' && (
              <div className="w-full h-full min-h-[440px] bg-slate-950 rounded-2xl border border-purple-900/40 p-6 flex flex-col items-center justify-center text-center shadow-2xl relative">
                <div className="w-16 h-16 rounded-2xl bg-blue-900/40 border border-blue-700/40 flex items-center justify-center mb-4 text-blue-400">
                  <Monitor className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">Live Screen Presentation</h3>
                <p className="text-sm text-purple-300/70 max-w-md">
                  {isPresenter
                    ? 'You are currently broadcasting your screen to all classroom participants.'
                    : `Viewing ${presenterName}'s shared screen.`}
                </p>
              </div>
            )}

            {/* Full Video Mode */}
            {activeTab === 'video' && (
              <WebRTCVideoLayout
                lectureId={lectureId}
                socket={socket}
                currentUser={user}
                hostId={lecture?.instructor?._id}
                compact={false}
                isMicOn={isMicOn}
                isCamOn={isCamOn}
                isScreenSharing={isScreenSharing}
              />
            )}
          </div>

          {/* Side Video Strip (When in Split Presentation Mode) */}
          {activeTab !== 'video' && layoutMode === 'split' && (
            <div className="w-full md:w-4/12 lg:w-3/12 h-full order-1 md:order-2">
              <WebRTCVideoLayout
                lectureId={lectureId}
                socket={socket}
                currentUser={user}
                hostId={lecture?.instructor?._id}
                compact={true}
                isMicOn={isMicOn}
                isCamOn={isCamOn}
                isScreenSharing={isScreenSharing}
              />
            </div>
          )}
        </div>

        {/* Side Drawer: Classroom Chat */}
        {showChat && (
          <LectureChat
            lectureId={lectureId}
            socket={socket}
            currentUser={user}
            onClose={() => {
              setShowChat(false);
              setUnreadChatCount(0);
            }}
          />
        )}

        {/* Side Drawer: Participants List */}
        {showParticipants && (
          <ParticipantsPanel
            lectureId={lectureId}
            socket={socket}
            hostId={lecture?.instructor?._id}
            presenterId={presenter?._id || lecture?.instructor?._id}
            currentUser={user}
            participants={participantsList}
            onClose={() => setShowParticipants(false)}
            onPresenterChanged={(newPres) => setPresenter(newPres)}
          />
        )}

        {/* Floating Call Controls Bar */}
        <LectureControls
          isHost={isHost}
          isPresenter={isPresenter}
          onLeave={handleUserLeave}
          onEndLecture={handleEndLecture}
          activeTab={activeTab}
          onChangeActiveTab={handleTabChange}
          showParticipants={showParticipants}
          setShowParticipants={setShowParticipants}
          showChat={showChat}
          setShowChat={(val) => {
            setShowChat(val);
            if (val) setUnreadChatCount(0);
          }}
          unreadCount={unreadChatCount}
          participantCount={participantCount}
          isMicOn={isMicOn}
          onToggleMic={() => setIsMicOn(!isMicOn)}
          isCamOn={isCamOn}
          onToggleCam={() => setIsCamOn(!isCamOn)}
          isScreenSharing={isScreenSharing}
          onToggleScreenShare={() => {
            setIsScreenSharing(!isScreenSharing);
            if (!isScreenSharing) {
              handleTabChange('screen');
            } else {
              handleTabChange('whiteboard');
            }
          }}
        />
      </div>
    </div>
  );
};

export default LiveLectureRoom;
