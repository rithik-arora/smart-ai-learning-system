import React from 'react';
import { ArrowLeft as FaArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router';
import { motion } from "motion/react";
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import ATSScoreCard from './ATSScoreCard';
import { computeATSScore } from '../Utils/atsScore';

function Step3Report({ report }) {
  const navigate = useNavigate();

  if (!report) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <p className="bg-slate-900 border border-slate-800 px-6 py-4 text-lg text-slate-400 rounded-2xl">
          Loading Report...
        </p>
      </div>
    );
  }

  const {
    finalScore = 0,
    confidence = 0,
    communication = 0,
    correctness = 0,
    questionWiseScore = [],
  } = report;

  const answersForATS =
    Array.isArray(questionWiseScore) && questionWiseScore.some((q) => q?.answer)
      ? questionWiseScore.map((q) => q?.answer || "")
      : report?.__answers || [];

  const questionScoreData = questionWiseScore.map((score, index) => ({
    name: `Q${index + 1}`,
    score: score.score || 0
  }));

  const handleDownloadPDF = () => {
    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("AI Interview Performance Report", 14, 20);

    doc.setFontSize(10);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 28);

    doc.setFontSize(12);
    doc.text(`Overall Score: ${finalScore}/10`, 14, 40);
    doc.text(`Confidence: ${confidence}/10`, 14, 48);
    doc.text(`Communication: ${communication}/10`, 14, 56);
    doc.text(`Correctness: ${correctness}/10`, 14, 64);

    const atsRes = computeATSScore(answersForATS);
    doc.text(`ATS Resume Match Score: ${atsRes.overall}% (${atsRes.label})`, 14, 74);

    const tableData = questionWiseScore.map((q, index) => [
      `Q${index + 1}: ${q.question}`,
      `${q.score}/10`,
      q.feedback || "N/A"
    ]);

    autoTable(doc, {
      startY: 84,
      head: [["Question", "Score", "Feedback"]],
      body: tableData,
      theme: "grid",
      headStyles: { fillColor: [139, 92, 246] },
    });

    doc.save("Interview_Report.pdf");
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className='min-h-screen bg-slate-950 px-4 py-8 sm:px-6 sm:py-10 text-white'
    >
      <div className='mx-auto w-full max-w-5xl space-y-8'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div className='flex items-center gap-4'>
            <button
              onClick={() => navigate("/")}
              className='p-3 bg-slate-900 border border-slate-800 hover:border-purple-500/50 rounded-xl text-purple-300 transition-colors'
            >
              <FaArrowLeft size={16} />
            </button>
            <div>
              <h1 className='text-3xl font-bold text-white sm:text-4xl'>
                Interview Report
              </h1>
              <p className='text-slate-400 mt-1 text-sm'>
                Detailed breakdown of your AI mock interview performance
              </p>
            </div>
          </div>

          <button
            onClick={handleDownloadPDF}
            className='bg-purple-600 hover:bg-purple-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm transition shadow-lg shadow-purple-600/25 self-start sm:self-auto'
          >
            Download PDF Report
          </button>
        </div>

        <div className='grid gap-6 sm:grid-cols-2 lg:grid-cols-4'>
          <div className='bg-slate-900/60 border border-purple-500/20 rounded-2xl p-6 text-center shadow-xl'>
            <p className='text-xs font-bold uppercase tracking-wider text-slate-400 mb-3'>Overall Score</p>
            <div className='w-24 h-24 mx-auto mb-2'>
              <CircularProgressbar
                value={finalScore * 10}
                text={`${finalScore}/10`}
                styles={buildStyles({
                  textSize: "20px",
                  pathColor: "#c084fc",
                  textColor: "#ffffff",
                  trailColor: "rgba(255,255,255,0.1)",
                })}
              />
            </div>
          </div>

          <div className='bg-slate-900/60 border border-purple-500/20 rounded-2xl p-6 text-center shadow-xl'>
            <p className='text-xs font-bold uppercase tracking-wider text-slate-400 mb-3'>Confidence</p>
            <div className='w-24 h-24 mx-auto mb-2'>
              <CircularProgressbar
                value={confidence * 10}
                text={`${confidence}/10`}
                styles={buildStyles({
                  textSize: "20px",
                  pathColor: "#34d399",
                  textColor: "#ffffff",
                  trailColor: "rgba(255,255,255,0.1)",
                })}
              />
            </div>
          </div>

          <div className='bg-slate-900/60 border border-purple-500/20 rounded-2xl p-6 text-center shadow-xl'>
            <p className='text-xs font-bold uppercase tracking-wider text-slate-400 mb-3'>Communication</p>
            <div className='w-24 h-24 mx-auto mb-2'>
              <CircularProgressbar
                value={communication * 10}
                text={`${communication}/10`}
                styles={buildStyles({
                  textSize: "20px",
                  pathColor: "#60a5fa",
                  textColor: "#ffffff",
                  trailColor: "rgba(255,255,255,0.1)",
                })}
              />
            </div>
          </div>

          <div className='bg-slate-900/60 border border-purple-500/20 rounded-2xl p-6 text-center shadow-xl'>
            <p className='text-xs font-bold uppercase tracking-wider text-slate-400 mb-3'>Correctness</p>
            <div className='w-24 h-24 mx-auto mb-2'>
              <CircularProgressbar
                value={correctness * 10}
                text={`${correctness}/10`}
                styles={buildStyles({
                  textSize: "20px",
                  pathColor: "#f472b6",
                  textColor: "#ffffff",
                  trailColor: "rgba(255,255,255,0.1)",
                })}
              />
            </div>
          </div>
        </div>

        <ATSScoreCard answers={answersForATS} />

        <div className='bg-slate-900/60 border border-purple-500/20 rounded-3xl p-6 shadow-xl'>
          <h3 className='text-lg font-bold text-white mb-6'>Question Performance Trend</h3>
          <div className='h-64 w-full'>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={questionScoreData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis domain={[0, 10]} stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155' }} />
                <Area type="monotone" dataKey="score" stroke="#c084fc" fill="#c084fc" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className='space-y-4'>
          <h3 className='text-xl font-bold text-white'>Question Breakdown</h3>
          {questionWiseScore.map((q, i) => (
            <div key={i} className='bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3 shadow-lg'>
              <div className='flex items-start justify-between gap-4'>
                <h4 className='text-base font-semibold text-white'>
                  Q{i + 1}. {q.question}
                </h4>
                <span className='bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-full px-3 py-1 text-xs font-bold shrink-0'>
                  {q.score || 0}/10
                </span>
              </div>
              <p className='text-sm text-slate-400 leading-relaxed bg-slate-950/50 p-4 rounded-xl border border-slate-800/80'>
                <strong className='text-purple-300'>Feedback:</strong> {q.feedback || "No feedback provided."}
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export default Step3Report;
