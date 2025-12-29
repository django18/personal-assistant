import { useCallback, useState } from 'react';
import { SYSTEM_PROMPT } from '../constants/prompts';
import { useModel } from '../context/ModelContext';
import * as DB from '../services/DatabaseService';
import { scheduleLocalNotification } from '../services/NotificationService';
import { parseAgentResponse } from '../utils/responseParser';


export interface ChatMessage {
    id: string;
    role: 'user' | 'agent' | 'system';
    content: string;
    thought?: string;
}

export const useAgent = () => {
    const { generateResponse, isLoaded, addMessage: addContextMessage } = useModel();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isThinking, setIsThinking] = useState(false);
    const [currentThought, setCurrentThought] = useState<string | null>(null);

    const executeTool = async (name: string, params: any) => {
        console.log(`Executing tool: ${name}`, params);
        try {
            switch (name) {
                case 'createTask':
                    return await DB.createTask(params.title, params.priority);
                case 'setReminder':
                    const remResult = await DB.setReminder(params.time, params.message);
                    const notifId = await scheduleLocalNotification(params.time, params.message);
                    return { ...remResult, notificationId: notifId };
                case 'queryDatabase':
                    return await DB.queryDatabase(params.query);
                default:
                    return { error: `Function ${name} not found` };
            }
        } catch (e) {
            return { error: `Tool execution failed: ${e}` };
        }
    };

    const processUserMessage = useCallback(async (text: string) => {
        const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text };
        setMessages(prev => [...prev, userMsg]);
        addContextMessage('user', text);

        setIsThinking(true);
        setCurrentThought("Analyzing request...");

        try {
            const dateStr = new Date().toISOString().split('T')[0];
            const systemPromptWithDate = SYSTEM_PROMPT.replace('{{current_date}}', dateStr);

            // Construct Prompt
            let fullPrompt = `<start_of_turn>user\n${systemPromptWithDate}\n\n${text}\n<end_of_turn>\n<start_of_turn>model\n`;

            const responseText = await generateResponse(fullPrompt);
            console.log("Agent RAW response:", responseText); // Debug

            const parsed = parseAgentResponse(responseText);

            if (!parsed) {
                const fallbackMsg: ChatMessage = { id: Date.now().toString(), role: 'agent', content: responseText };
                setMessages(prev => [...prev, fallbackMsg]);
                addContextMessage('model', responseText);
                return;
            }

            if ('action' in parsed) {
                setCurrentThought(parsed.thought);
                // Execute Tool
                const result = await executeTool(parsed.action, parsed.params);

                // Feed back to LLM
                const toolOutputMsg = `Tool '${parsed.action}' output: ${JSON.stringify(result)}`;

                // Second turn
                const secondPrompt = `${fullPrompt}${responseText}\n<end_of_turn>\n<start_of_turn>user\n${toolOutputMsg}\n<end_of_turn>\n<start_of_turn>model\n`;

                const finalResponseText = await generateResponse(secondPrompt);
                const finalParsed = parseAgentResponse(finalResponseText);

                const content = (finalParsed && 'response' in finalParsed) ? finalParsed.response : finalResponseText;

                const agentMsg: ChatMessage = {
                    id: Date.now().toString(),
                    role: 'agent',
                    content: content,
                    thought: parsed.thought
                };
                setMessages(prev => [...prev, agentMsg]);
                addContextMessage('model', content);

            } else if ('response' in parsed) {
                const agentMsg: ChatMessage = {
                    id: Date.now().toString(),
                    role: 'agent',
                    content: parsed.response,
                    thought: parsed.thought
                };
                setMessages(prev => [...prev, agentMsg]);
                addContextMessage('model', parsed.response);
            } else {
                // Should be covered by !parsed check but typescript might complain or edge cases
                const agentMsg: ChatMessage = { id: Date.now().toString(), role: 'agent', content: responseText };
                setMessages(prev => [...prev, agentMsg]);
            }

        } catch (e) {
            console.error("Agent Loop Error:", e);
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'agent', content: "Sorry, I encountered an error." }]);
        } finally {
            setIsThinking(false);
            setCurrentThought(null);
        }
    }, [generateResponse, addContextMessage]);

    return { messages, processUserMessage, isThinking, currentThought };
};
