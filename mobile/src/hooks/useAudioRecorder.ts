import { useState, useCallback } from 'react';
import { Audio } from 'expo-av';

interface RecordingResult {
  uri: string;
  name: string;
  type: string;
}

export function useAudioRecorder() {
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const requestPermission = useCallback(async () => {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      setPermissionGranted(granted);
      return granted;
    } catch (error) {
      console.error('Permission request failed:', error);
      return false;
    }
  }, []);

  const startRecording = useCallback(async () => {
    try {
      if (!permissionGranted) {
        const granted = await requestPermission();
        if (!granted) {
          throw new Error('Microphone permission not granted');
        }
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(recording);
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
      throw error;
    }
  }, [permissionGranted, requestPermission]);

  const stopRecording = useCallback(async (): Promise<RecordingResult | null> => {
    if (!recording) return null;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
      });

      const uri = recording.getURI();
      setRecording(null);

      if (uri) {
        return {
          uri,
          name: `recording_${Date.now()}.m4a`,
          type: 'audio/m4a',
        };
      }
      return null;
    } catch (error) {
      console.error('Failed to stop recording:', error);
      setRecording(null);
      throw error;
    }
  }, [recording]);

  const cancelRecording = useCallback(async () => {
    if (recording) {
      try {
        await recording.stopAndUnloadAsync();
      } catch (error) {
        // Ignore errors during cancellation
      }
      setRecording(null);
      setIsRecording(false);
    }
  }, [recording]);

  return {
    isRecording,
    permissionGranted,
    startRecording,
    stopRecording,
    cancelRecording,
    requestPermission,
  };
}

