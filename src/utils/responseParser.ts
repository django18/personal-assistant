export interface AgentAction {
    thought: string;
    action: string;
    params: any;
}

export interface AgentResponse {
    thought: string;
    response: string;
}

export type ParsedResponse = AgentAction | AgentResponse | null;

export const parseAgentResponse = (text: string): ParsedResponse => {
    try {
        let cleanText = text.trim();

        // Remove markdown code blocks if present
        const codeBlockRegex = /```(?:json)?\s*(\{[\s\S]*?\})\s*```/;
        const match = cleanText.match(codeBlockRegex);

        if (match) {
            cleanText = match[1];
        } else {
            // Fallback: look for the first '{' and last '}'
            const firstBrace = cleanText.indexOf('{');
            const lastBrace = cleanText.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace !== -1) {
                cleanText = cleanText.substring(firstBrace, lastBrace + 1);
            }
        }

        const parsed = JSON.parse(cleanText);

        // Validate structure (basic check)
        if (parsed.thought && (parsed.action || parsed.response)) {
            return parsed;
        }
        return null;

    } catch (e) {
        console.warn('Failed to parse agent response:', e);
        return null;
    }
};
