// src/components/ProgressRing.js
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../theme';

// Vong tron tien trinh don gian dung 2 lop View xoay (khong can react-native-svg).
// Khong dung bat ky API do dac thu web (khong DOMRect/window) - chi dung props
// size/strokeWidth duoc truyen vao truc tiep, RN tu layout theo width/height co dinh.
export default function ProgressRing(props) {
  var percent = props.percent || 0;
  var size = props.size || 180;
  var strokeWidth = props.strokeWidth || 16;
  var color = props.color || COLORS.primary;
  var label = props.label;
  var sublabel = props.sublabel;

  var clamped = Math.max(0, Math.min(100, percent));
  var rotation = (clamped / 100) * 360;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <View
        style={[
          styles.ringBase,
          { width: size, height: size, borderRadius: size / 2, borderWidth: strokeWidth, borderColor: COLORS.border },
        ]}
      />
      <View style={[styles.clipHalf, { width: size, height: size }]}>
        <View
          style={[
            styles.ringBase,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              borderWidth: strokeWidth,
              borderColor: color,
              transform: [{ rotate: rotation + 'deg' }],
            },
          ]}
        />
      </View>
      <View style={styles.centerText}>
        <Text style={styles.percentText}>{Math.round(clamped)}%</Text>
        {label ? <Text style={styles.label}>{label}</Text> : null}
        {sublabel ? <Text style={styles.sublabel}>{sublabel}</Text> : null}
      </View>
    </View>
  );
}

var styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  ringBase: { position: 'absolute', borderStyle: 'solid' },
  clipHalf: { position: 'absolute' },
  centerText: { alignItems: 'center' },
  percentText: { fontSize: 32, fontWeight: '800', color: COLORS.textPrimary },
  label: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  sublabel: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
});
