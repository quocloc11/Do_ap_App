// src/components/AppInput.js
import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS } from '../theme';

export default function AppInput(props) {
  var label = props.label;
  var value = props.value;
  var onChangeText = props.onChangeText;
  var placeholder = props.placeholder;
  var secureTextEntry = props.secureTextEntry;
  var keyboardType = props.keyboardType || 'default';
  var icon = props.icon;
  var error = props.error;

  var hiddenState = useState(!!secureTextEntry);
  var hidden = hiddenState[0];
  var setHidden = hiddenState[1];

  var rowStyle = [styles.inputRow];
  if (error) rowStyle.push({ borderColor: COLORS.danger });

  function toggleHidden() {
    setHidden(function (h) {
      return !h;
    });
  }

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={rowStyle}>
        {icon ? <Ionicons name={icon} size={18} color={COLORS.textSecondary} style={styles.iconSpacing} /> : null}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={hidden}
          keyboardType={keyboardType}
          autoCapitalize={props.autoCapitalize || "none"}
          maxLength={props.maxLength}
          editable={props.editable}
        />
        {secureTextEntry ? (
          <TouchableOpacity onPress={toggleHidden}>
            <Ionicons name={hidden ? 'eye-off-outline' : 'eye-outline'} size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

var styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 6, fontWeight: '600' },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    backgroundColor: COLORS.surface,
    height: 50,
  },
  iconSpacing: { marginRight: 8 },
  input: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  errorText: { color: COLORS.danger, fontSize: 12, marginTop: 4 },
});
