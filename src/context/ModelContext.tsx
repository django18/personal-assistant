import { Asset } from 'expo-asset';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { useLlmInference } from 'react-native-llm-mediapipe';

interface Message {
    role: 'user' | 'model';
    text: string;
}

interface ModelContextType {
    generateResponse: (prompt: string, onPartial?: (token: string) => void) => Promise<string>;
    isLoaded: boolean;
    history: Message[];
    addMessage: (role: 'user' | 'model', text: string) => void;
    loadModel: () => Promise<void>;
    status: string;
}

const ModelContext = createContext<ModelContextType | undefined>(undefined);

export const ModelProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [modelPath, setModelPath] = useState<string | null>(null);
    const [history, setHistory] = useState<Message[]>([]);
    const [status, setStatus] = useState<string>('Initializing...');

    // Ref to track if we are currently loading to prevent double loading
    const loadingRef = useRef(false);

    const loadModel = async () => {
        if (loadingRef.current) return;
        loadingRef.current = true;
        setStatus('Loading model asset...');

        try {
            // In a real app, this file should be replaced by the actual model file
            // configured in metro.config.js to be bundled.
            const modelAsset = Asset.fromModule(require('../../assets/gemma-3-1b-it-gpu-int4.bin'));
            await modelAsset.downloadAsync();

            if (modelAsset.localUri) {
                console.log('Model asset loaded at:', modelAsset.localUri);
                // On iOS/Android, localUri usually points to the file in the cache or bundle
                // react-native-llm-mediapipe likely accepts a file path.
                // We strip 'file://' prefix for some native modules if needed, but usually Expo util handles it.
                // Let's try passing the path directly, or strip file:// if on Android/iOS appropriately.
                let path = modelAsset.localUri;
                if (Platform.OS === 'android' && path.startsWith('file://')) {
                    path = path.slice(7);
                } else if (Platform.OS === 'ios' && path.startsWith('file://')) {
                    path = path.slice(7);
                }

                setModelPath(path);
                setStatus('Model Ready');
            } else {
                setStatus('Failed to resolve model asset URI');
            }
        } catch (e) {
            console.error("Failed to load model asset", e);
            setStatus('Error loading model asset');
        } finally {
            loadingRef.current = false;
        }
    };

    useEffect(() => {
        loadModel();
    }, []);

    const { generateResponse: generateFn, isLoaded } = useLlmInference({
        storageType: 'file',
        modelPath: modelPath || '',
        maxTokens: 1024,
        temperature: 0.7,
        topK: 40,
        randomSeed: 42,
    });

    const addMessage = (role: 'user' | 'model', text: string) => {
        setHistory(prev => [...prev, { role, text }]);
    };

    const generateResponse = async (prompt: string, onPartial?: (token: string) => void): Promise<string> => {
        if (!isLoaded) {
            throw new Error('Model is not loaded yet');
        }

        // Simple prompt construction - in reality you might format this with templates
        // or history. For now, passing prompt directly.
        return await generateFn(prompt, (partial) => {
            if (onPartial && partial) onPartial(partial);
        });
    };

    // derived status
    const finalStatus = isLoaded ? 'Ready' : (modelPath ? 'Initializing Inference...' : status);

    return (
        <ModelContext.Provider value={{
            generateResponse,
            isLoaded: isLoaded,
            history,
            addMessage,
            loadModel,
            status: finalStatus
        }}>
            {children}
        </ModelContext.Provider>
    );
};

export const useModel = () => {
    const context = useContext(ModelContext);
    if (!context) {
        throw new Error('useModel must be used within a ModelProvider');
    }
    return context;
};
