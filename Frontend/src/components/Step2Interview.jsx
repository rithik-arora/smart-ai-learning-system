/* eslint-disable react-hooks/set-state-in-effect */
import React, { useState, useRef, useEffect } from 'react';
import maleVideo from "../assets/interview/videos/male-ai.mp4";
import femaleVideo from "../assets/interview/videos/female-ai.mp4";
import Timer from './Timer';
import { motion } from "motion/react";
import { Mic as FaMicrophone, MicOff as FaMicrophoneSlash, ArrowRight as BsArrowRight } from "lucide-react";
import axiosClient from '../Utils/axiosClient';
import { detectProfanity } from '../Utils/profanityFilter';

function Step2Interview({ interviewData, onFinish }) {
  const { interviewId, questions, userName } = interviewData;
  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const answersRef = useRef([]);

  const [isMicOn, setIsMicOn] = useState(true);
  const recognitionRef = useRef(null);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeLeft, setTimeLeft] = useState(
    questions[0]?.timeLimit || 60
  );
  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");
  const [, setProfanityCount] = useState(0);
  const [profanityMessage, setProfanityMessage] = useState("");
  const [showProfanityWarning, setShowProfanityWarning] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const cameraVideoRef = useRef(null);
  const cameraStreamRef = useRef(null);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      let chosen = null;
      if (voiceGender === "female") {
        chosen = voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Female") ||
              v.name.includes("Zira") ||
              v.name.includes("Google UK English Female") ||
              v.name.includes("Samantha"))
        );
      } else {
        chosen = voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Male") ||
              v.name.includes("David") ||
              v.name.includes("Google UK English Male") ||
              v.name.includes("Alex"))
        );
      }
      if (!chosen) {
        chosen = voices.find((v) => v.lang.startsWith("en"));
      }
      setSelectedVoice(chosen);
    };

    loadVoices();

    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, [voiceGender]);

  const speakText = (text, onEndCallback) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onstart = () => {
      setIsAIPlaying(true);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    };

    utterance.onend = () => {
      setIsAIPlaying(false);
      if (videoRef.current) {
        videoRef.current.pause();
      }
      if (onEndCallback) onEndCallback();
    };

    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.error("Speech Recognition not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setAnswer(transcript);
    };

    recognition.onerror = (event) => {
      console.error("Speech error:", event.error);
    };

    recognitionRef.current = recognition;
  }, []);

  const startListening = () => {
    if (recognitionRef.current && isMicOn) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.warn("Recognition start skipped:", e);
      }
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  useEffect(() => {
    if (!isIntroPhase && currentQuestion) {
      setAnswer("");
      setFeedback("");
      setTimeLeft(currentQuestion.timeLimit || 60);

      const introText = `Question ${currentIndex + 1}. ${currentQuestion.question}`;
      setSubtitle(introText);
      speakText(introText, () => {
        startListening();
      });
    }
  }, [currentIndex, isIntroPhase]);

  useEffect(() => {
    if (isIntroPhase) return;

    if (timeLeft <= 0) {
      stopListening();
      handleSubmitAnswer();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, isIntroPhase]);

  useEffect(() => {
    let active = true;

    async function enableCamera() {
      try {
        setCameraError("");
        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });

        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        cameraStreamRef.current = stream;
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
        }
        setCameraEnabled(true);
      } catch (err) {
        if (!active) return;
        setCameraEnabled(false);
        setCameraError("Camera access denied or unavailable.");
      }
    }

    enableCamera();

    return () => {
      active = false;
      if (cameraStreamRef.current) {
        cameraStreamRef.current.getTracks().forEach((t) => t.stop());
        cameraStreamRef.current = null;
      }
    };
  }, []);

  const handleStartInterview = () => {
    setIsIntroPhase(false);
  };

  useEffect(() => {
    if (!isIntroPhase) return;

    const text = `Hello ${userName || "Candidate"}, welcome to your AI Mock Interview. I am your interviewer today. When you're ready, click start interview below to begin.`;
    setSubtitle(text);

    const t = setTimeout(() => {
      speakText(text);
    }, 500);

    return () => clearTimeout(t);
  }, [isIntroPhase, userName]);

  const handleSubmitAnswer = async () => {
    if (isSubmitting) return;

    stopListening();
    window.speechSynthesis.cancel();
    setIsSubmitting(true);

    const timeTaken = (currentQuestion.timeLimit || 60) - timeLeft;

    const prof = detectProfanity(answer);
    if (prof.isProfane) {
      setProfanityCount((c) => c + 1);
      setShowProfanityWarning(true);
      setProfanityMessage(
        `Inappropriate language detected (${prof.matches.join(", ")}). Please keep your response professional.`
      );
    }

    try {
      const res = await axiosClient.post(
        "/api/interview/submit-answer",
        {
          interviewId,
          questionIndex: currentIndex,
          answer,
          timeTaken,
        }
      );

      const aiFeedback = res.data.feedback || "Answer evaluated.";
      setFeedback(aiFeedback);
      setSubtitle(aiFeedback);

      answersRef.current[currentIndex] = answer;

      speakText(aiFeedback, () => {
        setIsSubmitting(false);

        if (currentIndex < questions.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          handleFinishInterview();
        }
      });
    } catch (err) {
      console.error(err);
      setIsSubmitting(false);
    }
  };

  const handleFinishInterview = async () => {
    window.speechSynthesis.cancel();
    stopListening();

    try {
      const res = await axiosClient.post(
        "/api/interview/finish",
        { interviewId }
      );

      const reportData = {
        ...res.data,
        __answers: answersRef.current,
      };

      onFinish(reportData);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleMic = () => {
    if (isMicOn) {
      stopListening();
      setIsMicOn(false);
    } else {
      setIsMicOn(true);
      startListening();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-6 sm:px-6 text-white">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="relative overflow-hidden rounded-3xl bg-slate-900/60 border border-purple-500/20 shadow-2xl">
              <video
                ref={videoRef}
                src={voiceGender === "female" ? femaleVideo : maleVideo}
                className="h-[360px] w-full object-cover sm:h-[420px]"
                loop
                muted
                playsInline
              />

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent p-4 sm:p-6">
                <p className="text-xs uppercase tracking-wider text-purple-400 font-bold mb-1">
                  AI Interviewer ({voiceGender})
                </p>
                <p className="text-sm text-slate-200 sm:text-base leading-relaxed">
                  {subtitle}
                </p>
              </div>

              <div className="absolute right-4 top-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setVoiceGender("female")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                    voiceGender === "female"
                      ? "bg-purple-600 border-purple-500 text-white"
                      : "bg-slate-900/80 border-slate-700 text-slate-400"
                  }`}
                >
                  Female AI
                </button>
                <button
                  type="button"
                  onClick={() => setVoiceGender("male")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition ${
                    voiceGender === "male"
                      ? "bg-purple-600 border-purple-500 text-white"
                      : "bg-slate-900/80 border-slate-700 text-slate-400"
                  }`}
                >
                  Male AI
                </button>
              </div>
            </div>

            <div className="bg-slate-900/60 border border-purple-500/20 rounded-3xl p-6 shadow-xl">
              <div className="flex items-center justify-between gap-4 mb-4">
                <h3 className="text-lg font-bold text-white">Your Response</h3>
                <button
                  type="button"
                  onClick={toggleMic}
                  className={`p-3 rounded-xl border transition ${
                    isMicOn
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                  }`}
                >
                  {isMicOn ? <FaMicrophone size={18} /> : <FaMicrophoneSlash size={18} />}
                </button>
              </div>

              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={
                  isIntroPhase
                    ? "Click Start Interview when ready..."
                    : "Speak your answer or type here..."
                }
                disabled={isIntroPhase || isSubmitting}
                rows={4}
                className="w-full bg-slate-950/70 border border-slate-800 rounded-2xl p-4 text-white placeholder-slate-500 outline-none focus:border-purple-500 transition text-sm sm:text-base resize-none"
              />

              {showProfanityWarning && (
                <div className="mt-3 bg-amber-500/10 border border-amber-500/30 text-amber-300 p-3 rounded-xl text-xs">
                  {profanityMessage}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-slate-900/60 border border-purple-500/20 rounded-3xl p-6 shadow-xl">
              <h3 className="text-base font-bold text-white mb-3">Webcam Preview</h3>
              <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center">
                <video
                  ref={cameraVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />
                {!cameraEnabled && (
                  <p className="p-4 text-center text-xs text-slate-500">
                    {cameraError || "Camera offline"}
                  </p>
                )}
              </div>
            </div>

            {!isIntroPhase && (
              <div className="bg-slate-900/60 border border-purple-500/20 rounded-3xl p-6 shadow-xl flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                    Question {currentIndex + 1} of {questions.length}
                  </p>
                  <p className="text-sm font-semibold text-purple-300 capitalize mt-0.5">
                    {currentQuestion?.difficulty}
                  </p>
                </div>
                <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit || 60} />
              </div>
            )}

            {isIntroPhase ? (
              <button
                type="button"
                onClick={handleStartInterview}
                className="w-full py-4 bg-purple-600 hover:bg-purple-500 text-white rounded-2xl font-bold text-base transition shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2"
              >
                <span>Start Interview</span>
                <BsArrowRight size={20} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitAnswer}
                disabled={isSubmitting}
                className="w-full py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white rounded-2xl font-bold text-base transition shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2"
              >
                <span>{isSubmitting ? "Evaluating..." : "Submit Answer"}</span>
                <BsArrowRight size={20} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Step2Interview;
