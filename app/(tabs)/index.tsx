import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { TaskList } from '../../src/components/TaskList';
import { ThoughtBubble } from '../../src/components/ThoughtBubble';
import { useModel } from '../../src/context/ModelContext';
import { ChatMessage, useAgent } from '../../src/hooks/useAgent';

import { useMorningBriefing } from '../../src/hooks/useMorningBriefing';

export default function HomeScreen() {
  const { messages, processUserMessage, isThinking, currentThought } = useAgent();
  const { status } = useModel();
  const { generateBriefing, isLoading: isBriefing } = useMorningBriefing();
  const [input, setInput] = useState('');
  const flatListRef = useRef<FlatList>(null);

  const handleSend = () => {
    if (!input.trim()) return;
    processUserMessage(input);
    setInput('');
  };

  useEffect(() => {
    // Scroll to bottom on new messages
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, [messages, currentThought]);

  const handleBriefing = async () => {
    const msg = await generateBriefing();
    // Optionally add to chat?
    // For now notification is handled in hook.
  };

  const renderItem = ({ item }: { item: ChatMessage }) => {
    // Don't show system messages in main feed if undesired, but for now show all
    if (item.role === 'system') return null;

    return (
      <View style={[styles.msgWrapper, item.role === 'user' ? styles.alignRight : styles.alignLeft]}>
        <View style={[styles.msgContainer, item.role === 'user' ? styles.userMsg : styles.agentMsg]}>
          <Text style={item.role === 'user' ? styles.userText : styles.agentText}>{item.content}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Boss Agent</Text>
          <Text style={styles.status}>Status: {status}</Text>
        </View>
        <TouchableOpacity onPress={handleBriefing} disabled={isBriefing || status !== 'Ready'} style={styles.briefingBtn}>
          <Text style={styles.briefingText}>{isBriefing ? 'Analyzing...' : 'Morning Briefing'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.taskListContainer}>
        <TaskList refreshKey={messages.length} />
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.chatContent}
        ListFooterComponent={isThinking ? <ThoughtBubble thought={currentThought} /> : null}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        style={styles.bottomBar}
      >
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="New task or question..."
            placeholderTextColor="#999"
            onSubmitEditing={handleSend}
          />
          <TouchableOpacity onPress={handleSend} style={styles.sendButton} disabled={isThinking}>
            <Text style={styles.sendButtonText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  status: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  taskListContainer: {
    height: 140, // Fixed height for task list strip
  },
  chatContent: {
    padding: 16,
    paddingBottom: 20,
  },
  msgWrapper: {
    marginBottom: 12,
    width: '100%',
  },
  alignLeft: {
    alignItems: 'flex-start',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  msgContainer: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
  },
  userMsg: {
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 2,
  },
  agentMsg: {
    backgroundColor: '#f0f0f0',
    borderBottomLeftRadius: 2,
  },
  userText: {
    color: '#fff',
    fontSize: 16,
  },
  agentText: {
    color: '#000',
    fontSize: 16,
  },
  bottomBar: {
    padding: 10,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: '#f5f5f5',
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#333',
  },
  sendButton: {
    marginLeft: 10,
    backgroundColor: '#007AFF',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 22,
  },
  sendButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  briefingBtn: {
    backgroundColor: '#fcd34d',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  briefingText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#b45309',
  }
});
