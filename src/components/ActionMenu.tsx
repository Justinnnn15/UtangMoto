// ActionMenu.tsx — the pop-up list opened by the ⋮ button on the customer
// profile. Tapping an item closes the menu and runs it; Cancel, a tap on
// the dark background, or the Android back button just closes it.

import { Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, radius, spacing } from '@/lib/theme';
import AppButton from './AppButton';
import MenuButton from './MenuButton';

export type ActionMenuItem = {
  label: string;
  description?: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
};

type Props = {
  visible: boolean;
  title: string;
  items: ActionMenuItem[];
  onClose: () => void;
};

export default function ActionMenu({ visible, title, items, onClose }: Props) {
  // The sheet sits at the bottom, so it keeps clear of the gesture bar.
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose} // Android back button
      statusBarTranslucent
    >
      {/* Tapping the dark area outside the sheet closes the menu. */}
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close menu">
        {/* A Pressable that does nothing, so taps inside the sheet don't close it. */}
        <Pressable
          style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }]}
          onPress={() => {}}
          accessible={false}
        >
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.title} accessibilityRole="header">
              {title}
            </Text>
            {items.map((item) => (
              <MenuButton
                key={item.label}
                label={item.label}
                description={item.description}
                danger={item.danger}
                disabled={item.disabled}
                showArrow={false}
                onPress={() => {
                  onClose();
                  item.onPress();
                }}
              />
            ))}
            <AppButton label="Cancel" variant="secondary" onPress={onClose} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheet: {
    maxHeight: '85%', // with big fonts the list scrolls instead of overflowing
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.md * 2,
    borderTopRightRadius: radius.md * 2,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  content: {
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.title,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.xs,
  },
});
