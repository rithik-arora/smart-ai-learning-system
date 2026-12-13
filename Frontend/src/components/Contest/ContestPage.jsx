// pages/ContestPage.jsx
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { 
  Trophy, Clock, Users, Calendar, Award, Target, 
  BarChart, ChevronRight, Filter, Search,
  RefreshCw, Zap, Sparkles, Loader, Globe, Lock,
  Crown, TrendingUp, Shield, Code
} from 'lucide-react';
import axiosClient from '../../Utils/axiosClient';

const ContestPage = () => {
  const [contests, setContests] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [hoveredCard, setHoveredCard] = useState(null);
  const [stats, setStats] = useState({
    active: 0,
    participants: 0,
    prizePool: 0,
    upcoming: 0
  });
  const navigate = useNavigate();

  useEffect(() => {
    const abortController = new AbortController();
    fetchContests(abortController.signal);

    return () => {
      abortController.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const fetchContests = async (signal) => {
    setLoading(true);
    try {
      let url = `/api/contests?page=1&limit=20`;
      
      if (filter !== 'all') {
        url += `&status=${filter}`;
      }
      
      if (searchTerm) {
        url += `&search=${encodeURIComponent(searchTerm)}`;
      }
      
      const { data } = await axiosClient.get(url, { signal });
      
      if (data.success) {
        setContests(data.contests || []);
        
        const activeContests = data.contests?.filter(c => c.status === 'ongoing').length || 0;
        const upcomingContests = data.contests?.filter(c => c.status === 'upcoming').length || 0;
        const totalParticipants = data.contests?.reduce((sum, contest) => 
          sum + (contest.participantsCount || contest.participants?.length || 0), 0
        ) || 0;
        
        setStats({
          active: activeContests,
          upcoming: upcomingContests,
          participants: totalParticipants,
          prizePool: data.contests?.reduce((sum, contest) => 
            sum + (contest.prizePool ? parseInt(contest.prizePool.replace(/[^0-9]/g, '')) || 0 : 0), 0
          ) || 0
        });
      }
    } catch (error) {
      if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
        console.error('Error fetching contests:', error);
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'ongoing': return 'bg-green-500/20 text-green-400 border-green-500';
      case 'upcoming': return 'bg-blue-500/20 text-blue-400 border-blue-500';
      case 'ended': return 'bg-purple-500/20 text-purple-400 border-purple-500';
      default: return 'bg-purple-500/20 text-purple-400 border-purple-500';
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateTimeRemaining = (endTime) => {
    if (!endTime) return 'Ended';
    const end = new Date(endTime);
    const now = new Date();
    const diff = end - now;
    
    if (diff <= 0) return 'Ended';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const handleSearch = (e) => {
    if (e.key === 'Enter') {
      const abortController = new AbortController();
      fetchContests(abortController.signal);
    }
  };

  const handleContestClick = (contest) => {
    navigate(`/contests/${contest._id}`);
  };

  const filteredContests = contests.filter(contest => 
    contest.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contest.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-black text-white relative overflow-x-hidden">
      {/* Animated background grid */}
      <div className="fixed inset-0 z-0" style={{
        backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(128, 0, 128, 0.15) 1px, transparent 0)',
        backgroundSize: '50px 50px'
      }}></div>
      
      {/* Gradient orbs */}
      <div className="fixed top-0 left-0 w-96 h-96 bg-purple-600/30 rounded-full filter blur-[128px] animate-pulse"></div>
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-blue-600/30 rounded-full filter blur-[128px] animate-pulse animation-delay-2000"></div>

      <div className="container mx-auto p-6 relative z-10">
        {/* Header */}
        <div className="mb-12 animate-fadeIn">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="relative">
                  <Trophy size={40} className="text-yellow-400" />
                  <div className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
                </div>
                <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Coding Contests
                </h1>
              </div>
              <p className="text-purple-300/80 text-lg">Participate in contests and climb the leaderboard</p>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-12">
            <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-5 hover:border-purple-400 transition-all duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(128,0,128,0.3)] animate-slideIn">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-purple-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl"></div>
              <div className="relative flex items-center gap-4">
                <div className="p-3 bg-purple-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <Zap size={24} className="text-purple-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white group-hover:text-purple-300 transition-colors">{stats.active}</p>
                  <p className="text-gray-400 group-hover:text-gray-300">Active</p>
                </div>
              </div>
            </div>

            <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-5 hover:border-purple-400 transition-all duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(128,0,128,0.3)] animate-slideIn animation-delay-200">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-purple-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl"></div>
              <div className="relative flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <Calendar size={24} className="text-blue-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white group-hover:text-purple-300 transition-colors">{stats.upcoming}</p>
                  <p className="text-gray-400 group-hover:text-gray-300">Upcoming</p>
                </div>
              </div>
            </div>

            <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-5 hover:border-purple-400 transition-all duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(128,0,128,0.3)] animate-slideIn animation-delay-400">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-purple-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl"></div>
              <div className="relative flex items-center gap-4">
                <div className="p-3 bg-green-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <Users size={24} className="text-green-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white group-hover:text-purple-300 transition-colors">{stats.participants.toLocaleString()}</p>
                  <p className="text-gray-400 group-hover:text-gray-300">Participants</p>
                </div>
              </div>
            </div>

            <div className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl p-5 hover:border-purple-400 transition-all duration-500 hover:scale-105 hover:shadow-[0_0_30px_rgba(128,0,128,0.3)] animate-slideIn animation-delay-600">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600/0 via-purple-600/5 to-purple-600/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-xl"></div>
              <div className="relative flex items-center gap-4">
                <div className="p-3 bg-yellow-500/10 rounded-lg group-hover:scale-110 transition-transform">
                  <Award size={24} className="text-yellow-400" />
                </div>
                <div>
                  <p className="text-3xl font-bold text-white group-hover:text-purple-300 transition-colors">
                    ${stats.prizePool > 1000 ? `${(stats.prizePool/1000).toFixed(1)}K` : stats.prizePool}
                  </p>
                  <p className="text-gray-400 group-hover:text-gray-300">Prize Pool</p>
                </div>
              </div>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-purple-400" size={20} />
                <input
                  type="text"
                  placeholder="Search contests..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={handleSearch}
                  className="w-full pl-10 pr-10 py-3 bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl text-white placeholder-purple-300/50 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all"
                />
                {searchTerm && (
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      fetchContests();
                    }}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              {['all', 'ongoing', 'upcoming', 'ended'].map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`relative px-4 py-2 rounded-lg transition-all duration-300 ${
                    filter === status 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-400 text-white shadow-[0_0_15px_rgba(128,0,128,0.5)]' 
                      : 'bg-black/40 text-purple-300/70 hover:text-white hover:bg-purple-600/20'
                  }`}
                >
                  {status === 'all' ? 'All' : 
                   status === 'ongoing' ? 'Live' : 
                   status.charAt(0).toUpperCase() + status.slice(1)}
                  {status === 'ongoing' && filter === 'ongoing' && (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                  )}
                </button>
              ))}
              <button
                onClick={() => {
                  const abortController = new AbortController();
                  fetchContests(abortController.signal);
                }}
                className="relative group px-4 py-2 rounded-lg bg-gradient-to-r from-purple-600 to-purple-400 text-white hover:from-purple-500 hover:to-purple-300 transition-all duration-300 overflow-hidden"
                disabled={loading}
              >
                <span className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></span>
                <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* Live Contest Banner */}
        {filter === 'all' && stats.active > 0 && (
          <div className="mb-8 animate-fadeIn animation-delay-800">
            <div className="relative group bg-gradient-to-r from-purple-600/20 via-pink-600/20 to-purple-600/20 border border-purple-500/50 rounded-xl p-6 overflow-hidden cursor-pointer"
                 onClick={() => setFilter('ongoing')}>
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/10 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
              <div className="relative flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Zap size={32} className="text-yellow-400 animate-pulse" />
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Live Contests Running!</h3>
                    <p className="text-green-300">
                      {stats.active} contest{stats.active > 1 ? 's' : ''} currently active
                    </p>
                  </div>
                </div>
                <button className="relative group/btn px-6 py-2 rounded-lg bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-500 hover:to-emerald-500 transition-all duration-300 overflow-hidden">
                  <span className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-500"></span>
                  <span className="relative flex items-center gap-2">
                    <Sparkles size={18} />
                    Join Now
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Contests Grid */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <Code size={24} className="text-purple-400 animate-pulse" />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredContests.map((contest, idx) => (
              <div 
                key={contest._id} 
                className="group relative bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-xl hover:border-purple-400 transition-all duration-500 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(128,0,128,0.2)] cursor-pointer animate-slideIn overflow-hidden"
                style={{ animationDelay: `${900 + idx * 100}ms` }}
                onClick={() => handleContestClick(contest)}
                onMouseEnter={() => setHoveredCard(contest._id)}
                onMouseLeave={() => setHoveredCard(null)}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/0 via-purple-500/5 to-purple-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                
                <div className="relative p-6">
                  {/* Contest Header */}
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-3 flex-wrap">
                        <span className={`badge ${getStatusColor(contest.status)} px-3 py-1 rounded-full text-xs font-medium`}>
                          {contest.status.toUpperCase()}
                          {contest.status === 'ongoing' && (
                            <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                          )}
                        </span>
                        {contest.isPublic ? (
                          <span className="badge bg-blue-500/20 text-blue-400 border border-blue-500/50 px-2 py-1 rounded-full text-xs">
                            <Globe size={12} className="inline mr-1" /> Public
                          </span>
                        ) : (
                          <span className="badge bg-yellow-500/20 text-yellow-400 border border-yellow-500/50 px-2 py-1 rounded-full text-xs">
                            <Lock size={12} className="inline mr-1" /> Private
                          </span>
                        )}
                      </div>
                      <h3 className="text-xl font-bold text-white mb-2 group-hover:text-purple-300 transition-colors">
                        {contest.title}
                      </h3>
                      <p className="text-gray-300/80 text-sm mb-4 line-clamp-2">
                        {contest.description}
                      </p>
                    </div>
                    <ChevronRight size={20} className="text-purple-500 group-hover:text-purple-300 group-hover:translate-x-1 transition-all ml-2 flex-shrink-0" />
                  </div>

                  {/* Contest Details */}
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar size={16} className="text-blue-400" />
                      <span className="text-gray-400">Starts:</span>
                      <span className="text-white">{formatDate(contest.startTime)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock size={16} className="text-red-400" />
                      <span className="text-gray-400">Ends:</span>
                      <span className="text-white">{formatDate(contest.endTime)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Target size={16} className="text-green-400" />
                      <span className="text-gray-400">Duration:</span>
                      <span className="text-white">{contest.duration || '2'} hours</span>
                    </div>
                  </div>

                  {/* Contest Footer */}
                  <div className="flex items-center justify-between pt-4 border-t border-purple-500/30">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1 text-sm">
                        <Users size={16} className="text-blue-400" />
                        <span className="text-white">{contest.participantsCount || contest.participants?.length || 0}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm">
                        <BarChart size={16} className="text-purple-400" />
                        <span className="text-gray-400">{contest.problemsCount || contest.problems?.length || 0} problems</span>
                      </div>
                    </div>
                    
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleContestClick(contest);
                      }}
                      className={`relative group/btn px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 overflow-hidden ${
                        contest.status === 'ongoing' 
                          ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-500 hover:to-emerald-500' 
                          : contest.status === 'upcoming'
                          ? 'bg-gradient-to-r from-blue-600 to-blue-400 text-white hover:from-blue-500 hover:to-blue-300'
                          : 'bg-gradient-to-r from-purple-600 to-purple-400 text-white hover:from-purple-500 hover:to-purple-300'
                      }`}
                    >
                      <span className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-500"></span>
                      <span className="relative">
                        {contest.status === 'ongoing' 
                          ? 'Enter Contest' 
                          : contest.status === 'upcoming'
                          ? 'Register'
                          : 'View Details'}
                      </span>
                    </button>
                  </div>

                  {/* Time Remaining */}
                  {contest.status !== 'ended' && (
                    <div className={`mt-4 p-3 rounded-lg text-sm text-center ${
                      contest.status === 'ongoing' 
                        ? 'bg-green-500/10 text-green-400 border border-green-500/30' 
                        : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                    }`}>
                      {contest.status === 'ongoing' ? '⏰ Ends in: ' : '⏳ Starts in: '}
                      {calculateTimeRemaining(contest.endTime)}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && filteredContests.length === 0 && (
          <div className="text-center py-16 animate-fadeIn">
            <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-purple-900/30 border border-purple-500/50 mb-6">
              <Trophy size={48} className="text-purple-400" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">No contests found</h3>
            <p className="text-purple-300/80 mb-8 max-w-md mx-auto">
              {searchTerm 
                ? `No contests match "${searchTerm}". Try a different search term.`
                : `No contests available ${filter !== 'all' ? `with status "${filter}"` : ''}.`}
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setFilter('all')}
                className="relative group px-6 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-purple-400 text-white hover:from-purple-500 hover:to-purple-300 transition-all duration-300 overflow-hidden"
              >
                <span className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"></span>
                <span className="relative">View All Contests</span>
              </button>
              <button 
                onClick={() => {
                  setSearchTerm('');
                  fetchContests();
                }}
                className="px-6 py-3 rounded-lg border border-purple-500/50 text-purple-300 hover:bg-purple-600/20 hover:text-white transition-all duration-300"
              >
                Clear Search
              </button>
            </div>
          </div>
        )}

        {/* Pagination Info */}
        {filteredContests.length > 0 && (
          <div className="mt-12 text-center">
            <div className="inline-flex items-center gap-3 bg-black/40 backdrop-blur-sm border border-purple-500/30 rounded-full px-6 py-3">
              <span className="text-purple-300">
                Showing {filteredContests.length} contest{filteredContests.length !== 1 ? 's' : ''}
              </span>
              {searchTerm && (
                <span className="text-purple-400">
                  matching "{searchTerm}"
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Add custom CSS for animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.8s ease-out forwards;
        }
        
        .animate-slideIn {
          opacity: 0;
          animation: slideIn 0.6s ease-out forwards;
        }
        
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animation-delay-200 {
          animation-delay: 200ms;
        }
        
        .animation-delay-400 {
          animation-delay: 400ms;
        }
        
        .animation-delay-600 {
          animation-delay: 600ms;
        }
        
        .animation-delay-800 {
          animation-delay: 800ms;
        }
        
        .animation-delay-2000 {
          animation-delay: 2000ms;
        }
      `}</style>
    </div>
  );
};

export default ContestPage;