import React from 'react';
import { buildStyles, CircularProgressbar } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';

function Timer({ timeLeft, totalTime }) {
    const percentage = totalTime ? (timeLeft / totalTime) * 100 : 0;
    return (
        <div className='h-24 w-24'>
            <CircularProgressbar
                value={percentage}
                text={`${timeLeft}s`}
                styles={buildStyles({
                    textSize: "20px",
                    pathColor: "#c084fc",
                    textColor: "#f6f2ff",
                    trailColor: "rgba(255,255,255,0.12)",
                })}
            />
        </div>
    );
}

export default Timer;
