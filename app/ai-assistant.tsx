import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, Animated, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { sendMessageToGemini, ChatMessage } from '../services/geminiService';
import { Stack, useRouter } from 'expo-router';

// Suggested prompt chips displayed below the welcome banner
const SUGGESTED_PROMPTS = [
  'Report lost item',
  'Find my belongings',
  'How do I use the app?',
  'Help with claims',
];

const AiAssistantScreen = () => {
  const router = useRouter();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const typingAnim = useRef(new Animated.Value(0)).current;

  // Typing indicator animation – three dots pulsing
  useEffect(() => {
    if (isLoading) {
      Animated.loop(
        Animated.timing(typingAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        })
      ).start();
    } else {
      typingAnim.stopAnimation();
      typingAnim.setValue(0);
    }
  }, [isLoading]);

  // Auto‑scroll to bottom when new messages appear
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollToEnd({ animated: true });
    }
  }, [messages]);

  const handleSend = async (overrideText?: string) => {
    const message = (overrideText ?? inputText).trim();
    if (!message) return;
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      text: message,
      sender: 'user',
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    try {
      const aiResponse = await sendMessageToGemini(messages, message);
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        text: aiResponse,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      console.error('Gemini request failed:', err);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 2).toString(),
        text: `Error: ${err.message || "Sorry, I couldn't fetch a response. Please try again."}`,
        sender: 'ai',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.sender === 'user';
    return (
      <View style={[styles.messageContainer, isUser ? styles.messageRight : styles.messageLeft]}>
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleAi]}>
          <Text style={styles.messageText}>{item.text}</Text>
          <Text style={styles.timestamp}>{item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
      </View>
    );
  };

  const renderTypingIndicator = () => {
    const dotOpacity = typingAnim.interpolate({
      inputRange: [0, 0.33, 0.66, 1],
      outputRange: [0.2, 1, 0.2, 0.2],
    });
    return (
      <View style={styles.typingContainer}>
        <Animated.View style={[styles.typingDot, { opacity: dotOpacity }]} />
        <Animated.View style={[styles.typingDot, { opacity: dotOpacity, marginHorizontal: 4 }]} />
        <Animated.View style={[styles.typingDot, { opacity: dotOpacity }]} />
      </View>
    );
  };

  const handleChipPress = (prompt: string) => {
    handleSend(prompt);
  };

  return (
    <LinearGradient colors={['#0B0F1A', '#3B0A6B']} style={styles.container}>
      <Stack.Screen 
        options={{ 
          headerShown: true, 
          title: 'AI Assistant', 
          headerStyle: { backgroundColor: '#0B0F1A' }, 
          headerTintColor: '#fff',
          headerShadowVisible: false,
        }} 
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scrollContent}>
          {/* Welcome Banner */}
          <View style={styles.welcomeBanner}>
            <Ionicons name="sparkles" size={28} color="#fff" />
            <Text style={styles.welcomeText}>How can I help you today?</Text>
          </View>
          {/* Prompt Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScrollView}
            contentContainerStyle={styles.chipList}
          >
            {SUGGESTED_PROMPTS.map((item) => (
              <TouchableOpacity key={item} style={styles.chip} onPress={() => handleChipPress(item)}>
                <Text style={styles.chipText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          {/* Chat History */}
          {messages.map((msg) => (
            <View key={msg.id}>{renderMessage({ item: msg })}</View>
          ))}
          {isLoading && renderTypingIndicator()}
        </ScrollView>
        {/* Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message…"
            placeholderTextColor="#888"
            value={inputText}
            onChangeText={setInputText}
            onSubmitEditing={() => handleSend()}
            returnKeyType="send"
          />
          <TouchableOpacity style={styles.sendButton} onPress={() => handleSend()}>
            <Ionicons name="send" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 20 },
  welcomeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    gap: 12,
  },
  welcomeText: { color: '#fff', fontSize: 22, fontWeight: '700' },
  chipScrollView: {
    flexGrow: 0,
    marginBottom: 24,
  },
  chipList: { gap: 8, alignItems: 'flex-start', paddingRight: 20 },
  chip: {
    backgroundColor: '#121A2A',
    borderRadius: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  chipText: { color: '#fff', fontSize: 14, fontWeight: '500' },
  messageContainer: { marginVertical: 8, flexDirection: 'row', maxWidth: '80%' },
  messageLeft: { alignSelf: 'flex-start' },
  messageRight: { alignSelf: 'flex-end' },
  bubble: { padding: 12, borderRadius: 12 },
  bubbleUser: { backgroundColor: '#4DA3FF', borderTopRightRadius: 0 },
  bubbleAi: { backgroundColor: '#121A2A', borderTopLeftRadius: 0 },
  messageText: { color: '#fff', fontSize: 15 },
  timestamp: { color: '#AAB4C8', fontSize: 11, marginTop: 4, alignSelf: 'flex-end' },
  typingContainer: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    marginVertical: 8,
    marginLeft: 10,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4DA3FF',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#121A2A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 24,
    borderRadius: 28,
  },
  textInput: { flex: 1, color: '#fff', fontSize: 15, marginRight: 8 },
  sendButton: {
    backgroundColor: '#4DA3FF',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AiAssistantScreen;
