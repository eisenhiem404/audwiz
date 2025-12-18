import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Modal, Portal, Button, List, Text, useTheme, Searchbar } from 'react-native-paper';

interface Language {
  code: string;
  name: string;
}

const LANGUAGES: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'zh', name: 'Chinese' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'ar', name: 'Arabic' },
  { code: 'hi', name: 'Hindi' },
  { code: 'hi-Latn', name: 'Hindi (Romanized)' },
  { code: 'bn', name: 'Bengali' },
  { code: 'ta', name: 'Tamil' },
  { code: 'te', name: 'Telugu' },
  { code: 'th', name: 'Thai' },
  { code: 'vi', name: 'Vietnamese' },
  { code: 'id', name: 'Indonesian' },
  { code: 'tr', name: 'Turkish' },
  { code: 'pl', name: 'Polish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'sv', name: 'Swedish' },
  { code: 'da', name: 'Danish' },
  { code: 'fi', name: 'Finnish' },
  { code: 'no', name: 'Norwegian' },
  { code: 'el', name: 'Greek' },
  { code: 'he', name: 'Hebrew' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'cs', name: 'Czech' },
];

interface LanguagePickerProps {
  label: string;
  value: string;
  onChange: (code: string) => void;
}

export function LanguagePicker({ label, value, onChange }: LanguagePickerProps) {
  const theme = useTheme();
  const [visible, setVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const selectedLanguage = LANGUAGES.find((l) => l.code === value);

  const filteredLanguages = LANGUAGES.filter((lang) =>
    lang.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lang.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.container}>
      <Text variant="labelLarge" style={styles.label}>
        {label}
      </Text>
      <Button
        mode="outlined"
        onPress={() => setVisible(true)}
        style={styles.button}
        contentStyle={styles.buttonContent}
        icon="translate"
      >
        {selectedLanguage?.name || value}
      </Button>

      <Portal>
        <Modal
          visible={visible}
          onDismiss={() => setVisible(false)}
          contentContainerStyle={[
            styles.modal,
            { backgroundColor: theme.colors.surface },
          ]}
        >
          <Text variant="titleLarge" style={styles.modalTitle}>
            Select Language
          </Text>
          <Searchbar
            placeholder="Search languages"
            onChangeText={setSearchQuery}
            value={searchQuery}
            style={styles.searchbar}
          />
          <ScrollView style={styles.list}>
            {filteredLanguages.map((lang) => (
              <List.Item
                key={lang.code}
                title={lang.name}
                description={lang.code}
                onPress={() => {
                  onChange(lang.code);
                  setVisible(false);
                }}
                left={(props) => (
                  <List.Icon
                    {...props}
                    icon={value === lang.code ? 'check-circle' : 'circle-outline'}
                    color={value === lang.code ? theme.colors.primary : undefined}
                  />
                )}
                style={value === lang.code ? { backgroundColor: theme.colors.primaryContainer } : undefined}
              />
            ))}
          </ScrollView>
          <Button onPress={() => setVisible(false)} style={styles.closeButton}>
            Close
          </Button>
        </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    marginBottom: 8,
  },
  button: {
    alignSelf: 'flex-start',
  },
  buttonContent: {
    flexDirection: 'row-reverse',
  },
  modal: {
    margin: 20,
    borderRadius: 16,
    padding: 20,
    maxHeight: '80%',
  },
  modalTitle: {
    marginBottom: 16,
  },
  searchbar: {
    marginBottom: 8,
  },
  list: {
    maxHeight: 400,
  },
  closeButton: {
    marginTop: 16,
  },
});

