import express from "express";
import userMiddleware from "../middleware/userMiddleware.js";
import { createOrder, verifyPayment } from "../controllers/payment.controller.js";

const paymentRouter = express.Router();

paymentRouter.post("/order", userMiddleware, createOrder);
paymentRouter.post("/verify", userMiddleware, verifyPayment);

export default paymentRouter;
