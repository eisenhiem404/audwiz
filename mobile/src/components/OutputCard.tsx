import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import { Card, Text, IconButton, useTheme } from 'react-native-paper';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';

interface OutputCardProps {
  title: string;
  text: string;
  onSave?: () => void;
  saved?: boolean;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width - 48;

export function OutputCard({ title, text, onSave, saved }: OutputCardProps) {
  const theme = useTheme();

  const handleCopy = async () => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <Card style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}>
      <Card.Content>
        <View style={styles.header}>
          <Text variant="titleMedium" style={{ color: theme.colors.primary }}>
            {title}
          </Text>
          <View style={styles.actions}>
            <IconButton
              icon="content-copy"
              size={20}
              onPress={handleCopy}
              iconColor={theme.colors.onSurfaceVariant}
            />
            {onSave && (
              <IconButton
                icon={saved ? 'bookmark' : 'bookmark-outline'}
                size={20}
                onPress={onSave}
                iconColor={saved ? theme.colors.primary : theme.colors.onSurfaceVariant}
              />
            )}
          </View>
        </View>
        <Text
          variant="bodyLarge"
          style={[styles.text, { color: theme.colors.onSurface }]}
          selectable
        >
          {text}
        </Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    marginHorizontal: 8,
    borderRadius: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  actions: {
    flexDirection: 'row',
  },
  text: {
    lineHeight: 24,
  },
});

