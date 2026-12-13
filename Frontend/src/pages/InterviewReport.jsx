import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import axiosClient from '../Utils/axiosClient';
import Step3Report from '../components/Step3Report';

function InterviewReport() {
    const { id } = useParams();
    const [report, setReport] = useState(null);

    useEffect(() => {
        const fetchReport = async () => {
            try {
                const result = await axiosClient.get("/api/interview/report/" + id);
                setReport(result.data);
            } catch (error) {
                console.error("Error fetching report:", error);
            }
        };

        fetchReport();
    }, [id]);

    if (!report) {
        return (
            <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
                <div className="bg-slate-900 border border-slate-800 px-6 py-4 rounded-2xl flex items-center gap-3">
                    <div className="w-4 h-4 border-2 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
                    <p className="text-slate-400 text-sm">Loading Report...</p>
                </div>
            </div>
        );
    }

    return <Step3Report report={report} />;
}

export default InterviewReport;
