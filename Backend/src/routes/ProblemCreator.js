import express from "express";
import adminMiddleware from "../middleware/adminMiddleware.js";
import { 
    createProblem, 
    deleteProblem, 
    getAllProblem, 
    getProblemById, 
    solvedAllProblembyUser, 
    submittedProblem, 
    updateProblem 
} from "../controllers/userProblem.js";
import userMiddleware from "../middleware/userMiddleware.js";

const problemRouter = express.Router();

// Admin routes
problemRouter.post('/create', adminMiddleware, createProblem);
problemRouter.put("/update/:id", adminMiddleware, updateProblem);
problemRouter.delete('/delete/:id', adminMiddleware, deleteProblem);

// Public problem viewing routes
problemRouter.get('/problemById/:id', getProblemById);
problemRouter.get('/getAllProblem', getAllProblem);
problemRouter.get('/getAllProblems', getAllProblem);

// Protected user routes
problemRouter.get('/problemSolvedByUser', userMiddleware, solvedAllProblembyUser);
problemRouter.get('/submittedProblem/:pid', userMiddleware, submittedProblem);

export default problemRouter;
