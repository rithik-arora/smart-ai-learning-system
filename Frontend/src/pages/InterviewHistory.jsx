import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import axiosClient from '../Utils/axiosClient';
import { ArrowLeft } from 'lucide-react';

function InterviewHistory() {
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        const getMyInterviews = async () => {
            try {
                const result = await axiosClient.get("/api/interview/get-interview");
                setInterviews(result.data || []);
            } catch (error) {
                console.error("Error fetching interviews:", error);
            } finally {
                setLoading(false);
            }
        };

        getMyInterviews();
    }, []);

    return (
        <div className='min-h-screen bg-slate-950 px-4 py-8 sm:px-6 sm:py-10 text-white'>
            <div className='mx-auto w-full max-w-5xl'>

                <div className='mb-8 flex w-full flex-col gap-4 sm:mb-10 sm:flex-row sm:items-center'>
                    <button
                        onClick={() => navigate("/")}
                        className='p-3 bg-slate-900 border border-slate-800 hover:border-purple-500/50 rounded-xl text-purple-300 transition-colors flex items-center justify-center'
                    >
                        <ArrowLeft size={18} />
                    </button>

                    <div>
                        <h1 className='text-3xl font-bold text-white sm:text-4xl'>
                            Interview History
                        </h1>
                        <p className='text-slate-400 mt-1.5 text-sm sm:text-base'>
                            Track your past interviews and performance reports
                        </p>
                    </div>
                </div>

                {loading ? (
                    <div className='bg-slate-900/60 border border-slate-800 rounded-2xl p-8 text-center'>
                        <div className="w-6 h-6 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto mb-3" />
                        <p className='text-slate-400 text-sm'>Loading history...</p>
                    </div>
                ) : interviews.length === 0 ? (
                    <div className='bg-slate-900/60 border border-slate-800 rounded-2xl p-10 text-center'>
                        <p className='text-slate-400 text-sm mb-4'>
                            No interviews found. Start your first AI mock interview.
                        </p>
                        <button
                            onClick={() => navigate("/interview")}
                            className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors"
                        >
                            Start Interview
                        </button>
                    </div>
                ) : (
                    <div className='grid gap-4'>
                        {interviews.map((item, index) => (
                            <div
                                key={index}
                                onClick={() => navigate(`/report/${item._id}`)}
                                className='bg-slate-900/60 border border-purple-500/20 hover:border-purple-500/50 rounded-2xl p-6 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer shadow-lg'
                            >
                                <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
                                    <div>
                                        <h3 className="text-lg font-semibold text-white">
                                            {item.role}
                                        </h3>

                                        <p className="text-slate-400 mt-1 text-sm">
                                            {item.experience} • {item.mode}
                                        </p>

                                        <p className="mt-2 text-xs text-slate-500">
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>

                                    <div className='flex flex-wrap items-center gap-4 sm:gap-6'>
                                        <div className="text-right">
                                            <p className="text-xl font-bold text-purple-400">
                                                {item.finalScore || 0}/10
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                Overall Score
                                            </p>
                                        </div>

                                        <span
                                            className={`rounded-full px-4 py-1 text-xs font-medium border ${
                                                item.status === "completed"
                                                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                                    : "bg-amber-500/10 border-amber-500/30 text-amber-400"
                                            }`}
                                        >
                                            {item.status}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}

export default InterviewHistory;
