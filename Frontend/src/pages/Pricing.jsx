import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion } from "motion/react";
import axiosClient from '../Utils/axiosClient';
import { useDispatch } from 'react-redux';
import { ArrowLeft, CheckCircle } from 'lucide-react';

function Pricing() {
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [loadingPlan, setLoadingPlan] = useState(null);

  const plans = [
    {
      id: "free",
      name: "Free",
      price: "₹0",
      credits: 100,
      description: "Perfect for beginners starting interview preparation.",
      features: [
        "100 AI Interview Credits",
        "Basic Performance Report",
        "Voice Interview Access",
        "Limited History Tracking",
      ],
      default: true,
    },
    {
      id: "basic",
      name: "Starter Pack",
      price: "₹100",
      credits: 150,
      description: "Great for focused practice and skill improvement.",
      features: [
        "150 AI Interview Credits",
        "Detailed Feedback",
        "Performance Analytics",
        "Full Interview History",
      ],
    },
    {
      id: "pro",
      name: "Pro Pack",
      price: "₹500",
      credits: 650,
      description: "Best value for serious job preparation.",
      features: [
        "650 AI Interview Credits",
        "Advanced AI Feedback",
        "Skill Trend Analysis",
        "Priority AI Processing",
      ],
      badge: "Best Value",
    },
  ];

  const handlePayment = async (plan) => {
    try {
      setLoadingPlan(plan.id);

      const amount =
        plan.id === "basic" ? 100 :
        plan.id === "pro" ? 500 : 0;

      const result = await axiosClient.post("/api/payment/order", {
        planId: plan.id,
        amount: amount,
        credits: plan.credits,
      });

      const orderData = result.data;

      // Handle mock order flow if in dev mode
      if (orderData.id && orderData.id.startsWith("order_mock_")) {
        await axiosClient.post("/api/payment/verify", {
          razorpay_order_id: orderData.id,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: "mock_signature"
        });
        alert("Payment Successful! Credits Added.");
        setLoadingPlan(null);
        navigate("/");
        return;
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_SMn5cehcm7Gz4Q",
        amount: orderData.amount,
        currency: "INR",
        name: "CodeVerse AI",
        description: `${plan.name} - ${plan.credits} Credits`,
        order_id: orderData.id,

        handler: async function (response) {
          await axiosClient.post("/api/payment/verify", response);
          alert("Payment Successful! Credits Added.");
          navigate("/");
        },
        theme: {
          color: "#8b5cf6",
        },
      };

      if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.open();
      } else {
        alert("Razorpay SDK failed to load.");
      }

      setLoadingPlan(null);
    } catch (error) {
      console.error("Payment error:", error);
      setLoadingPlan(null);
    }
  };

  return (
    <div className='min-h-screen bg-slate-950 px-4 py-10 sm:px-6 sm:py-16 text-white'>
      <div className='mx-auto mb-10 flex max-w-6xl flex-col gap-4 sm:mb-14 sm:flex-row sm:items-start'>
        <button
          onClick={() => navigate("/")}
          className='p-3 bg-slate-900 border border-slate-800 hover:border-purple-500/50 rounded-xl text-purple-300 transition-colors flex items-center justify-center self-start'
        >
          <ArrowLeft size={18} />
        </button>

        <div className="w-full text-center">
          <h1 className="text-3xl font-bold text-white sm:text-4xl">
            Choose Your Plan
          </h1>
          <p className="text-slate-400 mt-3 text-base sm:text-lg">
            Flexible pricing to match your interview preparation goals.
          </p>
        </div>
      </div>

      <div className='mx-auto grid max-w-6xl gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8'>
        {plans.map((plan) => {
          const isSelected = selectedPlan === plan.id;

          return (
            <motion.div
              key={plan.id}
              whileHover={!plan.default && { scale: 1.03 }}
              onClick={() => !plan.default && setSelectedPlan(plan.id)}
              className={`bg-slate-900/60 border rounded-3xl relative flex cursor-default flex-col p-6 transition-all duration-300 sm:p-8 ${
                isSelected ? "border-purple-500 shadow-2xl shadow-purple-950/40" : "border-slate-800"
              } ${plan.default ? "" : "cursor-pointer"}`}
            >
              {plan.badge && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 absolute right-6 top-6 rounded-full px-4 py-1 text-xs font-semibold">
                  {plan.badge}
                </div>
              )}

              {plan.default && (
                <div className="bg-purple-500/10 border border-purple-500/30 text-purple-300 absolute right-6 top-6 rounded-full px-4 py-1 text-xs font-semibold">
                  Default
                </div>
              )}

              <h3 className="text-xl font-semibold text-white">
                {plan.name}
              </h3>

              <div className="mt-4">
                <span className="text-3xl font-bold text-purple-300">
                  {plan.price}
                </span>
                <p className="text-slate-400 mt-1 text-sm">
                  {plan.credits} Credits
                </p>
              </div>

              <p className="text-slate-400 mt-4 text-sm leading-6">
                {plan.description}
              </p>

              <div className="mt-6 flex-1 space-y-3 text-left">
                {plan.features.map((feature, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <CheckCircle className="text-emerald-400 shrink-0" size={16} />
                    <span className="text-sm text-slate-300">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {!plan.default && (
                <button
                  disabled={loadingPlan === plan.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isSelected) {
                      setSelectedPlan(plan.id);
                    } else {
                      handlePayment(plan);
                    }
                  }}
                  className={`mt-8 w-full rounded-xl py-3 font-semibold text-sm transition ${
                    isSelected
                      ? "bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-600/25"
                      : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                  }`}
                >
                  {loadingPlan === plan.id
                    ? "Processing..."
                    : isSelected
                    ? "Proceed to Pay"
                    : "Select Plan"}
                </button>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default Pricing;
