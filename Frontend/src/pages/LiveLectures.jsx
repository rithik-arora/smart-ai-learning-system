import { useState, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router';
import { useSelector } from 'react-redux';
import axiosClient from '../Utils/axiosClient';
import {
  Video,
  Plus,
  Users,
  Calendar,
  Clock,
  Sparkles,
  ArrowRight,
  Crown,
  Play,
  CheckCircle,
  AlertCircle,
  Home,
  Folder,
  Trophy,
  Bot,
  Users as UsersIcon,
} from 'lucide-react';
import logo from '../assets/logo2.png';

const LiveLectures = () => {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'live' | 'scheduled' | 'ended'
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  // New Lecture Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    scheduledStartTime: '',
    maxParticipants: 100,
  });

  const fetchLectures = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/api/lectures');
      if (res.data?.success) {
        setLectures(res.data.lectures || []);
      }
    } catch (err) {
      console.error('Failed to fetch lectures:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLectures();
  }, []);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!formData.title.trim()) {
      setFormError('Please provide a lecture title');
      return;
    }

    try {
      setCreating(true);
      const res = await axiosClient.post('/api/lectures/create', {
        title: formData.title,
        description: formData.description,
        scheduledStartTime: formData.scheduledStartTime || null,
        maxParticipants: Number(formData.maxParticipants) || 100,
      });

      if (res.data?.success && res.data.lecture) {
        setShowCreateModal(false);
        setFormData({
          title: '',
          description: '',
          scheduledStartTime: '',
          maxParticipants: 100,
        });
        // Navigate immediately to the newly created room!
        navigate(`/lectures/${res.data.lecture._id}`);
      }
    } catch (err) {
      console.error('Failed to create lecture:', err);
      setFormError(err.response?.data?.message || 'Failed to create lecture room');
    } finally {
      setCreating(false);
    }
  };

  const filteredLectures = lectures.filter((lec) => {
    if (filter === 'all') return true;
    return lec.status === filter;
  });

  const liveCount = lectures.filter((l) => l.status === 'live').length;
  const scheduledCount = lectures.filter((l) => l.status === 'scheduled').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0c0817] via-[#120924] to-[#05020a] text-white">
      {/* Background glowing orbs */}
      <div className="fixed top-0 left-1/4 w-96 h-96 bg-purple-600/15 rounded-full filter blur-[128px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-96 h-96 bg-indigo-600/15 rounded-full filter blur-[128px] pointer-events-none" />

      {/* Navbar */}
      <nav className="navbar bg-black/60 backdrop-blur-md text-white px-6 py-4 border-b border-purple-500/20 sticky top-0 z-40">
        <div className="flex-1 flex items-center gap-4">
          <div className="relative group cursor-pointer" onClick={() => navigate('/')}>
            <div className="absolute inset-0 bg-purple-500 rounded-lg blur opacity-50 group-hover:opacity-75 transition-opacity" />
            <img src={logo} alt="logo" className="relative w-10 h-10 rounded-lg" />
          </div>
          <NavLink
            to="/"
            className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent"
          >
            CodeVerse
          </NavLink>
        </div>

        <div className="flex-1 flex justify-center gap-2">
          {[
            { to: '/', icon: Home, label: 'Home' },
            { to: '/problems', icon: Folder, label: 'Problems' },
            { to: '/contests', icon: Trophy, label: 'Contests' },
            { to: '/lectures', icon: Video, label: 'Live Lectures', active: true },
            { to: '/interview', icon: Bot, label: 'AI Interview' },
            ...(user?.role === 'admin' ? [{ to: '/admin', icon: UsersIcon, label: 'Admin' }] : []),
          ].map((item, idx) => (
            <NavLink
              key={idx}
              to={item.to}
              className={({ isActive }) =>
                `relative group flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-300 ${
                  isActive || item.active
                    ? 'text-white bg-purple-600/20 border border-purple-500/40'
                    : 'text-purple-300/70 hover:text-white'
                }`
              }
            >
              <item.icon size={18} />
              <span className="text-sm font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="flex-none gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-medium text-sm shadow-lg shadow-purple-600/30 transition hover:scale-105 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Create Lecture</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Banner */}
        <div className="relative rounded-3xl p-8 mb-8 overflow-hidden bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-purple-950/50 border border-purple-500/30 shadow-2xl">
          <div className="relative z-10 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-semibold mb-4">
              <Sparkles className="w-3.5 h-3.5" /> Interactive Real-time Classroom
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Live Video Lectures & Collaborative Whiteboard
            </h1>
            <p className="mt-3 text-purple-200/80 text-sm sm:text-base leading-relaxed">
              Experience seamless multi-user video calling powered by LiveKit SFU alongside real-time Excalidraw whiteboards. Draw algorithms, share screens, and discuss code in live interactive sessions.
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-semibold shadow-xl shadow-purple-600/40 transition hover:scale-105"
              >
                <Plus className="w-4 h-4" /> Start a Lecture
              </button>
              <div className="flex items-center gap-4 text-xs text-purple-300">
                <span className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-lg border border-purple-500/20">
                  <span className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
                  <strong>{liveCount}</strong> Live Now
                </span>
                <span className="flex items-center gap-1.5 bg-black/40 px-3 py-1.5 rounded-lg border border-purple-500/20">
                  <Calendar className="w-3.5 h-3.5 text-blue-400" />
                  <strong>{scheduledCount}</strong> Upcoming
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center justify-between mb-6 border-b border-purple-900/40 pb-4">
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: 'All Lectures' },
              { id: 'live', label: 'Live Now' },
              { id: 'scheduled', label: 'Upcoming' },
              { id: 'ended', label: 'Past Lectures' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition ${
                  filter === tab.id
                    ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                    : 'text-purple-300/70 hover:text-white hover:bg-purple-900/20'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={fetchLectures}
            className="text-xs text-purple-300 hover:text-white flex items-center gap-1 transition"
          >
            Refresh
          </button>
        </div>

        {/* Lectures Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-2xl bg-purple-950/20 border border-purple-900/30 animate-pulse"
              />
            ))}
          </div>
        ) : filteredLectures.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/30 rounded-3xl border border-purple-900/30">
            <Video className="w-16 h-16 mx-auto text-purple-400/40 mb-4" />
            <h3 className="text-lg font-semibold text-white">No Lectures Found</h3>
            <p className="text-purple-300/60 text-sm mt-1 max-w-md mx-auto">
              There are no {filter !== 'all' ? filter : ''} lectures at the moment. Create your own live room and invite peers!
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-6 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium inline-flex items-center gap-2 shadow-lg"
            >
              <Plus className="w-4 h-4" /> Create Lecture
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredLectures.map((lecture) => {
              const isLive = lecture.status === 'live';
              const isScheduled = lecture.status === 'scheduled';
              const isEnded = lecture.status === 'ended';
              const isInstructor =
                user && lecture.instructor && (lecture.instructor._id === user._id || lecture.instructor._id === user.id);

              return (
                <div
                  key={lecture._id}
                  className="group relative rounded-2xl bg-gradient-to-b from-slate-900/90 to-purple-950/40 border border-purple-800/30 hover:border-purple-500/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-purple-900/20 flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-6">
                    {/* Header: Status badge & Host badge */}
                    <div className="flex items-center justify-between mb-3">
                      {isLive && (
                        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/40">
                          <span className="w-2 h-2 rounded-full bg-green-400 animate-ping" />
                          LIVE
                        </span>
                      )}
                      {isScheduled && (
                        <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/40">
                          <Clock className="w-3.5 h-3.5" />
                          SCHEDULED
                        </span>
                      )}
                      {isEnded && (
                        <span className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                          <CheckCircle className="w-3.5 h-3.5" />
                          ENDED
                        </span>
                      )}

                      {isInstructor && (
                        <span className="text-[11px] font-semibold text-amber-300 flex items-center gap-1 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/30">
                          <Crown className="w-3 h-3 text-amber-400" /> Your Room
                        </span>
                      )}
                    </div>

                    {/* Title & Description */}
                    <h3 className="text-lg font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                      {lecture.title}
                    </h3>
                    <p className="mt-2 text-xs text-purple-200/70 line-clamp-2 min-h-[32px]">
                      {lecture.description || 'Interactive live session with video and whiteboard.'}
                    </p>

                    {/* Instructor Info */}
                    <div className="mt-4 pt-4 border-t border-purple-900/30 flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-purple-700/60 border border-purple-400/30 flex items-center justify-center text-xs font-bold text-white">
                          {lecture.instructor?.firstName?.[0]?.toUpperCase() || 'H'}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">
                            {lecture.instructor?.firstName} {lecture.instructor?.lastName}
                          </p>
                          <p className="text-[10px] text-purple-400/60">Instructor</p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="text-[11px] text-purple-300/70 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" /> Max {lecture.maxParticipants || 100}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card Action Footer */}
                  <div className="p-4 bg-slate-950/60 border-t border-purple-900/30 flex items-center justify-between">
                    <span className="text-[11px] text-purple-400/60">
                      {isScheduled && lecture.scheduledStartTime
                        ? `Starts ${new Date(lecture.scheduledStartTime).toLocaleDateString()} at ${new Date(
                            lecture.scheduledStartTime
                          ).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : `Created ${new Date(lecture.createdAt).toLocaleDateString()}`}
                    </span>

                    {isEnded ? (
                      <button
                        disabled
                        className="px-3.5 py-1.5 rounded-xl bg-slate-800 text-slate-500 text-xs font-medium cursor-not-allowed"
                      >
                        Lecture Ended
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate(`/lectures/${lecture._id}`)}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition ${
                          isLive
                            ? 'bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 text-white shadow-lg shadow-emerald-500/20'
                            : 'bg-purple-600 hover:bg-purple-500 text-white'
                        }`}
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{isLive ? 'Join Live Room' : 'Enter Room'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create Lecture Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-gradient-to-b from-slate-900 to-[#120826] border border-purple-500/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl relative">
            <h2 className="text-2xl font-bold text-white mb-1">Create Live Lecture</h2>
            <p className="text-xs text-purple-300/70 mb-6">
              Set up a live video lecture room with a real-time collaborative whiteboard.
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-xl bg-red-900/30 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-purple-200 uppercase tracking-wider mb-1.5">
                  Lecture Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Graph Algorithms Masterclass & Problem Solving"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-950/70 border border-purple-800/40 rounded-xl px-4 py-2.5 text-sm text-white placeholder-purple-400/40 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-purple-200 uppercase tracking-wider mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="What will be covered in this lecture? (Optional)"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-950/70 border border-purple-800/40 rounded-xl px-4 py-2 text-sm text-white placeholder-purple-400/40 focus:outline-none focus:border-purple-500 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-purple-200 uppercase tracking-wider mb-1.5">
                    Schedule (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.scheduledStartTime}
                    onChange={(e) => setFormData({ ...formData, scheduledStartTime: e.target.value })}
                    className="w-full bg-slate-950/70 border border-purple-800/40 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-200 uppercase tracking-wider mb-1.5">
                    Max Participants
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={200}
                    value={formData.maxParticipants}
                    onChange={(e) => setFormData({ ...formData, maxParticipants: e.target.value })}
                    className="w-full bg-slate-950/70 border border-purple-800/40 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-purple-900/40 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-purple-300 hover:text-white hover:bg-slate-800 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/30 transition disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create & Join Now'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LiveLectures;

