import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, FONTS, RADII, SPACING } from '../theme/tokens';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <View style={styles.card}>
            <Text style={styles.eyebrow}>RECOVERY MODE</Text>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.body}>Your tasks are safely stored locally. Tap below to reload the view.</Text>
            <Pressable style={styles.button} onPress={() => this.setState({ hasError: false })}>
              <Text style={styles.buttonText}>Reload</Text>
            </Pressable>
          </View>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderColor: COLORS.ink,
    borderRadius: RADII.md,
    padding: SPACING.xl,
  },
  eyebrow: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.inkMuted,
    marginBottom: 6,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.ink,
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    color: COLORS.inkSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  button: {
    backgroundColor: COLORS.ink,
    borderRadius: RADII.sm,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: 'flex-start',
  },
  buttonText: {
    color: COLORS.white,
    fontWeight: '600',
    fontSize: 14,
  },
});
