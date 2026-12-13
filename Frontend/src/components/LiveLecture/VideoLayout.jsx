import { useState, useMemo } from 'react';
import {
  VideoTrack,
  useTracks,
  useSpeakingParticipants,
  useLocalParticipant,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import {
  Mic,
  MicOff,
  VideoOff,
  Pin,
  MonitorUp,
  User as UserIcon,
  Crown,
} from 'lucide-react';

const VideoLayout = ({ hostId, compact = false }) => {
  const [pinnedIdentity, setPinnedIdentity] = useState(null);

  // Subscribe to all camera and screenshare tracks
  const tracks = useTracks(
    [Track.Source.Camera, Track.Source.ScreenShare],
    { onlySubscribed: false }
  );

  const speakingParticipants = useSpeakingParticipants();
  const { localParticipant } = useLocalParticipant();

  const speakingIds = useMemo(() => {
    return new Set(speakingParticipants.map((p) => p.identity));
  }, [speakingParticipants]);

  // Determine primary track
  const primaryTrack = useMemo(() => {
    if (tracks.length === 0) return null;

    // 1. If user pinned a participant
    if (pinnedIdentity) {
      const pinned = tracks.find(
        (t) => t.participant.identity === pinnedIdentity
      );
      if (pinned) return pinned;
    }

    // 2. Prioritize screen share if available
    const screenShareTrack = tracks.find(
      (t) => t.source === Track.Source.ScreenShare
    );
    if (screenShareTrack) return screenShareTrack;

    // 3. Prioritize active speaker (not local user if others are speaking)
    const activeRemoteSpeaker = tracks.find(
      (t) =>
        speakingIds.has(t.participant.identity) &&
        t.participant.identity !== localParticipant?.identity
    );
    if (activeRemoteSpeaker) return activeRemoteSpeaker;

    // 4. Prioritize host
    if (hostId) {
      const hostTrack = tracks.find(
        (t) => t.participant.identity === String(hostId)
      );
      if (hostTrack) return hostTrack;
    }

    // 5. Default to first remote track, or local track
    const firstRemote = tracks.find(
      (t) => t.participant.identity !== localParticipant?.identity
    );
    return firstRemote || tracks[0];
  }, [tracks, pinnedIdentity, speakingIds, localParticipant, hostId]);

  // Strip tracks (all tracks except the primary one)
  const secondaryTracks = useMemo(() => {
    if (!primaryTrack) return [];
    return tracks.filter(
      (t) =>
        t.publication?.trackSid !== primaryTrack.publication?.trackSid ||
        t.source !== primaryTrack.source
    );
  }, [tracks, primaryTrack]);

  const isPrimarySpeaking =
    primaryTrack && speakingIds.has(primaryTrack.participant.identity);

  return (
    <div className="flex flex-col h-full w-full bg-slate-950/90 rounded-2xl overflow-hidden border border-purple-900/40 shadow-2xl relative">
      {/* Primary Video Container */}
      <div className="relative flex-1 bg-black/80 flex items-center justify-center overflow-hidden min-h-[220px]">
        {primaryTrack ? (
          <div className="relative w-full h-full flex items-center justify-center">
            {primaryTrack.publication?.isMuted || !primaryTrack.publication?.track ? (
              // Avatar Placeholder when camera is off
              <div className="flex flex-col items-center justify-center text-center p-6">
                <div
                  className={`w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gradient-to-tr from-purple-700 to-indigo-500 flex items-center justify-center shadow-lg transition-all duration-300 ${
                    isPrimarySpeaking
                      ? 'ring-4 ring-green-400 ring-offset-4 ring-offset-black scale-105 shadow-green-500/50'
                      : 'border-2 border-purple-400/30'
                  }`}
                >
                  <UserIcon className="w-12 h-12 sm:w-16 sm:h-16 text-white/90" />
                </div>
                <h3 className="mt-4 text-white text-lg font-semibold flex items-center gap-2">
                  {primaryTrack.participant.name || 'Participant'}
                  {String(hostId) === primaryTrack.participant.identity && (
                    <span className="badge badge-warning badge-sm gap-1 text-black font-bold">
                      <Crown className="w-3 h-3" /> Host
                    </span>
                  )}
                </h3>
                <span className="text-xs text-purple-300/70 flex items-center gap-1 mt-1">
                  <VideoOff className="w-3 h-3 text-red-400" /> Camera Off
                </span>
              </div>
            ) : (
              // Live Video Stream
              <div
                className={`relative w-full h-full flex items-center justify-center transition-all ${
                  isPrimarySpeaking ? 'ring-2 ring-green-400' : ''
                }`}
              >
                <VideoTrack
                  trackRef={primaryTrack}
                  className="w-full h-full object-contain max-h-full"
                />
              </div>
            )}

            {/* Top Bar overlays: Pin indicator, Screen share tag */}
            <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
              {primaryTrack.source === Track.Source.ScreenShare && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-600/80 backdrop-blur-md text-white text-xs font-medium">
                  <MonitorUp className="w-3.5 h-3.5" />
                  <span>Screen Share</span>
                </div>
              )}
              {pinnedIdentity === primaryTrack.participant.identity && (
                <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-600/80 backdrop-blur-md text-white text-xs font-medium">
                  <Pin className="w-3 h-3" />
                  <span>Pinned</span>
                </div>
              )}
            </div>

            {/* Bottom info tag: Name, Role, Mic status */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-lg border border-purple-500/20 pointer-events-auto">
                <span className="text-xs sm:text-sm font-medium text-white flex items-center gap-1.5">
                  {primaryTrack.participant.name || 'Participant'}
                  {primaryTrack.participant.identity === localParticipant?.identity && (
                    <span className="text-[10px] text-purple-300 font-normal">(You)</span>
                  )}
                  {String(hostId) === primaryTrack.participant.identity && (
                    <Crown className="w-3.5 h-3.5 text-yellow-400" />
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2 pointer-events-auto">
                {/* Speaking indicator / Mic status */}
                <div
                  className={`p-1.5 rounded-lg backdrop-blur-md border ${
                    primaryTrack.participant.isMicrophoneEnabled
                      ? isPrimarySpeaking
                        ? 'bg-green-600/80 border-green-400 text-white animate-pulse'
                        : 'bg-black/60 border-purple-500/30 text-emerald-400'
                      : 'bg-red-600/80 border-red-500 text-white'
                  }`}
                >
                  {primaryTrack.participant.isMicrophoneEnabled ? (
                    <Mic className="w-3.5 h-3.5" />
                  ) : (
                    <MicOff className="w-3.5 h-3.5" />
                  )}
                </div>

                {/* Unpin button if currently pinned */}
                {pinnedIdentity === primaryTrack.participant.identity && (
                  <button
                    onClick={() => setPinnedIdentity(null)}
                    className="p-1.5 rounded-lg bg-black/60 hover:bg-black/80 backdrop-blur-md border border-purple-500/30 text-purple-200 text-xs transition"
                    title="Unpin video"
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
            <p className="text-sm">Waiting for participants to join video...</p>
          </div>
        )}
      </div>

      {/* Secondary Participants Filmstrip */}
      {secondaryTracks.length > 0 && (
        <div
          className={`bg-slate-900/90 border-t border-purple-900/30 p-2 overflow-x-auto flex items-center gap-2.5 transition-all scrollbar-thin scrollbar-thumb-purple-700 ${
            compact ? 'max-h-28' : 'max-h-36'
          }`}
        >
          {secondaryTracks.map((trackRef) => {
            const isSpeaking = speakingIds.has(trackRef.participant.identity);
            const isMuted =
              trackRef.publication?.isMuted || !trackRef.publication?.track;
            const isHost =
              String(hostId) === trackRef.participant.identity;

            return (
              <div
                key={`${trackRef.participant.identity}-${trackRef.source}`}
                onClick={() => setPinnedIdentity(trackRef.participant.identity)}
                className={`relative flex-shrink-0 w-28 sm:w-36 h-20 sm:h-24 rounded-xl overflow-hidden bg-black/80 border cursor-pointer group transition-all transform hover:scale-[1.03] ${
                  isSpeaking
                    ? 'border-green-400 ring-2 ring-green-400/50'
                    : 'border-purple-800/40 hover:border-purple-400'
                }`}
                title={`Click to focus on ${trackRef.participant.name}`}
              >
                {isMuted ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900/90 p-1">
                    <div className="w-8 h-8 rounded-full bg-purple-700/60 flex items-center justify-center text-white text-xs font-semibold">
                      {trackRef.participant.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                  </div>
                ) : (
                  <VideoTrack
                    trackRef={trackRef}
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Overlay Name & Mic */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-80 group-hover:opacity-100 transition-opacity pointer-events-none" />

                <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between pointer-events-none">
                  <span className="text-[10px] text-white truncate max-w-[70px] font-medium flex items-center gap-1">
                    {trackRef.participant.name || 'Participant'}
                    {isHost && <Crown className="w-2.5 h-2.5 text-yellow-400" />}
                  </span>

                  <span
                    className={`p-0.5 rounded ${
                      trackRef.participant.isMicrophoneEnabled
                        ? isSpeaking
                          ? 'bg-green-500 text-black'
                          : 'bg-black/50 text-white'
                        : 'bg-red-500 text-white'
                    }`}
                  >
                    {trackRef.participant.isMicrophoneEnabled ? (
                      <Mic className="w-2.5 h-2.5" />
                    ) : (
                      <MicOff className="w-2.5 h-2.5" />
                    )}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VideoLayout;

