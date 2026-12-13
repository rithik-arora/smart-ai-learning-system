import { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  Pin,
  MonitorUp,
  User as UserIcon,
  Crown,
  AlertCircle,
} from 'lucide-react';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ],
};

const WebRTCVideoLayout = ({
  lectureId,
  socket,
  currentUser,
  hostId,
  compact = false,
  isMicOn,
  isCamOn,
  isScreenSharing,
}) => {
  const [pinnedId, setPinnedId] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remotePeers, setRemotePeers] = useState(new Map()); // socketId -> { socketId, user, stream, isMicOn, isCamOn, isScreenSharing }
  const [mediaError, setMediaError] = useState(null);

  const localVideoRef = useRef(null);
  const peerConnections = useRef(new Map()); // socketId -> RTCPeerConnection
  const localStreamRef = useRef(null);

  // Initialize local camera and microphone stream
  useEffect(() => {
    let isMounted = true;

    const startLocalMedia = async () => {
      try {
        setMediaError(null);
        let stream = null;

        try {
          // Attempt video + audio
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 } },
            audio: true,
          });
        } catch (deviceErr) {
          console.warn('Could not get video+audio, trying audio-only or video-only:', deviceErr);
          try {
            // Fallback to video only or audio only
            stream = await navigator.mediaDevices.getUserMedia({
              video: false,
              audio: true,
            });
          } catch (audioOnlyErr) {
            console.warn('No audio device found, trying video only:', audioOnlyErr);
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          }
        }

        if (!isMounted) {
          stream?.getTracks().forEach((t) => t.stop());
          return;
        }

        localStreamRef.current = stream;
        setLocalStream(stream);

        if (localVideoRef.current && stream) {
          localVideoRef.current.srcObject = stream;
        }

        // Apply initial mic and cam states
        stream.getAudioTracks().forEach((t) => (t.enabled = isMicOn));
        stream.getVideoTracks().forEach((t) => (t.enabled = isCamOn));
      } catch (err) {
        console.error('Failed to access camera/microphone:', err);
        if (isMounted) {
          setMediaError(
            err.name === 'NotAllowedError'
              ? 'Camera/microphone access denied. Enable permissions in your browser bar.'
              : 'No camera or microphone found. You can still attend and view the whiteboard.'
          );
        }
      }
    };

    startLocalMedia();

    return () => {
      isMounted = false;
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      // Close all peer connections
      peerConnections.current.forEach((pc) => pc.close());
      peerConnections.current.clear();
    };
  }, []);

  // Sync track enabled status when isMicOn or isCamOn prop changes
  useEffect(() => {
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => (t.enabled = isMicOn));
      localStreamRef.current.getVideoTracks().forEach((t) => (t.enabled = isCamOn));
    }
    if (socket && socket.connected) {
      socket.emit('peer:media-state', {
        lectureId,
        isMicOn,
        isCamOn,
        isScreenSharing,
      });
    }
  }, [isMicOn, isCamOn, isScreenSharing, socket, lectureId]);

  // WebRTC Peer Connection Helper
  const createPeerConnection = (peerSocketId, peerUser) => {
    if (peerConnections.current.has(peerSocketId)) {
      return peerConnections.current.get(peerSocketId);
    }

    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnections.current.set(peerSocketId, pc);

    // Add local tracks to peer connection
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    // ICE Candidate handler
    pc.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('webrtc:ice-candidate', {
          to: peerSocketId,
          candidate: event.candidate,
        });
      }
    };

    // Remote Track handler
    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteStream) {
        setRemotePeers((prev) => {
          const updated = new Map(prev);
          const existing = updated.get(peerSocketId) || {
            socketId: peerSocketId,
            user: peerUser,
            isMicOn: true,
            isCamOn: true,
          };
          updated.set(peerSocketId, {
            ...existing,
            stream: remoteStream,
            user: peerUser || existing.user,
          });
          return updated;
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        pc.close();
        peerConnections.current.delete(peerSocketId);
        setRemotePeers((prev) => {
          const updated = new Map(prev);
          updated.delete(peerSocketId);
          return updated;
        });
      }
    };

    return pc;
  };

  // Socket.IO WebRTC signaling listeners
  useEffect(() => {
    if (!socket) return;

    // When joining, connect to existing peers in room
    const handleRoomState = async (data) => {
      if (data?.peerParticipants && Array.isArray(data.peerParticipants)) {
        for (const peer of data.peerParticipants) {
          if (!peer.socketId) continue;
          try {
            const pc = createPeerConnection(peer.socketId, peer.user);
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('webrtc:offer', {
              to: peer.socketId,
              offer,
            });
          } catch (err) {
            console.error('Error creating WebRTC offer for peer:', peer.socketId, err);
          }
        }
      }
    };

    // Incoming WebRTC Offer from a newly joined peer
    const handleOffer = async ({ from, user, offer }) => {
      try {
        const pc = createPeerConnection(from, user);
        await pc.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          to: from,
          answer,
        });
      } catch (err) {
        console.error('Error handling WebRTC offer:', err);
      }
    };

    // Incoming WebRTC Answer
    const handleAnswer = async ({ from, answer }) => {
      try {
        const pc = peerConnections.current.get(from);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        }
      } catch (err) {
        console.error('Error handling WebRTC answer:', err);
      }
    };

    // Incoming ICE Candidate
    const handleIceCandidate = async ({ from, candidate }) => {
      try {
        const pc = peerConnections.current.get(from);
        if (pc && candidate) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (err) {
        console.error('Error adding ICE candidate:', err);
      }
    };

    // Peer Media State change (mute/camera toggles)
    const handlePeerMediaState = ({ socketId, user, isMicOn, isCamOn, isScreenSharing }) => {
      setRemotePeers((prev) => {
        const updated = new Map(prev);
        const peer = updated.get(socketId) || { socketId, user };
        updated.set(socketId, {
          ...peer,
          isMicOn,
          isCamOn,
          isScreenSharing,
        });
        return updated;
      });
    };

    // Peer disconnected/left
    const handleParticipantLeft = ({ socketId }) => {
      if (socketId) {
        const pc = peerConnections.current.get(socketId);
        if (pc) {
          pc.close();
          peerConnections.current.delete(socketId);
        }
        setRemotePeers((prev) => {
          const updated = new Map(prev);
          updated.delete(socketId);
          return updated;
        });
      }
    };

    socket.on('room-state', handleRoomState);
    socket.on('webrtc:offer', handleOffer);
    socket.on('webrtc:answer', handleAnswer);
    socket.on('webrtc:ice-candidate', handleIceCandidate);
    socket.on('peer:media-state', handlePeerMediaState);
    socket.on('participant-left', handleParticipantLeft);

    return () => {
      socket.off('room-state', handleRoomState);
      socket.off('webrtc:offer', handleOffer);
      socket.off('webrtc:answer', handleAnswer);
      socket.off('webrtc:ice-candidate', handleIceCandidate);
      socket.off('peer:media-state', handlePeerMediaState);
      socket.off('participant-left', handleParticipantLeft);
    };
  }, [socket]);

  // All participants list
  const allParticipants = useMemo(() => {
    const list = [
      {
        id: 'local',
        name: currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'You',
        isLocal: true,
        stream: localStream,
        isMicOn,
        isCamOn,
        isScreenSharing,
        isHost: String(hostId) === String(currentUser?._id || currentUser?.id),
      },
    ];

    remotePeers.forEach((p) => {
      list.push({
        id: p.socketId,
        name: p.user?.name || 'Participant',
        isLocal: false,
        stream: p.stream,
        isMicOn: p.isMicOn ?? true,
        isCamOn: p.isCamOn ?? true,
        isScreenSharing: p.isScreenSharing ?? false,
        isHost: String(hostId) === String(p.user?._id),
      });
    });

    return list;
  }, [localStream, isMicOn, isCamOn, isScreenSharing, remotePeers, currentUser, hostId]);

  // Determine primary participant
  const primaryParticipant = useMemo(() => {
    if (pinnedId) {
      const pinned = allParticipants.find((p) => p.id === pinnedId);
      if (pinned) return pinned;
    }
    // Prioritize screen sharing participant
    const screenSharer = allParticipants.find((p) => p.isScreenSharing);
    if (screenSharer) return screenSharer;

    // Prioritize remote participants first
    const firstRemote = allParticipants.find((p) => !p.isLocal);
    if (firstRemote) return firstRemote;

    return allParticipants[0];
  }, [allParticipants, pinnedId]);

  const secondaryParticipants = useMemo(() => {
    return allParticipants.filter((p) => p.id !== primaryParticipant?.id);
  }, [allParticipants, primaryParticipant]);

  return (
    <div className="flex flex-col h-full w-full bg-slate-950/90 rounded-2xl overflow-hidden border border-purple-900/40 shadow-2xl relative">
      {/* Media permission error notification */}
      {mediaError && (
        <div className="p-2.5 bg-amber-950/80 border-b border-amber-600/40 text-amber-200 text-xs flex items-center gap-2 px-4 z-20">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-amber-400" />
          <span>{mediaError}</span>
        </div>
      )}

      {/* Primary Video Container */}
      <div className="relative flex-1 bg-black/85 flex items-center justify-center overflow-hidden min-h-[220px]">
        {primaryParticipant ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {primaryParticipant.isCamOn && primaryParticipant.stream ? (
              <video
                ref={(el) => {
                  if (el && primaryParticipant.stream) {
                    if (el.srcObject !== primaryParticipant.stream) {
                      el.srcObject = primaryParticipant.stream;
                    }
                  }
                }}
                autoPlay
                playsInline
                muted={primaryParticipant.isLocal}
                className="w-full h-full object-contain max-h-full"
              />
            ) : (
              // Avatar placeholder when camera is off
              <div className="flex flex-col items-center justify-center text-center p-6">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white text-3xl font-bold shadow-xl border-2 border-purple-400/40">
                  {primaryParticipant.name?.[0]?.toUpperCase() || <UserIcon className="w-12 h-12 text-white" />}
                </div>
                <h3 className="mt-4 text-white text-lg font-semibold flex items-center gap-2">
                  {primaryParticipant.name}
                  {primaryParticipant.isLocal && <span className="text-xs text-purple-300 font-normal">(You)</span>}
                  {primaryParticipant.isHost && (
                    <span className="badge badge-warning badge-sm gap-1 text-black font-bold">
                      <Crown className="w-3 h-3" /> Host
                    </span>
                  )}
                </h3>
                <span className="text-xs text-purple-300/70 flex items-center gap-1 mt-1">
                  <VideoOff className="w-3 h-3 text-red-400" /> Camera Off
                </span>
              </div>
            )}

            {/* Top Bar overlays */}
            <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
              {primaryParticipant.isScreenSharing && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600/80 backdrop-blur-md text-white text-xs font-medium">
                  <MonitorUp className="w-3.5 h-3.5" />
                  <span>Screen Share</span>
                </div>
              )}
              {pinnedId === primaryParticipant.id && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-600/80 backdrop-blur-md text-white text-xs font-medium">
                  <Pin className="w-3 h-3" />
                  <span>Pinned</span>
                </div>
              )}
            </div>

            {/* Bottom info tag */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-purple-500/20 pointer-events-auto">
                <span className="text-xs sm:text-sm font-medium text-white flex items-center gap-1.5">
                  {primaryParticipant.name}
                  {primaryParticipant.isLocal && (
                    <span className="text-[10px] text-purple-300 font-normal">(You)</span>
                  )}
                  {primaryParticipant.isHost && <Crown className="w-3.5 h-3.5 text-yellow-400" />}
                </span>
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                <div
                  className={`p-1.5 rounded-lg backdrop-blur-md border ${
                    primaryParticipant.isMicOn
                      ? 'bg-black/60 border-purple-500/30 text-emerald-400'
                      : 'bg-red-600/80 border-red-500 text-white'
                  }`}
                >
                  {primaryParticipant.isMicOn ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                </div>

                {pinnedId === primaryParticipant.id && (
                  <button
                    onClick={() => setPinnedId(null)}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-purple-500/30 text-purple-200 text-xs transition"
                  >
                    Unpin
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center p-8 text-purple-300/70">
            <UserIcon className="w-16 h-16 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Connecting to video room...</p>
          </div>
        )}
      </div>

      {/* Secondary Participants Filmstrip */}
      {secondaryParticipants.length > 0 && (
        <div
          className={`bg-slate-900/90 border-t border-purple-900/30 p-2 overflow-x-auto flex items-center gap-2.5 transition-all scrollbar-thin scrollbar-thumb-purple-700 ${
            compact ? 'max-h-28' : 'max-h-36'
          }`}
        >
          {secondaryParticipants.map((p) => (
            <div
              key={p.id}
              onClick={() => setPinnedId(p.id)}
              className="relative flex-shrink-0 w-28 sm:w-36 h-20 sm:h-24 rounded-xl overflow-hidden bg-black/80 border border-purple-800/40 hover:border-purple-400 cursor-pointer group transition-all transform hover:scale-[1.03]"
              title={`Click to focus on ${p.name}`}
            >
              {p.isCamOn && p.stream ? (
                <video
                  ref={(el) => {
                    if (el && p.stream) {
                      if (el.srcObject !== p.stream) {
                        el.srcObject = p.stream;
                      }
                    }
                  }}
                  autoPlay
                  playsInline
                  muted={p.isLocal}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/90 p-1">
                  <div className="w-8 h-8 rounded-full bg-purple-700/60 flex items-center justify-center text-white text-xs font-semibold">
                    {p.name?.[0]?.toUpperCase() || 'U'}
                  </div>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity pointer-events-none" />

              <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between pointer-events-none">
                <span className="text-[10px] text-white truncate max-w-[70px] font-medium flex items-center gap-1">
                  {p.name}
                  {p.isHost && <Crown className="w-2.5 h-2.5 text-yellow-400" />}
                </span>

                <span
                  className={`p-0.5 rounded ${
                    p.isMicOn ? 'bg-black/50 text-emerald-400' : 'bg-red-500 text-white'
                  }`}
                >
                  {p.isMicOn ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WebRTCVideoLayout;

