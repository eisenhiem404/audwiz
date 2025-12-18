import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Chip, Text, useTheme } from 'react-native-paper';

interface SelectionChipsProps {
  label: string;
  options: string[];
  selected: string;
  onSelect: (value: string) => void;
  confidence?: number;
  showConfidence?: boolean;
}

const CONFIDENCE_THRESHOLD = 0.75;

export function SelectionChips({
  label,
  options,
  selected,
  onSelect,
  confidence = 1,
  showConfidence = false,
}: SelectionChipsProps) {
  const theme = useTheme();
  const isAutoSelected = confidence >= CONFIDENCE_THRESHOLD;

  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text variant="labelLarge" style={styles.label}>
          {label}
        </Text>
        {showConfidence && (
          <Text
            variant="labelSmall"
            style={[
              styles.confidence,
              { color: isAutoSelected ? theme.colors.primary : theme.colors.warning },
            ]}
          >
            {Math.round(confidence * 100)}%
          </Text>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsContainer}
      >
        {options.map((option) => (
          <Chip
            key={option}
            mode={selected === option ? 'flat' : 'outlined'}
            selected={selected === option}
            onPress={() => onSelect(option)}
            style={[
              styles.chip,
              selected === option && {
                backgroundColor: theme.colors.primaryContainer,
              },
            ]}
            textStyle={
              selected === option
                ? { color: theme.colors.onPrimaryContainer }
                : undefined
            }
          >
            {option.replace(/_/g, ' ')}
          </Chip>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  label: {
    textTransform: 'capitalize',
  },
  confidence: {
    marginLeft: 8,
  },
  chipsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    marginRight: 4,
  },
});

