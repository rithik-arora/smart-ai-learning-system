import React, { useState } from 'react';
import { motion } from "motion/react";
import {
    User as FaUserTie,
    Briefcase as FaBriefcase,
    Upload as FaFileUpload,
    Mic as FaMicrophoneAlt,
    TrendingUp as FaChartLine,
} from "lucide-react";
import { useDispatch, useSelector } from 'react-redux';
import axiosClient from '../Utils/axiosClient';
import { updateUserProfile } from '../slices/authSlice';

function Step1SetUp({ onStart }) {
    const { user } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const [role, setRole] = useState("");
    const [experience, setExperience] = useState("");
    const [mode, setMode] = useState("Technical");
    const [resumeFile, setResumeFile] = useState(null);
    const [loading, setLoading] = useState(false);
    const [projects, setProjects] = useState([]);
    const [skills, setSkills] = useState([]);
    const [resumeText, setResumeText] = useState("");
    const [analysisDone, setAnalysisDone] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const handleUploadResume = async () => {
        if (!resumeFile || analyzing) return;
        setAnalyzing(true);
        setErrorMessage("");

        const formdata = new FormData();
        formdata.append("resume", resumeFile);

        try {
            const result = await axiosClient.post("/api/interview/resume", formdata);

            setRole(result.data.role || "");
            setExperience(result.data.experience || "");
            setProjects(result.data.projects || []);
            setSkills(result.data.skills || []);
            setResumeText(result.data.resumeText || "");
            setAnalysisDone(true);
            setAnalyzing(false);
        } catch (error) {
            console.error("Resume analysis error:", error);
            setErrorMessage(error.message || "Failed to analyze resume. Please try again.");
            setAnalyzing(false);
        }
    };

    const handleStart = async () => {
        setLoading(true);
        setErrorMessage("");
        try {
            const result = await axiosClient.post("/api/interview/generate-questions", {
                role, experience, mode, resumeText, projects, skills
            });
            if (user && result.data.creditsLeft !== undefined) {
                dispatch(updateUserProfile({ credits: result.data.creditsLeft }));
            }
            setLoading(false);
            onStart(result.data);
        } catch (error) {
            console.error("Start interview error:", error);
            setErrorMessage(error.message || "Failed to start interview. Please check your credits and try again.");
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            className='min-h-screen px-4 py-8 sm:px-6 sm:py-10 bg-slate-950 text-white'>

            <div className='mx-auto grid w-full max-w-6xl overflow-hidden rounded-[2rem] bg-slate-900/60 border border-purple-500/20 shadow-2xl md:grid-cols-2'>

                <motion.div
                    initial={{ x: -80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className='relative flex flex-col justify-center bg-gradient-to-br from-purple-950/70 via-slate-950/50 to-slate-950/20 p-8 sm:p-10 lg:p-12'>

                    <span className='bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-full px-4 py-1 text-xs font-semibold mb-6 w-fit flex items-center gap-2'>
                        <FaMicrophoneAlt className="text-purple-300" />
                        Guided interview setup
                    </span>

                    <h2 className="mb-6 text-3xl font-bold text-white sm:text-4xl">
                        Start Your AI Interview
                    </h2>

                    <p className="mb-10 max-w-lg text-sm leading-7 text-slate-400 sm:text-base">
                        Practice realistic interview scenarios powered by AI. Choose your role, set your level, and personalize the session with your resume when you want deeper questioning.
                    </p>

                    <div className='space-y-4'>
                        {[
                            {
                                icon: FaMicrophoneAlt,
                                title: "Adaptive Voice Agent",
                                text: "Smart Voice Interview",
                            },
                            {
                                icon: FaBriefcase,
                                title: "Role-Specific Questions",
                                text: "Curated for frontend, backend, HR, and more",
                            },
                            {
                                icon: FaChartLine,
                                title: "Actionable Feedback",
                                text: "Scores, strengths, and targeted advice",
                            },
                        ].map((item, index) => {
                            const Icon = item.icon;
                            return (
                                <div key={index} className='flex items-center gap-4 rounded-2xl bg-white/[0.03] border border-white/5 p-4 backdrop-blur-sm'>
                                    <div className='p-3 bg-purple-500/10 rounded-xl text-purple-400'>
                                        <Icon size={20} />
                                    </div>
                                    <div>
                                        <h4 className='font-semibold text-white text-sm'>{item.title}</h4>
                                        <p className='text-xs text-slate-400'>{item.text}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>

                <motion.div
                    initial={{ x: 80, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.7 }}
                    className="p-6 sm:p-8 lg:p-10">

                    <h2 className='mb-2 text-2xl font-bold text-white sm:text-3xl'>
                        Interview Setup
                    </h2>
                    <p className='mb-8 text-sm text-slate-400 sm:text-base'>
                        Fill in the basics so the interview feels tailored and realistic.
                    </p>

                    {errorMessage && (
                        <div className='mb-6 p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl text-sm'>
                            {errorMessage}
                        </div>
                    )}

                    <div className='space-y-6'>
                        <div className='relative'>
                            <FaUserTie className='absolute left-4 top-1/2 -translate-y-1/2 text-slate-500' />
                            <input type='text' placeholder='Enter role (e.g. Frontend Developer)'
                                className='w-full py-3.5 pl-12 pr-4 bg-slate-950/70 border border-slate-800 rounded-xl text-white placeholder-slate-500 outline-none focus:border-purple-500 transition'
                                onChange={(e) => setRole(e.target.value)} value={role} />
                        </div>

                        <div className='relative'>
                            <FaBriefcase className='absolute left-4 top-1/2 -translate-y-1/2 text-slate-500' />
                            <input type='text' placeholder='Experience (e.g. 2 years)'
                                className='w-full py-3.5 pl-12 pr-4 bg-slate-950/70 border border-slate-800 rounded-xl text-white placeholder-slate-500 outline-none focus:border-purple-500 transition'
                                onChange={(e) => setExperience(e.target.value)} value={experience} />
                        </div>

                        <select value={mode}
                            onChange={(e) => setMode(e.target.value)}
                            className='w-full px-4 py-3.5 bg-slate-950/70 border border-slate-800 rounded-xl text-white outline-none focus:border-purple-500 transition'>
                            <option value="Technical">Technical Interview</option>
                            <option value="HR">HR Interview</option>
                        </select>

                        {!analysisDone && (
                            <motion.div
                                whileHover={{ scale: 1.01 }}
                                onClick={() => document.getElementById("resumeUpload").click()}
                                className='rounded-2xl border-2 border-dashed border-purple-500/30 bg-purple-500/5 p-6 text-center transition hover:border-purple-400 hover:bg-purple-500/10 cursor-pointer sm:p-8'>

                                <FaFileUpload className='mx-auto mb-3 text-4xl text-purple-400' />

                                <input type="file"
                                    accept="application/pdf"
                                    id="resumeUpload"
                                    className='hidden'
                                    onChange={(e) => setResumeFile(e.target.files[0])} />

                                <p className='font-medium text-white/90'>
                                    {resumeFile ? resumeFile.name : "Click to upload resume (optional)"}
                                </p>
                                <p className='mt-2 text-sm text-slate-400'>
                                    Uploading a resume helps generate project-specific questions.
                                </p>

                                {resumeFile && (
                                    <motion.button
                                        whileHover={{ scale: 1.02 }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleUploadResume();
                                        }}
                                        className='mt-4 bg-purple-600 hover:bg-purple-500 text-white px-5 py-2 rounded-xl text-sm font-semibold transition'>
                                        {analyzing ? "Analyzing..." : "Analyze Resume"}
                                    </motion.button>
                                )}
                            </motion.div>
                        )}

                        {analysisDone && (
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                className='bg-slate-950/70 border border-slate-800 rounded-2xl p-5 space-y-4'>
                                <h3 className='text-lg font-semibold text-white'>
                                    Resume Analysis Result
                                </h3>

                                {projects.length > 0 && (
                                    <div>
                                        <p className='mb-2 font-medium text-white/90 text-sm'>Projects:</p>
                                        <ul className='list-disc space-y-1 pl-5 text-sm text-slate-400'>
                                            {projects.map((p, i) => (
                                                <li key={i}>{p}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}

                                {skills.length > 0 && (
                                    <div>
                                        <p className='mb-2 font-medium text-white/90 text-sm'>Skills:</p>
                                        <div className='flex flex-wrap gap-2'>
                                            {skills.map((s, i) => (
                                                <span key={i} className='bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 rounded-full px-3 py-1 text-xs font-medium'>{s}</span>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}

                        <motion.button
                            onClick={handleStart}
                            disabled={!role || !experience || loading}
                            whileHover={{ scale: 1.01 }}
                            whileTap={{ scale: 0.98 }}
                            className='w-full py-3.5 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-xl text-lg font-semibold transition shadow-lg shadow-purple-600/25'>
                            {loading ? "Starting..." : "Start Interview"}
                        </motion.button>
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}

export default Step1SetUp;
