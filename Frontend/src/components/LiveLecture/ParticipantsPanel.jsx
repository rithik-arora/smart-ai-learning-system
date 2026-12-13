import {
  X,
  Users,
  Mic,
  MicOff,
  Video,
  VideoOff,
  Crown,
  Sparkles,
  UserCheck,
  UserMinus,
  User as UserIcon,
} from 'lucide-react';
import axiosClient from '../../Utils/axiosClient';

const ParticipantsPanel = ({
  lectureId,
  socket,
  hostId,
  presenterId,
  currentUser,
  participants = [],
  onClose,
  onPresenterChanged,
}) => {
  const isHost =
    String(hostId) === String(currentUser?._id || currentUser?.id) ||
    currentUser?.role === 'admin';

  // If no external list passed, show at least current user
  const displayList =
    participants.length > 0
      ? participants
      : [
          {
            _id: currentUser?._id || currentUser?.id,
            name: currentUser?.firstName
              ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim()
              : 'You',
            role: currentUser?.role || 'user',
            isLocal: true,
            isMicOn: true,
            isCamOn: true,
          },
        ];

  const handleAssignPresenter = async (targetUserId) => {
    if (!isHost) return;

    if (socket && socket.connected) {
      socket.emit('lecture:presenter:assign', {
        lectureId,
        presenterId: targetUserId,
      });
    }

    try {
      const res = await axiosClient.post(
        `/api/lectures/${lectureId}/presenter/assign`,
        { presenterId: targetUserId }
      );
      if (res.data?.success && onPresenterChanged) {
        onPresenterChanged(res.data.presenter);
      }
    } catch (err) {
      console.error('Failed to assign presenter:', err);
      alert(err.response?.data?.message || 'Failed to assign presenter');
    }
  };

  const handleRevokePresenter = async () => {
    if (!isHost) return;

    if (socket && socket.connected) {
      socket.emit('lecture:presenter:revoke', { lectureId });
    }

    try {
      const res = await axiosClient.post(
        `/api/lectures/${lectureId}/presenter/revoke`
      );
      if (res.data?.success && onPresenterChanged) {
        onPresenterChanged(res.data.presenter);
      }
    } catch (err) {
      console.error('Failed to revoke presenter:', err);
      alert(err.response?.data?.message || 'Failed to revoke presenter');
    }
  };

  return (
    <div className="w-80 sm:w-96 h-full bg-slate-900/95 border-l border-purple-900/40 backdrop-blur-xl flex flex-col z-30 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-purple-900/40">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-purple-400" />
          <h3 className="text-white font-semibold text-sm">
            Participants ({displayList.length})
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg text-purple-400 hover:text-white hover:bg-purple-800/30 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Participants List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin scrollbar-thumb-purple-800">
        {displayList.map((p, idx) => {
          const participantId = p._id || p.id;
          const isLocal =
            p.isLocal || participantId === (currentUser?._id || currentUser?.id);
          const isParticipantHost = String(hostId) === String(participantId);
          const isParticipantPresenter =
            String(presenterId) === String(participantId) ||
            (!presenterId && isParticipantHost);

          return (
            <div
              key={participantId || p.socketId || idx}
              className={`p-3 rounded-xl border transition-all ${
                isParticipantPresenter
                  ? 'bg-purple-950/40 border-purple-500/50 shadow-md'
                  : 'bg-slate-800/50 border-purple-900/20 hover:border-purple-500/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-700 to-indigo-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                    {p.name ? p.name[0].toUpperCase() : <UserIcon className="w-4 h-4" />}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-medium text-white truncate max-w-[120px] sm:max-w-[150px]">
                        {p.name || 'Participant'}
                      </p>
                      {isLocal && (
                        <span className="text-[10px] text-purple-300 font-normal">
                          (You)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      {isParticipantHost && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-300 font-medium bg-amber-950/50 px-1.5 py-0.2 rounded border border-amber-500/40">
                          <Crown className="w-3 h-3 text-amber-400" /> Host
                        </span>
                      )}

                      {isParticipantPresenter ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-purple-200 font-semibold bg-purple-700/60 px-1.5 py-0.2 rounded border border-purple-400/50 animate-pulse">
                          <Sparkles className="w-3 h-3 text-purple-300" /> Presenter
                        </span>
                      ) : (
                        <span className="text-[10px] text-purple-300/60">
                          Attendee
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Status Icons */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <span
                    className={`p-1 rounded-md text-xs ${
                      p.isMicOn !== false
                        ? 'text-emerald-400 bg-slate-800'
                        : 'text-red-400 bg-red-950/40'
                    }`}
                  >
                    {p.isMicOn !== false ? (
                      <Mic className="w-3.5 h-3.5" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5" />
                    )}
                  </span>

                  <span
                    className={`p-1 rounded-md text-xs ${
                      p.isCamOn !== false
                        ? 'text-purple-300 bg-slate-800'
                        : 'text-red-400 bg-red-950/40'
                    }`}
                  >
                    {p.isCamOn !== false ? (
                      <Video className="w-3.5 h-3.5" />
                    ) : (
                      <VideoOff className="w-3.5 h-3.5" />
                    )}
                  </span>
                </div>
              </div>

              {/* Host Controls: Assign or Revoke Presenter */}
              {isHost && (
                <div className="mt-2.5 pt-2 border-t border-purple-900/30 flex items-center justify-end gap-2">
                  {!isParticipantPresenter ? (
                    <button
                      onClick={() => handleAssignPresenter(participantId)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600/30 hover:bg-purple-600 text-purple-200 hover:text-white text-[11px] font-medium border border-purple-500/40 transition hover:scale-105 active:scale-95"
                      title="Make this user the active classroom presenter"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>Make Presenter</span>
                    </button>
                  ) : (
                    !isParticipantHost && (
                      <button
                        onClick={handleRevokePresenter}
                        className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 text-red-300 text-[11px] font-medium border border-red-800/40 transition hover:scale-105 active:scale-95"
                        title="Revoke presenter role back to host"
                      >
                        <UserMinus className="w-3 h-3" />
                        <span>Revoke Presenter</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ParticipantsPanel;
