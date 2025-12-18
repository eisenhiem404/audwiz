import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
} from 'react-native';
import {
  Text,
  Card,
  useTheme,
  ActivityIndicator,
  IconButton,
  Portal,
  Modal,
  Button,
  Divider,
} from 'react-native-paper';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';

import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { spacing } from '../theme';

interface Transformation {
  id: string;
  input_text: string;
  canonical_text: string;
  inferred_json: any;
  selected_json: any;
  outputs_json: any;
  input_language: string;
  output_language: string;
  created_at: string;
}

export function HistoryScreen() {
  const theme = useTheme();
  const { hasActiveSubscription } = useAuth();
  
  const [items, setItems] = useState<Transformation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | undefined>();
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  
  const [selectedItem, setSelectedItem] = useState<Transformation | null>(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);

  const loadItems = useCallback(async (cursor?: string) => {
    try {
      const result = await api.getTransformations(cursor);
      if (cursor) {
        setItems((prev) => [...prev, ...result.items]);
      } else {
        setItems(result.items);
      }
      setNextCursor(result.next_cursor);
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  }, []);

  useEffect(() => {
    loadInitial();
  }, []);

  const loadInitial = async () => {
    setIsLoading(true);
    await loadItems();
    setIsLoading(false);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadItems();
    setIsRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (!nextCursor || isLoadingMore) return;
    setIsLoadingMore(true);
    await loadItems(nextCursor);
    setIsLoadingMore(false);
  };

  const handleDelete = async (id: string) => {
    try {
      await api.deleteTransformation(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setDetailModalVisible(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('Failed to delete:', error);
    }
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderItem = ({ item }: { item: Transformation }) => {
    const outputs = item.outputs_json?.outputs || [];
    const firstOutput = outputs[0];
    const selections = item.selected_json || {};

    return (
      <Card
        style={[styles.card, { backgroundColor: theme.colors.surfaceVariant }]}
        onPress={() => {
          setSelectedItem(item);
          setDetailModalVisible(true);
        }}
      >
        <Card.Content>
          <View style={styles.cardHeader}>
            <View style={styles.cardMeta}>
              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {formatDate(item.created_at)}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
                {selections.context} · {selections.output_type}
              </Text>
            </View>
            <IconButton
              icon="delete-outline"
              size={20}
              onPress={(e) => {
                e.stopPropagation?.();
                handleDelete(item.id);
              }}
              iconColor={theme.colors.onSurfaceVariant}
            />
          </View>
          
          <Text
            variant="bodyMedium"
            numberOfLines={2}
            style={[styles.inputText, { color: theme.colors.onSurfaceVariant }]}
          >
            {item.canonical_text}
          </Text>
          
          {firstOutput && (
            <View style={styles.outputPreview}>
              <Text variant="labelMedium" style={{ color: theme.colors.primary }}>
                {firstOutput.title}
              </Text>
              <Text
                variant="bodySmall"
                numberOfLines={2}
                style={{ color: theme.colors.onSurface }}
              >
                {firstOutput.text}
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    );
  };

  const renderDetailModal = () => {
    if (!selectedItem) return null;

    const outputs = selectedItem.outputs_json?.outputs || [];
    const selections = selectedItem.selected_json || {};

    return (
      <Portal>
        <Modal
          visible={detailModalVisible}
          onDismiss={() => setDetailModalVisible(false)}
          contentContainerStyle={[
            styles.modal,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text variant="titleLarge">Details</Text>
            <IconButton
              icon="close"
              onPress={() => setDetailModalVisible(false)}
            />
          </View>

          <View style={styles.modalContent}>
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {formatDate(selectedItem.created_at)}
            </Text>
            
            <View style={styles.metaRow}>
              <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
                {selections.context} · {selections.audience} · {selections.tone_preset}
              </Text>
            </View>

            <Divider style={styles.divider} />

            <Text variant="labelLarge">Input</Text>
            <Pressable onPress={() => handleCopy(selectedItem.canonical_text)}>
              <Text variant="bodyMedium" style={styles.selectable}>
                {selectedItem.canonical_text}
              </Text>
            </Pressable>

            <Divider style={styles.divider} />

            <Text variant="labelLarge">Outputs</Text>
            {outputs.map((output: any) => (
              <View key={output.id} style={styles.outputItem}>
                <View style={styles.outputHeader}>
                  <Text variant="titleSmall" style={{ color: theme.colors.primary }}>
                    {output.title}
                  </Text>
                  <IconButton
                    icon="content-copy"
                    size={18}
                    onPress={() => handleCopy(output.text)}
                  />
                </View>
                <Text variant="bodyMedium" selectable>
                  {output.text}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.modalActions}>
            <Button
              mode="outlined"
              onPress={() => handleDelete(selectedItem.id)}
              textColor={theme.colors.error}
            >
              Delete
            </Button>
          </View>
        </Modal>
      </Portal>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!hasActiveSubscription) {
    return (
      <View style={[styles.container, styles.center, { backgroundColor: theme.colors.background }]}>
        <Text variant="bodyLarge" style={{ textAlign: 'center' }}>
          Subscribe to access your history
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={
          isLoadingMore ? (
            <ActivityIndicator style={styles.footer} />
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
              No history yet
            </Text>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Your saved transformations will appear here
            </Text>
          </View>
        }
      />

      {renderDetailModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  card: {
    marginBottom: spacing.md,
    borderRadius: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  cardMeta: {
    flex: 1,
  },
  inputText: {
    marginBottom: spacing.sm,
  },
  outputPreview: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  footer: {
    padding: spacing.lg,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  modal: {
    margin: 20,
    borderRadius: 16,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingBottom: 0,
  },
  modalContent: {
    padding: spacing.md,
    maxHeight: 500,
  },
  metaRow: {
    marginTop: spacing.xs,
  },
  divider: {
    marginVertical: spacing.md,
  },
  selectable: {
    marginTop: spacing.sm,
  },
  outputItem: {
    marginTop: spacing.md,
  },
  outputHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalActions: {
    padding: spacing.md,
    paddingTop: 0,
  },
});

