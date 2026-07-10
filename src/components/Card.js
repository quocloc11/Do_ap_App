// src/components/Card.js
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme';

export default function Card(props) {
  var children = props.children;
  var style = props.style;
  var combinedStyle = style ? [styles.card, style] : styles.card;
  return <View style={combinedStyle}>{children}</View>;
}

var styles = StyleSheet.create({
  card: Object.assign(
    {
      backgroundColor: COLORS.surface,
      borderRadius: RADIUS.lg,
      padding: 16,
    },
    SHADOW
  ),
});
