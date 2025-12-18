import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
} from 'react-native';
import {
  Text,
  TextInput,
  Button,
  useTheme,
  ActivityIndicator,
  Snackbar,
  SegmentedButtons,
} from 'react-native-paper';
import PagerView from 'react-native-pager-view';
import * as DocumentPicker from 'expo-document-picker';

import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useDebounce } from '../hooks/useDebounce';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { SelectionChips } from '../components/SelectionChips';
import { OutputCard } from '../components/OutputCard';
import { RecordButton } from '../components/RecordButton';
import { LanguagePicker } from '../components/LanguagePicker';
import { spacing } from '../theme';

const { width } = Dimensions.get('window');

// Allowed values
const INTENTS = ['inform', 'request', 'persuade', 'reflect', 'decide', 'instruct', 'express_emotion', 'rizz', 'plan', 'evaluate'];
const CONTEXTS = ['official', 'casual', 'rizz', 'academic', 'productivity'];
const AUDIENCES = ['boss', 'client', 'teammate', 'hr', 'friend', 'partner_crush', 'public', 'self'];
const TONE_PRESETS = ['formal', 'neutral', 'friendly', 'playful', 'witty', 'assertive', 'empathetic'];
const LENGTHS = ['short', 'medium', 'long'];
const EMOJI_OPTIONS = ['off', 'light', 'on'];

const OUTPUT_TYPES_BY_CONTEXT: Record<string, string[]> = {
  official: ['email', 'chat', 'meeting_notes', 'tasks', 'evaluation_feedback'],
  casual: ['chat_reply', 'explanation', 'update'],
  rizz: ['opener', 'reply', 'compliment', 'conversation_extender'],
  academic: ['study_notes', 'summary', 'flashcards', 'email_to_professor'],
  productivity: ['task_list', 'action_items', 'decision_log', 'summary'],
};

const CONFIDENCE_THRESHOLD = 0.75;

interface Classification {
  intent: { value: string; confidence: number };
  context: { value: string; confidence: number };
  audience: { value: string; confidence: number };
  suggested_output: { value: string; confidence: number };
  tone: { preset: string; confidence: number };
  style: { length: string; emoji: string; confidence: number };
  input_language: { bcp47: string; confidence: number };
}

interface Output {
  id: number;
  title: string;
  text: string;
}

export function CreateScreen() {
  const theme = useTheme();
  const { hasActiveSubscription } = useAuth();
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();

  // Input state
  const [inputMode, setInputMode] = useState<'speak' | 'upload' | 'paste'>('speak');
  const [rawText, setRawText] = useState('');
  const [canonicalText, setCanonicalText] = useState('');
  
  // Classification state
  const [classification, setClassification] = useState<Classification | null>(null);
  const [isClassifying, setIsClassifying] = useState(false);
  
  // Selections (user can override)
  const [intent, setIntent] = useState('inform');
  const [context, setContext] = useState('casual');
  const [audience, setAudience] = useState('friend');
  const [outputType, setOutputType] = useState('chat_reply');
  const [tonePreset, setTonePreset] = useState('neutral');
  const [length, setLength] = useState('medium');
  const [emoji, setEmoji] = useState('off');
  const [inputLanguage, setInputLanguage] = useState('en');
  const [outputLanguage, setOutputLanguage] = useState('en');
  
  // Output state
  const [outputs, setOutputs] = useState<Output[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  
  // Loading states
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isAutocorrecting, setIsAutocorrecting] = useState(false);
  
  // Snackbar
  const [snackbarVisible, setSnackbarVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // Debounced canonical text for classification
  const debouncedCanonicalText = useDebounce(canonicalText, 700);

  // Auto-classify when canonical text changes
  useEffect(() => {
    if (debouncedCanonicalText && debouncedCanonicalText.length > 10 && hasActiveSubscription) {
      classifyText(debouncedCanonicalText);
    }
  }, [debouncedCanonicalText, hasActiveSubscription]);

  // Update selections when classification arrives
  useEffect(() => {
    if (classification) {
      if (classification.intent.confidence >= CONFIDENCE_THRESHOLD) {
        setIntent(classification.intent.value);
      }
      if (classification.context.confidence >= CONFIDENCE_THRESHOLD) {
        setContext(classification.context.value);
      }
      if (classification.audience.confidence >= CONFIDENCE_THRESHOLD) {
        setAudience(classification.audience.value);
      }
      if (classification.suggested_output.confidence >= CONFIDENCE_THRESHOLD) {
        setOutputType(classification.suggested_output.value);
      }
      if (classification.tone.confidence >= CONFIDENCE_THRESHOLD) {
        setTonePreset(classification.tone.preset);
      }
      if (classification.style.confidence >= CONFIDENCE_THRESHOLD) {
        setLength(classification.style.length);
        setEmoji(classification.style.emoji);
      }
      if (classification.input_language.confidence >= CONFIDENCE_THRESHOLD) {
        setInputLanguage(classification.input_language.bcp47);
        setOutputLanguage(classification.input_language.bcp47);
      }
    }
  }, [classification]);

  // Update output type when context changes
  useEffect(() => {
    const availableTypes = OUTPUT_TYPES_BY_CONTEXT[context] || OUTPUT_TYPES_BY_CONTEXT.casual;
    if (!availableTypes.includes(outputType)) {
      setOutputType(availableTypes[0]);
    }
  }, [context, outputType]);

  const showSnackbar = (message: string) => {
    setSnackbarMessage(message);
    setSnackbarVisible(true);
  };

  const handleRecordPress = async () => {
    if (!hasActiveSubscription) {
      showSnackbar('Active subscription required');
      return;
    }

    if (isRecording) {
      try {
        setIsTranscribing(true);
        const result = await stopRecording();
        if (result) {
          const { raw_text, input_language } = await api.transcribe(result);
          setRawText(raw_text);
          setInputLanguage(input_language);
          await autocorrectText(raw_text);
        }
      } catch (error: any) {
        showSnackbar(error.message || 'Transcription failed');
      } finally {
        setIsTranscribing(false);
      }
    } else {
      try {
        await startRecording();
      } catch (error: any) {
        showSnackbar(error.message || 'Failed to start recording');
      }
    }
  };

  const handleFileUpload = async () => {
    if (!hasActiveSubscription) {
      showSnackbar('Active subscription required');
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        setIsTranscribing(true);
        const { raw_text, input_language } = await api.transcribe({
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'audio/mpeg',
        });
        setRawText(raw_text);
        setInputLanguage(input_language);
        await autocorrectText(raw_text);
      }
    } catch (error: any) {
      showSnackbar(error.message || 'Upload failed');
    } finally {
      setIsTranscribing(false);
    }
  };

  const autocorrectText = async (text: string) => {
    try {
      setIsAutocorrecting(true);
      const { canonical_text } = await api.autocorrect(text);
      setCanonicalText(canonical_text);
    } catch (error: any) {
      // Use raw text if autocorrect fails
      setCanonicalText(text);
    } finally {
      setIsAutocorrecting(false);
    }
  };

  const classifyText = async (text: string) => {
    try {
      setIsClassifying(true);
      const result = await api.classify(text);
      setClassification(result);
    } catch (error: any) {
      console.error('Classification failed:', error);
    } finally {
      setIsClassifying(false);
    }
  };

  const handleGenerate = async () => {
    if (!canonicalText) {
      showSnackbar('Please enter some text first');
      return;
    }

    if (!hasActiveSubscription) {
      showSnackbar('Active subscription required');
      return;
    }

    try {
      setIsGenerating(true);
      setIsSaved(false);
      const result = await api.generate(canonicalText, {
        intent,
        context,
        audience,
        output_type: outputType,
        tone_preset: tonePreset,
        length,
        emoji,
        input_language: inputLanguage,
        output_language: outputLanguage,
      });
      setOutputs(result.outputs);
    } catch (error: any) {
      showSnackbar(error.message || 'Generation failed');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!outputs.length) return;

    try {
      await api.saveTransformation({
        input_text: rawText,
        canonical_text: canonicalText,
        inferred_json: classification || {},
        selected_json: {
          intent,
          context,
          audience,
          output_type: outputType,
          tone_preset: tonePreset,
          length,
          emoji,
          input_language: inputLanguage,
          output_language: outputLanguage,
        },
        outputs_json: { outputs },
        input_language: inputLanguage,
        output_language: outputLanguage,
      });
      setIsSaved(true);
      showSnackbar('Saved to history');
    } catch (error: any) {
      showSnackbar(error.message || 'Failed to save');
    }
  };

  const availableOutputTypes = OUTPUT_TYPES_BY_CONTEXT[context] || OUTPUT_TYPES_BY_CONTEXT.casual;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Input Section */}
        <View style={styles.section}>
          <Text variant="headlineSmall" style={styles.sectionTitle}>
            Input
          </Text>

          <SegmentedButtons
            value={inputMode}
            onValueChange={(value) => setInputMode(value as 'speak' | 'upload' | 'paste')}
            buttons={[
              { value: 'speak', label: 'Speak', icon: 'microphone' },
              { value: 'upload', label: 'Upload', icon: 'upload' },
              { value: 'paste', label: 'Paste', icon: 'clipboard-text' },
            ]}
            style={styles.segmentedButtons}
          />

          {inputMode === 'speak' && (
            <View style={styles.recordContainer}>
              {isTranscribing ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" />
                  <Text style={styles.loadingText}>Transcribing...</Text>
                </View>
              ) : (
                <RecordButton
                  isRecording={isRecording}
                  onPress={handleRecordPress}
                  disabled={!hasActiveSubscription}
                />
              )}
            </View>
          )}

          {inputMode === 'upload' && (
            <Button
              mode="outlined"
              icon="file-music"
              onPress={handleFileUpload}
              loading={isTranscribing}
              disabled={isTranscribing || !hasActiveSubscription}
              style={styles.uploadButton}
            >
              Select Audio File
            </Button>
          )}

          {inputMode === 'paste' && (
            <TextInput
              mode="outlined"
              label="Enter your text"
              value={rawText}
              onChangeText={(text) => {
                setRawText(text);
                setCanonicalText(text);
              }}
              multiline
              numberOfLines={4}
              style={styles.textInput}
            />
          )}
        </View>

        {/* Transcript Editor */}
        {canonicalText ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="headlineSmall" style={styles.sectionTitle}>
                Transcript
              </Text>
              {isAutocorrecting && <ActivityIndicator size="small" />}
            </View>
            <TextInput
              mode="outlined"
              value={canonicalText}
              onChangeText={setCanonicalText}
              multiline
              numberOfLines={4}
              style={styles.textInput}
            />
          </View>
        ) : null}

        {/* Classifications */}
        {canonicalText ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text variant="headlineSmall" style={styles.sectionTitle}>
                Settings
              </Text>
              {isClassifying && <ActivityIndicator size="small" />}
            </View>

            <SelectionChips
              label="Context"
              options={CONTEXTS}
              selected={context}
              onSelect={setContext}
              confidence={classification?.context.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Output Type"
              options={availableOutputTypes}
              selected={outputType}
              onSelect={setOutputType}
              confidence={classification?.suggested_output.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Audience"
              options={AUDIENCES}
              selected={audience}
              onSelect={setAudience}
              confidence={classification?.audience.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Intent"
              options={INTENTS}
              selected={intent}
              onSelect={setIntent}
              confidence={classification?.intent.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Tone"
              options={TONE_PRESETS}
              selected={tonePreset}
              onSelect={setTonePreset}
              confidence={classification?.tone.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Length"
              options={LENGTHS}
              selected={length}
              onSelect={setLength}
              confidence={classification?.style.confidence}
              showConfidence={!!classification}
            />

            <SelectionChips
              label="Emoji"
              options={EMOJI_OPTIONS}
              selected={emoji}
              onSelect={setEmoji}
              confidence={classification?.style.confidence}
              showConfidence={!!classification}
            />

            <View style={styles.languageRow}>
              <View style={styles.languagePicker}>
                <LanguagePicker
                  label="Input Language"
                  value={inputLanguage}
                  onChange={setInputLanguage}
                />
              </View>
              <View style={styles.languagePicker}>
                <LanguagePicker
                  label="Output Language"
                  value={outputLanguage}
                  onChange={setOutputLanguage}
                />
              </View>
            </View>

            <Button
              mode="contained"
              onPress={handleGenerate}
              loading={isGenerating}
              disabled={isGenerating || !canonicalText || !hasActiveSubscription}
              style={styles.generateButton}
              contentStyle={styles.generateButtonContent}
            >
              Generate
            </Button>
          </View>
        ) : null}

        {/* Outputs */}
        {outputs.length > 0 && (
          <View style={styles.section}>
            <Text variant="headlineSmall" style={styles.sectionTitle}>
              Results
            </Text>
            <PagerView style={styles.pagerView} initialPage={0}>
              {outputs.map((output) => (
                <View key={output.id} style={styles.pageContainer}>
                  <OutputCard
                    title={output.title}
                    text={output.text}
                    onSave={handleSave}
                    saved={isSaved}
                  />
                </View>
              ))}
            </PagerView>
            <View style={styles.pagerIndicator}>
              {outputs.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    { backgroundColor: theme.colors.primary },
                  ]}
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      <Snackbar
        visible={snackbarVisible}
        onDismiss={() => setSnackbarVisible(false)}
        duration={3000}
        action={{
          label: 'OK',
          onPress: () => setSnackbarVisible(false),
        }}
      >
        {snackbarMessage}
      </Snackbar>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  segmentedButtons: {
    marginBottom: spacing.lg,
  },
  recordContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  loadingContainer: {
    alignItems: 'center',
  },
  loadingText: {
    marginTop: spacing.md,
  },
  uploadButton: {
    alignSelf: 'center',
  },
  textInput: {
    minHeight: 100,
  },
  languageRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  languagePicker: {
    flex: 1,
  },
  generateButton: {
    marginTop: spacing.lg,
  },
  generateButtonContent: {
    height: 48,
  },
  pagerView: {
    height: 300,
  },
  pageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagerIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.md,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    opacity: 0.5,
  },
});

