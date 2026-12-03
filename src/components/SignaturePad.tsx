// SignaturePad.tsx — the box where the customer signs with a finger, plus
// Clear and Save buttons. Save stays disabled until something is drawn
// (rule in CLAUDE.md). Used by New utang now and Record payment later.
//
// react-native-signature-canvas draws inside a small built-in web page
// (WebView). It has no network access; everything stays on the phone.

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import SignatureCanvas, { type SignatureViewRef } from 'react-native-signature-canvas';

import { colors, fontSize, radius, spacing } from '@/lib/theme';
import AppButton from './AppButton';

type Props = {
  saveLabel: string;
  // Gets the signature as a PNG "data URL" and saves everything.
  // If it throws, its message is shown in red and the owner can try again.
  onSave: (signatureDataUrl: string) => Promise<void>;
  // Tells the screen when a finger is drawing, so it can stop scrolling.
  onDrawingChange?: (drawing: boolean) => void;
};

// Styles for the little web page: hide the library's own buttons (we use
// ours) and let the drawing area fill the whole box.
const WEB_STYLE = `
  html, body { width: 100%; height: 100%; margin: 0; }
  .m-signature-pad { width: 100%; height: 100%; margin: 0; border: none; box-shadow: none; }
  .m-signature-pad--body { border: none; }
  .m-signature-pad--footer { display: none; }
`;

export default function SignaturePad({ saveLabel, onSave, onDrawingChange }: Props) {
  const padRef = useRef<SignatureViewRef>(null);
  const [hasSignature, setHasSignature] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Set the moment Save is tapped (a state change only takes effect on the
  // next redraw, so a fast double tap could otherwise save twice).
  const savingNow = useRef(false);

  // Fill the width; make the box taller in landscape, where there is more
  // room side to side (rule in CLAUDE.md).
  const { width, height } = useWindowDimensions();
  const landscape = width > height;
  const padHeight = landscape ? height * 0.55 : width * 0.6;

  // Turning the phone redraws the box at its new size, which clears it.
  useEffect(() => {
    setHasSignature(false);
  }, [landscape]);

  function clear() {
    padRef.current?.clearSignature();
    setHasSignature(false);
    setError(null);
  }

  function save() {
    if (savingNow.current) {
      return; // already saving: ignore the second tap
    }
    savingNow.current = true;
    setError(null);
    setSaving(true);
    // Asks the pad for the picture. It answers through onOK (a picture)
    // or onEmpty (nothing drawn), below.
    padRef.current?.readSignature();
  }

  async function handleSignature(dataUrl: string) {
    try {
      await onSave(dataUrl);
      // Saved: the screen closes. savingNow stays true, so nothing can be
      // saved a second time while it closes.
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save.');
      setSaving(false);
      savingNow.current = false; // let the owner try again
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.instructions}>Customer, please sign inside the box.</Text>
      <View
        style={[styles.box, { height: padHeight }]}
        accessible
        accessibilityLabel="Signature box. The customer signs here with a finger."
      >
        <SignatureCanvas
          key={landscape ? 'landscape' : 'portrait'}
          ref={padRef}
          onBegin={() => {
            setHasSignature(true);
            onDrawingChange?.(true);
          }}
          onEnd={() => onDrawingChange?.(false)}
          onOK={handleSignature}
          onEmpty={() => {
            savingNow.current = false;
            setSaving(false);
            setHasSignature(false);
            setError('Please sign first.');
          }}
          webStyle={WEB_STYLE}
          backgroundColor="#FFFFFF" // white paper, dark ink: readable later
          penColor="#000000"
          imageType="image/png"
          autoClear={false}
          descriptionText=""
        />
      </View>

      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      <AppButton label="Clear signature" variant="secondary" onPress={clear} disabled={saving} />
      <AppButton
        label={saving ? 'Saving...' : saveLabel}
        onPress={save}
        disabled={!hasSignature || saving}
      />
      {!hasSignature ? <Text style={styles.hint}>Save turns on after the customer signs.</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  instructions: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  box: {
    width: '100%',
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.box,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
  hint: {
    fontSize: fontSize.small,
    color: colors.textMuted,
  },
});
