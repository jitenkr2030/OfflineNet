import React from 'react';
import { View, Text, StatusBar } from 'react-native';
import { colors, spacing } from '../constants/colors';

const FileShareScreen = ({ navigation }) => {
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>File Sharing</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.placeholder}>
          File Sharing Feature - Coming Soon
        </Text>
      </View>
    </View>
  );
};

const styles = {
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
  },
  content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.md },
  placeholder: { fontSize: 16, color: colors.textSecondary, textAlign: 'center' },
};

export default FileShareScreen;