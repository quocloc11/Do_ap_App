// src/components/AppButton.js
import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, View } from 'react-native';
import { COLORS, RADIUS } from '../theme';

export default function AppButton(props) {
  var title = props.title;
  var onPress = props.onPress;
  var variant = props.variant || 'primary'; // primary | outline | danger | ghost
  var loading = props.loading || false;
  var disabled = props.disabled || false;
  var icon = props.icon || null;
  var style = props.style;

  var isDisabled = disabled || loading;

  var containerStyle = [styles.base];
  if (variant === 'primary') containerStyle.push({ backgroundColor: COLORS.primary });
  if (variant === 'danger') containerStyle.push({ backgroundColor: COLORS.danger });
  if (variant === 'outline') containerStyle.push({ backgroundColor: 'transparent', borderWidth: 1.5, borderColor: COLORS.primary });
  if (variant === 'ghost') containerStyle.push({ backgroundColor: 'transparent' });
  if (isDisabled) containerStyle.push({ opacity: 0.5 });
  if (style) containerStyle.push(style);

  var textStyle = [styles.text];
  if (variant === 'outline' || variant === 'ghost') {
    textStyle.push({ color: COLORS.primary });
  }

  var spinnerColor = variant === 'outline' || variant === 'ghost' ? COLORS.primary : '#fff';

  return (
    <TouchableOpacity style={containerStyle} onPress={onPress} disabled={isDisabled} activeOpacity={0.8}>
      {loading ? (
        <ActivityIndicator color={spinnerColor} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text style={textStyle}>{title}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

var styles = StyleSheet.create({
  base: {
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});
