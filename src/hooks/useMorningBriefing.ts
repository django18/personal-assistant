import { useState } from 'react';
import { useModel } from '../context/ModelContext';
import * as DB from '../services/DatabaseService';
import { scheduleLocalNotification } from '../services/NotificationService';
import { parseAgentResponse } from '../utils/responseParser';

export const useMorningBriefing = () => {
    const { generateResponse } = useModel();
    const [isLoading, setIsLoading] = useState(false);

    const generateBriefing = async () => {
        setIsLoading(true);
        try {
            const { tasks, goals } = await DB.getPendingItems();

            const prompt = `
<start_of_turn>user
Current Date: ${new Date().toLocaleDateString()}
Time: ${new Date().toLocaleTimeString()}

Tasks: ${JSON.stringify(tasks)}
Goals: ${JSON.stringify(goals)}

Analyze my day. 
- Identify conflicts or high priority items.
- Suggest a schedule.
- Return a JSON with: { "message": "Brief summary", "rescheduled": [] }
<end_of_turn>
<start_of_turn>model
`;
            const responseText = await generateResponse(prompt);
            console.log("Briefing Response:", responseText);

            const parsed = parseAgentResponse(responseText);
            let message = "Here is your morning briefing.";

            if (parsed && 'message' in parsed) {
                // @ts-ignore
                message = parsed.message;
            } else if (parsed && 'response' in parsed) {
                // @ts-ignore
                message = parsed.response;
            } else {
                message = responseText;
            }

            await scheduleLocalNotification(Date.now() + 1000, message);
            return message;

        } catch (e) {
            console.error("Briefing Error:", e);
            return "Failed to generate briefing.";
        } finally {
            setIsLoading(false);
        }
    };

    return { generateBriefing, isLoading };
};
