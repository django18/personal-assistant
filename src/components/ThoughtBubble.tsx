import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export const ThoughtBubble = ({ thought }: { thought: string | null }) => {
    if (!thought) return null;
    return (
        <View style={styles.container}>
            <Text style={styles.label}>Thinking...</Text>
            <Text style={styles.text}>{thought}</Text>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        padding: 12,
        backgroundColor: '#e6f7ff',
        borderRadius: 12,
        marginVertical: 8,
        borderWidth: 1,
        borderColor: '#91d5ff',
        alignSelf: 'stretch',
        marginHorizontal: 16,
    },
    label: {
        fontSize: 10,
        color: '#0050b3',
        fontWeight: 'bold',
        marginBottom: 4,
        textTransform: 'uppercase'
    },
    text: {
        fontStyle: 'italic',
        color: '#003a8c',
        fontSize: 14,
    },
});
